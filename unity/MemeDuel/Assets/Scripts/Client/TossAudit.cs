using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        IEnumerator TossTest()
        {
            profile.custom=null;profile.reduced=profile.shortEffects=false;profile.difficulty=1;replies=Replies.Never;
            // An even seed throws the cat's face, an odd one its tail.
            seedForTest=8100;Change(Place.Setup);yield return Drawn;
            Verify(!controls.Exists(c=>c.label=="Đối thủ"),"nobody picks the first turn in the lobby");Snap("lobby");
            float row=controls.Find(c=>c.label=="Tập sự").rect.y;
            Verify(controls.FindAll(c=>(c.label=="Chiến thuật"||c.label=="Cao thủ")&&c.rect.y==row).Count==2,"the three machines stand in one row");
            yield return Press("VÀO TRẬN");yield return Drawn;
            Verify(page==Place.Toss&&match==null&&toss.side<0,"the coin comes before the cards");
            yield return new WaitForSecondsRealtime(.4f);Snap("sides");
            Back();yield return Drawn;
            Verify(page==Place.Setup&&toss==null&&match==null,"back to the lobby without a match");
            yield return Press("VÀO TRẬN");yield return Drawn;
            var clinks=new System.Collections.Generic.List<float>();
            int taps=0,throws=0;
            audioBus.Heard=cue=>{
                if(cue=="coinland")clinks.Add(toss.age);
                if(cue=="tap")taps++;
                if(cue=="coin")throws++;
            };
            yield return Press(CoinSides[0]);
            Verify(taps==0&&throws==1,"the offline coin is its own confirmation");
            Verify(toss.side==0&&toss.chooser==0&&!CoinLanded,"this player's side lands up");
            yield return Press("Cài đặt");
            float held=toss.age;
            yield return Frames(9);
            Verify(overlay==Overlay.Options&&audioBus.Paused&&held==toss.age&&clinks.Count==0,
                "the airborne coin and its sound wait under settings");
            yield return Press("Đã xong");
            Verify(!audioBus.Paused&&!CoinLanded,"toss resumed");
            foreach(float at in new[]{.25f,.75f,1.25f,1.9f}){
                while(toss.age<at)yield return Drawn;
                Verify(!controls.Exists(c=>c.label=="ĐI TRƯỚC"),"no choice while the coin is in the air");
                Snap("flight-"+at.ToString("0.00",System.Globalization.CultureInfo.InvariantCulture));
            }
            while(!CoinLanded)yield return Drawn;
            yield return new WaitForSecondsRealtime(2);
            // The coin meets the table .86 of the way, and the clink is .06 s into its file.
            Verify(clinks.Count==1&&clinks[0]>=1.74f&&clinks[0]<1.84f,"one clink as the coin lands "+string.Join(" ",clinks));audioBus.Heard=null;
            Verify(page==Place.Toss&&toss.first<0,"the coin waits for this player");yield return Drawn;Snap("choice");yield return Drawn;
            yield return Press("ĐI SAU");yield return Drawn;
            Verify(toss.first==1,"going second");Snap("order");
            yield return TossEnds(1);
            Verify(match.clock[0]==FullClock&&match.clock[1]==FullClock&&match.tape.first==1,"the clocks start with the cards "+match.clock[0]+" / "+match.clock[1]+" first "+match.tape.first+" dealing "+dealing);
            // A rematch throws again. This time the machine wins and goes second.
            for(int k=0;k<900&&!canPlay&&!Board.Over;k++){stage.CancelScene();if(dealing)EndDeal();wait=0;yield return Drawn;}
            match.clock[0]=.05f;
            for(int k=0;k<900&&!showResult;k++){stage.CancelScene();yield return Drawn;}
            Verify(showResult,"the first match ends");
            seedForTest=8101;yield return Drawn;
            yield return Press("ĐẤU LẠI");yield return Drawn;
            Verify(page==Place.Toss&&toss.side<0,"a rematch throws the coin again");
            yield return Press(CoinSides[0]);yield return Drawn;
            yield return Press("Bỏ qua   [Space]");yield return Drawn;
            Verify(CoinLanded&&toss.chooser==1&&!controls.Exists(c=>c.label=="ĐI TRƯỚC"),"the machine chooses");Snap("rival-choice");
            while(toss!=null&&toss.first<0)yield return Drawn;
            Verify(toss!=null&&toss.first==0,"the machine goes second");yield return Drawn;Snap("rival-order");
            yield return TossEnds(0);
            // Story chapters keep the order they were written with.
            Home();StartGame(0,true);yield return Drawn;
            Verify(page!=Place.Toss,"a chapter has no toss");
            Home();
            // With less motion the coin does not fly.
            profile.reduced=true;OpenToss(()=>StartGame(-1,true));yield return Drawn;
            yield return Press(CoinSides[1]);yield return Drawn;
            Verify(CoinLanded,"no flight with reduced motion");Snap("reduced");
            Home();OpenToss(()=>StartGame(-1,true));yield return Drawn;
            yield return Press(CoinSides[1]);
            yield return Press("ĐI TRƯỚC");
            Verify(toss.chooser==0&&toss.first<0,"the second press of a double click chooses nothing");
            while(!OrderOpen)yield return Drawn;
            yield return Press("ĐI TRƯỚC");
            Verify(toss.first==0,"the order is chosen a moment later");
            Home();OpenToss(()=>StartGame(-1,true));yield return Drawn;
            yield return Press(CoinSides[1]);yield return Drawn;
            profile.reduced=false;
            clinks.Clear();
            audioBus.Heard=cue=>{if(cue=="coinland")clinks.Add(toss.age);};
            yield return Frames(3);
            Verify(CoinLanded&&clinks.Count==0,"re-enabling motion never replays a landed coin");
            Home();
            OpenToss(()=>StartGame(-1,true));yield return Drawn;
            yield return Press(CoinSides[1]);
            Verify(!CoinLanded,"coin in motion");
            profile.reduced=true;
            yield return Drawn;
            profile.reduced=false;
            yield return Frames(3);
            Verify(CoinLanded&&clinks.Count==1,"switching during flight lands it exactly once");
            audioBus.Heard=null;
            CheckOrderEcho();
            Home();
        }
        void CheckOrderEcho()
        {
            var previous=toss;
            var heard=audioBus.Heard;
            int taps=0;
            var state=new LanTransport.Event {kind="state",first=roomSeat};
            try{
                audioBus.Heard=cue=>{if(cue=="tap")taps++;};
                toss=new Toss{round=1,side=0,age=CoinFlight,chooser=0,sent=true};
                Verify(TossHolds(state)&&toss.first==0&&taps==0,"no second tap on the host's echo");
                toss=new Toss{round=1,side=0,age=CoinFlight,chooser=1};
                Verify(TossHolds(state)&&TossHolds(state)&&toss.first==0&&taps==1,"one tap for the rival's choice");
                toss=new Toss{round=1,side=0,age=CoinFlight,chooser=0};
                Verify(TossHolds(state)&&toss.first==0&&!toss.sent,"a timed-out order is shown without submitting it");
            }finally{toss=previous;audioBus.Heard=heard;}
        }
        IEnumerator TossEnds(int first)
        {
            for(int k=0;k<600&&page==Place.Toss;k++)yield return Drawn;
            Verify(page==Place.Arena&&match.first==first&&Board.turn==1&&Board.active==first,"the chosen player begins");
        }
    }
}
