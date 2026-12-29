using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        Material hitInk;
        bool lifeHit,countHeard,quipChecked;
        // A card changes the others when it lands, not while it is still in the air.
        bool Lands=>!reduced&&simpleFly&&(Shot.kind is "summon" or "extra" or "set" or "setunit");
        float LandTime=>force>0?touchAt:touchAt*.963f;
        float ImpactTime=>dramatic?touchAt:Shot.kind=="attack"?StrikePoint:
            Lands&&!causes?LandTime:touchAt*(causes?lifeAt:.5f);
        float Remaining=>Mathf.Max(.04f,(lifeSteps.Count>0?touchAt*lifeSteps[0].at:bodyLength)-ImpactTime);
        // The points of the last blow run on while the cards of the loser break.
        bool Counted=>Finale&&(!strike.Last||CounterTime>=1);
        public float PointFeedback=>!Busy||Responding||Counted?0:Mathf.Clamp01((Elapsed-ImpactTime)/Remaining);
        public float CounterTime=>strike.Full?Mathf.InverseLerp(strike.CountAt,strike.CountEnd,StrikeAge):
            Mathf.InverseLerp(ImpactTime+Mathf.Min(.102f,.23f*Remaining),ImpactTime+CountLength,Elapsed);
        // From the first tick to the last digit.
        float CountLength=>strike.Full?strike.CountEnd-strike.CountAt:Mathf.Min(.802f,.903f*Remaining);
        public float EdgeIntensity(int seat)
        {
            if(!Busy||Responding||Finale||reduced)return 0;
            int loss=lifeFrom[seat]-lifeTo[seat];
            if(loss<=0)return 0;
            float t=Elapsed-ImpactTime;
            if(t<0)return 0;
            float rise=.6f+.4f*Mathf.Clamp01(loss/2800f);
            float time=Mathf.Min(strike.Full&&!strike.Last?.82f:.98f,Remaining);
            float tail=1-Ease(.14f*time,time,t);
            float pulse=Mathf.Exp(-t*10.4f);
            return Mathf.Clamp01((.6f+.56f*pulse)*rise*tail);
        }
        public int Points(int side,int final)
        {
            if(!Busy||reduced||Counted)return final;
            if(Responding)return lifeOld[side];
            float t=CounterTime;
            if(t<=0&&lifeOld[side]!=lifeFrom[side])
                return Mathf.RoundToInt(Mathf.Lerp(lifeOld[side],lifeFrom[side],Mathf.InverseLerp(.04f,resultAt*.8f,ActionTime)));
            // The last ones creep for a second and then fall faster and faster.
            float fall=(t-.54f)/.46f;
            float ease=!strike.Last?t*(1.76f-.76f*t):fall<0?.278f*t:.15f+.85f*fall*(.15f+.85f*fall);
            return Mathf.RoundToInt(Mathf.Lerp(lifeFrom[side],lifeTo[side],ease));
        }
        void PrepareCounters()
        {
            lifeHit=countHeard=quipChecked=launched=swung=collided=false;drive=blow=0;
        }
        void Counters()
        {
            while(lifeSteps.Count>0&&Elapsed>=touchAt*lifeSteps[0].at){
                for(int i=0;i<2;i++)lifeOld[i]=lifeFrom[i]=lifeTo[i];
                NextLife();
                lifeHit=countHeard=quipChecked=false;
            }
            if(Elapsed<ImpactTime)return;
            if(reduced&&Connected)DefendAt(StrikeAge);
            if(!lifeHit&&reduced&&Shot.kind=="attack"){
                // The 230 ms swish peak would arrive after the entire 220 ms
                // reduced scene. The approved hit starts immediately instead. Between
                // two cards it is the table version, which leaves room for the break.
                sound?.Cue("slam",Direct?0:StrikeSound.Card);
                if(previousView!=null&&System.Array.Exists(goalView.cues,e=>e.kind=="break"))
                    sound?.Cue("shatter");
            }
            // The click of the counter has a separate clock from the blow.
            // A full take starts its first sample on the first changing digit.
            if(!countHeard&&(!strike.Full||StrikeAge>=strike.CountAt)){
                countHeard=true;
                if(lifeTo[0]<lifeFrom[0]||lifeTo[1]<lifeFrom[1])sound?.Cue("damage",DuelAudio.TicksFor(CountLength));
                if(lifeTo[0]>lifeFrom[0]||lifeTo[1]>lifeFrom[1])sound?.Cue("heal");
            }
            if(!lifeHit){lifeHit=true;ReactToPoints();}
            if(quipChecked)return;
            bool lost=(lifeTo[0]<=0)!=(lifeTo[1]<=0);
            // The full hit needs its own attack. A short answer fits between
            // the companion's reaction and the first click of the counter.
            if(lost&&strike.Last&&StrikeAge<StrikeTiming.HornAt)return;
            quipChecked=true;
            if(lost)sound?.Cue("horn",strike.Last?StrikeSound.Final:0);
            else if(Shot.kind=="attack"&&lifeTo[Shot.side]<lifeFrom[Shot.side])sound?.Cue("trombone");
        }
        bool HitReady()
        {
            if(hitInk)return true;
            var effect=Resources.Load<Shader>("Studio/HitInk");
            if(!effect||!effect.isSupported)return false;
            hitInk=new Material(effect);
            return true;
        }
        void DrawLifeFeedback()
        {
            float near=EdgeIntensity(0),far=EdgeIntensity(1);
            bool striking=Striking&&Direct&&Connected;
            if(near+far<.002f&&!striking)return;
            if(!HitReady())return;
            var a=striking?ToUI(arena.TransformPoint(src)):default;
            var b=striking?ToUI(arena.TransformPoint(dst)):default;
            float p=ActionTime;
            float trail=Ease(.31f,.418f,p)*(1-Ease(ArrivalAt,.637f,p));
            hitInk.SetVector("_Start",new Vector4(a.x,a.y,drive,trail));
            hitInk.SetVector("_End",new Vector4(b.x,b.y,StrikeAge,striking?Power:0));
            // Ordinary battle loss stays close to the counter. The two
            // direct hits light a different part of the frame.
            float edge=striking?.56f:.18f;
            hitInk.SetVector("_Damage",new Vector4(near*edge,far*edge,striking?1:0,FinishingStrike?1:0));
            hitInk.SetVector("_Ink",hue);
            Composite(hitInk,1);
            DirectNumber();
        }
    }
}
