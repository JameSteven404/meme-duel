using UnityEngine;
using RoomEvent=MemeDuel.LanTransport.Event;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal static partial class Engine
    {
        // The core keeps no time. It is only told whose bank is empty.
        public static Packet Expire(int rev,int seat)=>Run("{\"op\":\"expire\",\"rev\":"+rev+",\"seat\":"+seat+"}");
    }
    internal sealed partial class DuelClient
    {
        // Each player has one bank of seconds for the whole duel, spent only while that player has to answer.
        // A new turn gives some back to both, never above the start. An empty bank loses the duel.
        const float FullClock=300,OwnTurnGain=60,RivalTurnGain=30,LowClock=60,LastSeconds=10;
        internal const string OutOfTime="Hết thời gian";
        int clockTurn;
        bool Timed=>Duelling&&match?.clock!=null&&(NetworkMatch||!Training&&!studying&&!profile.untimed);
        // Films, the deal, a save in progress and the pause menu, with every panel opened from it, cost nobody anything.
        // Behind a panel the machine does not move, so it does not pay.
        bool ClockRuns=>Timed&&!Board.Over&&!dealing&&!waitingForSeal&&!stage.Busy&&moveSave==null&&
            (overlay==Overlay.None||Board.actor==0&&returnTo!=Overlay.Pause&&
            overlay is not (Overlay.Pause or Overlay.Options or Overlay.Language or Overlay.Help or Overlay.ConfirmNew or Overlay.ConfirmQuit));
        void WindClock()
        {
            clockTurn=Board.turn;
            if(!isReview&&!NetworkMatch&&(match.clock==null||match.clock.Length!=2))match.clock=new[]{FullClock,FullClock};
        }
        // In a room the host keeps the time and alone decides who has lost on it. This only counts along
        // from the last packet, and tells the host when the player can see what is asked.
        int roomTicking=-1;
        float roomFrom;
        bool roomSeen;
        void SetRoomClock(RoomEvent e)
        {
            if(e.clock?.Length!=2){match.clock=null;return;}
            match.clock=new[]{e.clock[roomSeat]*.001f,e.clock[1-roomSeat]*.001f};
            roomTicking=e.ticking<0?-1:e.ticking==roomSeat?0:1;
            roomFrom=e.arrived+e.grace*.001f;roomSeen=roomTicking!=0;
        }
        float ClockLeft(int seat)
        {
            float left=match.clock[seat];
            if(NetworkMatch&&roomTicking==seat&&!Board.Over&&!recovering)left-=Mathf.Max(0,Time.realtimeSinceStartup-roomFrom);
            return Mathf.Max(0,left);
        }
        // The host is out of reach, so nobody counts until its next packet.
        void HoldRoomClock()
        {
            if(match?.clock==null)return;
            match.clock=new[]{ClockLeft(0),ClockLeft(1)};
            roomTicking=-1;roomSeen=true;
        }
        // Before the move that starts a turn is saved, so that quitting right after it loses nothing.
        void CreditTurn()
        {
            if(!Timed||NetworkMatch||clockTurn==Board.turn)return;
            clockTurn=Board.turn;
            for(int k=0;k<2;k++)match.clock[k]=Mathf.Min(FullClock,match.clock[k]+(k==Board.active?OwnTurnGain:RivalTurnGain));
        }
        void WarnLast(float before,float left)
        {
            if(left<LastSeconds&&Mathf.CeilToInt(left)<Mathf.CeilToInt(before))audioBus.Cue("clock");
        }
        void TickClock(float dt)
        {
            if(!Timed||Board.Over)return;
            if(NetworkMatch){
                if(!roomSeen&&lan!=null&&!dealing&&!waitingForSeal&&!stage.Busy&&frames.Count==0){
                    roomSeen=lan.Seen(roomRound,roomSerial);
                    if(roomSeen)roomFrom=Mathf.Min(roomFrom,Time.realtimeSinceStartup);
                }
                if(roomTicking==0&&roomSeen){float now=ClockLeft(0);WarnLast(now+dt,now);}
                return;
            }
            int seat=Board.actor;
            if(!ClockRuns||(uint)seat>1)return;
            float before=match.clock[seat],left=match.clock[seat]=Mathf.Max(0,before-dt);
            if(seat==0)WarnLast(before,left);
            if(left>0)return;
            if(overlay!=Overlay.None)ClosePopup();
            Observe(Engine.Expire(Board.rev,seat));
        }
        Rect ClockArea(int seat)
        {
            var frame=LifeFrame(seat);
            return seat==0?R(frame.x+56,frame.y-42,96,36):R(frame.xMax-96,frame.yMax+6,96,36);
        }
        void DrawClock(int seat)
        {
            if(!Timed)return;
            float left=ClockLeft(seat);
            bool runs=Board.actor==seat&&!Board.Over;
            var tone=left<=LastSeconds?Rose:left<=LowClock?Sun:runs?Ivory:Pale;
            var r=ClockArea(seat);
            Border(r,Night,runs?tone:Thin,8,runs?2:1);
            // The hand goes round once in the whole bank.
            var c=new Vector2(r.x+19,r.center.y);
            Border(R(c.x-10,c.y-10,20,20),Night,tone,10,2);
            float turn=2*Mathf.PI*(1-left/FullClock);
            Line(c.x,c.y,c.x+7*Mathf.Sin(turn),c.y-7*Mathf.Cos(turn),tone,2);
            int whole=Mathf.CeilToInt(left);
            Text(R(r.x+34,r.y,r.width-42,r.height),whole/60+":"+(whole%60).ToString("00"),22,tone,Face.Number,TextAnchor.MiddleRight,false,15,true);
        }
    }
}
