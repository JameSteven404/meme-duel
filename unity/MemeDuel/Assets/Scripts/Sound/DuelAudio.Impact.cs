using System;

namespace MemeDuel
{
    public sealed partial class DuelAudio
    {
        // These layers belong to a single visual gesture. A replay seek must also
        // retire its scrape, counter and low tail. Menu and music voices are separate.
        public void DropAction()
        {
            ResultBreath=0;
            if(bus==null)return;
            foreach (var source in effects) StopVoice(source);
            StopVoice(coin);
            StopVoice(links);StopVoice(arrival);StopVoice(body);StopVoice(meter);StopVoice(joke);
            StopVoice(companion);EndSealScore();
            duckRemaining=0;
        }

        // A seek discards the verdict too. An ordinary scene skip can leave it playing.
        internal void ResetReplaySound()
        {
            if (bus == null) return;
            DropAction();
            StopVoice(accent);
            accentDuck = 0;
            StopVoice(clock);
            EndProps();
        }

        internal sealed partial class Score
        {
            // Detuned plate resonances give fractures a material sound. The high
            // partials survive small phone speakers, the low body stays mono.
            void Plate(double at,double hz,float gain,float pan)
            {
                Glide(at,.127,hz*1.11,hz,gain,pan);
                Glide(at+.003,.17,hz*1.61,hz*1.53,gain*.46f,-pan);
                Glide(at+.008,.09,hz*2.29,hz*2.16,gain*.26f,pan);
            }
        }
    }
}
