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
            for (int i = 0; i < level.Length; i++) level[i] = i == (int)Playing ? 1f : 0f;
            fade = 0f;
            duck = 1f;
            next = 0;
            turns.Clear();
            nextHover = nextTap = 0f;
        }

        // The existing cue switch still owns voice allocation, cancellation, pitch and
        // duck deadlines. Each of its ten sources corresponds to at most one cursor.
        sealed class FrameMixer
        {
            sealed class Cursor
            {
                public float[] pcm;
                public int at;
                public float pan;

                public void Add(float[] block, int length, float gain)
                {
                    if (pcm == null) return;
                    int end = pcm.Length / 2;
                    float left=gain*(1-Mathf.Max(0,pan)),right=gain*(1+Mathf.Min(0,pan));
                    for (int i = 0; i < length; i += 2, at++)
                    {
                        if (at >= end) { pcm = null; break; }
                        block[i] += left * pcm[at * 2];
                        block[i+1] += right * pcm[at * 2 + 1];
                    }
                }
            }

            readonly Dictionary<AudioSource, Cursor> voices = new Dictionary<AudioSource, Cursor>(Voices + 3);
            readonly Dictionary<string, float[]> sounds = new Dictionary<string, float[]>();
            readonly float[][] tracks;
            readonly int[] position;
            readonly float[] block;
            readonly int fps;
            readonly byte[] encoded;
            readonly MemoryStream wave = new MemoryStream();
            long frames, samples;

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

            public void Rewind() => Array.Fill(position, -(int)(Rate * DownbeatDelay));

            public float[] Sound(string folder, string name)
            {
                if (!sounds.TryGetValue(name, out var pcm)) sounds.Add(name, pcm = Load(folder, name));
                return pcm;
            }

            public void Play(AudioSource source, float[] pcm)
            {
                if (!voices.TryGetValue(source, out var voice))
                    voices.Add(source, voice = new Cursor());
                voice.pcm = pcm;
                voice.pan=source.panStereo;
                voice.at = 0;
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
                    for (int i = 0; i < length; i += 2)
                    {
                        float damp = owner.Underscore(Seconds);
                        owner.AdvanceMix(1f / Rate, damp);
                        float gain = owner.musicGain * owner.duck * owner.fade;
                        block[i] = block[i+1] = 0f;
                        for (int t = 0; t < tracks.Length; t++)
                        {
                            float a = gain * owner.level[t];
                            if (a <= 0f && owner.level[t] <= 0f) { if (position[t] > 0) position[t] = 0; continue; }
                            int p = position[t] * 2;
                            if (p >= 0)
                            {
                                block[i] += tracks[t][p] * a;
                                block[i+1] += tracks[t][p+1] * a;
                            }
                            if (++position[t] * 2 == tracks[t].Length) position[t] = 0;
                        }
                        samples++;
                    }
                    foreach (var pair in voices) pair.Value.Add(block,length,pair.Key==owner.cadence?owner.musicGain:owner.fxGain);
                    Encode(length);
                }
                else
                {
                    Array.Clear(encoded, 0, length * 2);
                    samples = end;
                }
                wave.Write(encoded, 0, length * 2);
            }

            // A linked soft knee preserves stereo placement and the original level
            // below 0.70. Even coincident hits stay under 0.88 of full scale.
            void Encode(int length)
            {
                for (int i = 0; i < length; i += 2)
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

            public void WriteWave(string path)
            {
                if (string.IsNullOrWhiteSpace(path)) throw new ArgumentException("Missing WAV path.", nameof(path));
                int count = checked((int)wave.Length);
                byte[] bytes = wave.GetBuffer();
                // Ramp only the final 5 ms so a cut mid-note does not click or add a tail.
                int tail = Math.Min(Rate / 200, count / 4);
                for (int i = 0; i < tail; i++)
                {
                    for (int c = 0; c < 2; c++)
                    {
                        int j = count - 4*(i+1) + 2*c;
                        int value = ReadSample(bytes, j);
                        Put(bytes, j, value * i / tail);
                    }
                }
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
