using System;
using System.Collections;
using System.Collections.Generic;

namespace MemeDuel
{
    // A separate reel. Keep the original impact clips and their comparison markers intact.
    internal sealed partial class DuelClient
    {
        // Ready decks only. The step is immediately BEFORE the material payment, if any.
        static readonly (string home,string away,uint seed,int first,int step,int rev,string code,int slot,string paid,string data,int[] picks)[] showcaseShots={
            ("verified-ai-hoi","verified-phong-an",9209u,0,29,30,"AH-10",2,"","077237222e477d5f",
                new[]{0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,1,8,0,0,3,0,0,0,2,1,0,1,8,0}),
            ("verified-dau-do","verified-meo",9210u,0,66,67,"CK-08",1,"","796fba78138e5cc5",
                new[]{1,0,0,0,0,0,0,1,1,0,1,1,0,0,0,0,0,0,1,0,0,0,0,0,1,1,0,0,0,1,0,0,0,1,0,1,0,1,6,0,0,0,0,0,1,0,0,1,0,0,0,0,0,0,0,1,0,1,0,1,0,0,0,2,0,0,1}),
            ("ca-khia","verified-dau-do",16753u,1,29,31,"CK-09",0,"AH-07","f263ecb26f4431be",
                new[]{0,0,0,0,0,0,1,0,1,1,0,0,0,1,0,0,0,0,0,0,0,0,0,1,1,0,2,0,0,0,0}),
            ("verified-meo","verified-dau-do",9484u,0,57,58,"MM-09",0,"","796fba78138e5cc5",
                new[]{0,0,1,0,0,0,0,1,1,0,0,1,3,0,1,0,0,1,1,0,0,0,1,1,0,0,0,1,1,1,1,1,8,0,0,1,0,0,0,0,0,0,0,3,0,1,0,0,0,0,0,2,0,0,0,0,0,0}),
            ("naruto","verified-ai-hoi",9322u,1,63,65,"NR6",2,"Q16,AE-07","71b69f2b5904cd4f",
                new[]{4,0,0,1,0,0,0,0,0,2,0,0,0,0,0,0,0,0,2,0,0,0,0,0,0,0,1,0,2,0,0,0,0,0,0,0,2,0,2,1,1,0,1,0,0,0,0,0,0,0,0,4,0,1,0,0,2,0,0,1,0,0,3,2,0}),
            ("brainrot","verified-dau-do",9224u,0,41,42,"BR-02",2,"","157ea2faa386805f",
                new[]{0,0,0,0,0,0,0,0,0,0,0,0,0,7,0,0,1,0,1,0,1,1,0,1,0,2,1,0,1,1,1,0,1,1,0,0,0,0,3,2,0,0}),
            ("brainrot","verified-meo",19113u,0,11,14,"BR-E4",0,"BR-09,BR-25,BR-04,BR-10","add2ba2ccdd39845",
                new[]{7,0,0,0,0,0,0,0,6,1,2,0,0,0}),
            ("pokemon","verified-meo",18781u,0,4,7,"PK5",1,"PK4,PK8","d5944438980ca789",
                new[]{1,0,0,0,0,0,0}),
            ("verified-meo","verified-ai-hoi",9400u,0,13,16,"MM-E4",1,"PT4,MM-07","5971f03933ff9a46",
                new[]{4,0,1,0,0,0,0,0,0,0,0,4,2,1,0,0}),
            ("sinh-vien","verified-meo",13906u,0,24,27,"CE1-SV-E1",1,"PT8,PT20","b57ec1d0588bbb64",
                new[]{1,1,3,0,0,0,1,0,0,0,0,1,1,0,2,0,0,5,0,0,1,0,0,1,0,0,0}),
            ("lat-keo","verified-ai-hoi",9893u,0,63,65,"LK-E5",5,"TL-01,LK-E1","9172449f0a84bb8e",
                new[]{0,0,0,0,0,0,0,0,0,3,0,3,0,4,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,1,0,1,0,1,1,0,0,1,5,0,0,1,1,1,0,0})
        };

