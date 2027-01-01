using System;
using System.Collections.Generic;
using System.Collections.Concurrent;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;

namespace MemeDuel
{
    /// <summary>The approved music and sounds, plus a few small synthesized cues. Owns only its child sources.</summary>
    [DisallowMultipleComponent]
    public sealed partial class DuelAudio : MonoBehaviour
    {
        const int Rate = 48000;
        const int Voices = 7;
        const float DuckGain = .7f, HitDuck = .7f;
        readonly Dictionary<string, AudioClip> clips = new Dictionary<string, AudioClip>();
        readonly AudioSource[] effects = new AudioSource[Voices];
        // Three short sounds can overlap at the tap limit. The pond and prize
        // machine have their own voices so other taps cannot truncate their tails.
        const int ShortPropVoices = 3, PoolProp = 7, PrizeProp = 20;
        readonly AudioSource[] props = new AudioSource[ShortPropVoices + 2];
        int nextPropVoice;
        float nextProp;
        ConcurrentQueue<(string name, float[] pcm)> prepared;
        GameObject bus;
        AudioSource wind, links, arrival, accent, body, meter, joke, coin;
        AudioSource button, hover, clock, preview;
        string previewKind;
        float nextPreview, nextPreviewDuck;
        readonly AudioSource[] songs = new AudioSource[Songs.Length];
        readonly float[] power = new float[Songs.Length];
        readonly float[] level = new float[Songs.Length];
        CancellationTokenSource lifetime;
        Task loading;
        string folder;
        int next;
        float fade, duck = 1f, musicGain = .55f, fxGain = .8f;
        internal float nextJoke;
        float duckRemaining, accentDuck, previewDuck, nextHover, nextTap;
        bool started;
        internal Tune Playing;
        internal Action<string> Heard;
        internal bool MusicReady => started && (capture != null || Array.TrueForAll(songs, s => s.clip != null));

        void Awake()
        {
            bus = new GameObject("Duel audio");
            bus.transform.SetParent(transform, false);
            for (int i = 0; i < songs.Length; ++i) songs[i] = Source(true);
            wind = Source();
            links = Source();
            arrival = Source();
            accent = Source();
            body = Source();
            meter = Source();
            joke = Source();
            coin = Source();
            button = Source();
            hover = Source();
            clock = Source();
            preview = Source();
            for (int i = 0; i < effects.Length; ++i) effects[i] = Source();
            for (int i = 0; i < props.Length; ++i)
            {
                props[i] = Source();
                props[i].priority = 160;
            }
            TimelineSources();

            folder = Path.Combine(Application.streamingAssetsPath, "Sound");
            ReadSounds();
            AudioSettings.OnAudioConfigurationChanged += Reload;
            ApplyVolumes();
        }

        // Files are read and cues rendered off the main thread. Unity objects are touched only on the main thread.
        void ReadSounds()
        {
            lifetime = new CancellationTokenSource();
            var token = lifetime.Token;
            // A cancelled reader may still finish one sound, into the queue it started with.
            var ready = prepared = new ConcurrentQueue<(string, float[])>();
            var from = folder;
            loading = Task.Run(() =>
            {
                foreach (var name in Everything())
                {
                    token.ThrowIfCancellationRequested();
                    ready.Enqueue((name, Load(from, name)));
                }
            }, token);
        }

        // Plugging in headphones restarts Unity's sound engine, which empties every clip made
        // by code and stops every voice. The songs fade back in once they are read again.
        void Reload(bool deviceWasChanged)
        {
            lifetime.Cancel();
            lifetime.Dispose();
            foreach (var s in songs) s.clip = null;
            foreach (var pair in clips) Destroy(pair.Value);
            clips.Clear();
            started = false;
            ReadSounds();
        }

        AudioSource Source(bool loop = false)
        {
            var s = bus.AddComponent<AudioSource>();
            s.playOnAwake = false;
            s.loop = loop;
            s.spatialBlend = 0f;
            s.dopplerLevel = 0f;
            s.priority = loop ? 72 : 96;
            return s;
        }

        public float ClipGain=>capture==null?fxGain:0;
        public void SetVolume(float music, float effects)
        {
            musicGain = float.IsNaN(music) ? 0 : Mathf.Clamp01(music);
            fxGain = float.IsNaN(effects) ? 0 : Mathf.Clamp01(effects);
            if (bus == null) return;
            if (fxGain == 0f) StopEffects(keepScore: performing);
            if (capture == null) ApplyVolumes();
        }

