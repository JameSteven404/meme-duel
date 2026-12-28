using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using RoomEvent=MemeDuel.LanTransport.Event;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        LanTransport lan;
        readonly Queue<RoomEvent> frames=new Queue<RoomEvent>();
        int roomRound,roomSeat,roomPing=-1;
        LanDecor roomNear,roomFar;
        string roomDeckLabels,roomDigest,roomCheck;
        int catchUpFrames;
        enum RoomOrder { None, Play, Surrender, Rematch }
        RoomOrder roomOrder;
        // An outage can happen after submission and before the authoritative echo.
        // Never cache an action to retry on the wire.
        (RoomOrder order,int round,int rev) interrupted;
        bool retryVote;
        const string ChooseAgain="Đã nối lại. Nước vừa rồi chưa được ghi nhận. Hãy chọn lại.";
        const string CheckMoves="Đã nối lại. Bàn đã đổi. Xem Nhật ký trước khi đi tiếp.";
        const string ConcedeAgain="Đã nối lại. Ván vẫn tiếp tục. Bạn chưa xin thua.";
        const string VoteAgain="Chưa nhận yêu cầu tái đấu. Bấm TÁI ĐẤU để gửi lại.";
        static string RejoinAdvice((RoomOrder order,int round,int rev) pending,int round,int rev,bool over,bool ready)
        {
            if(pending.order==RoomOrder.None||round!=pending.round)return null;
            if(pending.order==RoomOrder.Rematch)return over&&!ready?VoteAgain:null;
            if(over)return null;
            if(pending.order==RoomOrder.Surrender)return ConcedeAgain;
            return rev==pending.rev?ChooseAgain:CheckMoves;
        }
        bool myReady,theirReady,recovering;
        bool orderSent=>roomOrder!=RoomOrder.None;
        // The last result may reach the transport many frames before the
        // board catches up, for example during a summon or a confirmation.
        (int round,int rev,int winner) roomResult,roomReceipt;
        bool ResultKnown=>roomResult.round>0;
        bool ReceiptMissing=>roomSeat==0&&ResultKnown&&roomReceipt!=roomResult;
        bool AwaitingReceipt=>lan!=null&&ReceiptMissing;
        bool CanPickAgain=>NetworkMatch&&Board.Over&&!myReady&&RoomInput;
        float pendingSince,rejoinUntil;
        string roomProblem;
        // The choice whose echo is awaited. It counts only when our own number moves on, so it can stay here.
        int sentChoice=-1;
        // The host numbers what each seat is shown. Every number carries all that happened since our last
        // answer, so a lost one leaves no hole in the log.
        int roomSerial;
        bool NetworkMatch=>roomRound>0;
        bool RoomLocked=>lan!=null||tunnel!=null||NetworkMatch||frames.Count!=0;
        bool RoomInput=>!NetworkMatch||lan!=null&&!orderSent&&!recovering&&frames.Count==0;
        bool LinkDown=>NetworkMatch&&(lan==null||recovering);

        void OpenRoom(bool host,string address,string invite,int port=0)
        {
            if(RoomLocked||ViewingOnly())return;
            LaunchRoom(host,address,invite,port);
        }
        void LaunchRoom(bool host,string address,string invite,int port)
        {
            roomProblem=null;
            roomSeat=host?0:1;roomHost=host;
            if(!host){
                roomProblem=LanAddress.InviteError(invite);
                if(roomProblem!=null)return;
            }
            try {
                string deck=db.PlayDeck(roomDeck).id;
                var decor=roomOutfit;
                lan=host?LanTransport.Listen(address,port,deck,decor)
                        :LanTransport.Connect(invite,deck,decor);
            }
            catch(DllNotFoundException){RoomFailed("Thiếu thư viện LAN. Hãy giải nén toàn bộ gói Windows.");}
            catch(EntryPointNotFoundException){RoomFailed("Thư viện LAN khác phiên bản. Hãy giải nén lại trò chơi.");}
            catch(Exception){RoomFailed("Không mở được kết nối. Kiểm tra địa chỉ và lời mời.");}
        }
        void ClearRoomOrder()
        {
            roomOrder=RoomOrder.None;
        }
        void StopRoom(bool keepInvite=false)
        {
            // The goodbye of the room still travels through the tunnel.
            lan?.Dispose();lan=null;frames.Clear();catchUpFrames=0;
            StopTunnel();
            ConcealRoomCodes();
            roomInvite=roomIP=roomCode=null;
            if(!keepInvite)inviteField="";
            roomPing=-1;roomPort=0;roomRound=0;roomDeckLabels=roomDigest=roomCheck=null;
            ApplyLocalPieces();
            roomResult=roomReceipt=default;
            recovering=myReady=theirReady=retryVote=false;interrupted=default;
            ClearRoomOrder();roomProblem=null;
        }
        void RoomFailed(string message)
        {
            if(!NetworkMatch&&frames.Count==0){
                if(page==Place.Toss)Change(Place.Rooms);
                if(page==Place.Rooms&&overlay==Overlay.LeaveRoom)ClosePopup();
                StopRoom(!roomHost&&page==Place.Rooms);roomProblem=message;return;
            }
            roomProblem=message;
            HoldRoomClock();
            // The goodbye of the room still travels through the tunnel.
            lan?.Dispose();lan=null;
            StopTunnel();
            recovering=false;ClearRoomOrder();
            // The result of a completed round remains visible after the other person leaves.
            // Any final state already in the queue must still reach the table.
        }
        void BeginRoomRecovery(int remainingMs,int seconds)
        {
            HoldRoomClock();recovering=true;
            // Older libraries only supply the whole-second field.
            float left=remainingMs>0?remainingMs*.001f:seconds;
            rejoinUntil=Time.realtimeSinceStartup+Mathf.Clamp(left,0,45);
            if(orderSent&&NetworkMatch)interrupted=(roomOrder,roomRound,Board.rev);
            roomPing=-1;ClearRoomOrder();
            ConcealRoomCodes();roomInvite=roomCode=roomIP=null;inviteField="";
        }
        void PollRoom()
        {
            try {
                if(isAudit&&holdRoomInbox){PollTunnel();return;}
                bool drained=false;
                for(int i=0;i<12&&lan!=null;i++){
                    var e=lan.Poll();
                    if(e==null){drained=true;break;}
                    switch(e.kind){
                        case "hosting":
                            if(roomSeat!=0||NetworkMatch)throw new InvalidDataException();
                            roomIP=e.ip;roomPort=e.port;roomCode=e.code;
                            invitationUntil=Time.realtimeSinceStartupAsDouble+Math.Max(0,e.remainingMs)*.001;
                            if(onlineRoom)OnlineHosted();else roomInvite=e.invite;
                            break;
                        case "toss":case "state":
                            bool coinEvent=e.kind=="toss";
                            if(e.seat!=roomSeat||e.round<1||frames.Count>=64||(coinEvent
                                ?e.stage!="face"&&(e.stage!="order"||e.faces?.Length!=2||(uint)e.side>1||(uint)e.chooser>1||e.faces[e.chooser]!=e.side||e.faces[0]+e.faces[1]!=1)
                                :e.packet?.state==null))throw new InvalidDataException();
                            if(e.round!=roomResult.round)roomResult=default;
                            if(!coinEvent&&e.packet.state.winner!=-2)roomResult=(e.round,e.packet.rev,e.packet.state.winner);
                            inviteField="";roomInvite=roomCode=roomIP=roomProblem=null;showCode=false;
                            // If the first ticket never reached the host, a retry joins
                            // a fresh room. Its first state legitimately has resumed=false.
                            if(e.resumed||recovering&&!NetworkMatch){
                                // Keep the decisions already received while a menu or a
                                // summon was open. Read them in order, without replaying
                                // old animations before the authoritative snapshot.
                                if(e.round==roomRound)catchUpFrames=frames.Count;
                                // Preserve the revision if the resumed snapshot is
                                // our first indication of an interruption. A routine
                                // sync (resumed=false) never cancels an active order.
                                if(e.resumed&&NetworkMatch&&roomOrder==RoomOrder.Play&&interrupted.order==RoomOrder.None)
                                    interrupted=(roomOrder,roomRound,Board.rev);
                                recovering=false;ClearRoomOrder();
                            }
                            e.arrived=Time.realtimeSinceStartup-e.age*.001f;
                            frames.Enqueue(e);
                            break;
                        case "resultAck":
                            if(roomSeat!=0||!ResultKnown||roomResult!=(e.round,e.rev,e.winner))throw new InvalidDataException();
                            roomReceipt=roomResult;
                            break;
                        case "ping":roomPing=Math.Max(0,e.ms);break;
                        case "reconnecting":
                            BeginRoomRecovery(e.remainingMs,e.seconds);
                            break;
                        case "error":
                            if(roomOrder==RoomOrder.Play&&NetworkMatch&&!Board.Over)KeepPlan();
                            ClearRoomOrder();
                            string explanation=e.error=="timeout"&&!NetworkMatch
                                ?"Đã hết thời gian chờ. Hãy tạo phòng mới hoặc xin lời mời mới."
                                :onlineRoom&&e.error=="connect"?InternetCopy.Failure
                                :LanAddress.Explain(e.error,!e.fatal&&!onlineRoom&&ActiveInvitation);
                            if(e.fatal)RoomFailed(explanation);
                            else if(NetworkMatch){
                                if(e.error=="round"||e.error=="index"||e.error=="rev"||e.error=="turn")lan.Sync();
                                Tell(explanation);
                            }else roomProblem=explanation;
                            break;
                        default:throw new InvalidDataException();
                    }
                }
                // A tunnel that has just died must not take a result that came through it.
                if(drained||lan==null)PollTunnel();
                if(frames.Count>0&&!dealing&&!stage.Busy&&overlay==Overlay.None&&!TossHolds(frames.Peek())){
                    bool catchUp=catchUpFrames>0;
                    if(catchUp)catchUpFrames--;
                    var frame=frames.Dequeue();
                    if(frame.kind=="toss")ApplyToss(frame);else ApplyFrame(frame,catchUp);
                }
                if(lan!=null&&orderSent&&frames.Count==0&&Time.realtimeSinceStartup-pendingSince>4){
                    pendingSince=Time.realtimeSinceStartup;
                    lan.Sync(); // An unanswered action is never replayed automatically.
                }
            }catch(Exception){
                frames.Clear();catchUpFrames=0;RoomFailed(LanAddress.Explain("protocol"));
                if(isAudit)throw;
            }
        }
        // The duel stopped between two moves, so its last packet tells nothing new about the table.
        static bool RoomStopped(Board view)=>view.Over&&(view.reason=="Xin thua"||view.reason==OutOfTime);
        void ConfirmRoomFrame(RoomEvent e,string digest)
        {
            // Packets queued behind a menu or animation must not advance the
            // code. Both the displayed turn and the code refer to Board.
            if(PublicPosition.Settled(e)&&roomDigest!=digest){
                roomDigest=digest;
                roomCheck="Lượt "+Board.turn+"     /     Mã bàn  "+PublicPosition.Short(digest);
            }
            if(isAudit)CheckRoomFrame(e,digest);
        }
        void ApplyFrame(RoomEvent e,bool catchUp)
        {
            if(e.first<0||e.first>1||e.round<roomRound||e.round>roomRound+1)
                throw new InvalidDataException();
            int home=db.PlayIndex(e.home),away=db.PlayIndex(e.away);
            if(home<0||away<0)throw new InvalidDataException();
            bool mine=roomSeat==0;
            string digest=PublicPosition.Digest(e);
            var next=RoomPerspective.ForTable(e.packet,roomSeat);
            var view=next.state;
            myReady=mine?e.homeReady:e.awayReady;theirReady=mine?e.awayReady:e.homeReady;
            // Their vote can arrive after we sent ours, before the server has
            // seen it. Only clear our pending order when its own effect arrives.
            if(e.round!=roomRound||e.resumed||view.Over&&roomOrder!=RoomOrder.Rematch||
               roomOrder==RoomOrder.Rematch&&myReady||
               roomOrder==RoomOrder.Play&&view.rev!=Board.rev)ClearRoomOrder();
            if(e.round!=roomRound||myReady)retryVote=false;
            var advice=e.resumed?RejoinAdvice(interrupted,e.round,view.rev,view.Over,myReady):null;
            if(e.resumed)interrupted=default;
            if(e.round!=roomRound){
                if((NetworkMatch&&!Board.Over)||(e.serial!=0&&!e.resumed))throw new InvalidDataException();
                roomRound=e.round;
                roomNear=e.Near;roomFar=e.Far;
                roomDeck=mine?home:away;
                currentRoomRecipe=db.PlayDeck(roomDeck);
                roomDeckLabels=RoomDeckLabels(mine,home,away);
                roomInvite=roomIP=roomCode=null;inviteField="";roomPort=0;
                episode=-1;playingReplay=false;runAt=exampleId=-1;toastEnd=0;
                match=new MatchFile{
                    home=db.PlayDeck(roomDeck).name,away=db.PlayDeck(mine?away:home).name,
                    mine=roomNear.familiar,rival=roomFar.familiar,
                    first=mine?e.first:1-e.first
                };
                roomSerial=e.serial;
                OpenMatch(next,false);
                // Coming back in the middle of a round: the packet still tells what we have not answered yet.
                if(e.serial!=0){history.Clear();eventsSeen=0;Observe(next,false);}
                ConfirmRoomFrame(e,digest);
                if(view.Over)QueueSeal();
                if(e.serial==0)BeginDeal();else audioBus.Cue("start");
                SetRoomClock(e);
                return;
            }
            if(e.serial<roomSerial||view.rev<Board.rev||view.rev>Board.rev+1||Board.Over&&!view.Over)throw new InvalidDataException();
            // The same number again only carries a vote, or answers a request to sync.
            if(e.serial!=roomSerial){
                roomSerial=e.serial;
                bool film=!catchUp&&!RoomStopped(view);
                if(view.rev!=Board.rev)Answered(sentChoice,next,film);
                else Observe(next,film);
                if(!film&&view.Over)QueueSeal();
            }
            SetRoomClock(e);
            ConfirmRoomFrame(e,digest);
            if(advice==ChooseAgain){
                // A drop whose first command never reached the host must
                // not choose a slot or victim after a new manual selection.
                // A confirmed action can still be waiting for its tribute.
                KeepPlan();
                if(SkippedReply>=0)advice=null;
            }
            if(advice==VoteAgain)retryVote=true;
            else if(advice!=null){
                AddHistory(advice,LinkEvent);
                Tell(advice,5.5f);
            }else if(e.resumed&&!view.Over)Tell("Đã nối lại phòng. Tiếp tục từ lượt "+view.turn+".",2.6f);
        }
        bool MarkSent(bool sent,RoomOrder order)
        {
            if(!sent){
                if(order==RoomOrder.Play)KeepPlan();
                Tell("Chưa gửi được. Đợi kết nối rồi thử lại.");
                return false;
            }
            if(order==RoomOrder.Rematch)retryVote=false;
            roomOrder=order;pendingSince=Time.realtimeSinceStartup;
            return true;
        }
        void PlayOnline(int index)
        {
            if(!RoomInput)return;
            if(MarkSent(lan.Play(roomRound,Board.rev,index),RoomOrder.Play)){
                sentChoice=index;GUIReset();
            }
        }
        void RequestRematch()
        {
            if(!CanPickAgain)return;
            MarkSent(lan.Rematch(roomRound,db.PlayDeck(roomDeck).id),RoomOrder.Rematch);
        }
        void Concede()
        {
            if(!NetworkMatch||!RoomInput||Board.Over||ResultKnown){
                Tell("Bàn đấu vừa thay đổi. Kiểm tra lại trước khi xin thua.");return;
            }
            MarkSent(lan.Surrender(roomRound,Board.rev),RoomOrder.Surrender);
        }
    }
}
