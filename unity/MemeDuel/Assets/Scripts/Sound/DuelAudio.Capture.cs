using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Threading;
using UnityEngine;

namespace MemeDuel
{
    public sealed partial class DuelAudio
    {
        FrameMixer capture;

        /// <summary>Start a fresh take at the current scene and gain settings, before the first cue.</summary>
        public void BeginCapture(int fps)
        {
            if (fps < 1 || fps > Rate) throw new ArgumentOutOfRangeException(nameof(fps));
            if (capture != null) throw new InvalidOperationException("A take is already in progress.");
            if (bus == null) throw new InvalidOperationException("DuelAudio has not been initialised.");

            ResetPlayback();
            capture = new FrameMixer(fps, Array.ConvertAll(Songs, name => Load(folder, name)));
        }

        /// <summary>Commit exactly one frame, including all cues received since the previous call.</summary>
        public void CaptureFrame()
        {
            if (capture == null) throw new InvalidOperationException("Call BeginCapture first.");
            started = isActiveAndEnabled;
            capture.Append(this);
        }

        /// <summary>Finish the last committed frame and write little-endian 48 kHz stereo PCM16.</summary>
        public void EndCapture(string wavPath)
        {
            if (capture == null) throw new InvalidOperationException("Call BeginCapture first.");
            try { capture.WriteWave(wavPath); }
            finally
            {
                capture = null;
                ResetPlayback();
                ApplyVolumes();
            }
        }

        void ResetPlayback()
        {
            foreach (var s in songs) s.Stop();
            StopEffects();
            started = false;
            StartMix();
            next = 0;
            turns.Clear();
            nextHover = nextTap = 0f;
        }

        // Allocation, gain, cancellation and transport are shared with the real-time player.
        sealed class FrameMixer
        {
            sealed class Cursor
            {
                public float[] pcm;
                public double at;
                public float pan;
                // Not heard yet. A sound can start past its beginning, so its position does not tell.
                public bool follows, fresh;

                public readonly float[] tail = new float[2 * CutSamples];
                public float lastGain;

                public void Add(float[] block, int length, float gain, float speed, bool smoothGain)
                {
                    float previous = lastGain;
                    lastGain = 0f;
                    if (pcm == null || speed == 0) return;
                    // Keep a new attack intact, even during a gain change.
                    bool rise = smoothGain && !fresh && previous < gain;
                    int first = Math.Max(0, length - tail.Length);
                    int end = pcm.Length / 2;
                    float left = gain * (1 - Mathf.Max(0, pan)), right = gain * (1 + Mathf.Min(0, pan));
                    for (int i = 0; i < length && at < end; i += 2, at += speed)
                    {
                        // Keep sub-sample phase across frame and playback-rate changes.
                        int frame = (int)at, p = 2 * frame;
                        float f = (float)(at - frame), l = pcm[p], r = pcm[p+1];
                        if (f != 0f && frame + 1 < end)
                        {
                            l += (pcm[p+2] - l) * f;
                            r += (pcm[p+3] - r) * f;
                        }
                        l *= left; r *= right;
                        if (rise && i < 2 * CutSamples)
                        {
                            float w = Mathf.Lerp(previous / gain, 1f, CutRamp(i, length));
                            l *= w; r *= w;
                        }
                        block[i] += l;
                        block[i+1] += r;
                        if (i >= first) { tail[i-first] = l; tail[i-first+1] = r; }
                    }
                    fresh = false;
                    if (at >= end) pcm = null;
                    else lastGain = gain;
                }
            }

            readonly Dictionary<AudioSource, Cursor> voices = new Dictionary<AudioSource, Cursor>();
            readonly Dictionary<string, float[]> sounds = new Dictionary<string, float[]>();
            readonly float[][] tracks;
            readonly int[] position;
            readonly float[] block;
            readonly int fps;
            readonly byte[] encoded;
            readonly MemoryStream wave = new MemoryStream();
            long frames, samples, nextJokeSample;
            const int EdgeSamples = Rate / 200;
            int audibleSamples = EdgeSamples;
            const int CutSamples = 3 * Rate / 1000;
            readonly float[] musicTail = new float[2 * CutSamples];
            float lastMusicGain;
            int lastLength, lastRampStart;

            // Interleaved stereo. A block shorter than 3 ms gets a shorter ramp.
            static float CutRamp(int offset, int length)
            {
                int n = Math.Min(length / 2, CutSamples);
                float x = n > 1 ? (offset / 2) / (float)(n - 1) : 1f;
                return x * x * (3f - 2f * x);
            }