        public void SetBattle(bool battle)
        {
            Playing = battle ? Tune.Duel : Tune.Menu;
            Hush = false;
            if (bus == null) return;
            ResetReplaySound();
            StopPreview();
            SetPlayback(false, 1f, 0f);
        }

        void ApplyMusicVolumes()
        {
            var gain = musicGain * duck * fade;
            for (int i = 0; i < songs.Length; ++i) songs[i].volume = gain * level[i];
        }

        void ApplyVolumes()
        {
            ApplyMusicVolumes();
            foreach (var s in timed) s.volume = GainOf(s);
            button.volume = hover.volume = GainOf(button);
            clock.volume = preview.volume = fxGain;
        }
        // A finger or a pointer makes far more noises than the table, so they stay well under it.
        float GainOf(AudioSource s) => s == cadence ? musicGain : s == button || s == hover ? fxGain * .42f : fxGain;

        static AudioClip Clip(string name, float[] pcm)
        {
            var clip = AudioClip.Create(name, pcm.Length / 2, 2, Rate, false);
            clip.SetData(pcm, 0);
            return clip;
        }

        void Update()
        {
            if (capture != null) return;
            // Dequeue a few small clips together but never copy two full tracks in one frame.
            for (int remaining = 6; remaining > 0 && prepared.TryDequeue(out var sound); --remaining)
            {
                if (!clips.ContainsKey(sound.name)) clips.Add(sound.name, Clip(sound.name, sound.pcm));
                int song = Array.IndexOf(Songs, sound.name);
                if (song >= 0) songs[song].clip = clips[sound.name];
                if (sound.pcm.Length >= 2 * Rate) break;
            }
            if (loading != null && loading.IsCompleted)
            {
                if (loading.IsFaulted) Debug.LogException(loading.Exception, this);
                loading = null;
            }
            bool ready = songs[(int)Playing].clip != null;
            if (!started)
            {
                if (!ready) return;
                StartMix();
                started = true;
            }
            // If the next song is still being decoded, keep the current one audible.
            if (AdvanceMix(Time.unscaledDeltaTime, ready)) ApplyMusicVolumes();
            for (int i = 0; i < songs.Length; ++i)
            {
                if ((level[i] > 0f) != songs[i].isPlaying) { if (level[i] > 0f) songs[i].Play(); else songs[i].Stop(); }
            }
        }

        void StartMix()
        {
            for (int i = 0; i < level.Length; i++) power[i] = level[i] = i == (int)Playing ? 1f : 0f;
            fade = 0f;
            duck = 1f;
        }

        // Transfer power, not amplitude. Even a third song requested halfway through a
        // crossfade keeps the previous two in proportion and the total power at one.
        bool AdvanceMix(float dt, bool ready = true)
        {
            int target = (int)Playing;
            bool changing = ready && power[target] < 1f;
            if (changing)
            {
                float nextPower = Mathf.Min(1f, power[target] + dt * .6f);
                float retain = (1f - nextPower) / (1f - power[target]);
                for (int i = 0; i < level.Length; i++)
                {
                    power[i] = i == target ? nextPower : power[i] * retain;
                    level[i] = Mathf.Sqrt(power[i]);
                }
            }
            float damp = Underscore();
            if (!paused)
            {
                if (duckRemaining > 0f) duckRemaining = Mathf.Max(0f, duckRemaining - dt * speed);
                if (accentDuck > 0f) accentDuck = Mathf.Max(0f, accentDuck - dt * speed);
            }
            if (previewDuck > 0f) previewDuck = Mathf.Max(0f, previewDuck - dt);
            if (!changing && fade == 1f && duck == damp) return false;
            fade = Mathf.MoveTowards(fade, 1f, dt * 1.9f);
            duck = Mathf.MoveTowards(duck, damp, dt * (duck > damp ? 12f : 2.4f));
            return true;
        }

        // "draw" is reserved for drawing a card, including the opening deal.
        internal static string ResultCue(int winner) => winner == 0 ? "win" : winner == 1 ? "lose" : "tie";

