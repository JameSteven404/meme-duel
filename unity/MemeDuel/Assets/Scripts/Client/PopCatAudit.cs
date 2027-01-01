using System;
using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // The cat over the graveyard: shut at rest, open while a card falls, shut again, and never in the way of the rules.
        IEnumerator PopCatTest()
        {
            profile.neon=false;profile.skin=profile.stand=profile.ring=0;profile.reduced=profile.shortEffects=false;profile.shake=0;
            // A new table on a slow computer: the cat has no time to say hello, and is simply shut.
            UseField(false);UseField(true);stage.live=false;Apply();
            for(int n=0;n<300&&!(stage.FaceShown(0)&&stage.FaceShown(1));n++)yield return Drawn;
            Verify(stage.FaceShown(0)&&stage.FaceShown(1)&&stage.Gape(0)==0,"a new cat shows one face");
            stage.live=true;
            int fed=0;
            foreach(var (was,now,kept) in new[]{(new[]{1,2,3},new[]{1,3,9},2),(new[]{1,2},new[]{1,2,7,8},2),(new[]{4,4,5},new[]{4,5},2),(new int[0],new[]{6},0),(new[]{1,2},new int[0],0)})
                Verify(DuelStage.Kept(was,now)==kept,"a card that comes while another leaves is seen "+kept);
            // A card thrown away or given up without a scene of its own, which no replay of the archive has.
            var plain=Film("a card that goes to the graveyard without a scene",(before,p)=>!p.state.Over&&
                Array.Exists(new[]{0,1},s=>p.state.sides[s].grave.Length>before.state.sides[s].grave.Length)&&
                Told() is {Length:>0} told&&Array.TrueForAll(told,e=>e.kind is "moved" or "enter"&&!(e.from.OnTable&&!e.OnTable))&&
                Array.Exists(told,e=>e.kind=="moved"&&e.Where==Zone.Grave));
            var archived=reel.clips[0];reel.clips[0]=plain;
            foreach(int clip in new[]{12,6,3,0}){
                // The clock of a long session is coarser, and rounds the start of a fall down or up.
                if(clip!=12)stage.clock=600;
                PlayClip(clip);
                yield return Drawn;yield return Drawn;
                Verify(Stone&&stage.Swallows(0)&&stage.Swallows(1),"both graveyards are cats");
                var count=new[]{stage.Find(Zone.Grave,0).count,stage.Find(Zone.Grave,1).count};
                var open=new int[2];var wait=new int[2];
                float last=-1;
                for(int n=0;n<2400;n++){
                    yield return Drawn;
                    for(int seat=0;seat<2;seat++){
                        int now=stage.Find(Zone.Grave,seat).count;
                        bool more=now>count[seat];
                        if(more){fed+=now-count[seat];wait[seat]=1;}
                        count[seat]=now;
                        bool covered=stage.FullOverlay||stage.Spotlight;
                        Verify(!more||covered||stage.Handed(seat),"the waiting card is eaten first and at once "+clip+" "+seat+" "+n);
                        Verify(!more||stage.Swallowing(seat)>0,"the number waits for the mouth "+clip+" "+seat+" "+n);
                        Verify(stage.Falling(seat)<=1,"one card after the other "+clip+" "+seat+" "+n);
                        if(wait[seat]>0&&!covered){
                            if(stage.Gape(seat)>=1){Verify(stage.Swallowing(seat)>0,"a card falls into the open mouth "+clip+" "+seat);open[seat]++;wait[seat]=0;}
                            else Verify(++wait[seat]<20,"the mouth opens at once "+clip+" "+seat+
                                " frame="+n+" pile="+now+" bites="+stage.Swallowing(seat)+
                                " open="+stage.Gape(seat)+" rev="+Board.rev+" stage="+stage.Shot.kind);
                        }
                        if(stage.Swallowing(seat)>0&&!covered&&uiTime-last>.045f){last=uiTime;Snap("eat"+clip+"-"+n.ToString("0000"),true);}
                    }
                    if(!playingReplay&&!stage.Busy&&stage.Swallowing(0)+stage.Swallowing(1)==0)break;
                }
                for(int k=0;k<20;k++)yield return Drawn;
                Verify(wait[0]+wait[1]==0,"every card was eaten "+clip);
                Verify(stage.Gape(0)==0&&stage.Gape(1)==0,"shut again "+clip);
                Snap("shut"+clip);
                Debug.Log("Audit cat "+clip+" meals "+open[0]+" "+open[1]);
            }
            reel.clips[0]=archived;
            Verify(fed>=4,"cards for the cats "+fed);

            // Pointing at a cat shows the card on top, a click still opens the list.
            yield return Crowded();
            var pit=stage.Find(Zone.Grave,0);
            Verify(pit.occupied&&!pit.face.enabled&&stage.Gape(0)==0,"nothing to see at rest");
            string seen=null;
            G.Drawn=(source,rendered,area,style)=>{if(source==pit.count.ToString()&&stage.SlotBounds(pit).Overlaps(area))seen=source;};
            yield return Drawn;yield return Drawn;G.Drawn=null;
            Verify(seen!=null,"the number of cards shows while the mouth is shut");
            Snap("rest");
            yield return HitPoint(stage.Bounds(pit).center,"cat at once");
            Verify(overlay==Overlay.Pile&&pileZone==Zone.Grave&&pileSide==0,"a quick click opens the list too");
            overlay=Overlay.None;for(int k=0;k<24;k++)yield return Drawn;
            G.Probe=stage.Bounds(pit).center;for(int k=0;k<24;k++)yield return Drawn;
            Verify(stage.Gape(0)==1&&pit.face.enabled,"the top card looks out");
            Snap("peek");
            yield return HitPoint(stage.Bounds(pit).center,"cat");
            Verify(overlay==Overlay.Pile&&pileZone==Zone.Grave&&pileSide==0,"the list of the graveyard");
            overlay=Overlay.None;for(int k=0;k<24;k++)yield return Drawn;
            Verify(stage.Gape(0)==0&&!pit.face.enabled,"shut after the pointer has gone");

            // Another table under a paused match: both piles stay whole, also behind an open menu.
            var far=stage.Find(Zone.Grave,1);
            Verify(far.occupied,"the rival's pile for the change of table");
            foreach(int skin in new[]{1,0}){
                overlay=Overlay.Options;
                profile.skin=profile.ring=skin;Apply();
                for(int n=0;n<600&&(n<3||stage.Cutting);n++)yield return Drawn;
                Verify(!stage.Cutting,"the other table came "+skin);
                foreach(var s in new[]{pit,far})
                    Verify(skin==0?stage.FaceShown(s.side)&&!s.face.enabled:s.face.enabled&&s.shadow.enabled&&s.face.transform.localRotation==Quaternion.Euler(0,s.yaw,0),"the pile after a change of table "+skin+" "+s.side);
                overlay=Overlay.None;yield return Drawn;yield return Drawn;
                Snap("table"+skin);
            }

            // With reduced motion nothing falls and nothing waits.
            profile.reduced=true;Apply();PlayClip(12);
            for(int n=0;n<1200&&(playingReplay||stage.Busy);n++){
                yield return Drawn;
                Verify(stage.Swallowing(0)+stage.Swallowing(1)==0,"no falling card with reduced motion");
            }
            profile.reduced=false;Apply();
        }
    }
}
