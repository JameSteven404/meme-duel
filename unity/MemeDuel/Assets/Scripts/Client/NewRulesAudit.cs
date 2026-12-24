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
        IEnumerator NewRulesTest()
        {
            Engine.NewRules=true;
            var seen=new Dictionary<string,int>();
            var pressed=new Dictionary<string,int>();
            int matches=0,answers=0,undone=0,runs=int.TryParse(Option("-rounds"),out int asked)?Mathf.Max(1,asked):1;
            profile.reduced=false;profile.shortEffects=true;profile.custom=null;profile.difficulty=1;
            for(int run=0;run<4*runs;run++){
                profile.home=run%db.decks.Length;profile.away=(run*5+3)%db.decks.Length;profile.first=run%2;
                seedForTest=(uint)(70211+run*7919);
                StartGame(-1,true);EndDeal();
                Verify(Fresh&&page==Place.Arena&&Board.sides[0].hand.Length>=5,"a match of the new core");
                // The old library calls these spells or traps. They fight as monsters now.
                foreach(string code in new[]{"AH-02","Q9","RL29","PT8"})Verify(Engine.Kind(db.Id(code))=="monster","a monster again: "+code);
                Verify(Array.TrueForAll(Board.sides[1].hand,x=>x==-1),"private hand");
                while(!Board.Over){
                    Verify(Board.rev<4000,"finite game");
                    wait=0;stage.CancelScene();
                    if(!human){
                        int before=Board.rev;
                        for(int k=0;k<600&&Board.rev==before;k++)yield return Drawn;
                        Verify(Board.rev>before,"the bot answers at rev "+before);
                        continue;
                    }
                    if(showResult)break;
                    for(int k=0;k<600&&(!canPlay||stage.Busy);k++){stage.CancelScene();yield return Drawn;}
                    yield return Drawn;yield return Drawn;
                    var ask=packet.view.ask;
                    PrepareAsk();
                    string shape=ask.kind+(FreeTurn?"":faces.Count>0?"-tray":HandPicks?"-hand":"-table")+(ask.picked>0?"-more":"");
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
                }
                matches++;
                for(int k=0;k<900&&!showResult;k++)yield return Drawn;
                yield return Drawn;Snap("result-"+run);
                Verify(Board.reason.Length>0||Board.winner==2,"a reason for the end");
                if(run==0){
                    yield return Press("ĐẤU LẠI");yield return Drawn;
                    Verify(Fresh&&!showResult&&Board.turn==1&&Board.winner!=0,"rematch by the new rules");
                    EndDeal();Pop(Overlay.Pause);yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
                    yield return Press("VỀ SẢNH");yield return Drawn;
                    Verify(page==Place.Home,"leave a match of the new rules");
                    continue;
                }
                Debug.Log("Audit • new rules match "+run+" "+Board.reason+" turn "+Board.turn+" rev "+Board.rev);
            }
            foreach(var p in seen)Debug.Log("Audit • shape "+p.Key+" × "+p.Value);
            foreach(var p in pressed)Debug.Log("Audit • pressed "+p.Key+" × "+p.Value);
            Debug.Log("Audit • "+matches+" matches, "+answers+" answers, "+undone+" taken back");
            foreach(string kind in new[]{"act","respond","target","slot"})
                Verify(new List<string>(seen.Keys).Exists(s=>s.StartsWith(kind)),"never asked: "+kind);
        }
        Pick[] lastPicks;
        // Two copies of one card in the workshop are the same answer.
        static bool SamePick(int got,Pick want,Pick[] list)=>(uint)got<list.Length&&list[got].act==want.act&&list[got].id==want.id&&list[got].zone==want.zone;
        int? LastAnswer(int rev)
        {
            var tape=JsonUtility.FromJson<Tape16>(Engine.Save());
            return rev<tape.moves.Length?tape.moves[rev]:(int?)null;
        }
        [Serializable] sealed class Tape16 { public int[] moves=null; }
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
                    yield return Press(db.Name(p.id));
                    yield return Drawn;
                }
                Verify(HasCommands,"commands open for "+p.act+" of "+db.Name(p.id));
                int at=methods.FindIndex(m=>Picks[m.choices[0]].act==p.act&&Picks[m.choices[0]].effect==p.effect);
                Verify(at>=0,"a command for "+p.act);
                if(at/CommandsPerPage*CommandsPerPage!=FirstCommand){SetMethod(at);yield return Drawn;}
                yield return new WaitForSecondsRealtime(.25f);yield return Drawn;
                if(photo)Snap("command-"+p.act);
                yield return Press(PickLabel(methods[at].choices[0]));
                yield break;
            }
            int face=faces.IndexOf(n);
            if(face>=0){
                for(int k=0;k<40&&face/7!=reply/7;k++){reply=face;yield return Drawn;}
                yield return new WaitForSecondsRealtime(.25f);yield return Drawn;
                yield return Press("pick/"+face);
                Verify(reply==face,"the pressed face is chosen");
                yield return Press(ByEffect?"Kích hoạt":"Chọn");
                yield break;
            }
            if(keys.Contains(n)&&p.act!="attack"){
                yield return new WaitForSecondsRealtime(.25f);yield return Drawn;
                yield return Press(word);yield break;
            }
            yield return PointAt(p);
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