            // The previous block is still available before the limiter. Reduce just the
            // contribution of a stopped, replaced or quieter voice, leaving the other
            // voices in place. Master mute keeps its own 5 ms ramp.
            void FadeInterruptedSources(DuelAudio owner)
            {
                int count = Math.Min(lastLength, musicTail.Length), first = lastLength - count;
                bool changed = false;
                void Fade(float[] tail, float before, float after)
                {
                    if (after >= before) return;
                    changed = true;
                    float amount = 1f - after / before;
                    for (int i = 0; i < count; i += 2)
                    {
                        float w = amount * CutRamp(i, count);
                        int age = lastRampStart + (first + i) / 2;
                        if (age < EdgeSamples) w *= age / (float)EdgeSamples;
                        block[first+i] -= tail[i] * w;
                        block[first+i+1] -= tail[i+1] * w;
                    }
                }
                Fade(musicTail, lastMusicGain, owner.musicGain);
                foreach (var pair in voices)
                {
                    var v = pair.Value;
                    bool continuing = v.pcm != null && !v.fresh && !(v.follows && owner.paused);
                    float gain = pair.Key == owner.cadence ? owner.musicGain : owner.fxGain;
                    Fade(v.tail, v.lastGain, continuing ? gain : 0);
                }
                if (!changed) return;
                // Re-encode before overwriting the previous block, including the limiter.
                Encode(lastLength, first);
                Buffer.BlockCopy(encoded, 2 * first, wave.GetBuffer(), checked((int)wave.Length) - 2 * count, 2 * count);
            }

            public FrameMixer(int fps, float[][] tracks)
            {
                this.fps = fps;
                this.tracks = tracks;
                position = new int[tracks.Length];
                block = new float[2 * ((Rate + fps - 1) / fps)];
                encoded = new byte[block.Length * 2];
                Rewind();
            }

            public float Seconds => (float)((double)samples / Rate);

            // Each take starts fresh. Count samples so a joke exactly eight seconds later
            // remains eligible at 30 fps, regardless of playback speed or frame write time.
            public bool JokeReady => samples >= nextJokeSample;
            public void HoldJokes() => nextJokeSample = samples + (long)(Rate * JokeGap);

            public void Rewind() => Array.Clear(position, 0, position.Length);

            public float[] Sound(string folder, string name)
            {
                if (!sounds.TryGetValue(name, out var pcm)) sounds.Add(name, pcm = Load(folder, name));
                return pcm;
            }

            public bool Active(AudioSource source) => voices.TryGetValue(source, out var voice) && voice.pcm != null;

            public void Play(AudioSource source, float[] pcm, bool follows, double from)
            {
                if (!voices.TryGetValue(source, out var voice))
                    voices.Add(source, voice = new Cursor());
                voice.pcm = pcm;
                voice.pan = source.panStereo;
                voice.follows = follows;
                voice.at = from;
                voice.fresh = true;
            }

            public void Stop(AudioSource source)
            {
                if (voices.TryGetValue(source, out var voice)) voice.pcm = null;
            }

            public void Append(DuelAudio owner)
            {
                // Compute boundaries in integers. Even frame rates that do not divide
                // the score's rate have less than one sample of cumulative error.
                long end = ++frames * Rate / fps;
                int length = checked((int)(end - samples) * 2);
                if (owner.started)
                {
                    bool muted = owner.musicGain == 0f && owner.fxGain == 0f;
                    bool transition = lastLength > 0 && audibleSamples > 0 && !muted;
                    if (transition) FadeInterruptedSources(owner);
                    bool rise = transition && lastMusicGain < owner.musicGain;
                    for (int i = 0; i < length; i += 2)
                    {
                        owner.AdvanceMix(1f / Rate);
                        float music = rise && i < 2 * CutSamples
                            ? Mathf.Lerp(lastMusicGain, owner.musicGain, CutRamp(i, length)) : owner.musicGain;
                        float gain = music * owner.duck * owner.fade;
                        block[i] = block[i+1] = 0f;
                        for (int t = 0; t < tracks.Length; t++)
                        {
                            if (owner.level[t] == 0f) { position[t] = 0; continue; }
                            float a = gain * owner.level[t];
                            int p = position[t] * 2;
                            block[i] += tracks[t][p] * a;
                            block[i+1] += tracks[t][p+1] * a;
                            if (++position[t] * 2 == tracks[t].Length) position[t] = 0;
                        }
                        samples++;
                    }
                    int keep = Math.Min(length, musicTail.Length);
                    Array.Copy(block, length-keep, musicTail, 0, keep);
                    lastMusicGain = owner.musicGain;
                    lastLength = length;
                    lastRampStart = audibleSamples;
                    float speed = owner.paused ? 0f : owner.speed;
                    foreach (var pair in voices)
                        pair.Value.Add(block, length, pair.Key == owner.cadence ? owner.musicGain : owner.fxGain,
                            pair.Value.follows ? speed : 1f, transition);
                    SmoothMute(muted, length);
                    Encode(length);
                }
                else
                {
                    lastLength = 0;
                    Array.Clear(encoded, 0, length * 2);
                    samples = end;
                }
                wave.Write(encoded, 0, length * 2);
            }

            // A linked soft knee preserves stereo placement and the original level
            // below 0.70. Even coincident hits stay under 0.88 of full scale.
            void Encode(int length, int first = 0)
            {
                for (int i = first; i < length; i += 2)
                {
                    float left = block[i], right = block[i+1];
                    float peak = Math.Max(Math.Abs(left), Math.Abs(right));
                    if (peak > .70f)
                    {
                        float over = peak - .70f;
                        float scale = (.70f + .18f * over / (.18f + over)) / peak;
                        left *= scale;
                        right *= scale;
                    }
                    Put(encoded, i*2, (int)Math.Round(left * 32767f));
                    Put(encoded, i*2+2, (int)Math.Round(right * 32767f));
                }
            }

