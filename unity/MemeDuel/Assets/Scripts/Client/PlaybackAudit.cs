using System;
using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        IEnumerator HoldArrival()
        {
            const string code="AE-04";
            int id=db.Id(code);
            if(!prints.Plays(id)){
                Debug.LogWarning("AV • no approved local "+code+" motion for this test");
                yield break;
            }
            Mark("Triệu hồi · Dừng và phát tiếp cùng khung");
            // Locate a public arrival from a normal match. The release
            // player must not depend on the developer's private GIF roster.
            OpenProbe(Film(db.Name(id),(_,p)=>!p.state.Over&&
                Array.Exists(p.view.events,e=>e.kind=="summoned"&&e.id==id)&&
                Array.TrueForAll(Told(),e=>e.kind!="summoned"||e.id==id),"hoi-ae"));
            bool held=false,continued=false;
            int saved=-1;
            for(int n=0;n<480&&(playingReplay||stage.Busy);n++){
                yield return Drawn;
                if(!stage.ClipOnScreen||stage.Shot.id!=id||!stage.Busy)continue;
                int shown=prints.PicturedFrame(id);
                if(held){
                    if(shown!=saved)continued=true;
                    continue;
                }
                if(stage.Elapsed<.55f||shown<1)continue;
                ToggleReview();
                float at=stage.Elapsed;
                saved=shown;held=true;
                int hold=recording?38:35;
                for(int i=0;i<hold;i++){
                    yield return Drawn;
                    Verify(replayFrozen&&stage.ClipOnScreen&&stage.Elapsed==at&&audioBus.Paused&&prints.PicturedFrame(id)==saved,
                        "movement, clip and sound are held together at "+at);
                    if(!recording&&(i==1||i==hold-1))Snap("frozen-"+i);
                }
                ToggleReview();
            }
            Verify(held&&continued&&ReplayDone&&!audioBus.Paused,"the GIF continued before landing");
            Debug.Log("AV freeze • "+code+" • resumed from "+saved);
            yield return Frames(recording?23:3);
        }

        IEnumerator TimeDirect(bool finish,float speed)
        {
            string key=finish?"hit-final":"hit-heavy";
            int step=0,launch=-1,blow=-1,contact=-1;
            int count=0,voices=0;
            var observer=audioBus.Heard;
            audioBus.Heard=kind=>{
                if(kind=="attack"){launch=step;count++;}
                if(kind=="directHit"||kind=="finishHit"){blow=step;voices++;}
            };
            int begin=frame;
            OpenProbe(key);
            rate=speed;
            while(step<900&&(playingReplay||stage.Busy||step==0)){
                yield return Drawn;
                if(contact<0&&stage.DirectContact)contact=step;
                if(stage.Busy&&Board.rev>=endStep)Verify(!CanSeekAhead,"last animated step cannot wrap forward");
                step++;
            }
            audioBus.Heard=observer;
            string mark=key+" "+speed+"x • swish "+launch+" • impact "+blow+" • contact "+contact+" • start "+begin;
            Debug.Log("AV direct • "+mark);
            Verify(ReplayDone&&count==1&&voices==1&&launch>=0&&blow>=launch&&contact>=blow,"one attack and impact "+mark);
            float beat=speed/movieRate;
            Verify(Mathf.Abs((contact-launch)*beat-DuelStage.DirectLead)<beat+.002f&&
                   Mathf.Abs((contact-blow)*beat-DuelAudio.HitLead)<beat+.002f,"within one rendered frame "+mark);
            yield return Observe(key+"-"+Mathf.RoundToInt(speed*100),finish?55:14);
        }
    }

    internal sealed partial class Prints
    {
        // Follow the decoded frames, including a cutout and a card window
        // where both are available. The UI clock alone cannot prove a freeze.
        internal int PicturedFrame(int id)
        {
            int sum=-1;
            foreach(var c in clips)if(c.id==id&&c.shown>=0)sum+=1+c.shown;
            return sum;
        }
    }
}
