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
        public static Packet Resign(int rev)=>Run("{\"op\":\"resign\",\"rev\":"+rev+"}");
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
        bool ClockRuns=>Timed&&!Board.Over&&!dealing&&!LeavingTable&&!AnswersItself&&!waitingForSeal&&!stage.Busy&&moveSave==null&&
            (overlay==Overlay.None||Board.actor==0&&returnTo!=Overlay.Pause&&
            overlay is not (Overlay.Pause or Overlay.Options or Overlay.Language or Overlay.Help or Overlay.ConfirmNew or Overlay.ConfirmQuit));
        // The cards are closing over a match that a rematch has just ended.
        bool LeavingTable=>passage?.Landed==false;
        // The game gives this answer by itself, after a short pause that is not the player's.
        bool AnswersItself=>SkippedReply>=0||Planned>=0;
        // The time already spent on this answer counts too, or quitting would give it back.
        // Nothing is written when it has not moved: a second copy of one move would push the previous one out of the backup.
        bool ClockUnsaved=>Timed&&!NetworkMatch&&!Board.Over&&!Journal.ViewOnly&&match.clock[0]+match.clock[1]!=clockSaved;
        float clockSaved;
        void ClockCaptured(){if(match.clock?.Length==2)clockSaved=match.clock[0]+match.clock[1];}
        void WindClock()
        {
            clockTurn=Board.turn;roomWarningSerial=-1;
            if(!isReview&&!NetworkMatch&&(match.clock?.Length!=2||!System.Array.TrueForAll(match.clock,t=>t>0&&t<=FullClock)))match.clock=new[]{FullClock,FullClock};
            ClockCaptured();
        }
        // In a room the host keeps the time and alone decides who has lost on it. This only counts along
        // from the last packet, and tells the host when the player can see what is asked.
        int roomTicking=-1;
        float roomFrom,roomWarningFrom;
        int roomWarningSerial;
        bool roomSeen;
        // Multiplying by .001f can turn 7000 ms into 7.0000005, shown as 8.
        static float RoomSeconds(int ms)=>ms/1000f;
        void SetRoomClock(RoomEvent e)
        {
            if(e.clock?.Length!=2){match.clock=null;return;}
            match.clock=new[]{RoomSeconds(e.clock[roomSeat]),RoomSeconds(e.clock[1-roomSeat])};
            roomTicking=e.ticking<0?-1:e.ticking==roomSeat?0:1;
            roomFrom=e.arrived+RoomSeconds(e.grace);roomSeen=roomTicking!=0;
            // A sync of the same question must neither lose a beat nor repeat it.
            if(e.resumed||roomWarningSerial!=e.serial)roomWarningFrom=match.clock[0];
            roomWarningSerial=e.serial;
        }
        bool RoomClockReady=>!LinkDown&&frames.Count==0;
        float RoomElapsed(float from)
        {
            // A menu can hold back a new question. Stop the old clock at
            // the packet, never charging a disconnect to the queued board.
            if(LinkDown||catchUpFrames>0)return 0;
            if(frames.Count==0)return Mathf.Max(0,Time.realtimeSinceStartup-from);
            var next=frames.Peek();
            return next.resumed?0:Mathf.Max(0,next.arrived-from);
        }
        float ClockLeft(int seat)
        {
            float left=match.clock[seat];
            if(NetworkMatch&&roomTicking==seat&&!Board.Over)left-=RoomElapsed(roomFrom);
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
            if(clockTurn==Board.turn)return;
            // Turns played without a limit are not paid back when it is switched on.
            clockTurn=Board.turn;
            if(!Timed||NetworkMatch)return;
            for(int k=0;k<2;k++)match.clock[k]=Mathf.Min(FullClock,match.clock[k]+(k==Board.active?OwnTurnGain:RivalTurnGain));
        }
        static bool ClockWarning(ref float before,float left)
        {
            // A sync can lift the displayed time slightly. Only sound a new low,
            // including a single zero while waiting for the host's verdict.
            if(left>=before)return false;
            bool due=left<LastSeconds&&Mathf.CeilToInt(left)<Mathf.CeilToInt(before);
            before=left;
            return due;
        }
        void TickClock(float dt)
        {
            if(!Timed||Board.Over)return;
            if(NetworkMatch){
                if(!RoomClockReady)return;
                if(!roomSeen&&!dealing&&!waitingForSeal&&!stage.Busy){
                    roomSeen=lan.Seen(roomRound,roomSerial);
                    if(roomSeen)roomFrom=Mathf.Min(roomFrom,Time.realtimeSinceStartup);
                }
                if(roomTicking==0&&roomSeen&&ClockWarning(ref roomWarningFrom,ClockLeft(0)))audioBus.Cue("clock");
                return;
            }
            int seat=Board.actor;
            if(!ClockRuns||(uint)seat>1)return;
            float before=match.clock[seat],left=match.clock[seat]=Mathf.Max(0,before-dt);
            if(seat==0&&ClockWarning(ref before,left))audioBus.Cue("clock");
            if(left>0)return;
            // A panel can have pages of its own, and each closes one at a time.
            for(int k=0;k<8&&overlay!=Overlay.None;k++)ClosePopup();
            Observe(Engine.Expire(Board.rev,seat));
        }
        Rect ClockArea(int seat)
        {
            var frame=LifeFrame(seat);
            return seat==0?R(frame.x+56,frame.y-42,96,36):R(frame.xMax-96,frame.yMax+6,96,36);
        }
        // A new turn has already paid its seconds while the old one is still being shown.
        readonly float[] clockShown=new float[2];
        void DrawClock(int seat)
        {
            if(!Timed)return;
            if(stage.Named(Board).turn==Board.turn)clockShown[seat]=ClockLeft(seat);
            float left=clockShown[seat];
            // Nobody pays for a scene, so the frame stays with the one who acted until it ends.
            int payer=stage.Busy&&stage.Before!=null?stage.Before.actor:Board.actor;
            bool runs=payer==seat&&!Board.Over&&(!NetworkMatch||RoomClockReady);
            var tone=left<=LastSeconds?Rose:left<=LowClock?Sun:runs?Ivory:Pale;
            var r=ClockArea(seat);
            Border(r,Night,runs?tone:Thin,8,runs?2:1);
            // The hand goes round once in the whole bank.
            var c=new Vector2(r.x+19,r.center.y);
            Border(R(c.x-10,c.y-10,20,20),Night,tone,10,2);
            float turn=2*Mathf.PI*(1-left/FullClock);
            Line(c.x,c.y,c.x+7*Mathf.Sin(turn),c.y-7*Mathf.Cos(turn),tone,2);
            int whole=Mathf.CeilToInt(left);
            // Only the host knows when the rival acknowledged the question.
            string estimate=NetworkMatch&&seat==1&&roomTicking==1&&!Board.Over?"~":"";
            Text(R(r.x+34,r.y,r.width-42,r.height),estimate+(whole/60)+":"+(whole%60).ToString("00"),22,tone,Face.Number,TextAnchor.MiddleRight,false,15,true);
        }
    }
}