        static readonly string[] Synthesized = { "hover", "pop", "lost", "start", "parade", "companion", "prop", "mate", "stand" };
        static int Variants(string name)
        {
            switch(name){
                case "pop":return 4;
                case "companion":case "mate":return MateLengths.Length;
                case "stand":return StandLengths.Length;
                case "prop":return PropLengths.Length;
                default:return Array.IndexOf(Synthesized,name)<0?0:1;
            }
        }
        /// <summary>Linkup takes the zero-based chain index. The other approved kinds go through their takes in turn.</summary>
        public void Cue(string kind, int variant = 0, float from = 0)
        {
            startAt=from;
            try{PlayCue(kind,variant,0);}finally{startAt=0;}
        }
        // Seconds of a file to leave out at its start.
        float startAt;
        public void SceneryCue(int id,float x)=>PlayCue("prop",id,x);
        public void MateCue(int index,float x)=>PlayCue("mate",index,x);
        // The giant key sounds like the arcade pad.
        public void StandCue(int style,float x)=>PlayCue("stand",Mathf.Max(0,style-1),x);
        public void EndProps()
        {
            if (bus == null) return;
            foreach (var source in props) StopVoice(source);
            nextPropVoice=0;
            nextProp=0;
        }
        void PlayCue(string kind,int variant,float pan)
        {
            if (!isActiveAndEnabled || bus == null || string.IsNullOrEmpty(kind)) return;
            if (fxGain <= 0f && kind!="cadence" && kind!="parade") return;
            var now = CueTime;
            if (kind == "hover")
            {
                if (now < nextHover) return;
                nextHover = now + .095f;
            }
            // A pointer skip already sounded in the button. Keyboard skips
            // reach this point directly. Always clear the skipped scene first.
            if (kind == "skip")
            {
                StopVoice(links);
                StopVoice(arrival);
                duckRemaining = 0f;
            }
            if (kind == "tap" || kind == "skip")
            {
                if (now < nextTap) return;
                nextTap = now + .035f;
            }
            bool scenery = kind == "prop" || kind == "mate" || kind == "stand";
            if (scenery)
            {
                if (performing || now < nextProp || (uint)variant >= Variants(kind)) return;
                // Both the hardware mixer and recorded takes use this same limit.
                nextProp = now + .165f;
            }
            bool funny = kind == "boom" || kind == "scratch" || kind == "trombone" || kind == "horn";
            if (funny)
            {
                // This is a listening interval. Changing clips, seeking, muting or speeding
                // up the battle must not shorten it. Only the last blow takes priority.
                bool ready = capture == null ? now >= nextJoke : capture.JokeReady;
                if (kind != "horn" && !ready) return;
                if (capture == null) nextJoke = now + JokeGap;
                else capture.HoldJokes();
            }
            string name = Pick(kind, variant);
            if (name == null) return;
            ResolveSound(name, out var clip, out var pcm);
            Heard?.Invoke(kind);

            AudioSource s;
            switch (kind)
            {
                case "hover": s=hover;break;
                case "tap": case "skip": s=button;break;
                case "clock": s=clock;break;
                // It blows on while the match opens behind it.
                case "passage": s=wind;break;
                case "coin": case "coinland": s=coin;break;
                case "cadence": s=cadence;break;
                case "parade": s=parade;break;
                case "companion": s=companion;break;
                case "prop" when variant == PoolProp: s = props[ShortPropVoices]; break;
                case "prop" when variant == PrizeProp: s = props[ShortPropVoices + 1]; break;
                case "prop": case "mate": case "stand":
                    s = props[nextPropVoice];
                    nextPropVoice = (nextPropVoice + 1) % ShortPropVoices;
                    break;
                case "boom": case "scratch": case "trombone": case "horn": s = joke; break;
                case "linkup": case "succeed": case "negated": case "lost":
                    // A seek cancels the chain and fast steps never stack.
                    s = links;
                    break;
                case "summon": case "tribute": case "special": case "reveal":
                case "fusion-near": case "ritual-near": case "synchro-near": case "xyz-near": case "link-near":
                    s = arrival;
                    break;
                case "boss": case "invade": case "fusion": case "ritual": case "synchro": case "xyz": case "link":
                    s = arrival;
                    // Until the card lands, whichever way it came. Music that swelled back
                    // in the pause before the blow would only drop again under it.
                    duckRemaining = Mathf.Max(duckRemaining, 3.4f);
                    break;
                case "quake": case "directHit": case "finishHit": case "slam":
                    s = body;
                    bool landing = kind == "slam" && variant >= 1 && variant <= LandingSound.Count;
                    float length = landing ? LandingSound.Get(variant).Duck : StrikeSound.Applies(kind, variant)
                        ? StrikeSound.Get(variant).Duck : kind == "quake" ? 1.4f : HitDuck;
                    // The wait for a big arrival ends here. Each way to land gives the music back in its own time.
                    duckRemaining = landing ? length : Mathf.Max(duckRemaining, length);
                    break;
                case "damage":
                    s = meter;
                    break;
                case "start": case "win": case "lose": case "tie":
                    StopVoice(links);
                    StopVoice(arrival);
                    s = accent;
                    accentDuck = (pcm == null ? clip.length : pcm.Length / (2f * Rate)) * .82f;
                    break;
                default:
                    s = effects[next];
                    next = (next + 1) % Voices;
                    break;
            }
            if (scenery) s.panStereo = float.IsNaN(pan) ? 0f : Mathf.Clamp(pan, -1f, 1f) * .55f;
            PlayVoice(s, clip, pcm);
        }

