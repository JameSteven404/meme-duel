using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        IEnumerator ClockTest()
        {
            profile.custom=null;opener=0;profile.difficulty=1;seedForTest=8101;replies=Replies.Never;
            StartGame(-1,true);
            Verify(Timed&&match.clock[0]==FullClock&&match.clock[1]==FullClock,"both banks are full");
            for(int k=0;k<20;k++)yield return Drawn;
            Verify(match.clock[0]==FullClock,"the deal is free");
            EndDeal();
            for(int k=0;k<900&&!canPlay;k++){stage.CancelScene();yield return Drawn;}
            Verify(canPlay,"the first choice");
            float at=match.clock[0];
            yield return new WaitForSecondsRealtime(1);
            Verify(at-match.clock[0] is >.6f and <1.6f&&match.clock[1]==FullClock,"only the one who answers pays "+(at-match.clock[0]));
            Snap("full");
            Pop(Overlay.Pause);yield return Drawn;at=match.clock[0];
            yield return new WaitForSecondsRealtime(.6f);
            Verify(match.clock[0]==at,"the pause menu stops the clock");
            foreach(var panel in new[]{Overlay.Log,Overlay.Options}){
                Pop(panel);if(panel==Overlay.Options)Pop(Overlay.Language);
                yield return Drawn;at=match.clock[0];
                yield return new WaitForSecondsRealtime(.4f);
                Verify(match.clock[0]==at,"a panel of the pause menu stops the clock "+panel);
                overlay=Overlay.Pause;returnTo=Overlay.None;
            }
            ClosePopup();yield return Drawn;
            // A new turn pays back, up to the start and no further.
            match.clock[0]=100;match.clock[1]=290;
            int turn=Board.turn;float mine=0;
            for(int k=0;k<4000&&Board.turn==turn&&!Board.Over;k++){
                stage.CancelScene();wait=0;mine=match.clock[0];
                if(canPlay){int end=Verb("end");Answer(end>=0?end:0);}
                yield return Drawn;
            }
            Verify(Board.turn==turn+1&&Mathf.Abs(match.clock[0]-mine-RivalTurnGain)<1&&match.clock[1]>=FullClock-1,"the rival's turn pays back "+mine+" → "+match.clock[0]+" / "+match.clock[1]);
            for(int k=0;k<60&&moveSave!=null;k++)yield return Drawn;
            Verify(Journal.Read<MatchFile>(ActiveFile).clock[0]>=mine+RivalTurnGain-1,"the time paid back is saved with the move");
            for(int k=0;k<4000&&!(canPlay&&ClockRuns)&&!Board.Over;k++){stage.CancelScene();wait=0;yield return Drawn;}
            Verify(canPlay&&ClockRuns,"the player has to answer again");
            clockTurn=Board.turn-1;profile.untimed=true;CreditTurn();
            profile.untimed=false;match.clock[0]=100;CreditTurn();
            Verify(match.clock[0]==100,"switching the limit on pays nothing for the turns before "+match.clock[0]);
            match.clock[0]=77;
            Verify(!needsSave&&ReadyToQuit()&&Journal.Read<MatchFile>(ActiveFile).clock[0]==77,"quitting saves the time already spent");
            passage=new Passage();
            Verify(!ClockRuns,"the clock stops while the cards close over the table");
            passage=null;
            Verify(ClockRuns,"and runs again");
            for(int k=0;k<4000&&Board.actor==0&&!Board.Over;k++){
                stage.CancelScene();wait=0;
                if(canPlay){int end=Verb("end");Answer(end>=0?end:0);}
                yield return Drawn;
            }
            // The machine makes no move behind a panel, so it pays nothing either.
            for(int k=0;k<900&&(Board.actor!=1||stage.Busy||moveSave!=null)&&!Board.Over;k++){stage.CancelScene();yield return Drawn;}
            Verify(Board.actor==1,"the machine has to move");
            Pop(Overlay.Log);yield return Drawn;at=match.clock[1]=200;
            yield return new WaitForSecondsRealtime(.6f);
            Verify(match.clock[1]==at,"the machine waits for free behind the log "+match.clock[1]);
            ClosePopup();yield return Drawn;
            // Quitting keeps what is left.
            for(int k=0;k<4000&&!canPlay&&!Board.Over;k++){stage.CancelScene();wait=0;yield return Drawn;}
            match.clock[0]=55;SaveGame();
            for(int k=0;k<60&&moveSave!=null;k++)yield return Drawn;
            Home();yield return Drawn;LoadGame("table");yield return Drawn;
            Verify(match.clock[0] is >50 and <=55,"the bank is saved with the match "+match.clock[0]);
            for(int k=0;k<900&&!canPlay;k++){stage.CancelScene();wait=0;yield return Drawn;}
            Snap("low");
            match.clock[0]=8;for(int k=0;k<6;k++)yield return Drawn;Snap("last");
            Inspect(Board.sides[0].hand.Length>0?Board.sides[0].hand[0]:0);seeSource=true;
            match.clock[0]=.05f;
            for(int k=0;k<300&&!Board.Over;k++)yield return Drawn;
            Verify(overlay==Overlay.None,"no page of a card covers the result");
            Verify(Board.Over&&Board.winner==1&&Board.reason=="Hết thời gian","an empty bank loses "+Board.reason);
            Verify(history.FindAll(l=>l.label==OutOfTime&&l.side==0).Count==1,"the log says who ran out of time");
            for(int k=0;k<900&&!showResult;k++){stage.CancelScene();yield return Drawn;}
            yield return Drawn;Snap("result");
            var ended=match;int before=Board.rev;
            resultEnter=true;yield return Drawn;yield return Drawn;
            Verify(!resultEnter&&(page==Place.Toss||page==Place.Arena&&Board.rev<before),"Enter plays again from the result");
            Home();LoadReplay(ended);yield return Drawn;
            Verify(!Timed,"a replay has no clock");
            var last=Engine.Review(match.tape,endStep).state;
            Verify(last.Over&&last.winner==1&&last.reason=="Hết thời gian","the replay ends the same way "+last.reason);
            ExitReview();Home();
        }
    }
}
