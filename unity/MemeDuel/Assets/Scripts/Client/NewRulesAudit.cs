using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Whole matches of the new core, answered with real presses on the table, the hand and the tray.
        // Every kind of question is photographed the first time it comes in each shape.
        // Two monsters that must be attacked: the one who defends says which of them it is.
        IEnumerator DefenderChoice()
        {
            var deck=db.decks[db.Preset("meo")].Copy();
            int at=0;
            foreach(string code in new[]{"BD5","GI24","CP12","JJ1","TN13","VT20"})for(int n=0;n<3;n++)deck.main[at++]=code;
            Tape tape=null;
            for(int game=0;game<60&&tape==null;game++){
                var p=Engine.Start(db,db.Preset("meo"),game%db.decks.Length,(uint)(9300+game),1,deck);
                for(int n=0;n<320&&!p.state.Over;n++){
                    if(p.state.actor==0&&p.state.active==1&&p.view.ask.kind=="victim"){tape=Engine.Recorded();break;}
                    p=NextOf(p);
                }
            }
            Verify(tape!=null,"a rival's attack on two monsters that must be attacked");
            yield return InPosition(tape);
            Verify(Asks&&Picks.Length>1&&Array.TrueForAll(Picks,p=>p.Card&&p.Where==Zone.Unit&&p.side==0),"the defender chooses among own monsters");
            Verify(Question().StartsWith(DuelLanguage.Display("Chọn quái của bạn chịu đòn")),"the defender is asked in the right words "+Question());
            for(int k=0;k<120&&!TraySettled;k++)yield return Drawn;
            Snap("defender");
            var chosen=Picks[Picks.Length-1];int rev=Board.rev;
            // An answer that cannot be taken back is pressed twice. The first press only marks it.
            yield return PointAt(Picks[0]);
            Verify(Board.rev==rev&&picked==0&&!isHint,"the first press only aims");
            Back();yield return Drawn;
            Verify(Board.rev==rev&&!hasChoice&&overlay==Overlay.None,"Escape takes the aim back");
            yield return PointAt(Picks[0]);yield return PointAt(chosen);
            Verify(Board.rev==rev&&picked==Picks.Length-1,"a press on another card moves the aim");
            Snap("aimed");
            yield return PointAt(chosen);
            var told=Engine.Review(Engine.Recorded(),rev,1);
            Verify(Board.rev>rev&&Array.Exists(told.view.events[told.told..],e=>e.kind=="attack"&&e.to.Card&&e.to.side==0&&e.to.slot==chosen.slot),"the blow goes to the chosen monster");
        }
        IEnumerator NewRulesTest()
        {
            var seen=new Dictionary<string,int>();
            var pressed=new Dictionary<string,int>();
            int matches=0,answers=0,undone=0,runs=int.TryParse(Option("-rounds"),out int asked)?Mathf.Max(1,asked):1;
            filmed.Clear();shownRev=null;int statusShots=0;
            profile.reduced=false;profile.shortEffects=false;profile.custom=null;profile.difficulty=1;
            for(int run=0;run<4*runs;run++){
                profile.home=run%db.decks.Length;profile.away=(run*5+3)%db.decks.Length;opener=run%2;
                seedForTest=(uint)(70211+run*7919);
                StartGame(-1,true);EndDeal();
                Verify(page==Place.Arena&&Board.sides[0].hand.Length>=5,"a match of the new core");
                Verify(replies==Replies.Auto,"a match starts on automatic replies");
                // Every question is answered here, in one match of four only those that are no reply.
                if(run==1){
                    yield return Drawn;yield return Drawn;
                    yield return Press("Đáp trả");Verify(replies==Replies.Always,"always asked");
                    yield return Press("Đáp trả");Verify(replies==Replies.Never,"never asked");
                    yield return Drawn;yield return Drawn;Snap("replies");
                    Verify(Asks||packet.view.ask.kind!="respond","the switch leaves the open question alone");
                    // Nobody has a monster yet, and something is still forbidden.
                    var bans=Board.sides[0].bans;
                    Board.sides[0].bans=new[]{new Mark{id=Board.sides[0].hand[0],text="Không được gọi đặc biệt"}};
                    RebuildStatus(0);Pop(Overlay.Status);
                    yield return Drawn;yield return Drawn;Snap("status-ban");
                    Verify(activeRules.Count==1,"a ban shows without a monster");
                    Board.sides[0].bans=bans;ClosePopup();yield return Drawn;
                }else replies=Replies.Always;
                // The old library calls these spells or traps. They fight as monsters now.
                foreach(string code in new[]{"AH-02","Q9","RL29","PT8"})Verify(Engine.Kind(db.Id(code))=="monster","a monster again: "+code);
                Verify(Array.TrueForAll(Board.sides[1].hand,x=>x==-1),"private hand");
                while(!Board.Over){
                    Verify(Board.rev<4000,"finite game");
                    yield return WatchScene();
                    wait=0;stage.CancelScene();
                    if(!human||SkippedReply>=0){
                        int before=Board.rev;
                        for(int k=0;k<600&&Board.rev==before;k++)yield return Drawn;
                        Verify(Board.rev>before,"the bot answers at rev "+before);
                        continue;
                    }
                    Verify(replies!=Replies.Never||Board==keepAsk||packet.view.ask.kind!="respond","no reply is asked for");
                    if(showResult)break;
                    for(int k=0;k<600&&(!canPlay||stage.Busy);k++){stage.CancelScene();yield return Drawn;}
                    yield return Drawn;yield return Drawn;
                    var ask=packet.view.ask;
                    PrepareAsk();
                    string shape=ask.kind+(FreeTurn?"":faces.Count>0?"-tray":HandPicks?"-hand":"-table")+(ask.picked>0?"-more":"");
                    if(statusShots<2&&FreeTurn){
                        int own=Array.FindIndex(Board.sides[0].units,u=>u.marks?.Length>statusShots&&u.marks[0].id>=0);
                        if(own>=0){
                            RebuildStatus(0,own);FocusStatus(own);Pop(Overlay.Status);
                            yield return Drawn;yield return Drawn;Snap("status-"+statusShots++);
                            Verify(activeRules.Count>=Board.sides[0].units[own].marks.Length,"the panel names what acts on a monster");
                            ClosePopup();yield return Drawn;
                        }
                    }
                    if(!seen.ContainsKey(shape)){
                        seen[shape]=0;
                        // The tray opens over a few frames.
                        yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
                        Snap("ask-"+shape);
                    }
                    seen[shape]++;
                    // Taking back a paid cost takes its line out of the log too.
                    if(undone<2&&history.Count>stepLog&&keys.Exists(k=>Picks[k].act=="back")){
                        int from=Board.rev,kept=stepLog;
                        yield return new WaitForSecondsRealtime(.25f);yield return Drawn;
                        yield return Press("Chọn lại");
                        Verify(Board.rev>from&&history.Count==kept,"the log forgets what was taken back");
                        undone++;continue;
                    }
                    int n=Engine.Hint();
                    Verify(n>=0&&n<Picks.Length,"advice at rev "+Board.rev);
                    var want=Picks[n];
                    int rev=Board.rev;
                    string way=ask.kind+"/"+want.act+(want.Card?"/"+want.zone:"");
                    // Every way to answer is pressed for real a few times. The rest only needs the answer.
                    int times=pressed.TryGetValue(way,out int t)?t:0;
                    if(times<3){
                        pressed[way]=times+1;
                        yield return PressPick(n,shape,times==0);
                        for(int k=0;k<30&&Board.rev==rev;k++)yield return Drawn;
                        Verify(Board.rev>rev,"the press answers: "+way+" at rev "+rev+" in match "+run);
                        Verify(LastAnswer(rev)is int got&&(got==n||SamePick(got,want,lastPicks)),"the press gives the answer it shows: "+way);
                    }else Answer(n);
                    answers++;
                    // Leave in the middle of a match and come back: the same table, the same question.
                    if(run==1&&answers%40==0&&!Board.Over){
                        while(moveSave!=null)yield return Drawn;
                        Verify(match.tape.Length==Board.rev,"every answer is kept");
                        string left=JsonUtility.ToJson(packet.view);var mode=replies;
                        Home();yield return Drawn;LoadGame("table");yield return Drawn;
                        Verify(page==Place.Arena&&JsonUtility.ToJson(packet.view)==left,"the match goes on where it was left");
                        replies=mode;
                    }
                }
                yield return WatchScene();
                matches++;
                for(int k=0;k<900&&!showResult;k++)yield return Drawn;
                yield return Drawn;Snap("result-"+run);
                Verify(Board.reason.Length>0||Board.winner==2,"a reason for the end");
                if(run==0){
                    yield return Press("ĐẤU LẠI");yield return Drawn;
                    Verify(!showResult&&Board.turn==1&&Board.winner!=0,"rematch by the new rules");
                    EndDeal();Pop(Overlay.Pause);yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
                    string opening=JsonUtility.ToJson(packet.view);
                    yield return Press("LƯU VÀ VỀ SẢNH");yield return Drawn;
                    Verify(page==Place.Home&&Ongoing("table"),"a match of the new rules waits at home");
                    LoadGame("table");yield return Drawn;
                    Verify(page==Place.Arena&&JsonUtility.ToJson(packet.view)==opening,"it goes on where it was left");
                    continue;
                }
                if(run==1)yield return ReplayTest();
                Debug.Log("Audit • new rules match "+run+" "+Board.reason+" turn "+Board.turn+" rev "+Board.rev);
            }
            foreach(var p in seen)Debug.Log("Audit • shape "+p.Key+" × "+p.Value);
            foreach(var p in pressed)Debug.Log("Audit • pressed "+p.Key+" × "+p.Value);
            Debug.Log("Audit • "+matches+" matches, "+answers+" answers, "+undone+" taken back");
            Debug.Log("Audit • filmed "+string.Join(", ",filmed));
            foreach(string kind in new[]{"attack","direct","summon","chain-2","chain-3","negated","fusion"})
                Verify(filmed.Contains(kind)||runs<6,"never filmed: "+kind);
            foreach(string kind in new[]{"act","respond","target","slot"})
                Verify(new List<string>(seen.Keys).Exists(s=>s.StartsWith(kind)),"never asked: "+kind);
            yield return DefenderChoice();
            yield return OwnMove();
            yield return Moments();
        }
        // A question without a card to answer says when it is asked.
        IEnumerator Moments()
        {
            foreach(bool closing in new[]{false,true}){
                yield return InPosition(Search(closing?"a question at the end of a phase":"a question at the start of a phase",(_,p)=>
                    !p.state.Over&&p.state.actor==0&&p.state.active==1&&p.state.chain.Length==0&&p.view.ask.kind=="respond"&&
                    !p.view.fight.from.Card&&!p.view.summon.Card&&p.view.ask.closing==closing&&(closing||PhaseBegins(p.view))&&
                    Array.Exists(p.view.actions,a=>a.act=="activate")),Replies.Always);
                for(int k=0;k<120&&!TraySettled;k++)yield return Drawn;
                yield return Frames(3);
                Verify(Question(out _)==DuelLanguage.Display(closing?"Đối thủ sắp hết pha. Bạn có kích hoạt gì không?":"Đầu pha. Bạn có kích hoạt gì không?"),
                    "the question names its moment");
                Snap(closing?"ask-phase-end":"ask-phase-start");
            }
        }
        // After an own move the table opens again anyway, so automatic replies do not stop there.
        IEnumerator OwnMove()
        {
            var tape=Search("a reply that can wait",(_,p)=>!p.state.Over&&p.state.actor==0&&p.view.ask.spare&&Array.Exists(p.view.actions,a=>a.act=="activate"));
            yield return InPosition(tape);
            for(int k=0;k<120&&Board.rev==tape.Length;k++)yield return Drawn;
            Verify(replies==Replies.Auto&&Board.rev>tape.Length,"no question after an own move");
        }
        // The finished match, walked from its first hand to its end and back.
        IEnumerator ReplayTest()
        {
            string end=JsonUtility.ToJson(Board.sides[0]);
            int turns=Board.turn,length=Board.rev;
            yield return Press("Xem lại ván này");yield return Drawn;
            Verify(isReview&&Board.rev==0&&endStep==length,"the replay starts at the first hand");
            playingReplay=false;
            var stops=new List<int>{0};int empty=0,retold=0;bool began=false;
            string Story()=>string.Join(" ",Array.ConvertAll(Board.resolution,l=>l.link.id+":"+l.outcome))+" | "+
                string.Join(" ",Array.ConvertAll(Board.cues,c=>c.kind+":"+c.id+":"+c.n+":"+c.paid.Length));
            while(Board.rev<endStep){
                waitingForSeal=false;stage.CancelScene();yield return Drawn;
                Step(1);stops.Add(Board.rev);began|=stepLog>0;
                // Going back and on again opens the table in the middle of a chain or a blow, and tells the same story.
                if(Board.resolution.Length>1||Array.Exists(Board.cues,c=>c.kind=="attack")){
                    int at=Board.rev;string story=Story();
                    stage.CancelScene();Step(-1);stage.CancelScene();Step(1);
                    Verify(Board.rev==at&&Story()==story,"the same scene after a step back at rev "+at+"\n"+story+"\n"+Story());
                    retold++;
                }
                if(Board.cues.Length==0&&Board.resolution.Length==0)empty++;
                if(stops.Count is 6 or 30){yield return Drawn;yield return Drawn;Snap("replay-"+stops.Count);}
            }
            stage.CancelScene();yield return Drawn;
            Verify(Board.Over&&Board.turn==turns&&JsonUtility.ToJson(Board.sides[0])==end,"the replay ends as the match did");
            Verify(stops.Count<length,"passing is not a step of its own");
            Verify(began,"the replay knows where a step began, to take it back from the log");
            Debug.Log("Audit • replay "+stops.Count+" stops of "+length+" answers, "+empty+" without a cue, "+retold+" told twice");
            for(int k=stops.Count-2;k>=Math.Max(0,stops.Count-12);k--){
                Step(-1);yield return Drawn;
                Verify(Board.rev==stops[k],"back to the stop before");
            }
            Step(1);Verify(Board.rev==stops[Math.Max(0,stops.Count-12)+1],"and on again");
            stage.CancelScene();ExitReview();yield return Drawn;
            RefreshRecordings();
            Verify(recorded.Exists(m=>m.tape.Length==length),"the shelf keeps the match");
        }
        readonly HashSet<string> filmed=new HashSet<string>();
        Board shownRev;
        // Each kind of scene plays to its end once, with a few frames kept. The rest is only checked.
        IEnumerator WatchScene()
        {
            if(shownRev==Board)yield break;
            shownRev=Board;
            // Each scene is watched by itself. The chain audit sees the panel wait for the next answer.
            stage.AnswerComes=false;
            var links=Board.resolution;
            foreach(var l in links){
                Verify(l.outcome is "applied" or "negated" or "lost","every link of a film has ended: "+l.outcome);
                Verify(l.cause==0||l.cause<=links.Length,"what stopped a link stands in the film");
            }
            Verify(links.Length==0||!Array.Exists(Board.cues,c=>c.kind=="attack"&&c.target>=7),"a blow lands on the table");
            var names=new List<string>();
            if(links.Length>1)names.Add("chain-"+links.Length);
            if(Array.Exists(links,l=>l.outcome=="negated"))names.Add("negated");
            // A chain and the blow behind it are two scenes. The first must not show anything of the second.
            if(links.Length>0&&Array.Exists(Board.cues,c=>c.kind=="attack")&&stage.Current(Board) is Board cut&&cut!=Board){
                names.Add("chain-attack");
                foreach(var c in Board.cues)if(c.kind=="attack"&&stage.Shot.kind!="attack")
                    Verify(cut.sides[c.side].units[c.slot].id==c.id&&(c.target<0||cut.sides[c.dest].units[c.target].id!=-2),"both fighters still stand while the chain is told");
            }
            bool turns=Array.Exists(Board.cues,c=>c.kind=="turn");
            foreach(var c in Board.cues){
                if(c.kind=="roll")Verify(c.text==(c.n>0?"Mặt ngửa":"Mặt sấp"),"the coin shows the side it is said to show");
                // A card that tells its own effect looks different for a monster, a spell and a trap, and for each seat.
                if(c.way=="alone")names.Add("alone-"+c.kind+"-"+c.side+(turns?"-turn":""));
                // And each kind of thing that an effect does is told in its own way.
                if(c.by>0)names.Add("by-"+c.kind);
                if(c.kind=="attack")names.Add(c.target<0?"direct":"attack");
                if(c.kind=="summon"||c.kind=="extra")names.Add(c.entry=="merge"?"fusion":c.entry=="ritual"?"ritual":c.entry=="fuse"?db.cards[c.id].style:c.paid.Length>0?"tribute":"summon");
                if(c.kind is "break" or "exile" or "return" or "spell" or "trap" or "effect" or "turn")names.Add(c.kind);
            }
            string key=names.Find(n=>!filmed.Contains(n));
            if(key==null)yield break;
            foreach(string n in names)filmed.Add(n);
            Verify(stage.Busy,"a scene for "+key);
            // A film of the next turn waits for the end of this one.
            if(links.Length>0&&stage.Current(Board)==Board)Verify(stage.ReplyCount==links.Length,"the stage shows every link of "+key);
            if(links.Length==0&&Board.chain.Length>0&&Board.chain[0].quiet)Verify(stage.ReplyCount==0,"no panel for one link that nobody is asked about");
            float all=stage.Duration;
            // The panel gives the words of a link as it joins, and again only for a result that the table does not tell.
            var open=stage.Before?.chain??Array.Empty<ChainLink>();
            bool paused=links.Length<2;
            var told=new HashSet<string>();
            var listener=G.Drawn;
            if(links.Length>0)G.Drawn=(source,text,area,style)=>{
                listener?.Invoke(source,text,area,style);
                if(style.CalcHeight(new GUIContent(text),area.width)<=area.height+1)told.Add(text);
            };
            for(int n=0,frame=0;stage.Busy&&frame<3000;frame++){
                Verify(!stage.EarlyStack,"no materials under a card that has not arrived");
                // Nothing an effect changes may change before the effect gets there.
                if(stage.BeforeResult)for(int side=0;side<2;side++)for(int k=0;k<Board.sides[side].units.Length;k++){
                    var now=Board.sides[side].units[k];
                    var seen=stage.Stats(stage.Find(Zone.Unit,side,k),now,out var before,out float age);
                    Verify(age<0&&(seen.id!=before.id||seen.atk==before.atk&&seen.def==before.def),"no number moves before the effect of "+key);
                    var s=stage.Find(Zone.Unit,side,k);var was=stage.Before.sides[side].units[k];
                    int row=side,at=k;
                    bool ruled=Array.Exists(Board.cues,c=>c.kind is "flip" or "turncard"&&c.by==0&&c.side==row&&c.slot==at);
                    Verify(ruled||stage.Responding&&links.Length==0||was.id<0||s.id!=was.id||s.guard==was.guard&&s.concealed==was.hidden&&seen.muted==was.muted,"no monster turns before the effect of "+key);
                }
                Verify(!stage.Announcing||stage.Shot.way!="alone","no band over a card that tells its effect "+key);
                if(!paused&&stage.Resolving){
                    // The menu stops a chain halfway, and it goes on from the same link.
                    int at=stage.LinkNow;float beat=stage.BeatProgress;paused=true;
                    Pop(Overlay.Pause);yield return new WaitForSecondsRealtime(.6f);
                    Verify(stage.Resolving&&stage.LinkNow==at&&stage.BeatProgress-beat<.12f,"the chain waits for the menu");
                    ClosePopup();
                }
                if(n<9&&frame%(links.Length>1?40:14)==5)Snap("film-"+key+"-"+n++);
                yield return Drawn;
            }
            G.Drawn=listener;
            Verify(!stage.Busy,"the scene of "+key+" ends");
            foreach(var l in links)Verify(l.link.Said.Length==0||told.Contains(l.link.Said)||Array.Exists(open,k=>k.n==l.link.n),"the film tells all the words of "+db.Name(l.link.id));
            Debug.Log("Audit • film "+key+" "+all.ToString("0.00")+" s • "+string.Join(" | ",Array.ConvertAll(Board.cues,c=>c.kind+" "+c.text))+" • "+
                string.Join(" ",Array.ConvertAll(links,l=>(l.link.id>=0?db.Name(l.link.id):"?")+"="+l.outcome+(l.cause>0?"<"+l.cause:""))));
        }
        Pick[] lastPicks;
        // Two copies of one card in the workshop are the same answer.
        static bool SamePick(int got,Pick want,Pick[] list)=>(uint)got<list.Length&&list[got].act==want.act&&list[got].id==want.id&&list[got].zone==want.zone;
        int? LastAnswer(int rev)
        {
            var given=Engine.Recorded().picks;
            return rev<given.Length?given[rev]:(int?)null;
        }
        IEnumerator PressPick(int n,string shape,bool photo)
        {
            lastPicks=Picks;
            var p=Picks[n];
            string word=PickLabel(n);
            if(FreeTurn){
                if(!p.Card){
                    yield return Press(word);yield return Drawn;
                    // Leaving with moves in hand is asked once more.
                    if(overlay==Overlay.EndTurn)yield return Press(word);
                    yield break;
                }
                yield return PointAt(p);
                if(overlay==Overlay.Pile){
                    yield return Drawn;
                    if(photo)Snap("pile-"+p.act);
                    if(filmingMatch)yield return Frames(20);
                    yield return Press(db.Name(p.id));
                    yield return Drawn;
                }
                Verify(HasCommands,"commands open for "+p.act+" of "+db.Name(p.id));
                int at=methods.FindIndex(m=>Picks[m].act==p.act&&Picks[m].effect==p.effect);
                Verify(at>=0,"a command for "+p.act);
                if(at/CommandsPerPage*CommandsPerPage!=FirstCommand){SetMethod(at);yield return Drawn;}
                if(filmingMatch)yield return Frames(8);else yield return new WaitForSecondsRealtime(.25f);
                yield return ReadCard(p.id);
                yield return Drawn;
                if(photo)Snap("command-"+p.act);
                yield return Press(PickLabel(methods[at]));
                yield break;
            }
            int face=faces.IndexOf(n);
            if(face>=0){
                if(face/AskPageSize!=reply/AskPageSize){BrowseReplies(face/AskPageSize);yield return Drawn;}
                if(filmingMatch)yield return Frames(8);else yield return new WaitForSecondsRealtime(.25f);
                yield return Drawn;
                int rev=Board.rev;
                if(MarkedReply!=n)yield return Press("pick/"+face);
                Verify(MarkedReply==n&&MarkOnPage&&Board.rev==rev,"mark the exact face without submitting it");
                yield return ReadCard(p.id);
                yield return Press(ByEffect?"Kích hoạt":"Chọn");
                yield break;
            }
            if(keys.Contains(n)&&p.act!="attack"){
                if(filmingMatch)yield return Frames(8);else yield return new WaitForSecondsRealtime(.25f);
                yield return Drawn;
                yield return Press(word);yield break;
            }
            if(p.OnTable&&DrawerOpen&&WideAsk&&!DrawerFolded&&!FieldStrip){
                yield return Press("drawer/fold");
                Verify(DrawerFolded&&lastPicks==Picks,"expose a field target beside a pile choice");
            }
            yield return PointAt(p);
            if(lastPicks==Picks&&picked==n&&!isHint){
                if(packet.view.ask.kind=="target"&&p.OnTable)
                    Verify(Painted(n)&&(!WideAsk||FieldStrip),"the exact field target appears before confirmation");
                yield return PointAt(p);
            }
        }
        IEnumerator PointAt(Pick p)
        {
            if(p.act=="attack"&&!p.Card){yield return HitPoint(stage.DefendedUI(1),"direct attack");yield break;}
            if(p.act=="slot"){
                var ask=packet.view.ask;
                var zone=ask.id>=0&&db.cards[ask.id].kind!="monster"?Zone.Back:Zone.Unit;
                yield return HitPoint(stage.SlotBounds(stage.Find(zone,0,p.n)).center,"slot "+p.n);yield break;
            }
            if(p.Where==Zone.Hand){yield return HitPoint(CardPoint(p.slot),"hand "+p.slot);yield break;}
            if(p.Where==Zone.Out){yield return HitPoint(stage.VoidBounds(p.side).center,"banished");yield break;}
            bool pile=p.Where==Zone.Grave||p.Where==Zone.Extra;
            yield return HitPoint(stage.SlotBounds(stage.Find(p.Where,p.side,pile||p.Where==Zone.Ground?0:p.slot)).center,p.zone+" "+p.slot);
        }
    }
}