        float CueTime => capture == null ? Time.unscaledTime : capture.Seconds;

        // Audition the same take every time, without consuming a match variant or
        // replacing the suspended summon that should resume when options close.
        internal bool PreviewPlaying => preview != null && (capture == null ? preview.isPlaying : capture.Active(preview));

        internal bool Preview(string kind, bool inWardrobe = false)
        {
            if (!isActiveAndEnabled || bus == null || fxGain <= 0f ||
                kind is not ("flip" or "summon" or "slam" or "directHit")) return false;
            float now = CueTime;
            if (kind == previewKind && now < nextPreview && PreviewPlaying) return false;
            previewKind = kind;
            nextPreview = now + .1f;
            // The same hit lowers the music just as far in Options, even over a
            // frozen replay. A series of taps must leave time for the music to return.
            if (kind != "slam" && kind != "directHit") previewDuck = 0f;
            else if (now >= nextPreviewDuck)
            {
                previewDuck = HitDuck;
                nextPreviewDuck = now + HitDuck + .4f;
            }
            ResolveSound(Files[kind].file + "-1", out var clip, out var pcm);
            // A number key can beat the tail of the click that opened Settings.
            // Leave a paused match and its low-time warning entirely alone.
            StopVoice(button);
            StopVoice(hover);
            if (inWardrobe && !paused)
            {
                EndProps();
                StopVoice(companion);
            }
            PlayVoice(preview, clip, pcm);
            return true;
        }

        internal void StopPreview()
        {
            if (preview != null) StopVoice(preview);
            previewKind = null;
            previewDuck = nextPreviewDuck = nextPreview = 0;
        }

        void ResolveSound(string name, out AudioClip clip, out float[] pcm)
        {
            clip = null;
            pcm = null;
            if (capture != null) pcm = capture.Sound(folder, name);
            else if (!clips.TryGetValue(name, out clip)) clips.Add(name, clip = Clip(name, Load(folder, name)));
        }

        void PlayVoice(AudioSource s, AudioClip clip, float[] pcm)
        {
            bool follows = Array.IndexOf(timed, s) >= 0;
            if (capture != null)
            {
                capture.Play(s, pcm, follows, startAt * Rate);
                return;
            }
            s.pitch = follows ? speed : 1f;
            s.clip = clip;
            s.time = startAt < clip.length ? startAt : 0;
            s.Play();
            if (paused && follows) s.Pause();
        }

        void StopVoice(AudioSource source)
        {
            if (capture == null) source.Stop();
            else capture.Stop(source);
        }

        void StopEffects(bool keepScore = false)
        {
            foreach (var s in timed)
                if (!keepScore || (s != parade && s != cadence)) StopVoice(s);
            if (!keepScore) performing = false;
            StopVoice(button);
            StopVoice(hover);
            StopVoice(clock);
            StopPreview();
            nextPropVoice = 0;
            duckRemaining = accentDuck = nextProp = nextHover = nextTap = 0f;
        }

        void OnDisable()
        {
            if (bus == null) return;
            capture?.Rewind();
            started = false;
            fade = 0f;
            foreach (var s in songs) s.Stop();
            StopEffects();
            ApplyVolumes();
        }

        void OnDestroy()
        {
            capture = null;
            AudioSettings.OnAudioConfigurationChanged -= Reload;
            lifetime?.Cancel();
            lifetime?.Dispose();
            foreach (var pair in clips) Destroy(pair.Value);
            if (bus != null) Destroy(bus);
        }