        Moment ShowcaseShot(int index)
        {
            var shot=showcaseShots[index];
            var (way,big,title)=callings[index];
            string tag="showcase "+index+" "+shot.code;
            int home=db.PlayIndex(shot.home),away=db.PlayIndex(shot.away);
            Verify(home>=0&&away>=0,tag+" decks");
            // Replay the recorded legal choices. A later bot may prefer
            // another opening and must not change a reference shot.
            var tape=new Tape{
                version=Tape.Current,data=shot.data,first=shot.first,seed=shot.seed,
                decks=new[]{db.PlayDeck(home),db.PlayDeck(away)},picks=shot.picks
            };
            Verify(tape.Length==shot.rev,tag+" tape");
            var p=Engine.Review(tape,tape.Length-1,1);
            Verify(p.state.rev==shot.rev&&!p.state.Over,tag+" arrival");
            int id=db.Id(shot.code);
            var fresh=p.view.events[p.told..];
            var arrived=Array.FindAll(fresh,e=>e.kind=="summoned");
            Verify(arrived.Length==1&&arrived[0].why==way&&arrived[0].Where==Zone.Unit&&arrived[0].id==id&&
                arrived[0].side==0&&arrived[0].slot==shot.slot,tag+" destination");
            Verify(way is not ("normal" or "special" or "tribute")||(db.cards[id].level>=7)==big,tag+" weight");
            if(way=="flip")Verify(Array.Exists(fresh,e=>e.kind=="flipped"&&e.id==id&&e.side==0&&e.slot==shot.slot),tag+" flip");

            void Check(int card)
            {
                if(card<0)return; // Empty space or a concealed face.
                Verify(!db.cards[card].original.held&&!prints.Customized(card)&&!prints.Pending(card)&&prints.Matched(card),
                    tag+" print "+db.cards[card].original.code);
            }
            var re=Engine.Review(tape,shot.step);
            Verify(re.state.rev==shot.step,tag+" start");
            var paid=new List<string>();
            var used=new List<string>();
            int landed=0;
            for(;;){
                foreach(int card in re.state.sides[0].hand)Check(card);
                foreach(var side in re.state.sides){
                    Check(side.ground);
                    foreach(var u in side.units)if(!u.hidden){
                        Check(u.id);
                        foreach(int card in u.overlay)Check(card);
                    }
                    foreach(var s in side.supports)if(!s.hidden)Check(s.id);
                    foreach(int card in side.grave)Check(card);
                    foreach(int card in side.@out)Check(card);
                }
                if(re.state.rev==shot.rev)break;
                int before=re.state.rev;
                re=Engine.Review(tape,before,1);
                Verify(re.state.rev>before&&re.state.rev<=shot.rev,tag+" review");
                int batch=-1;
                foreach(var e in re.view.events[re.told..]){
                    Check(e.id);
                    if(e.kind=="summoned"){
                        Verify(++landed==1&&re.state.rev==shot.rev&&e.id==id&&e.why==way&&string.Join(",",paid)==shot.paid,
                            tag+" reveal and payment");
                    }
                    if(e.why is not ("material" or "tribute"))continue;
                    if(e.kind=="moved"){
                        Verify(e.id>=0&&landed==0,tag+" material");
                        if(e.batch!=batch){paid.Clear();batch=e.batch;}
                        paid.Add(db.cards[e.id].original.code);
                    }else if(e.kind=="used"){
                        Verify(e.id>=0&&landed==1,tag+" receipt");
                        used.Add(db.cards[e.id].original.code);
                    }
                }
            }
            var unit=re.state.sides[0].units[shot.slot];
            Verify(landed==1&&string.Join(",",used)==shot.paid&&unit.id==id&&!unit.hidden,tag+" settled");
            UnityEngine.Debug.Log("SHOWCASE "+index+" "+shot.code+" seed="+shot.seed+" step="+shot.step+" rev="+shot.rev+" paid="+shot.paid);
            return new Moment{key="showcase-"+index,label=title,step=shot.step,tape=tape,codes=Array.Empty<string>(),shown=Array.Empty<string>()};
        }

        IEnumerator ShowcaseMovie()
        {
            Verify(showcaseShots.Length==callings.Length,"showcase chapter count");
            profile.neon=true;profile.skin=0;profile.familiar=3;
            for(int i=0;i<showcaseShots.Length;i++){
                var clip=ShowcaseShot(i);
                yield return RecordProbe(clip,clip.label+" · "+db.Name(db.Id(showcaseShots[i].code)),callings[i].big?16:27);
            }
        }
    }
}
