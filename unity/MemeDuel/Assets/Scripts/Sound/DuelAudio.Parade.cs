using System;
using UnityEngine;

namespace MemeDuel
{
    public sealed partial class DuelAudio
    {
        AudioSource parade,cadence,companion;
        AudioSource[] timed;
        bool performing,paused;
        float speed=1;
        public bool Performing=>performing;
        public bool Paused=>paused;
        public float ReplaySpeed=>speed;

        void TimelineSources()
        {
            parade=Source();cadence=Source();companion=Source();
            var dedicated = new[]{links,arrival,body,meter,joke,companion,parade,cadence,coin,accent};
            timed = new AudioSource[dedicated.Length + effects.Length + props.Length];
            dedicated.CopyTo(timed, 0);
            effects.CopyTo(timed, dedicated.Length);
            props.CopyTo(timed, dedicated.Length + effects.Length);
        }

        public void BeginSealScore()
        {
            performing=true;
            Cue("parade");    // Paper, locks, air and the spin.
            Cue("cadence");   // Music has its own slider.
        }
        public void EndSealScore()
        {
            if(!performing)return;
            performing=false;
            if(bus==null)return;
            StopVoice(parade);StopVoice(cadence);
        }
        // Leave the score running through the short pause before a finishing
        // verdict. The music slider and the result voice keep their own gains.
        internal float ResultBreath { get; set; }
        float Underscore()
        {
            if (!paused && performing) return .045f;
            if (!paused && ResultBreath > 0) return Mathf.Lerp(DuckGain,.075f,ResultBreath);
            bool foreground = !paused && (duckRemaining > 0f || accentDuck > 0f);
            return foreground || previewDuck > 0f ? DuckGain : 1f;
        }

        // Follow the same speed and pause as the cards. A menu tap and the
        // ordinary looping music remain independent from the battle clock.
        public void SetPlayback(bool freeze,float ratio,float time)
        {
            if(bus==null)return;
            ratio=float.IsNaN(ratio)?1f:Mathf.Clamp(ratio,.75f,2);
            if(capture!=null){paused=freeze;speed=ratio;return;}
            if(paused!=freeze||speed!=ratio){
                foreach(var s in timed){
                    if(speed!=ratio)s.pitch=ratio;
                    if(paused!=freeze){
                        if(freeze)s.Pause();else s.UnPause();
                    }
                }
                paused=freeze;speed=ratio;
            }
            if(!paused&&performing&&time>.20f){
                // Only correct a real stall. Repeated seeks produce crackles on
                // small buffers, so allow a few frames of device latency.
                Align(parade,time);
                Align(cadence,time);
            }
        }
        static void Align(AudioSource source,float time)
        {
            if(source.isPlaying&&time<source.clip.length-.15f&&Mathf.Abs(source.time-time)>.135f)
                source.timeSamples=Mathf.RoundToInt(time*Rate);
        }

        internal sealed partial class Score
        {
            // The noises of the club scene, on the beat of its track (Finish.cs): five cards drop into their
            // lamps, all of them go into the dark, the drop, two halves of a name, the side stages, four signs.
            // The last half second before the turn stays empty for the separate finishHit.
            void Unlock()
            {
                const double drop=2.4,beat=.4666667;
                int[] lockHz={392,466,524,587,698};
                for(int i=0;i<5;i++){
                    double at=.533333+beat*.5*i;
                    float pan=(i-2)*.32f;
                    Brush(at-.17,.16,.42f,.82f,pan,true);
                    Brush(at,.05,.86f,.87f,pan);
                    Glide(at,.15,231,64,.46f,pan*.4f);
                    Plate(at+.003,lockHz[i],.20f,pan);
                }
                Brush(1.70,.62,.66f,.62f,-.37f,true);
                Glide(1.72,.60,92,880,.19f,0,true);
                Clap(drop,.72f);
                Glide(drop,.62,150,38,.62f);
                Brush(drop+.01,.9,.42f,.56f);
                for(int i=0;i<2;i++){
                    double at=drop+beat*(1+i);
                    float pan=i==0?-.6f:.6f;
                    Brush(at-.07,.07,.46f,.8f,pan,true);
                    Glide(at,.14,300,88,.30f,pan);
                }
                Brush(drop+beat*3.5,.24,.44f,.7f,-.7f,true);
                Brush(drop+beat*3.5,.24,.44f,.7f,.7f,true);
                for(int i=1;i<5;i++)Glide(drop+beat*(4+i),.09,520+90*i,900+90*i,.12f,i<3?-.5f:.5f,true);
                Brush(drop+beat*10.85,.34,.40f,.7f,0,true);
                Brush(8.24,.9,.30f,.72f,-.42f);
                Brush(8.27,1.0,.27f,.52f,.41f);
            }
            // Tiny material details after the main hit land between the boom
            // and the falling counter. The four sounds come from the rigs.
            void Companion(int model)
            {
                switch(model){
                    case 0: // headphones
                        Glide(.039,.071,741,1051,.196f,-.23f,true);
                        Glide(.107,.158,1051,388,.214f,.16f);
                        Brush(.114,.172,.187f,.62f);
                        break;
                    case 1: // pixel display
                        for(int i=0;i<4;i++){
                            int hz=1440-i*207;
                            Glide(.048+i*.037,.034,hz,hz,.161f,(i%2==0?.3f:-.3f));
                        }
                        break;
                    case 2: // cup
                        Plate(.114,1041,.145f,.19f);
                        Plate(.241,804,.115f,-.20f);
                        Brush(.18,.11,.21f,.75f);
                        break;
                    case 3: // two flaps
                        for(int i=0;i<2;i++){
                            double t=.072+i*.096;
                            Brush(t,.079,.48f,.58f,i==0?-.45f:.45f);
                            Glide(t,.097,573,356,.183f);
                            Glide(t+.008,.089,1137,716,.112f);
                        }
                        break;
                    default:
                        MateImpact(model);
                        break;
                }
            }
        }
    }
}