        // The score and the effects share a small, deterministic stereo synthesizer.
        // Times are in seconds. Pitches are MIDI note numbers unless explicitly in Hz.
        internal sealed partial class Score
        {
            internal const int Rate = 24000;
            enum Voice { Keys, Bass, Chime, Lead, Air }
            static readonly float[] Sine = MakeSine();
            readonly float[] pcm;
            readonly int frames;
            uint random = 0x918273u;

            Score(double length)
            {
                frames = (int)Math.Round(length * Rate);
                pcm = new float[frames * 2];
            }

            static float[] MakeSine()
            {
                var wave = new float[16384];
                for (int i = 0; i < wave.Length; ++i) wave[i] = (float)Math.Sin(2 * Math.PI * i / wave.Length);
                return wave;
            }

            static float Sin(double turns) => Sine[(int)(turns * 16384) & 16383];
            static double Hz(int note) => 440.0 * Math.Pow(2, (note - 69) / 12.0);

            float Noise()
            {
                random ^= random << 13;
                random ^= random >> 17;
                random ^= random << 5;
                return unchecked((int)random) / 2147483648f;
            }

            void Mix(int frame, float value, float pan)
            {
                if (frame >= frames) return;
                pcm[2 * frame] += value * (1f - pan * .68f);
                pcm[2 * frame + 1] += value * (1f + pan * .68f);
            }

            static float Gate(int i, int n, int attack, int release)
            {
                float a = i < attack ? i / (float)attack : 1f;
                return i >= n - release ? a * (n - 1 - i) / release : a;
            }

            void Note(Voice voice, double at, int key, double length, float gain, float pan = 0f)
            {
                int n = (int)(length * Rate), start = (int)(at * Rate);
                int rise = voice == Voice.Air ? n / 5 : voice == Voice.Keys ? 150 : 66;
                int fall = voice == Voice.Bass ? Math.Min(640, n / 3) : n / 3;
                double step = Hz(key) / Rate;
                float decay = (float)Math.Exp(-(voice == Voice.Chime ? 4.5 : voice == Voice.Keys ? 2.4 : .95) / n);
                float envelope = 1f;
                for (int i = 0; i < n; ++i)
                {
                    double p = i * step;
                    float wave;
                    switch (voice)
                    {
                        case Voice.Bass:
                            wave = Sin(p) + .31f * Sin(2 * p) + .14f * envelope * Sin(3 * p);
                            break;
                        case Voice.Keys:
                            wave = Sin(p + .095 * envelope * Sin(p * 2.002)) + .16f * Sin(p * 1.005);
                            break;
                        case Voice.Chime:
                            wave = Sin(p) + envelope * (.36f * Sin(p * 2.012) + .12f * Sin(p * 3.995));
                            break;
                        case Voice.Lead:
                            double vibrato = .035 * Sin(i * 5.2 / Rate);
                            wave = .73f * Sin(p + vibrato) + .30f * Sin(.996 * p) + .13f * Sin(3 * p);
                            break;
                        default:
                            wave = (Sin(.996 * p) + Sin(1.004 * p)) * .62f;
                            break;
                    }
                    Mix(start + i, wave * envelope * Gate(i, n, rise, fall) * gain, pan);
                    envelope *= decay;
                }
            }

            void Glide(double at, double length, double fromHz, double toHz, float gain, float pan = 0f, bool swell = false)
            {
                int start = (int)(at * Rate), n = (int)(length * Rate);
                double phase = 0;
                for (int i = 0; i < n; ++i)
                {
                    float t = i / (float)n;
                    float left = 1f - t;
                    double pitch = swell ? fromHz + (toHz - fromHz) * t * t :
                        toHz + (fromHz - toHz) * left * left * left * left;
                    phase += pitch / Rate;
                    float amplitude = swell ? t : left * left;
                    Mix(start + i, gain * amplitude * Gate(i, n, 32, n / 8) * Sin(phase), pan);
                }
            }

            // Band-limited noise with independently moving cutoffs for hats, paper and transition sweeps.
            void Brush(double at, double length, float gain, float tone, float pan = 0f, bool rise = false)
            {
                int start = (int)(at * Rate), n = (int)(length * Rate);
                float low = 0f, high = 0f;
                for (int i = 0; i < n; ++i)
                {
                    float t = i / (float)n;
                    float filter = tone * (rise ? .12f + .88f * t : 1f - .6f * t);
                    low += (Noise() - low) * filter;
                    high += (low - high) * filter * .42f;
                    float amplitude = rise ? t * t : (1f - t) * (1f - t);
                    Mix(start + i, (low - high) * gain * amplitude * Gate(i, n, 25, n / 5), pan);
                }
            }

