using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    // Every way to finish a match goes through the same steps: the side that lost comes apart,
    // the table stays still for a moment, one word, and only then the reason with its buttons.
    internal sealed partial class DuelClient
    {
        static readonly float[] endingMarks={.05f,.2f,.35f,.55f,.8f,1.1f,1.3f,1.5f,1.8f,2.1f,2.4f,2.65f,2.8f,3.3f,3.9f,4.1f,4.7f,5.5f,6f};
        int CardsOf(int side)=>stage.slots.FindAll(s=>s.side==side&&s.occupied&&s.face.enabled).Count;
        // Watches from the last move to the result.
        IEnumerator WatchEnding(string name,int winner)
        {
            string word=winner==0?"BẠN THẮNG!":winner==1?"THUA RỒI":"HÒA";
            var said=new HashSet<string>();
            var before=G.Drawn;
            G.Drawn=(source,rendered,area,style)=>{before?.Invoke(source,rendered,area,style);said.Add(source);};
            bool began=false,spoke=false,called=false;int shot=0;
            var first=new[]{-1f,-1f};var gone=new[]{-1f,-1f};
            var steps=new HashSet<int>();
            int[] cards=null;
            try{
                for(int k=0;k<1500&&!showResult;k++){
                    said.Clear();
                    yield return Drawn;
                    if(showResult)break;
                    Verify(!said.Contains("ĐẤU LẠI"),"no result before its time: "+name);
                    // Before the small banner comes, only the strips along the edges say it.
                    if(stage.LastCall>0&&stage.StrikeAge<-.64f){called=true;Verify(said.Contains("Đòn quyết định"),"the last blow is announced: "+name);}
                    if(!stage.Finale){Verify(!began,"nothing between the ending and the result: "+name);continue;}
                    float t=stage.OutroTime;
                    cards??=new[]{CardsOf(0),CardsOf(1)};
                    began=true;
                    if(shot<endingMarks.Length&&t>=endingMarks[shot])Snap("end-"+name+"-"+shot++);
                    float expected=stage.ResultWordAt;
                    if(t<expected-.08f)Verify(!said.Contains(word),"the table first, then the word: "+name);
                    if(t>expected+.18f&&t<expected+1.9f){spoke=true;Verify(said.Contains(word),"the word of the end: "+name);}
                    if(expected>3&&t>2.55f&&t<expected-.08f)
                        Verify(winner>=0&&stage.TableGone(1-winner)&&audioBus.ResultBreath>.99f,"quiet before the word: "+name);
                    for(int side=0;side<2;side++){
                        int left=stage.PiecesLeft(side);
                        if(winner==side){
                            Verify(CardsOf(side)>=cards[side]-1&&CardsOf(side)>0,"the winner keeps the table: "+name+" "+cards[side]+" → "+CardsOf(side));
                            Verify(left==stage.PiecesOf(side)&&!stage.TableGone(side),"the winner's half stands: "+name);
                            continue;
                        }
                        // One thing after the other: first the cards, then the ground under them, piece by piece.
                        if(CardsOf(side)>0||stage.Broken>0)Verify(left==stage.PiecesOf(side),"the table waits for the cards: "+name+" "+t);
                        if(expected>3)Verify(left==stage.PiecesOf(side)||stage.Points(side,0)==0,"the points are gone before the ground goes: "+name);
                        if(first[side]<0&&CardsOf(side)<cards[side])first[side]=t;
                        if(gone[side]<0&&CardsOf(side)==0)gone[side]=t;
                        if(t>1.35f)Verify(CardsOf(side)==0,"nothing of the losing side is left: "+name+" "+CardsOf(side));
                        if(winner>=0)steps.Add(left);
                        if(t>4.5f)Verify(left==0&&stage.TableGone(side),"the losing half is gone: "+name);
                    }
                }
                if(winner>=0)Verify(steps.Count>=12,"the table falls in parts: "+name+" "+steps.Count);
                Verify(called==(name is "win" or "lose"),"announced only by a last blow: "+name);
                for(int side=0;side<2;side++)if(winner!=side&&name is not ("win" or "lose"))
                    Verify(first[side]>=0&&gone[side]-first[side]>.2f,"the cards go one after another: "+name+" "+first[side]+" → "+gone[side]);
                Verify(began&&spoke&&showResult,"an ending before the result: "+name+" "+began+" "+spoke+" "+showResult);
                said.Clear();yield return Drawn;
                CheckResult(name,winner,word,said);
            }finally{G.Drawn=before;}
        }
        void CheckResult(string name,int winner,string word,HashSet<string> said)
        {
            Verify(Board.winner==winner&&said.Contains(word)&&said.Contains(Board.reason)&&said.Contains("ĐẤU LẠI"),"word, reason and buttons: "+name);
            foreach(string part in new[]{match.home,match.away,Board.sides[0].lp.ToString(),Board.sides[1].lp.ToString()})
                Verify(said.Contains(part),"both players on the result: "+name+" "+part);
            for(int side=0;side<2;side++)Verify(winner==side||stage.reduced||CardsOf(side)==0,"the cards do not come back: "+name);
            if(winner>=0)foreach(var s in stage.slots)if(s.side==winner&&s.zone==Zone.Unit&&s.index<5&&s.occupied)
                Verify(!controls.Exists(c=>c.rect.Overlaps(stage.SlotBounds(s))),"no button lies on a card that won: "+name+" "+s.index);
            Snap("end-"+name+"-result");
        }
        IEnumerator EndingTest()
        {
            profile.reduced=profile.shortEffects=false;profile.familiar=0;replies=Replies.Never;
            // Out of time, with a full table on both sides.
            yield return Crowded();
            CheckLastCall();
            Verify(Timed,"a clock to run out");
            match.clock[0]=.01f;
            yield return WatchEnding("time",1);
            // The crowd of the table does not matter to a new match.
            yield return Crowded();
            Verify(CardsOf(0)>0&&CardsOf(1)>0&&!stage.TableGone(0)&&!stage.TableGone(1),"a new match starts whole");
            // The match stops without a move, as when someone gives up in a room.
            Stopped(0,"Xin thua");
            yield return WatchEnding("surrender",0);
            // Giving up against the machine: asked first, a loss, kept, and playable again at once.
            yield return Crowded();
            int stoppedAt=Board.rev;
            Pop(Overlay.Pause);yield return Drawn;Snap("give-up-pause");
            yield return Press("Xin thua ván này");
            Verify(overlay==Overlay.Surrender&&!Board.Over,"giving up is asked first");Snap("give-up-ask");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.Pause&&!Board.Over,"changing your mind keeps the duel");
            yield return Press("Xin thua ván này");
            yield return Press("Xin thua");
            yield return WatchEnding("give-up",1);
            Verify(Board.rev==stoppedAt&&Board.reason=="Xin thua"&&history.FindAll(l=>l.label=="Xin thua ván này."&&l.side==0).Count==1,"the log says who gave up");
            FinishMoveSave();
            Verify(savedAtEnd&&recordedAtEnd&&match.tape.quit&&!match.tape.late&&!Ongoing("table"),"the loss is kept and not offered again");
            var gaveUp=Engine.Review(match.tape,match.tape.Length).state;
            Verify(gaveUp.Over&&gaveUp.winner==1&&gaveUp.reason=="Xin thua","its replay ends the same way");
            yield return Press("ĐẤU LẠI");
            Verify(page==Place.Toss||page==Place.Arena&&!Board.Over,"a new duel right after giving up");
            // Nobody wins: both halves go.
            yield return Crowded();
            Stopped(-1,"LP về 0");
            yield return WatchEnding("draw",-1);
            // The last blow, dealt and taken.
            yield return Before("a last blow",(before,p)=>before.state.actor==0&&p.state.winner==0&&p.state.reason=="LP về 0"&&
                Array.Exists(Told(),e=>e.kind=="lp"&&e.why=="by_battle"));
            Answer(cutPick);
            Verify(Array.TrueForAll(Board.sides[1].hand,id=>id<0),"the rival's hand stays hidden");
            yield return WatchEnding("win",0);
            yield return Beaten();
            yield return WatchEnding("lose",1);
            // A skip goes straight to the result, which then says the word itself.
            yield return Crowded();
            Stopped(1,"Hết bài để rút");
            while(stage.OutroTime<.4f)yield return Drawn;
            stage.CancelScene();yield return Drawn;yield return Drawn;
            Verify(showResult&&!stage.Announced(Board)&&stage.AtRest&&stage.TableGone(0),"a skipped ending leaves the table as a finished one does");
            // Short effects and reduced motion have none.
            foreach(bool less in new[]{false,true}){
                yield return Crowded();
                profile.reduced=less;profile.shortEffects=!less;Apply();yield return Drawn;
                match.clock[0]=.01f;
                for(int k=0;k<600&&!showResult;k++){Verify(!stage.Finale,"no ending wanted "+less);yield return Drawn;}
                Verify(showResult&&CardsOf(0)>0,"straight to the result "+less);
                profile.reduced=profile.shortEffects=false;Apply();
            }
            // Escape leaves a finished match like "Về sảnh", and asks first when it is not saved.
            stage.CancelScene();
            needsSave=true;saveIssue="Chưa lưu được ván.";Back();
            Verify(page==Place.Arena&&overlay==Overlay.Abandon,"Escape asks before an unsaved result is lost");
            ClosePopup();
            needsSave=winReceiptPending=false;saveIssue=null;Back();yield return Drawn;
            Verify(page==Place.Home&&overlay==Overlay.None,"Escape leaves a finished match for the lobby");
            // In a replay the table comes back, and a step back brings every card.
            OpenProbe("hit-final");
            bool seen=false;
            for(int k=0;k<1800&&!ReplayWon;k++){seen|=stage.Finale;yield return Drawn;}
            yield return Drawn;
            Verify(seen&&ReplayWon&&CardsOf(0)>0&&CardsOf(1)>0&&!stage.TableGone(0)&&!stage.TableGone(1)&&stage.AtRest,"a replay ends on its table");
            Snap("end-replay");
            Step(-1);yield return Drawn;
            Verify(!Board.Over&&CardsOf(0)>0,"a step back from the end");
            Home();
        }
        // The warning goes by what both players can see, and only when that takes the last points.
        void CheckLastCall()
        {
            var b=JsonUtility.FromJson<Packet>(JsonUtility.ToJson(packet)).state;
            b.sides[1].lp=1500;b.sides[0].units[2].atk=1500;
            ref var wall=ref b.sides[1].units[2];
            var blow=new Blow{from=new Spot{side=0,slot=2,id=0,zone="monster"},to=new Spot(),direct=true};
            Verify(CanEnd(b,blow),"a direct blow for all the points");
            b.sides[1].lp=1501;Verify(!CanEnd(b,blow),"one point is left");
            blow.to=new Spot{side=1,slot=2,id=0,zone="monster"};blow.direct=false;
            wall.atk=500;wall.hidden=wall.guard=false;
            b.sides[1].lp=1000;Verify(CanEnd(b,blow),"the difference is enough");
            b.sides[1].lp=1001;Verify(!CanEnd(b,blow),"the difference is one short");
            b.sides[1].lp=1000;wall.guard=true;Verify(!CanEnd(b,blow),"defence costs no points");
            wall.guard=false;wall.hidden=true;Verify(!CanEnd(b,blow),"a covered card stays a secret");
        }
        void Stopped(int winner,string reason)
        {
            packet=JsonUtility.FromJson<Packet>(JsonUtility.ToJson(packet));
            packet.view=null;
            packet.state.winner=winner;packet.state.reason=reason;packet.state.cues=Array.Empty<Cue>();
            stage.PlayEnding(Board);wait=0;
        }
        // The rival's last blow, taken from a recorded match and played as a live one.
        IEnumerator Beaten()
        {
            var tape=ProbeMoment("hit-final").tape;
            var before=JsonUtility.FromJson<Tape>(JsonUtility.ToJson(tape));
            before.picks=before.picks[..^1];
            episode=-1;
            match=new MatchFile{episode=-1,first=tape.first,mine=0,rival=1,level=1,home=tape.decks[0].name,away=tape.decks[1].name,tape=before};
            OpenMatch(Engine.Resume(before),false);
            yield return Drawn;
            var after=Engine.Review(tape,Board.rev,1);
            // The core has to know the move as well, or the result could not be saved.
            Engine.Resume(tape);
            eventsSeen=after.told;Observe(after);
        }
    }
}