            static void Put(byte[] bytes, int i, int value)
            {
                bytes[i] = unchecked((byte)value);
                bytes[i+1] = unchecked((byte)(value >> 8));
            }

            static int ReadSample(byte[] data, int j) => unchecked((short)(data[j] | data[j+1] << 8));

            // A hot stack of short noise bursts may peak between samples.
            // Check three fractional phases with a Hann-windowed sinc, then trim both
            // channels by one fixed gain. Normal takes pass through bit-for-bit.
            const int Taps = 24;
            static readonly float[] Phases = MakeFilter();

            static float[] MakeFilter()
            {
                var table = new float[3*Taps];
                for (int phase = 0; phase < 3; phase++)
                {
                    float sum = 0f;
                    for (int i = 0; i < Taps; i++)
                    {
                        double x = Math.PI * (i + 1 - Taps/2 - (phase+1) * .25);
                        float w = (float)(Math.Sin(x) / x * (.5 + .5 * Math.Cos(2*x/Taps)));
                        table[phase*Taps+i] = w;
                        sum += w;
                    }
                    for (int i = 0; i < Taps; i++) table[phase*Taps+i] /= sum;
                }
                return table;
            }

            static void ReserveHeadroom(byte[] bytes, int count)
            {
                const float ceiling = 32767f * .79f;
                float peak = ceiling;
                var window = new float[2*Taps];
                for (int channel = 0; channel < 2; channel++)
                {
                    Array.Clear(window, 0, window.Length);
                    int head = 0, hot = 0;
                    for (int j = 2*channel; j < count + 4*Taps; j += 4)
                    {
                        float s = j < count ? ReadSample(bytes, j) : 0;
                        window[head] = window[head+Taps] = s;
                        if (++head == Taps) head = 0;
                        // Each phase has an absolute coefficient sum under three.
                        if (Math.Abs(s) > ceiling/3f) hot = Taps;
                        if (hot == 0) continue;
                        hot--;
                        float a = 0f, b = 0f, c = 0f;
                        for (int k = 0; k < Taps; k++)
                        {
                            float x = window[head+k];
                            a += Phases[k] * x;
                            b += Phases[Taps+k] * x;
                            c += Phases[2*Taps+k] * x;
                        }
                        peak = Math.Max(peak, Math.Max(Math.Abs(s), Math.Abs(a)));
                        peak = Math.Max(peak, Math.Max(Math.Abs(b), Math.Abs(c)));
                    }
                }
                if (peak <= ceiling) return;
                float gain = ceiling / peak;
                for (int j = 0; j < count; j += 2)
                    Put(bytes, j, (int)Math.Round(ReadSample(bytes, j) * gain));
            }

            // Put the 5 ms edges on the audible side of each boundary. Silence keeps
            // its exact sample count, even at high frame rates and on consecutive mutes.
            void SmoothMute(bool muted, int length)
            {
                if (muted)
                {
                    if (audibleSamples > 0) RampEnd(wave.GetBuffer(), checked((int)wave.Length), audibleSamples);
                    audibleSamples = 0;
                    return;
                }
                for (int i = 0; i < length && audibleSamples < EdgeSamples; i += 2, audibleSamples++)
                {
                    float ramp = audibleSamples / (float)EdgeSamples;
                    block[i] *= ramp;
                    block[i+1] *= ramp;
                }
            }

            static void RampEnd(byte[] bytes, int count, int duration)
            {
                int tail = Math.Min(duration, count / 4);
                for (int i = 0; i < tail; i++)
                {
                    for (int c = 0; c < 2; c++)
                    {
                        int j = count - 4*(i+1) + 2*c;
                        int value = ReadSample(bytes, j);
                        Put(bytes, j, value * i / tail);
                    }
                }
            }

            public void WriteWave(string path)
            {
                if (string.IsNullOrWhiteSpace(path)) throw new ArgumentException("Missing WAV path.", nameof(path));
                int count = checked((int)wave.Length);
                byte[] bytes = wave.GetBuffer();
                RampEnd(bytes, count, EdgeSamples);
                ReserveHeadroom(bytes, count);
                string full = Path.GetFullPath(path);
                Directory.CreateDirectory(Path.GetDirectoryName(full));
                using (var output = new BinaryWriter(File.Create(full)))
                {
                    output.Write(Encoding.ASCII.GetBytes("RIFF"));
                    output.Write(36 + count);
                    output.Write(Encoding.ASCII.GetBytes("WAVEfmt "));
                    output.Write(16);
                    output.Write((short)1);
                    output.Write((short)2);
                    output.Write(Rate);
                    output.Write(Rate * 4);
                    output.Write((short)4);
                    output.Write((short)16);
                    output.Write(Encoding.ASCII.GetBytes("data"));
                    output.Write(count);
                    output.Write(bytes, 0, count);
                }
            }
        }
    }
}