            void Kick(double at, float gain)
            {
                Glide(at, .245, 122, 42, gain);
                Glide(at, .075, 180, 75, gain * .27f);
                Brush(at, .027, gain * .42f, .5f);
            }

            void Clap(double at, float gain)
            {
                Glide(at, .11, 222, 168, gain * .40f);
                Brush(at, .066, gain, .77f, -.20f);
                Brush(at + .013, .055, gain * .76f, .83f, .32f);
                Brush(at + .026, .18, gain * .67f, .60f);
            }

            float[] Finish(float trim)
            {
                // Soft compression leaves room for a second cue on top of the music.
                for (int i = 0; i < pcm.Length; ++i)
                {
                    float x = pcm[i] * trim;
                    pcm[i] = x / (1f + Math.Abs(x) * 1.4f);
                }
                return pcm;
            }

            /// <summary>One cue at the rate of the files, stereo.</summary>
            internal static float[] Render(string kind, int variant)
            {
                var half = Sound(kind, variant);
                var pcm = new float[half.Length * 2];
                for (int i = 0; i < half.Length; i++)
                {
                    int at = i / 2 * 4 + i % 2;
                    pcm[at] = half[i];
                    pcm[at + 2] = (half[i] + (i + 2 < half.Length ? half[i + 2] : 0f)) * .5f;
                }
                return pcm;
            }

            internal static float[] Sound(string kind, int variant)
            {
                int v = variant;
                double duration;
                switch (kind)
                {
                    case "parade": duration = 9.65; break;
                    case "companion": duration=.46;break;
                    case "mate": duration=MateLengths[v];break;
                    case "stand": duration=StandLengths[v];break;
                    case "prop": duration=PropLengths[v];break;
                    case "pop": duration = .12; break;
                    case "hover": duration = .074; break;
                    case "lost": duration = .238; break;
                    case "start": duration = 1.05; break;
                    default: return null;
                }
                var s = new Score(duration);
                switch (kind)
                {
                    case "parade":s.Unlock();break;
                    case "companion":s.Companion(v);break;
                    case "mate":s.MateTap(v);break;
                    case "stand":s.StandTap(v);break;
                    case "prop":s.FieldSound(v);break;
                    case "hover":
                        s.Note(Voice.Keys, 0, 76, .07, .082f);
                        break;
                    case "pop":
                        // Lips parting: a short whistle that shoots up. Closing goes the other way.
                        s.Brush(0, .011, .20f, .82f);
                        if ((v & 1) == 0) { s.Glide(0, .058, 310, 1240, .34f); s.Glide(.003, .045, 640, 1980, .08f); }
                        else { s.Glide(0, .075, 720, 190, .30f); s.Glide(.004, .05, 330, 130, .12f); }
                        break;
                    case "lost":
                        // An empty slot gets a fading, airy release, without the
                        // double impact of an effect stopped by another card.
                        s.Note(Voice.Chime, 0, 84, .115, .116f, -.23f);
                        s.Note(Voice.Air, .028, 72, .205, .096f, .23f);
                        s.Glide(.024, .174, 924, 408, .078f);
                        break;
                    case "start":
                        s.Brush(0, .25, .26f, .71f, 0f, true);
                        s.Kick(.23, .41f);
                        s.Note(Voice.Lead, .025, 64, .18, .17f);
                        s.Note(Voice.Lead, .175, 67, .145, .16f);
                        s.Note(Voice.Lead, .305, 71, .55, .19f);
                        s.Note(Voice.Keys, .445, 76, .56, .143f);
                        break;
                }
                // Fade the last 5 ms even if a long bell or reverb tail has been trimmed.
                for (int i = 1; i <= Rate / 200; ++i)
                {
                    float ramp = (i - 1) / (Rate / 200f);
                    s.pcm[s.pcm.Length - 2 * i] *= ramp;
                    s.pcm[s.pcm.Length - 2 * i + 1] *= ramp;
                }
                // A bite after a public material cost often shares the very
                // first samples with the impact. Trim that bite, never the hit.
                var result = s.Finish(1.13f);
                if (kind == "pop" && v >= 2)
                    for (int i = 0; i < result.Length; ++i) result[i] *= .36f;
                return result;
            }
        }
    }
}
