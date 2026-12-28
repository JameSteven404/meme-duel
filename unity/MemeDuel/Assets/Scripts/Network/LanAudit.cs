using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Text;
using UnityEngine;

namespace MemeDuel
{
    // This exercise runs in two real player processes. Only the harness transports
    // the one-use invitation. Traces contain hashes of public positions only.
    internal sealed partial class DuelClient
    {
        readonly List<string> lanTrace=new List<string>();
        int lanResumed,lanCommands;
        int lanLastTurn,lanTurnChanges,lanAwayReplies;
        // In the two-player audit, briefly stop the guest from polling a
        // real transport. Its native worker stays online throughout.
        bool holdRoomInbox;
        string auditRoomClipboard;
        static void CheckTurnOwner(Board view,int owner,int actor)
        {
            Verify(view.active==owner&&view.actor==actor,"LAN turn owner and decision seat");
            Verify(OwnerLabel(view.active)==(owner==0?"LƯỢT CỦA BẠN":"LƯỢT ĐỐI THỦ"),
                "LAN turn label follows the owner, including while responding");
        }
        // The newest packet on screen, as it came. The checks below change copies of it, never the room.
        NewPacket lanPacket;
        (int round,int serial) lanSeen;
        NewPacket RoomProbe()
        {
            var copy=JsonUtility.FromJson<NewPacket>(JsonUtility.ToJson(lanPacket));
            var b=copy.state;
            b.winner=-2;b.actor=1-roomSeat;copy.hint=-1;
            b.actions=Array.Empty<Pick>();b.chain=Array.Empty<Link>();b.events=Array.Empty<Happening>();
            return copy;
        }
        void CheckShortRoomTurns()
        {
            // A shuffled deck can win before turn three. Exercise both handoffs
            // on a separate packet without advancing the room or offline game.
            for(int n=0;n<3;n++){
                var probe=RoomProbe();
                var b=probe.state;
                b.turn=n+1;b.active=b.actor=n%2;
                if(b.actor==roomSeat){b.actions=new[]{new Pick{act="go",stage="end"}};probe.hint=0;}
                int expected=n%2==roomSeat?0:1;
                CheckTurnOwner(RoomPerspective.ForTable(probe,roomSeat).state,expected,expected);
            }
        }
        void CheckRoomSeats()
        {
            // Both players sit at the bottom of their own screen. A shuffled duel may never fill the shared
            // places, so put one chain on a copy and look at it from this seat.
            var probe=RoomProbe();
            probe.state.chain=new[]{
                new Link{seat=0,side=0,zone="support",slot=1,id=5,state="waiting",targets=new[]{
                    new Spot{side=1,zone="monster",slot=5,id=7},new Spot{side=1,zone="monster",slot=3,id=-1}}},
                new Link{seat=1,side=1,zone="hand",slot=-1,id=6,state="waiting",targets=Array.Empty<Spot>()}
            };
            string before=JsonUtility.ToJson(probe);
            var table=RoomPerspective.ForTable(probe,roomSeat);
            Verify(before==JsonUtility.ToJson(probe),"LAN packet stays as it came");
            bool home=roomSeat==0;
            var first=table.view.chain[0];var second=table.view.chain[1];
            Verify(first.seat==roomSeat&&first.side==roomSeat&&first.slot==(home?1:3)&&second.seat==1-roomSeat&&
                second.side==1-roomSeat&&second.slot==-1,"LAN links belong to the right player");
            Verify(first.targets[0].side==1-roomSeat&&first.targets[0].slot==(home?5:6)&&
                first.targets[1].side==1-roomSeat&&first.targets[1].slot==(home?1:3)&&first.targets[1].id==-1,
                "LAN targets keep their place, also in the two shared ones");
            void Reject(string reason,Action<NewPacket> change,int seat)
            {
                var bad=RoomProbe();
                change(bad);
                try{RoomPerspective.ForTable(bad,seat);}
                catch(InvalidDataException){return;}
                throw new InvalidOperationException("LAN accepted "+reason);
            }
            Reject("the other seat's packet",_=>{},1-roomSeat);
            Reject("a rival card in hand",p=>p.state.sides[1-roomSeat].hand=new[]{3},roomSeat);
            Reject("a rival extra card",p=>p.state.sides[1-roomSeat].extra=new[]{3},roomSeat);
            Reject("a face-down rival monster by name",p=>{
                ref var u=ref p.state.sides[1-roomSeat].units[2];u.id=3;u.hidden=true;},roomSeat);
            Reject("a face-down rival support by name",p=>{
                ref var u=ref p.state.sides[1-roomSeat].supports[2];u.id=3;u.hidden=true;},roomSeat);
            Reject("the rival's choices",p=>p.state.actions=new[]{new Pick{act="go",stage="end"}},roomSeat);
            Reject("older rules",p=>p.rules=2,roomSeat);
        }
        void CheckRoomFrame(LanTransport.Event e,string digest)
        {
            if(scenario!="lan")return;
            if(e.resumed)lanResumed++;
            lanPacket=e.packet;
            var b=e.packet.state;
            bool settled=PublicPosition.Settled(e),over=b.winner!=-2;
            Verify(roomRound==e.round&&roomSerial==e.serial&&Board.rev==e.packet.rev&&
                (!settled||roomCheck.EndsWith(PublicPosition.Short(digest),StringComparison.Ordinal)),
                "room comparison refers to the displayed frame");
            void CheckHalf(int side,int skin,int pet,int stand,int ring)
            {
                Verify(stage.FieldSkin(side)==StoneArt.Shown(skin)&&stage.PodiumStyle(side)==StoneArt.Shown(stand)&&
                    stage.RingStyle(side)==StoneArt.Shown(ring)&&companions[side]==pet&&stage.pets[side].Model==pet,
                    "LAN field, companion, stand and graveyard follow seat "+side);
            }
            CheckHalf(e.seat,e.homeSkin,e.homeFamiliar,e.homeStand,e.homeRing);
            CheckHalf(1-e.seat,e.awaySkin,e.awayFamiliar,e.awayStand,e.awayRing);
            int owner=e.first^((b.turn-1)&1);
            Verify(b.turn>=1&&Board.turn==b.turn&&b.active==owner,"LAN opening seat alternates each turn");
            CheckTurnOwner(Board,owner==e.seat?0:1,over?-1:b.actor==e.seat?0:1);
            bool localDecision=!over&&b.actor==e.seat;
            // Check the first packet here. By the time the field has loaded,
            // the host may have advanced into the other player's reply window.
            if(!over&&e.serial==0)
                Verify(e.ticking==b.actor&&b.actor==owner,"initial clock belongs to the first player");
            if(localDecision)Verify(e.ticking==e.seat,"only the requested seat pays for its decision");
            if(!over&&e.serial!=0&&!e.resumed&&frames.Count>0&&frames.Peek().resumed)
                Verify(Timed&&e.ticking==b.actor&&RoomElapsed(e.arrived-9)==0&&
                    ClockLeft(Board.actor)==RoomSeconds(e.clock[e.ticking]),
                    "the last queued clock cannot run through the gap");
            Verify((Board.actions.Length>0)==localDecision&&human==(localDecision&&RoomInput),
                "LAN only the decision seat receives controls");
            if(RoomStopped(Board))
                Verify((Board.resolution?.Length??0)==0&&Board.chain.Length==0,
                    "LAN surrender cannot replay the last resolved chain");
            if(!over){
                Verify(Board.chain.Length==b.chain.Length,"LAN every open link is on screen");
                for(int i=0;i<b.chain.Length;i++)
                    Verify(Board.chain[i].side==(b.chain[i].seat^roomSeat),"LAN links keep their owner and order");
            }
            // The same number again only brings a vote or answers a request to sync.
            if(lanSeen==(e.round,e.serial))return;
            lanSeen=(e.round,e.serial);
            // Where this seat is asked and nothing is halfway, and at a natural end, the other one looks at the same table.
            lanTrace.Add(digest+((localDecision||over)&&settled?" 1":" 0"));
            if(e.round!=1)return;
            if(lanLastTurn>0&&b.turn==lanLastTurn+1)lanTurnChanges++;
            lanLastTurn=b.turn;
            if(localDecision&&Board.active==1)lanAwayReplies++;
        }
        IEnumerator NetworkWait(Func<bool> ready,string label,float limit=40)
        {
            float start=Time.realtimeSinceStartup;
            for(;;){
                yield return Drawn;
                if(ready())yield break;
                if((page!=Place.Home&&!recovering&&lan==null&&roomProblem!=null)||Time.realtimeSinceStartup-start>limit)
                    throw new InvalidOperationException("Room test • "+label+" • "+(roomProblem??"time limit")+
                        (Board==null||packet?.view==null?"":" • turn "+Board.turn+" "+Board.phase+", seat "+Board.actor+" is asked "+packet.view.ask.kind+
                        ", rev "+Board.rev+" serial "+roomSerial+", sent "+roomOrder+", queued "+frames.Count+", busy "+stage.Busy+", "+overlay+
                        ", waits "+wait+", skips "+SkippedReply+", dealing "+dealing));
            }
        }
        // The host takes the cat's face. Whoever wins the toss sends the turn to the seat this check wants first.
        IEnumerator RoomToss(bool host,bool first,bool external,float limit)
        {
            yield return NetworkWait(()=>page==Place.Toss,"the coin comes before the cards",limit);
            int round=toss.round;
            Verify(round==roomRound+1&&toss.Online&&toss.until-Time.realtimeSinceStartup is >0 and <26,"time to choose a side");
            yield return Drawn;Snap("toss-sides-"+round);
            if(host&&!external&&round==1){
                Back();
                var oldDraw=G.Drawn;
                float oldUntil=rejoinUntil;
                bool oldRecovery=recovering,drawn=false;
                try{
                    // Simulate the banner only. Real reconnects run later in
                    // this same test, after both clients receive a board.
                    recovering=true;rejoinUntil=Time.realtimeSinceStartup+36;
                    G.Drawn=(source,text,area,style)=>{
                        oldDraw?.Invoke(source,text,area,style);
                        drawn|=source==RejoinLabel;
                    };
                    yield return Drawn;
                    Verify(drawn&&overlay==Overlay.LeaveRoom&&!NetworkMatch&&RejoinSeconds is >0 and <=36,
                        "first toss reconnect visible above leave prompt");
                    Snap("toss-rejoin-prompt");
                }finally{G.Drawn=oldDraw;recovering=oldRecovery;rejoinUntil=oldUntil;}
                yield return Press("Quay lại");
                Verify(page==Place.Toss&&!recovering&&!RoomStarting&&overlay==Overlay.None,"resume toss after prompt");
            }
            if(host)yield return Press(CoinSides[0]);
            yield return NetworkWait(()=>toss==null||toss.side>=0,"the coin is thrown");
            if(external)yield break;
            Verify(toss!=null&&toss.mine==(host?0:1)&&toss.chooser==(toss.mine==toss.side?0:1),"both seats see the same coin");
            yield return NetworkWait(()=>CoinLanded,"the coin lands");
            yield return Drawn;Snap("toss-choice-"+round);
            bool chooses=toss.chooser==0;
            Verify(controls.Exists(c=>c.label=="ĐI TRƯỚC")==chooses,"only the winner chooses the turn");
            if(chooses){
                yield return NetworkWait(()=>OrderOpen,"the order can be chosen");
                yield return Press(first?"ĐI TRƯỚC":"ĐI SAU");
            }
            yield return NetworkWait(()=>toss==null||toss.first>=0,"the turn is chosen");
            if(toss!=null){Verify(toss.first==(first?0:1),"the winner's word decides who begins");Snap("toss-order-"+round);}
        }
        static string ReadInvite(string path)
        {
            using(var file=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read)){
                if(file.Length<60||file.Length>202)throw new InvalidDataException("Unexpected test invitation size.");
                using(var text=new StreamReader(file,Encoding.UTF8))return text.ReadToEnd().Trim();
            }
        }
        IEnumerator CheckRoomAddresses()
        {
            Verify(LanAddress.Explain("version",true).Contains("Lời mời")&&!LanAddress.Explain("version").Contains("Lời mời"),
                "the waiting host learns that a version mismatch leaves the invitation active");
            // Use fixed snapshots so this also covers multiple adapters on an offline PC.
            var previous=addresses;
            string typed=manualIP;
            var wifi=new LanAddress("192.168.1.9","Wi-Fi",0);
            var cable=new LanAddress("10.1.2.3","Ethernet",0);
            try {
                manualIP="";
                ApplyRoomAddresses(new List<LanAddress>(),false);
                Verify(enterIP&&!CanHostHere&&LobbyMessage()==NoRoomNetwork,"first launch without a network");
                manualIP=" 172.16.0.1 ";
                Verify(CanHostHere&&LobbyMessage()==null,"manual address clears offline advice");
                manualIP="";
                ApplyRoomAddresses(new List<LanAddress>{wifi},true);
                Verify(!enterIP&&CanHostHere&&Address==wifi.IP&&LobbyMessage()==null,"Wi-Fi after refresh");
                ApplyRoomAddresses(new List<LanAddress>{wifi,cable},false);
                Verify(!enterIP&&localAddress==0&&Address==wifi.IP,"default adapter");
                localAddress=1;
                ApplyRoomAddresses(new List<LanAddress>{wifi,cable},true);
                Verify(!enterIP&&Address==cable.IP&&roomProblem==null,"preserve second adapter");
                ApplyRoomAddresses(new List<LanAddress>{cable,wifi},true,keepTyped:false);
                Verify(localAddress==0&&Address==cable.IP&&roomProblem==null,"find reordered adapter on return");
                ApplyRoomAddresses(new List<LanAddress>{wifi,cable},true,keepTyped:false);
                Verify(localAddress==1&&Address==cable.IP,"do not revert to first adapter after wardrobe");
                ApplyRoomAddresses(new List<LanAddress>{wifi},true);
                Verify(!enterIP&&Address==wifi.IP&&LobbyMessage()==MissingRoomAddress,"missing adapter warning");
                yield return Drawn;
                yield return Press("Vào phòng");
                Verify(!roomHost&&LobbyMessage()==null,"host warning stays off the join tab");
                // The guest returns to the lobby after the cable was unplugged.
                ApplyRoomAddresses(new List<LanAddress>{cable,wifi},false);
                ApplyRoomAddresses(new List<LanAddress>{wifi},true,keepTyped:false);
                Verify(!roomHost&&Address==wifi.IP&&LobbyMessage()==null,"guest returns on Wi-Fi");
                roomProblem=LanAddress.Explain("connect");
                Verify(LobbyMessage()==roomProblem,"guest sees the connection error");
                yield return Press("Tạo phòng");
                Verify(roomHost&&LobbyMessage()==MissingRoomAddress,"host sees the new adapter before creating");
                manualIP="";
                ApplyRoomAddresses(new List<LanAddress>(),true);
                Verify(enterIP&&Address==""&&!CanHostHere&&LobbyMessage()==NoRoomNetwork,"no adapters");
                manualIP=" 172.16.0.1 ";
                ApplyRoomAddresses(new List<LanAddress>{wifi},true);
                Verify(enterIP&&Address=="172.16.0.1"&&LobbyMessage()==null,"manual address survives refresh");
                ApplyRoomAddresses(new List<LanAddress>{wifi},true,keepTyped:false);
                Verify(!enterIP&&Address==wifi.IP&&manualIP==""&&LobbyMessage()==MissingRoomAddress,"forget a stale typed address");
                var vm=new LanAddress("172.20.0.1","vEthernet (Default Switch)",110,true);
                Verify(LanAddress.IsVirtual(vm.Label,"")&&LanAddress.IsVirtual("LAN","VirtualBox Adapter")&&
                    !LanAddress.IsVirtual(wifi.Label,"Wireless")&&LanAddress.Compare(wifi,vm)<0,
                    "physical link first even when only virtual link has gateway");
                ApplyRoomAddresses(new List<LanAddress>{vm},false);
                yield return Drawn;
                Verify(LobbyMessage()==VirtualRoomNetwork&&CanHostHere&&controls.Exists(c=>c.label=="TẠO PHÒNG LAN"),
                    "warn without blocking virtual LAN");
                Snap("virtual-link");
                ApplyRoomAddresses(new List<LanAddress>{wifi,vm},true);
                roomProblem=LanAddress.Explain("bind");
                yield return Drawn;
                yield return Press("Trước",1);
                Verify(Address==wifi.IP&&LobbyMessage()==null,"adapter change clears old error");
                yield return Press("Sau",1);
                Verify(Address==vm.IP&&LobbyMessage()==VirtualRoomNetwork,"virtual warning follows selection");
            }finally{
                manualIP=typed;ApplyRoomAddresses(previous,false);
            }
        }
        IEnumerator CheckRoomPaste()
        {
            // Exercise the real button without reading or writing the player's clipboard.
            const string sample="127.0.0.1:41234/";
            string valid=sample+new string('A',52);
            // Only paste dummy invites. A local IP gives advice but must never
            // disable joining. No test here presses Join on a valid address.
            var previous=addresses;
            try {
                var wifi=new LanAddress("192.168.1.9","Wi-Fi",0);
                ApplyRoomAddresses(new List<LanAddress>{new LanAddress("10.1.2.3","Ethernet",0),wifi},false);
                auditRoomClipboard=valid.Replace("127.0.0.1",wifi.IP);
                yield return Press("Dán lời mời");
                Verify(InvitePointsHere()&&inviteField==auditRoomClipboard&&roomProblem==null&&
                    controls.Exists(c=>c.label=="VÀO PHÒNG"),"local invite warns without blocking");
                Verify(!InviteVisible&&invitePreview.Contains(wifi.IP)&&invitePreview.Contains("52/52")&&
                    !invitePreview.Contains("AAAA"),"preview exposes only address, port and length");
                yield return Drawn; Snap("own-invite");
                yield return Press("Hiện và sửa");
                Verify(InviteVisible&&inviteField==auditRoomClipboard,"explicit invitation edit");
                // Simulate a failure while the text editor still owns focus.
                roomProblem=LanAddress.Explain("connect");
                Verify(!InviteVisible,"fail closed before the next repaint");
                yield return Drawn;
                Verify(!editInvite&&inviteField==auditRoomClipboard&&roomProblem==LanAddress.Explain("connect")&&
                    controls.Exists(c=>c.label=="Hiện và sửa"),
                    "connection error hides the code and preserves it for correction");
                Snap("join-error");
                yield return Press("Hiện và sửa");
                auditRoomClipboard=valid.Replace("127.0.0.1","192.168.1.90");
                yield return Press("Dán lời mời");
                Verify(!InvitePointsHere()&&!InviteVisible&&inviteField==auditRoomClipboard&&
                    roomProblem==null&&controls.Exists(c=>c.label=="VÀO PHÒNG"),
                    "pasting a new host during editing hides the new code");
                yield return Press("Xóa");
                Verify(!InvitePointsHere(),"clear local address advice");
            }finally{
                auditRoomClipboard=null;ApplyRoomAddresses(previous,false);
            }
            foreach(string other in new[]{null,"  ",valid.Replace("/",""),valid.Replace(":",""),
                                          sample+new string('B',161),"https://example.invalid/private"}){
                auditRoomClipboard=" "+valid+"\r\n";
                yield return Press("Dán lời mời");
                Verify(inviteField==valid&&InvitePointsHere()&&roomProblem==null&&controls.Exists(c=>c.label=="VÀO PHÒNG"),"paste complete invitation");
                auditRoomClipboard=other;
                yield return Press("Dán lời mời");
                Verify(lan==null&&inviteField==""&&!string.IsNullOrEmpty(roomProblem)&&
                    !controls.Exists(c=>c.label=="VÀO PHÒNG"),"failed paste retires previous invitation");
            }
            string partial=sample+new string('A',51);
            auditRoomClipboard=partial;
            yield return Press("Dán lời mời");
            auditRoomClipboard=null;
            Verify(!InviteVisible&&invitePreview.Contains("51/52")&&!invitePreview.Contains("AAAA")&&
                roomProblem==LanAddress.InviteError(partial),
                "incomplete paste stays hidden");
            yield return Press("Hiện và sửa");
            yield return Press("VÀO PHÒNG");
            Verify(lan==null&&!InviteVisible&&inviteField==partial&&roomProblem.Contains("51/52"),"retain incomplete invitation");
            Verify(LanAddress.InviteError(partial+"i")==null&&LanAddress.InviteError(partial+"U")!=null,
                "invitation alphabet");
            yield return Press("Hiện và sửa");
            Verify(InviteVisible&&roomProblem==null&&inviteField==partial,"edit after a rejected join");
            inviteField+="i";
            yield return Press("Ẩn mã");
            Verify(!InviteVisible&&inviteField==partial+"i"&&invitePreview.Contains("52/52")&&
                roomProblem==null&&controls.Exists(c=>c.label=="VÀO PHÒNG"),"hide corrected code");
            yield return Press("Xóa");
            Verify(inviteField==""&&invitePreview==null&&roomProblem==null,"clear invitation");
            yield return Press("Nhập tay");
            Verify(InviteVisible,"open a blank editor");
            inviteField=partial+"U";
            yield return Press("Ẩn mã");
            Verify(!InviteVisible&&lan==null&&roomProblem.Contains("13")&&!roomProblem.Contains("AAAA")&&
                !invitePreview.Contains("AAAA")&&!invitePreview.Contains("52/52"),"manual error before connecting");
            yield return Press("Hiện và sửa");
            inviteField=partial;
            yield return HitPoint(G.R(48,41,52,50).center,"hide invite with header back");
            Verify(page==Place.Rooms&&!InviteVisible&&inviteField==partial&&roomProblem==LanAddress.InviteError(partial),
                "header back keeps incomplete text and shows the same error as Paste");
            yield return Press("Hiện và sửa");
            inviteField=valid.Replace("41234","99999");
            OnApplicationFocus(false);
            yield return Drawn;
            Verify(!InviteVisible&&roomProblem.Contains("cổng")&&!invitePreview.Contains("99999")&&
                !invitePreview.Contains("AAAA"),"focus loss hides invalid port and invitation");
            yield return Press("Hiện và sửa");
            inviteField=valid;
            yield return Press("Ẩn mã");
            Verify(roomProblem==null&&invitePreview.Contains("52/52")&&!invitePreview.Contains("AAAA"),
                "manual correction clears the old error");
            yield return Press("Xóa");
            yield return Press("Nhập tay");
            yield return Press("Ẩn mã");
            Verify(!InviteVisible&&roomProblem==null&&!controls.Exists(c=>c.label=="VÀO PHÒNG"),"empty editor stays clear");
        }
        // Exercise disposable host rooms before giving the guest a real code.
        // Only the audit clipboard is used, including when the room closes.
        IEnumerator CheckInvitationLifetime()
        {
            string prior=roomInvite;
            string previous=toast;float until=toastEnd;bool wasArena=arenaNotice;
            const string notice="Thông báo khác vẫn đang hiển thị.";
            try {
                Tell(notice,30);
                yield return Press("SAO CHÉP LỜI MỜI");
                Verify(HasInviteFeedback&&inviteCopied&&auditRoomClipboard==prior&&HasToast&&toast==notice,
                    "copy coexists with the current notice");
                Snap("copy-with-notice");
                yield return Press("Hủy chờ");
                Verify(!RoomLocked&&roomInvite==null&&!HasInviteFeedback&&copyFeedbackUntil==0&&
                    auditRoomClipboard==prior&&HasToast&&toast==notice,"cancel retires only invitation feedback");
                yield return Press("Vào phòng");
                Verify(!roomHost&&!HasInviteFeedback&&auditRoomClipboard==prior,"guest tab after cancelling");
                yield return Press("Tạo phòng");
                yield return Press("TẠO PHÒNG LAN");
                yield return NetworkWait(()=>roomInvite!=null,"reopen host");
                Verify(roomInvite!=prior&&!HasInviteFeedback&&auditRoomClipboard==prior&&HasToast&&toast==notice,
                    "new invitation cannot inherit a copy confirmation");
            }finally{toast=previous;toastEnd=until;arenaNotice=wasArena;}

            yield return Press("SAO CHÉP LỜI MỜI");
            string expired=roomInvite;
            Back();
            Verify(overlay==Overlay.LeaveRoom&&!ReadyToQuit()&&overlay==Overlay.ConfirmQuit,"quit over leave prompt");
            yield return Drawn;
            const string timeout="Đã hết thời gian chờ. Hãy tạo phòng mới hoặc xin lời mời mới.";
            RoomFailed(timeout);
            yield return Drawn;
            Verify(!RoomLocked&&overlay==Overlay.ConfirmQuit&&!HasInviteFeedback&&auditRoomClipboard==expired,
                "timeout during quit leaves the clipboard alone");
            yield return Press("Quay lại");
            Verify(page==Place.Rooms&&overlay==Overlay.None&&returnTo==Overlay.None&&!interruptQuit&&
                LobbyMessage()==timeout&&controls.Exists(c=>c.label=="TẠO PHÒNG LAN"),
                "cancel quit reveals the timeout instead of a stale leave prompt");
            Snap("timeout-after-quit");
            yield return Press("TẠO PHÒNG LAN");
            yield return NetworkWait(()=>roomInvite!=null,"reopen after timeout");
            Verify(roomInvite!=expired&&!HasInviteFeedback&&roomProblem==null&&auditRoomClipboard==expired,
                "fresh host after timeout");
            auditRoomClipboard=null;
        }
        // Hold only the Unity inbox. Simulate the recovery notification before
        // the real first state, then deliver that state during the leave prompt.
        IEnumerator CheckFirstRoomRecovery()
        {
            var link=lan;
            int deck=roomDeck;
            Verify(link!=null&&!NetworkMatch&&frames.Count==0&&controls.Exists(c=>c.label=="Hủy chờ"),
                "ordinary join can still be cancelled");
            BeginRoomRecovery(45000,45);
            yield return Drawn;
            Verify(RoomStarting&&!InviteVisible&&inviteField==""&&invitePreview==null&&
                !controls.Exists(c=>c.label=="Hủy chờ")&&controls.Exists(c=>c.label=="Rời phòng"),
                "a pending ticket cannot be discarded with one click");
            Snap("rejoin-first");
            yield return Press("Rời phòng");
            Verify(overlay==Overlay.LeaveRoom&&RoomNotice().Contains("NỐI LẠI"),"countdown stays on leave prompt");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.None&&recovering&&lan==link&&roomDeck==deck,"cancel leaving before first board");
            Back();yield return Drawn;
            Verify(overlay==Overlay.LeaveRoom&&lan==link,"Escape asks before abandoning recovery");
            Back();yield return Drawn;
            Verify(overlay==Overlay.None&&RoomStarting&&recovering&&lan==link,"second Escape continues recovery");
            yield return Press("Trước",0);
            Verify(overlay==Overlay.LeaveRoom&&lan==link,"header back also asks before leaving");
            holdRoomInbox=false;
            yield return NetworkWait(()=>frames.Count>0,"first board received under prompt");
            Verify(!recovering&&RoomStarting&&lan==link&&!NetworkMatch&&overlay==Overlay.LeaveRoom&&
                !string.IsNullOrEmpty(RoomNotice()),"first board waits for the user's decision");
            yield return Press("Quay lại");
            Verify(lan==link&&roomDeck==deck,"first board retained after returning");
        }
        // The guest leaves the menu open while the host plays. Drop the
        // connection with real outstanding frames. On resume those public cues
        // must reach the journal exactly once, before control returns.
        IEnumerator PendingRoomActions(bool host,string root)
        {
            if(dealing)EndDeal();
            if(stage.Busy)stage.CancelScene();
            string waiting=Path.Combine(root,"guest","menu.waiting");
            string sent=Path.Combine(root,"moves.sent");
            string finished=Path.Combine(root,"guest","menu.checked");
            // A quick effect in the opening hand can keep the phase disc active
            // before Main 1. Decline it through the real button. Only the player
            // who has the turn may do that. Empty questions still pass normally.
            bool AtMain()=>frames.Count==0&&!orderSent&&Board.phase=="main"&&
                (host?FreeTurn&&canPlay:Board.actor==1);
            for(;;){
                yield return NetworkWait(()=>{
                    if(stage.Busy)stage.CancelScene();
                    if(AtMain())return true;
                    if(canPlay&&SkippedReply<0){
                        if(FreeTurn)return true;
                        Answer(packet.hint);lanCommands++;
                    }
                    return false;
                },"first main phase");
                if(AtMain())break;
                int next=NextPhase(),rev=Board.rev;
                Verify(host&&(Board.phase=="draw"||Board.phase=="standby")&&
                    next>=0&&Picks[next].act=="go","opening phase can be advanced");
                Snap("room-"+Board.phase);
                yield return Press(PickLabel(next));
                lanCommands++;
                yield return NetworkWait(()=>Board.rev>rev,"opening phase acknowledged");
            }
            int began=Board.rev,serial=roomSerial;
            if(host){
                yield return NetworkWait(()=>File.Exists(waiting),"guest menu open");
                // Not every answer changes what the guest sees, so give a few of them.
                for(int i=0;i<6;i++){
                    for(int k=0;k<60&&!canPlay;k++)yield return Drawn;
                    if(!canPlay)break;
                    int rev=Board.rev;
                    Answer(packet.hint);lanCommands++;
                    Verify(orderSent&&!canPlay&&PhaseWait==ConfirmingMove,"no false turn change after sending");
                    if(i==0){
                        holdRoomInbox=true;
                        try{yield return Drawn;Snap("pending-move");}
                        finally{holdRoomInbox=false;}
                    }
                    yield return NetworkWait(()=>Board.rev==rev+1,"host move accepted");
                    if(stage.Busy)stage.CancelScene();
                }
                Verify(Board.rev>began,"at least one queued action");
                File.WriteAllText(sent,"ok");
                yield return NetworkWait(()=>File.Exists(finished),"reconnect journal checked");
                yield break;
            }
            yield return ConfirmCosmeticOnly(false);
            string beforeMenu=roomDigest;
            Pop(Overlay.Pause);
            yield return Drawn;Snap("position-code");
            File.WriteAllText(waiting,"ok");
            yield return NetworkWait(()=>File.Exists(sent)&&frames.Count>0,"host moves arrive behind the menu");
            for(int still=0,last=0;still<30;still++){
                if(frames.Count!=last){last=frames.Count;still=0;}
                yield return Drawn;
            }
            int count=frames.Count,known=eventsSeen,lines=history.Count;
            Verify(Board.rev==began&&roomSerial==serial,"menu keeps old board");
            Verify(!RoomClockReady&&RoomElapsed(frames.Peek().arrived)==0,"old clock stops at the first queued move");
            Verify(lan.SimulateDrop(),"disconnect queued moves");
            yield return NetworkWait(()=>catchUpFrames==count,"resume before leaving menu");
            Verify(!RoomInput&&frames.Count==count+1&&roomSerial==serial&&roomDigest==beforeMenu,"preserve outstanding snapshots");
            // Probe an older timestamp without a real wait or any change to the live clock.
            Verify(!RoomClockReady&&RoomElapsed(frames.Peek().arrived-9)==0,"queued moves exclude the reconnect");
            Snap("queued-position");
            // Every packet repeats all that happened since our last answer, and we have not answered yet.
            var newest=frames.ToArray()[count];
            var told=new List<Happening>(newest.packet.state.events).GetRange(known,newest.packet.state.events.Length-known);
            yield return Press("TRỞ LẠI BÀN");
            yield return NetworkWait(()=>frames.Count==0&&lanResumed>0,"replay queued moves");
            Verify(Board.rev==began&&roomSerial==newest.serial,"the last queued position is on screen");
            Verify(!PublicPosition.Settled(newest)||roomDigest==PublicPosition.Digest(newest)&&roomDigest!=beforeMenu,"code of the last position");
            Pop(Overlay.Pause);yield return Drawn;Snap("resumed-position");ClosePopup();
            foreach(var (start,kind) in new[]{("Triệu hồi • ","summoned"),("Úp 1 ","set"),("Kích hoạt • ","activated")})
                Verify(history.GetRange(lines,history.Count-lines).FindAll(l=>l.label.StartsWith(start,StringComparison.Ordinal)).Count==
                    told.FindAll(e=>e.kind==kind&&(kind!="summoned"||e.why!="flip"&&e.Where==Zone.Unit&&e.id>=0)).Count,
                    "the log tells every "+kind+" card exactly once");
            Verify(history.Count>lines,"something happened behind the menu");
            Debug.Log("LAN journal • kept "+count+" packets • "+(history.Count-lines)+" labels");
            if(!Board.Over){
                Pop(Overlay.Log);yield return Drawn;Snap("resumed-journal");ClosePopup();
            }
            File.WriteAllText(finished,"ok");
        }
        IEnumerator CheckRoomReturn(LanDecor choice)
        {
            int skin=choice.skin,companion=choice.familiar;
            int initial=roomDeck,stock=profile.home;
            bool prefer=profile.preferVerified;
            int other=stock/6*6;
            if(other==stock)other++;
            Verify(roomHost&&LastRoomDeck(false)==stock,"first visit follows profile");
            yield return Press(StockLabel);
            yield return Press("Chọn "+db.decks[other].name);
            yield return Press("Vào phòng");
            yield return Press("Nhập tay");
            manualIP="10.1.2.3";inviteField="127.0.0.1:41234/";
            Back();yield return Drawn;
            Verify(page==Place.Rooms&&!editInvite&&inviteField.Length>0&&roomProblem.Contains("0/52"),
                "first Escape closes the editor and keeps incomplete text");
            Back();yield return Drawn;
            Verify(page==Place.Home&&inviteField==""&&invitePreview==null&&roomProblem==null,
                "second Escape returns home and forgets the invite");
            yield return Press("Linh thú");
            if(companion>=4)yield return Press(DuelStage.AllDecor?"Bộ sân":"Bốn bạn khác");
            yield return Press(DuelStage.Names[companion]);
            yield return Press("CHỌN "+DuelStage.Names[companion].ToUpperInvariant());
            Verify(profile.familiar==companion&&profile.skin==0,"a companion leaves the selected half intact");
            // Retain the IDs even on builds that only draw the default set.
            profile.skin=skin;profile.stand=choice.stand;profile.ring=choice.ring;
            Verify(SaveProfile(),"a saved field, stand and graveyard");
            Back();yield return Drawn;
            yield return Press("ĐẤU VỚI BẠN");
            Verify(!roomHost&&roomDeck==other&&networkPage==other/6,"guest and LAN deck retained");
            Verify(profile.familiar==companion&&profile.skin==skin&&profile.stand==choice.stand&&profile.ring==choice.ring&&
                manualIP==""&&inviteField=="","independent choices and fresh address after wardrobe");
            Verify(profile.home==stock&&profile.preferVerified==prefer,"offline choices untouched");
            Snap("room-appearance");
            yield return Press("Tạo phòng");
            yield return Press(FullArtLabel);
            Verify(roomDeck==initial,"independent full-art pick");
            yield return Press(StockLabel);
            Verify(roomDeck==other,"remember manual stock pick");
            yield return Press("Chọn "+db.decks[stock].name);
            yield return Press(FullArtLabel);
            toastEnd=0;
            int normal=db.PlayIndex("meo"),full=db.PlayIndex("verified-meo");
            Verify(db.PlayDeck(normal).name==db.PlayDeck(full).name,"ambiguous display name");
            string host=RoomDeckLabels(true,normal,full),guest=RoomDeckLabels(false,normal,full);
            Verify(host.Contains("Bạn  ·  Bộ mẫu")&&host.Contains("Đối thủ  ·  Đủ ảnh")&&
                guest.Contains("Bạn  ·  Đủ ảnh")&&guest.Contains("Đối thủ  ·  Bộ mẫu"),"deck labels follow seats");
        }
        IEnumerator CheckRematchPicker()
        {
            string labels=roomDeckLabels;
            int before=roomDeck;
            bool full=db.IsCurated(before);
            int first=full?db.decks.Length:0,last=full?db.PlayCount-1:db.decks.Length-1;
            int other=LastRoomDeck(!full);
            yield return Press("Trước");
            Verify(roomDeck==(before==first?last:before-1),"previous stays inside the group");
            yield return Press("Sau");
            Verify(roomDeck==before,"return to original deck");
            yield return Press("Sau");
            int next=before==last?first:before+1;
            Verify(roomDeck==next&&LastRoomDeck(full)==next,"next stays inside the group");
            Snap("next-in-group");
            yield return Press("Sang "+(full?StockLabel:FullArtLabel));
            Verify(roomDeck==other&&db.IsCurated(roomDeck)!=full,"explicit group change");
            Snap("switch-group");
            yield return Press("Sang "+(full?FullArtLabel:StockLabel));
            Verify(roomDeck==next&&roomDeckLabels==labels,"remember each group independently of current match");
        }
        void CheckFirstRoomHistory()
        {
            // Model a rematch whose surrender arrives first, without touching the wire or current board.
            var first=new Board{winner=0,reason="Xin thua",cues=Array.Empty<Cue>()};
            BeginHistory(first);
            Verify(history.Count==1&&history[0].label=="Xin thua ván này."&&history[0].side==1,"surrender carries no previous decision");
            // A lost connection can swallow the last move and the surrender behind it. One packet then tells both.
            var before=packet;
            int seen=eventsSeen;
            var probe=RoomProbe();
            probe.state.winner=roomSeat;probe.state.actor=-1;probe.state.reason="surrender";
            probe.state.events=new[]{new Happening{kind="moved",why="draw",side=1-roomSeat,zone="hand",slot=0,id=-1,
                from=new Spot{side=1-roomSeat,zone="deck"},to=new Spot()}};
            for(int k=0;k<2;k++){
                history.Clear();
                eventsSeen=k;
                Observe(RoomPerspective.ForTable(probe,roomSeat),false);
                Verify(history.FindAll(l=>l.label=="Rút 1 lá").Count==1-k&&history.FindAll(l=>l.label=="Xin thua ván này.").Count==1,
                    k==0?"a surrender keeps the moves that got lost before it":"a surrender repeats no move");
            }
            Observe(before,false);
            eventsSeen=seen;
            BeginHistory(Board);
        }
        void CheckRejectedDrop()
        {
            // The natural disconnect can fall on a response, a cost or a
            // main-phase command. Exercise the other prompts on both seats too.
            var before=(packet.view.ask,plan,toast,toastEnd,toastOnResult,arenaNotice);
            try{
                foreach(string kind in new[]{"act","respond","tribute","cost"}){
                    packet.view.ask=new Asked{kind=kind};
                    var dropped=new DropPlan{id=1,goal=new Goal(null,true)};
                    plan=dropped;
                    Verify(!MarkSent(false,RoomOrder.Play)&&!orderSent,"refused drop stays local");
                    Verify(kind=="act"||kind=="respond"?plan==null:plan==dropped,
                        "discard only an unconfirmed destination • "+kind);
                }
            }finally{
                (packet.view.ask,plan,toast,toastEnd,toastOnResult,arenaNotice)=before;
            }
        }
        void CheckInterruptedOrders()
        {
            Verify(RejoinAdvice((RoomOrder.Play,1,3),1,3,false,false)==ChooseAgain,"reselect missing command");
            Verify(RejoinAdvice((RoomOrder.Play,1,3),1,4,false,false)==CheckMoves,"inspect accepted command");
            Verify(RejoinAdvice((RoomOrder.Play,1,3),1,3,true,false)==null,"surrender wins race with play");
            Verify(RejoinAdvice((RoomOrder.Surrender,1,3),1,4,false,false)==ConcedeAgain,"surrender not sent");
            Verify(RejoinAdvice((RoomOrder.Rematch,1,46),1,46,true,false)==VoteAgain,"repeat missing vote");
            Verify(RejoinAdvice((RoomOrder.Rematch,1,46),1,46,true,true)==null,"do not repeat a vote");
            Verify(RejoinAdvice((RoomOrder.Rematch,1,46),2,0,false,false)==null,"new match clears hint");
        }
        static void CheckOnlineFormat()
        {
            string ticket=new string('b',128);
            const string code="AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA-AAAA";
            string sample=OnlineTunnel.Invite(ticket,code);
            Verify(OnlineTunnel.Parse(sample,out string endpoint,out string key)&&endpoint==ticket&&key==code,
                "Internet invitation round-trip");
            foreach(var bad in new[]{null,"",sample+"X",sample.Substring(1),sample.Replace('b','/'),
                sample.Replace('A','U'),sample.Replace('-','\n'),sample.Replace("MD1.","MD2."),"127.0.0.1:41235/"+code})
                Verify(!OnlineTunnel.Parse(bad,out _,out _),"reject malformed Internet invite");
            Verify(OnlineTunnel.ValidPort("1024")&&OnlineTunnel.ValidPort("65535")&&
                !OnlineTunnel.ValidPort("0001024")&&!OnlineTunnel.ValidPort("65536")&&!OnlineTunnel.ValidPort("1023")&&
                !OnlineTunnel.ValidPort("+41234")&&!OnlineTunnel.ValidPort("41234\n"),"local tunnel port bounds");
        }
        IEnumerator NetworkTest()
        {
            CheckOnlineFormat();
            bool internet=Option("-duelOnline")=="beta";
            string role=Option("-duelRole");
            bool host=role=="host",external=role=="external";
            Verify(host||external||role=="guest","room role");
            string root=role=="guest"?Path.GetDirectoryName(audit):audit;
            string note=external?Option("-duelLink"):Path.Combine(root,"room.once");
            profile.home=db.Preset(host?"meo":"ai-hoi");profile.away=db.Preset("meo");
            // The stand and graveyard differ from the skin, including a real choice of zero.
            // The external host is arena/lan/examples/lan_peer.rs.
            var home=external?new LanDecor(1,2,4,0):new LanDecor(3,DuelStage.AllDecor?6:2,0,4);
            var away=external?new LanDecor(1,3,0,3):new LanDecor(2,DuelStage.AllDecor?7:3,1,0);
            var own=host?home:away;
            var other=host?away:home;
            bool ExpectedStyles()=>Stone&&!stage.Cutting&&roomNear.Same(own)&&roomFar.Same(other)&&
                stage.FieldSkin(0)==StoneArt.Shown(own.skin)&&stage.FieldSkin(1)==StoneArt.Shown(other.skin)&&
                stage.PodiumStyle(0)==StoneArt.Shown(own.stand)&&stage.PodiumStyle(1)==StoneArt.Shown(other.stand)&&
                stage.RingStyle(0)==StoneArt.Shown(own.ring)&&stage.RingStyle(1)==StoneArt.Shown(other.ring)&&
                companions[0]==own.familiar&&companions[1]==other.familiar;
            profile.neon=false;profile.skin=profile.familiar=profile.stand=profile.ring=0;
            // Public clients can equip the chapter 1 and 3 companions. The
            // full decor QA keeps covering legacy IDs 6 and 7 on the same wire.
            if(!DuelStage.AllDecor)profile.completed|=1|4;
            profile.shortEffects=true;profile.reduced=true;
            // A real local game and its replay must survive hosting and joining.
            seedForTest=3419;StartGame(-1,true);EndDeal();Answer(Engine.Hint());FinishMoveSave();Home();
            var file=Journal.PathOf("table");
            string saved=File.ReadAllText(file),live=Engine.Save();
            yield return Drawn;
            yield return Press("ĐẤU VỚI BẠN");
            Verify(page==Place.Rooms,"room entry");
            Verify(LanTransport.VersionLabel?.Length==8&&roomInstallError==null,"matching local core and LAN");
            yield return CheckRoomAddresses();
            var local=addresses;
            var typed=manualIP;
            manualIP="";
            ApplyRoomAddresses(new List<LanAddress>(),false);
            yield return Drawn;Snap("no-wifi");
            // Capture the normal first visit with synthetic addresses only.
            ApplyRoomAddresses(new List<LanAddress>{
                new LanAddress("192.168.1.9","Wi-Fi",0),new LanAddress("10.1.2.3","Ethernet",0)},false);
            yield return Drawn;
            CheckInterruptedOrders();
            Verify(db.IsCurated(roomDeck)&&roomDeck==db.decks.Length+pickHome&&networkPage==0,"reviewed first network match");
            Snap("first-lobby");
            manualIP=typed;ApplyRoomAddresses(local,false);
            yield return CheckRoomReturn(own);
            bool full=Option("-duelPicks")=="verified";
            if(!full)yield return Press(StockLabel);
            if(full){
                yield return Press(FullArtLabel);
                yield return Press("Chọn "+(host?"Phong Ấn":"Đấu Đồ"));
                yield return Press("Xem từng lá");
                Verify(overlay==Overlay.Roster&&roster==db.PlayDeck(roomDeck),"room roster");
                Snap("lineup");yield return Press("Quay lại");
                yield return Press(StockLabel);
                Verify(roomDeck==profile.home,"stock choice survived");
                yield return Press(FullArtLabel);
                Verify(db.PlayDeck(roomDeck).id==(host?"verified-phong-an":"verified-dau-do"),"restored curated choice");
            }
            Verify(roomOutfit.Same(own),"lobby preview matches the four pieces sent");
            int openedWith=roomDeck;
            string sentInvite=null;
            if(internet){
                Verify(!external&&onlineAvailable,"Internet beta requires companion helper and two clients");
                yield return Press(InternetTab);
                Verify(onlineRoom&&inviteField.Length==0,"switch networks without credentials");
                if(host){
                    yield return Press(InternetCopy.Create);
                    yield return NetworkWait(()=>roomInvite!=null,"Internet listen");
                    Verify(roomIP==OnlineTunnel.Loopback&&OnlineTunnel.Parse(roomInvite,out _,out _)&&
                        !controls.Exists(c=>c.label=="Hiện mã"),"private Internet host and masked invitation");
                    yield return Press("SAO CHÉP LỜI MỜI");
                    Verify(HasInviteFeedback&&inviteCopied&&auditRoomClipboard==roomInvite,"copy single Internet invite");
                    Snap("internet-host");
                    sentInvite=auditRoomClipboard;auditRoomClipboard=null;
                    using(var stream=new FileStream(note,FileMode.CreateNew,FileAccess.Write,FileShare.None))
                    using(var writer=new StreamWriter(stream,new UTF8Encoding(false)))writer.WriteLine(sentInvite);
                }else{
                    yield return Press("Vào phòng");
                    yield return NetworkWait(()=>File.Exists(note)&&new FileInfo(note).Length>=197,"receive Internet invite",90);
                    string received=ReadInvite(note);
                    auditRoomClipboard=received;
                    yield return Press("Dán lời mời");
                    Verify(onlineInvite==received,"paste single Internet invite");
                    auditRoomClipboard=received+"X";
                    yield return Press("Dán lời mời");
                    Verify(onlineInvite==null&&roomProblem==InternetCopy.Invalid,"bad paste retires previous Internet invite");
                    auditRoomClipboard=received;
                    yield return Press("Dán lời mời");
                    auditRoomClipboard=null;
                    Snap("internet-join");
                    yield return Press("VÀO PHÒNG");
                }
            }else if(host){
                enterIP=true;manualIP="127.0.0.1";
                yield return Drawn;Snap("host");
                // "Hủy chờ" takes the very place of this button.
                yield return HitTwice(Control("TẠO PHÒNG LAN"),"double click to host");
                Verify(RoomLocked,"a double click keeps the room it opens");
                yield return NetworkWait(()=>roomInvite!=null,"listen");
                yield return CheckInvitationLifetime();
                Verify(roomCode!=null&&!showCode&&roomPort>=1024,"one-time credential");
                Verify(InvitationSeconds>500&&InvitationSeconds<=600,"native invitation timer");
                Snap("waiting");
                Verify(!TryCopyInvite("demo",v=>{},()=>"old")&&
                    !TryCopyInvite("demo",v=>throw new IOException(),()=>"unused")&&
                    !TryCopyInvite("demo",v=>{},()=>throw new IOException()),"copy failures");
                yield return Press("Hiện mã");
                Verify(showCode,"show code");
                bool plain=false;
                G.Drawn=(source,rendered,area,style)=>plain|=rendered.StartsWith("7XYZ-",StringComparison.Ordinal);
                yield return Drawn;G.Drawn=CollectOldNames;
                Verify(plain,"room code keeps its letters");
                Back();yield return Drawn;
                Verify(!showCode&&overlay==Overlay.None&&roomInvite!=null,"first Escape hides host code");
                Back();yield return Drawn;
                Verify(overlay==Overlay.LeaveRoom,"second Escape asks before closing the host");
                Verify(!ReadyToQuit()&&overlay==Overlay.ConfirmQuit,"quit while waiting for a guest");
                yield return Drawn;
                yield return Press("Quay lại");
                Verify(overlay==Overlay.LeaveRoom&&ActiveInvitation,"cancel quit restores a live leave prompt");
                yield return Press("Quay lại");
                Verify(!showCode&&overlay==Overlay.None&&roomInvite!=null,"returning to lobby keeps code hidden");
                yield return Press("Hiện mã");
                OnApplicationFocus(false);
                Verify(!showCode,"hide code on focus loss");
                yield return Drawn;
                yield return Press("Hiện mã");
                yield return Press("SAO CHÉP LỜI MỜI");
                Verify(!showCode&&auditRoomClipboard==roomInvite,"copy and hide");
                Verify(HasInviteFeedback&&inviteCopied&&!HasToast&&ToastTop>818&&ToastTop+40<900,
                    "copy feedback stays below the lobby and version");
                Snap("copy-confirmation");
                double original=invitationUntil;
                invitationUntil=Time.realtimeSinceStartupAsDouble+37;
                yield return Drawn;
                Verify(InvitationSeconds>0&&InvitationSeconds<=37&&controls.Exists(c=>c.label=="SAO CHÉP LỜI MỜI"),"final minute");
                Snap("last-minute");
                invitationUntil=Time.realtimeSinceStartupAsDouble-.1;
                yield return Drawn;
                Verify(InvitationSeconds==0&&!HasInviteFeedback&&auditRoomClipboard==roomInvite&&
                    !controls.Exists(c=>c.label=="SAO CHÉP LỜI MỜI"||c.label=="Hiện mã"),"expired credentials");
                Snap("expired");
                invitationUntil=original;yield return Drawn;
                yield return Press("SAO CHÉP LỜI MỜI");
                sentInvite=roomInvite;
                var link=lan;
                Back();
                Verify(overlay==Overlay.LeaveRoom&&!ReadyToQuit()&&overlay==Overlay.ConfirmQuit,"quit before guest arrives");
                yield return Drawn;
                using(var stream=new FileStream(note,FileMode.CreateNew,FileAccess.Write,FileShare.None))
                using(var writer=new StreamWriter(stream,new UTF8Encoding(false)))writer.WriteLine(roomInvite);
                yield return NetworkWait(()=>frames.Count>0,"guest arrived during quit");
                Verify(lan==link&&RoomStarting&&!NetworkMatch&&overlay==Overlay.ConfirmQuit&&
                    roomInvite==null&&!HasInviteFeedback&&copyFeedbackUntil==0&&auditRoomClipboard==sentInvite,
                    "first state retires the invitation while both prompts are open");
                auditRoomClipboard=null;
                yield return Press("Quay lại");
                Verify(overlay==Overlay.LeaveRoom&&lan==link&&RoomStarting&&!NetworkMatch&&frames.Count>0,
                    "return to the active room with the first board still queued");
                yield return Press("Quay lại");
            }else{
                yield return Press("Vào phòng");Snap("join");
                yield return CheckRoomPaste();
                yield return NetworkWait(()=>File.Exists(note)&&new FileInfo(note).Length>=60,"receive invite",90);
                inviteField=ReadInvite(note);
                yield return Drawn;
                holdRoomInbox=!external;
                try {
                    yield return Press("VÀO PHÒNG");
                    if(!external)yield return CheckFirstRoomRecovery();
                }finally{holdRoomInbox=false;}
            }
            yield return RoomToss(host,host,external,internet?100:40);
            yield return NetworkWait(()=>NetworkMatch,"seats");
            if(internet){
                Verify(tunnel!=null&&onlineReady&&onlineInvite==null&&onlineRoom,"online connection active");
                Debug.Log("Internet beta connection active");
            }
            CheckRoomSeats();
            if(!host&&!external)Verify(!recovering&&!RoomInterrupted,"first state clears join retry");
            if(host&&File.Exists(note)&&ReadInvite(note)==sentInvite)File.Delete(note);
            Verify(page==Place.Arena&&roomRound==1&&roomSeat==(host?0:1),"role");
            Verify(inviteField==""&&roomCode==null&&roomInvite==null,"clear used invitation");
            yield return NewTable();
            Verify(ExpectedStyles(),"both stone halves, companions, stands and graveyards");
            if(!external)Verify(match.first==(host?0:1),"initial order");
            Verify(openedWith==roomDeck,"accepted deck choice");
            Snap("dealt");
            Verify(Mathf.CeilToInt(RoomSeconds(7000))==7&&Mathf.CeilToInt(RoomSeconds(7001))==8,"whole seconds on a stopped clock");
            float lastWarning=1.1f;
            Verify(ClockWarning(ref lastWarning,1)&&!ClockWarning(ref lastWarning,1.01f)&&!ClockWarning(ref lastWarning,1)&&
                ClockWarning(ref lastWarning,0)&&!ClockWarning(ref lastWarning,0),"one warning per second across sync and zero");
            Verify(Timed&&ClockLeft(0) is >200 and <=FullClock&&ClockLeft(1) is >200 and <=FullClock&&roomTicking==Board.actor,
                "the room clock "+(match.clock==null?"is missing":ClockLeft(0)+" / "+ClockLeft(1)+" for "+roomTicking)+
                " owner="+Board.active+" asked="+Board.actor+" rev="+Board.rev+" serial="+roomSerial);
            if(!external&&!Board.Over){
                CheckRejectedDrop();
                CheckFirstRoomHistory();
                Pop(Overlay.Pause);yield return Drawn;
                yield return Press("Xem bộ của bạn");
                Verify(overlay==Overlay.Roster&&roster==db.PlayDeck(openedWith)&&members.Count>0,"local starting list for this seat");
                Snap("room-starting-list");
                yield return Press("Quay lại");
                Verify(overlay==Overlay.Pause,"return from starting list to room");
                var priorRoomCheck=roomCheck;
                bool priorReduced=profile.reduced;
                yield return Press("Giảm chuyển động");
                Verify(overlay==Overlay.Pause&&stage.reduced!=priorReduced&&roomCheck==priorRoomCheck,"room toggle is local");
                yield return Press("Giảm chuyển động");
                Verify(stage.reduced==priorReduced&&roomCheck==priorRoomCheck,"restore motion without sending a command");
                Snap("room-motion");
                yield return Press("TRỞ LẠI BÀN");
                OpenStatus();yield return Drawn;
                Verify(overlay==Overlay.Status&&statusUnits.Count==0&&activeRules.Count==0,"empty opening on own side");
                yield return Press("ĐỐI THỦ");
                Verify(statusSeat==1&&statusUnits.Count==0&&activeRules.Count==0,"no private information in field effects");
                yield return Press("Về bàn đấu");
                yield return PendingRoomActions(host,root);
            }
            bool drop=false,photo=false;
            float deadline=Time.realtimeSinceStartup+210;
            while(!showResult){
                if(Time.realtimeSinceStartup>deadline||lan==null&&!Board.Over&&frames.Count==0)
                    throw new InvalidOperationException("Room stopped • "+Board.rev+" • "+roomProblem);
                Verify(Array.TrueForAll(Board.sides[1].hand,id=>id==-1)&&
                    Array.TrueForAll(Board.sides[1].extra,id=>id==-1),"private opponent hand");
                if(dealing)EndDeal();
                if(stage.Busy)stage.CancelScene();
                // A question nobody can use is passed by the game itself a moment later.
                if(canPlay&&SkippedReply<0&&Time.frameCount%2==0){
                    if(!drop&&Board.rev>=(host?9:3)&&lan!=null){
                        drop=true;
                        int previous=lanResumed;
                        bool missing=!host&&!external;
                        int before=Board.rev;
                        bool startsDrop=missing&&(packet.view.ask.kind is "act" or "respond" or "trigger" or "order");
                        if(missing){
                            if(startsDrop)plan=new DropPlan{id=packet.view.ask.id,goal=new Goal(null,true)};
                            // A cable pull in place of the submitted command models
                            // a transport that accepted the request but lost delivery.
                            Verify(MarkSent(lan.SimulateDrop(),RoomOrder.Play),"interrupt play");
                            sentChoice=packet.hint;GUIReset();
                            Verify(orderSent&&!canPlay,"pending before cable pull");
                        }else Verify(lan.SimulateDrop(),"disconnect");
                        Pop(Overlay.Pause);
                        yield return NetworkWait(()=>recovering||frames.Count!=0,"connection status in menu");
                        Verify(overlay==Overlay.Pause&&!RoomInput,"disabled while interrupted");
                        if(recovering){
                            Verify(RejoinSeconds>0&&RejoinSeconds<=45,"real reconnect countdown");
                            Verify(!RoomClockReady&&RoomElapsed(Time.realtimeSinceStartup-9)==0,"no game time during reconnect");
                            Snap("reconnecting");
                        }
                        ClosePopup();
                        yield return NetworkWait(()=>lanResumed>previous,"resume");
                        Verify(ExpectedStyles(),"resume keeps both fields, companions, stands and graveyards");
                        if(missing){
                            Verify(Board.rev==before&&!orderSent&&interrupted.order==RoomOrder.None&&
                                history[history.Count-1].label==ChooseAgain&&history[history.Count-1].side==LinkEvent&&
                                toast==ChooseAgain,"unconfirmed move can be reselected but never replayed");
                            if(startsDrop)Verify(plan==null,"lost drag cannot select a target after reconnect");
                            yield return Drawn;Snap("move-not-received");
                        }
                    }else{
                        int move=packet.hint;
                        Verify(move>=0&&move<Board.actions.Length,"legal choice");
                        if(!photo&&Board.rev>10){photo=true;Snap("mid");}
                        Answer(move);
                        Verify(orderSent&&!canPlay&&PhaseWait==ConfirmingMove,"block repeated submission • "+
                            orderSent+" "+canPlay+" "+PhaseWait+" • "+packet.view.ask.kind+" "+Picks[move].act+" • "+toast);
                        Answer(move);
                        lanCommands++;
                    }
                }
                yield return Drawn;
            }
            Verify(Board.Over&&Board.winner>=-1,"terminal position");
            if(Board.turn<3)CheckShortRoomTurns();
            else Verify(lanTurnChanges>=2,"LAN observed at least two changes of turn");
            Debug.Log("LAN round 1 • seat "+roomSeat+" • live turn changes "+lanTurnChanges+
                " • replies on rival turn "+lanAwayReplies+(Board.turn<3?" • short game projection checked":""));
            if(host){
                yield return NetworkWait(()=>!ReceiptMissing,"guest read round one");
                Verify(roomReceipt==(roomRound,Board.rev,Board.winner),"natural result confirmed");
            }else Verify(roomReceipt.round==0,"only the host gets a result receipt");
            if(drop)Verify(lanResumed>=1,"recovered");
            Verify(saved==File.ReadAllText(file)&&live==Engine.Save(),"separate table");
            Snap("result");
            Debug.Log("LAN round 1 • seat "+roomSeat+" • answers "+Board.rev+" • result "+Board.winner+" • resumes "+lanResumed);
            if(!external){
                yield return CheckRematchPicker();
                // In the stock run the guest explicitly picks a different group.
                // In the curated run both seats stay with reviewed artwork.
                if(!full&&!host)yield return Press("Sang "+FullArtLabel);
                int nextPick=roomDeck;
                Verify(StartingList==db.PlayDeck(openedWith),"changing a vote keeps the finished round deck");
                Verify(db.IsCurated(nextPick)==(full||!host),"rematch group before voting");
                // Host votes first. The guest votes without reading that vote,
                // then receives the opponent's ready frame ahead of its own.
                string guestWaiting=Path.Combine(root,"guest","vote.waiting");
                string hostVoted=Path.Combine(root,"vote.sent");
                if(host){
                    yield return NetworkWait(()=>File.Exists(guestWaiting),"guest preparing vote");
                    yield return Press("TÁI ĐẤU");
                    yield return NetworkWait(()=>myReady,"host vote");
                    Verify(!CanPickAgain&&!controls.Exists(c=>c.label=="Sau"||c.label=="Trước"||
                        c.label=="Sang "+FullArtLabel||c.label=="Sang "+StockLabel),"lock both pickers after voting");
                    File.WriteAllText(hostVoted,"ok");
                }else{
                    holdRoomInbox=true;
                    try {
                        File.WriteAllText(guestWaiting,"ok");
                        yield return NetworkWait(()=>File.Exists(hostVoted),"opponent voted");
                        yield return Press("TÁI ĐẤU");
                        Verify(orderSent&&!CanPickAgain,"freeze the submitted deck");
                    }finally{holdRoomInbox=false;}
                    yield return NetworkWait(()=>theirReady||roomRound==2,"opponent vote arrived");
                    Verify(roomRound==1&&!myReady&&theirReady&&orderSent&&!CanPickAgain,"do not acknowledge the wrong vote");
                }
                yield return RoomToss(host,!host,false,40);
                yield return NetworkWait(()=>roomRound==2,"rematch");
                if(dealing)EndDeal();
                Verify(match.first==(host?1:0)&&Board.rev==0&&roomDeck==nextPick,"swap and use submitted deck");
                Verify(StartingList==db.PlayDeck(nextPick),"starting list follows the new round");
                Verify(!orderSent&&!ResultKnown&&!ReceiptMissing,"clear previous outcome");
                Verify(ExpectedStyles(),"rematch keeps both fields, companions, stands and graveyards");
                yield return NetworkWait(()=>!dealing&&!stage.Busy,"ready after deal");
                Snap("again");
                int hostDeck=db.PlayIndex(full?"verified-meo":"sinh-vien");
                int guestDeck=db.PlayIndex(full?"verified-phong-an":"verified-meo");
                Verify(roomDeckLabels==RoomDeckLabels(host,hostDeck,guestDeck),"rematch labels follow accepted decks");
                string guestPaused=Path.Combine(root,"guest","surrender.waiting");
                string releaseGuest=Path.Combine(root,"result.release");
                if(host){
                    yield return NetworkWait(()=>File.Exists(guestPaused),"opposing surrender menu");
                    yield return Press(RoomLabel);
                    yield return Press("Xin thua ván này");
                    yield return Press("Quay lại");
                    Verify(overlay==Overlay.Pause,"cancel surrender");
                    yield return Press("Xin thua ván này");
                    // The rest of this test runs without films. Here the ending has to show.
                    profile.shortEffects=profile.reduced=false;Apply();
                    yield return Press("Xin thua");
                    bool ending=false;
                    yield return NetworkWait(()=>{
                        if(stage.Finale&&!ending&&stage.OutroTime>.4f){ending=true;Snap("ending");}
                        return showResult;
                    },"host surrender");
                    Verify(ending&&CardsOf(0)==0,"giving up in a room has its ending");
                    profile.shortEffects=profile.reduced=true;Apply();
                    Verify(AwaitingReceipt&&roomResult==(2,0,1),"wait for an actual guest poll");
                    yield return Press("Rời phòng");
                    Verify(overlay==Overlay.LeaveRoom&&AwaitingReceipt,"warn before dropping an unread result");
                    Snap("unconfirmed");
                    yield return Press("Quay lại");
                    Verify(!ReadyToQuit()&&overlay==Overlay.ConfirmQuit&&AwaitingReceipt,"pending result on application exit");
                    yield return Drawn;
                    yield return Press("Quay lại");
                    Verify(overlay==Overlay.None&&NetworkMatch&&AwaitingReceipt,"return to pending result");
                    File.WriteAllText(releaseGuest,"ok");
                    yield return NetworkWait(()=>!ReceiptMissing,"receipt after surrender");
                    Verify(roomReceipt==(2,0,1),"confirmed surrender with unchanged revision");
                }else{
                    yield return Press(RoomLabel);
                    Snap("current-decks");
                    yield return Press("Xin thua ván này");
                    holdRoomInbox=true;
                    try {
                        File.WriteAllText(guestPaused,"ok");
                        yield return NetworkWait(()=>File.Exists(releaseGuest),"host waits before exit");
                    }finally{holdRoomInbox=false;}
                    yield return NetworkWait(()=>ResultKnown,"opponent surrendered with menu open");
                    Verify(overlay==Overlay.Surrender&&!RoomInput&&!orderSent&&!Board.Over,"stale confirmation blocked");
                    Snap("updated");
                    // A result and a network outage can coexist in a stale
                    // confirmation. The countdown must remain visible too.
                    Verify(lan.SimulateDrop(),"disconnect with a pending result");
                    yield return NetworkWait(()=>recovering||catchUpFrames>0,"result reconnect pending");
                    if(recovering){
                        Verify(RoomNotice().Contains("KẾT QUẢ")&&RoomNotice().Contains("NỐI LẠI"),"both statuses");
                        Snap("reconnect-result");
                    }
                    yield return NetworkWait(()=>catchUpFrames>0,"rejoined with result");
                    yield return Press("Xem kết quả");
                }
                yield return NetworkWait(()=>showResult,"surrender");
                Verify(Board.winner==(host?1:0)&&Board.reason=="Xin thua","surrender mirrors");
                yield return NetworkWait(()=>frames.Count==0&&!recovering,"finish queued handshake");
                Verify(history.FindAll(line=>line.label=="Xin thua ván này.").Count==1,"exactly one surrender cue");
                Snap("surrender");
                string mark=Path.Combine(audit,"result.checked");
                File.WriteAllText(mark,"ok");
                yield return NetworkWait(()=>File.Exists(Path.Combine(host?Path.Combine(root,"guest"):root,"result.checked")),"both outcomes");
            }
            File.WriteAllLines(Path.Combine(audit,"public.trace"),lanTrace);
            Verify(live==Engine.Save()&&saved==File.ReadAllText(file),"offline state untouched");
            Home();
            Verify(!NetworkMatch&&lan==null&&tunnel==null&&onlineInvite==null&&page==Place.Home&&roomReceipt.round==0&&!ResultKnown,"release");
            yield return NetworkWait(()=>LanTransport.lan_running()==0,"worker exit",8);
            Debug.Log("LAN PASS • public positions "+lanTrace.Count+" • commands "+lanCommands);
        }
    }
}
