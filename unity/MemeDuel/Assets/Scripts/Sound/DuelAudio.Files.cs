using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    // The sounds and songs that the owner listened to and approved. scripts/arena/audio.mjs brings them
    // from the private store. A cue without a file is still played by the small synthesizer.
    public sealed partial class DuelAudio
    {
        internal enum Tune { Menu, Duel, Tense, Boss }
        static readonly string[] Songs = { "nhac-sanh", "nhac-tran", "nhac-cang", "nhac-boss" };
        // How long after its start each file lands its blow.
        internal const float HitLead = .19f, SummonLead = .22f, BossLead = .96f, SetLead = .09f;
        const float JokeGap = 8f;
        static readonly Dictionary<string, (string file, int takes)> Files = new Dictionary<string, (string, int)>
        {
            { "tap", ("nut", 3) }, { "skip", ("nut", 3) }, { "draw", ("rut", 3) }, { "move", ("rut", 3) },
            { "flip", ("up", 3) }, { "shatter", ("la-vo", 3) }, { "summon", ("goi-thuong", 3) }, { "tribute", ("goi", 2) },
            { "special", ("goi-dac-biet", 3) }, { "reveal", ("lat-len", 3) }, { "boss", ("goi-boss", 1) }, { "invade", ("goi-db-lon", 1) }, { "leap", ("vot-ra", 2) },
            { "fusion", ("dung-hop", 1) }, { "ritual", ("nghi-le", 1) }, { "synchro", ("dong-bo", 1) }, { "xyz", ("xep-chong", 1) }, { "link", ("lien-ket", 1) },
            { "fusion-near", ("dung-hop-ngan", 1) }, { "ritual-near", ("nghi-le-ngan", 1) }, { "synchro-near", ("dong-bo-ngan", 1) },
            { "xyz-near", ("xep-chong-ngan", 1) }, { "link-near", ("lien-ket-ngan", 1) },
            { "chain", ("hieu-ung", 2) }, { "trap", ("hieu-ung", 2) }, { "succeed", ("giai", 1) }, { "negated", ("vo-hieu", 1) },
            { "attack", ("lao", 2) }, { "slam", ("trung", 3) }, { "directHit", ("danh-thang", 2) }, { "finishHit", ("danh-thang", 2) },
            { "damage", ("mat-diem", 1) }, { "heal", ("hoi-diem", 1) }, { "coin", ("tung-xu", 1) }, { "coinland", ("xu-roi", 1) },
            { "passage", ("vao-tran", 1) }, { "table", ("mo-san", 1) }, { "turn", ("den-luot", 1) }, { "clock", ("sap-het-gio", 1) }, { "quake", ("san-sup", 1) },
            { "cadence", ("nhac-vu-cong", 1) }, { "win", ("thang", 1) }, { "lose", ("thua", 1) }, { "tie", ("hoa", 1) },
            { "boom", ("m-doong", 1) }, { "horn", ("m-coi", 1) }, { "scratch", ("m-xuoc", 1) }, { "trombone", ("m-quac", 1) }
        };

        // Every way to summon has its own voice, so the ear knows it before the eye. "big" is the full scene, whose
        // file builds up for BossLead before the blow. Without the scene the same voice starts SummonLead before it.
        internal static string Arrival(string way, bool big) => way switch {
            "fusion" or "ritual" or "synchro" or "xyz" or "link" => big ? way : way + "-near",
            "special" => big ? "invade" : "special",
            "tribute" => big ? "boss" : "tribute",
            "flip" => "reveal",
            _ => big ? "boss" : "summon"
        };

        // Points rarely come back, so a small gain does not send the calm song in and out.
        internal static Tune TuneFor(bool boss, int lowest, Tune now) => boss ? Tune.Boss :
            lowest <= 2000 || now == Tune.Tense && lowest <= 3000 ? Tune.Tense : Tune.Duel;

        readonly Dictionary<string, int> turns = new Dictionary<string, int>();
        // The file of the counter ticks seven times and stops with a thud. Longer counts get more ticks,
        // so that the thud falls when the points stand still.
        internal const float CountTick = .062f;
        // Only the last blow of a match counts for as long as LastTicks.
        const int MoreTicks = 6, LastTicks = 23;
        internal static int TicksFor(float seconds) => Mathf.Clamp(Mathf.RoundToInt(seconds / CountTick) - 7, 0, LastTicks);
        static float[] Count(float[] pcm, int more)
        {
            // Cut in the silence just before the thud and go round the last three ticks.
            int cut = 2 * (int)(.424f * Rate), tick = 2 * (int)(CountTick * Rate), extra = more * tick;
            if (pcm.Length <= cut) return pcm;
            var longer = new float[pcm.Length + extra];
            for (int i = 0; i < longer.Length; i++)
                longer[i] = pcm[i < cut ? i : i < cut + extra ? cut - 3 * tick + (i - cut) % (3 * tick) : i - extra];
            return longer;
        }

        // Every take of an approved sound plays in turn.
        string Pick(string kind, int variant)
        {
            if (kind == "horn" && variant == StrikeSound.Final) return "answer";
            if (kind == "damage" && variant > 0) return "count " + Mathf.Min(variant, LastTicks);
            if (kind == "linkup") return "chuoi-" + (Mathf.Clamp(variant, 0, 3) + 1) + "-1";
            if (kind == "slam" && variant >= 1 && variant <= LandingSound.Count) return "land " + variant;
            if (kind == "companion" && variant == 0) return "m-meo-1";
            if (Files.TryGetValue(kind, out var f)) {
                turns.TryGetValue(f.file, out int turn);
                turns[f.file] = turn + 1;
                int take = turn % f.takes + 1;
                return StrikeSound.Applies(kind, variant) ? StrikeSound.Key(variant, take) : f.file + "-" + take;
            }
            int count = Variants(kind);
            return count == 0 ? null : kind + " " + Mathf.Clamp(variant, 0, count - 1);
        }

        static IEnumerable<string> Everything()
        {
            // The menu must not wait for the last background prop. Several cues share takes.
            foreach (var song in Songs) yield return song;
            var queued = new HashSet<string>();
            foreach (var f in Files.Values)
                if (queued.Add(f.file))
                    for (int i = 1; i <= f.takes; i++) yield return f.file + "-" + i;
            for (int i = 1; i <= 4; i++) yield return "chuoi-" + i + "-1";
            yield return "m-meo-1";
            yield return "answer";
            for (int i = 1; i <= LandingSound.Count; i++) yield return "land " + i;
            for (int v = StrikeSound.Card; v <= StrikeSound.Final; v++)
                for (int take = 1; take <= StrikeSound.Takes(v); take++) yield return StrikeSound.Key(v, take);
            for (int i = 1; i <= MoreTicks; i++) yield return "count " + i;
            yield return "count " + LastTicks;
            foreach (var kind in Synthesized) for (int v = 0; v < Variants(kind); v++) yield return kind + " " + v;
        }

        static float[] Load(string folder, string name)
        {
            if (name == "answer") return StrikeSound.Answer(Read(Path.Combine(folder,"m-coi-1.wav")),Rate);
            if (name.StartsWith("count ", StringComparison.Ordinal))
                return Count(Read(Path.Combine(folder, "mat-diem-1.wav")), int.Parse(name.Substring(6)));
            if (name.StartsWith("strike ", StringComparison.Ordinal))
            {
                int dash = name.IndexOf('-');
                int voice = int.Parse(name.Substring(7, dash - 7));
                string source = StrikeSound.Stem(voice) + name.Substring(dash) + ".wav";
                return StrikeSound.Render(Read(Path.Combine(folder, source)), Rate, voice);
            }
            if (name.StartsWith("land ", StringComparison.Ordinal))
            {
                var shape = LandingSound.Get(int.Parse(name.Substring(5)));
                return LandingSound.Render(Read(Path.Combine(folder, "trung-" + shape.Take + ".wav")), Rate, shape);
            }
            int gap = name.IndexOf(' ');
            return gap < 0 ? Read(Path.Combine(folder, name + ".wav")) : Score.Render(name.Substring(0, gap), int.Parse(name.Substring(gap + 1)));
        }

        // Only the plain 48 kHz, 16-bit files written by the packing script.
        static float[] Read(string path)
        {
            // Keep "Missing sound" in the log so a QA reel with a broken file is still rejected.
            try
            {
                var bytes = File.ReadAllBytes(path);
                int channels = bytes.Length >= 44 ? BitConverter.ToInt16(bytes, 22) : 0;
                if (channels == 1 || channels == 2)
                {
                    int size = bytes.Length - 44;
                    if (size > 0 && size % (2 * channels) == 0 &&
                        BitConverter.ToUInt32(bytes, 0) == 0x46464952 && BitConverter.ToInt32(bytes, 4) == bytes.Length - 8 && // RIFF
                        BitConverter.ToUInt32(bytes, 8) == 0x45564157 && BitConverter.ToUInt32(bytes, 12) == 0x20746D66 && // WAVEfmt
                        BitConverter.ToInt32(bytes, 16) == 16 && BitConverter.ToInt16(bytes, 20) == 1 &&
                        BitConverter.ToInt32(bytes, 24) == Rate && BitConverter.ToInt32(bytes, 28) == Rate * 2 * channels &&
                        BitConverter.ToInt16(bytes, 32) == 2 * channels && BitConverter.ToInt16(bytes, 34) == 16 &&
                        BitConverter.ToUInt32(bytes, 36) == 0x61746164 && BitConverter.ToInt32(bytes, 40) == size) // data
                    {
                        var pcm = new float[size / channels];
                        for (int i = 0, at = 44; at < bytes.Length; at += 2)
                        {
                            float sample = unchecked((short)(bytes[at] | bytes[at+1] << 8)) / 32768f;
                            pcm[i++] = sample;
                            if (channels == 1) pcm[i++] = sample;
                        }
                        return pcm;
                    }
                }
                Debug.LogError("Missing sound " + path + " (invalid PCM header or length)");
            }
            catch (Exception error) when (error is IOException || error is UnauthorizedAccessException)
            {
                Debug.LogError("Missing sound " + path + " (" + error.Message + ")");
            }
            return new float[Rate / 5];
        }
    }
}
