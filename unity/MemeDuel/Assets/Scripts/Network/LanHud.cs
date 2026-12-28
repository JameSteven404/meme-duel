using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        bool RoomInterrupted=>frames.Count==0&&(page==Place.Toss?toss?.Online==true&&(lan==null||recovering):NetworkMatch&&LinkDown&&!Board.Over);
        int RejoinSeconds=>Mathf.Max(0,Mathf.CeilToInt(rejoinUntil-Time.realtimeSinceStartup));
        string RejoinLabel=>"ĐANG NỐI LẠI   ·   "+RejoinSeconds+" s";
        const string PendingResultWarning="Chưa có xác nhận từ máy đối thủ. Nếu bạn rời ngay, người kia có thể bỏ lỡ kết quả cuối ván.";
        // Round one has no board yet. A confirmation covers the toss and
        // hides BrokenLink, so the status strip must carry its countdown.
        bool RoomStarting=>page==Place.Rooms&&(recovering||frames.Count>0)||
            page==Place.Toss&&toss?.Online==true&&(recovering||BoardWaits);
        // A dialog over the coin holds the board back while its clock already runs.
        bool BoardWaits
        {
            get{
                foreach(var e in frames)if(e.kind=="state")return true;
                return false;
            }
        }
        bool UnseenRoomResult=>ResultKnown&&(!NetworkMatch||!showResult&&!stage.FullOverlay);
        const string ConfirmingMove="Đang xác nhận nước đi…";
        string RoomWait=>recovering?"Đang nối lại…":lan==null?"Đã ngắt kết nối":
            frames.Count>0?"Đang cập nhật bàn…":orderSent?ConfirmingMove:"Đối thủ đang chọn…";
        string RoomNotice(){
            bool modal=overlay!=Overlay.None&&overlay!=Overlay.Surrender;
            bool result=(modal||overlay==Overlay.Surrender&&LinkDown)&&UnseenRoomResult;
            if(recovering||lan==null)return (result?"ĐÃ CÓ KẾT QUẢ   ·   ":"")+
                (recovering?RejoinLabel:"ĐÃ NGẮT KẾT NỐI");
            if(result)return "ĐÃ CÓ KẾT QUẢ   ·   TRỞ LẠI BÀN ĐỂ XEM";
            if(RoomStarting)return "ĐÃ GHÉP PHÒNG   ·   VÁN ĐẤU ĐÃ BẮT ĐẦU";
            return modal&&frames.Count>0?"BÀN ĐẤU VỪA CẬP NHẬT":null;
        }
        void RoomNoticeStrip()
        {
            if(!NetworkMatch&&!RoomStarting)return;
            string label=RoomNotice();
            if(label==null)return;
            // Keep status visible above a modal, a cut-in or the initial deal.
            var color=LinkDown||recovering?Sun:Mint;
            Border(R(504,8,592,32),Ink,color,8);
            Mid(R(520,8,560,32),label,15,color,Face.Bold,12);
        }
        // Above the far deck.
        // A healthy link is one dot on the menu button. Words appear only while a move is slow to arrive.
        float sentAt;
        void NetworkBanner()
        {
            if(!NetworkMatch||RoomInterrupted||showResult)return;
            if(LinkDown){RoomNoticeStrip();return;}
            if(stage.FullOverlay||stage.Spotlight||dealing)return;
            if(!orderSent)sentAt=uiTime;
            bool slow=orderSent&&uiTime-sentAt>1;
            var dot=new Vector2(Gear.xMax-9,Gear.yMax-9);
            Box(R(dot.x-9,dot.y-9,18,18),Ink,9);Box(R(dot.x-6,dot.y-6,12,12),slow?Sun:Mint,6);
            if(slow)Outlined(R(96,32,240,40),"ĐANG GỬI…",18,Sun,Face.Bold,TextAnchor.MiddleLeft);
        }
        void BrokenLink()
        {
            Box(R(0,0,1600,900),C(0x03071d,.76f));
            Border(R(416,272,768,360),Panel,recovering?Sun:Thin,19,2);
            Mid(R(456,304,688,72),recovering?RejoinLabel:"ĐÃ NGẮT KẾT NỐI",34,recovering?Sun:Ivory,Face.Smash);
            Text(R(472,400,656,88),recovering
                ?"Giữ trò chơi mở trên cả hai máy. Khi mạng trở lại, hai bên sẽ tiếp tục từ nước đã xác nhận."
                :roomProblem??"Phòng đã đóng.",20,Pale,Face.Plain,TextAnchor.MiddleCenter,true,16);
            if(Button(R(560,512,480,64),recovering?"Rời phòng":"Về sảnh",null,true,18)){
                if(recovering)Pop(Overlay.LeaveRoom);else Home();
            }
        }
        string RoomDeckLabel(int index)=>db.IsCurated(index)?"Đủ ảnh":"Bộ mẫu";
        string RoomDeckLabels(bool host,int home,int away)=>
            "Bạn  ·  "+RoomDeckLabel(host?home:away)+"        /        Đối thủ  ·  "+RoomDeckLabel(host?away:home);
        void RoomMenu()
        {
            Sheet(R(504,136,592,664),RoomText("PHÒNG LAN    /    VÁN "+roomRound));
            Mid(R(528,221,544,32),roomDeckLabels,16,Pale,Face.Bold);
            if(roomPing>=0&&!LinkDown)Right(R(816,160,168,32),RoomText("LAN  ·  "+(roomPing==0?"<1":roomPing.ToString())+" ms"),16,Mint);
            if(Button(R(552,256,496,56),"TRỞ LẠI BÀN",Mint,true,20,true))ClosePopup();
            if(Button(R(552,328,160,48),"Cách chơi"))Pop(Overlay.Help);
            if(ViewButton(R(720,328,160,48)))return;
            if(Button(R(888,328,160,48),"Cài đặt"))Pop(Overlay.Options);
            if(Button(R(552,400,240,56),"Nhật ký trận đấu",null,true,16))OpenLog();
            if(Button(R(808,400,240,56),"Xem bộ của bạn",null,StartingList!=null,16))ViewStartingList();
            if(Button(R(552,472,240,56),"Xem khu loại đối thủ",null,true,16))OpenPile(1,Zone.Out);
            if(MotionSwitch(R(808,472,240,56)))return;
            if(Button(R(552,544,496,56),"Xin thua ván này",Sun,RoomInput&&!Board.Over,18))Pop(Overlay.Surrender);
            if(Button(R(552,616,496,56),"Rời phòng"))Pop(Overlay.LeaveRoom);
            string status=recovering?"Giữ phòng mở trên cả hai máy để nối lại.":
                lan==null?(UnseenRoomResult?"Đã ngắt kết nối. Trở lại bàn để xem kết quả.":"Kết nối với người kia đã đóng."):
                AwaitingReceipt?"Đang chờ xác nhận từ máy đối thủ.":
                UnseenRoomResult?"Trở lại bàn để xem kết quả ván này.":
                frames.Count>0?"Trở lại bàn để xem cập nhật mới nhất.":
                Board.Over?"Trở lại bàn để xem kết quả.":"Đối thủ phải đợi nếu tới lúc bạn đáp trả.";
            Mid(R(536,680,528,48),status,16,LinkDown||AwaitingReceipt?Sun:Pale);
            Border(R(552,736,496,40),Ink,Thin,9);
            Mid(R(560,736,480,40),roomCheck,18,Mint,Face.Bold);
        }
        void SurrenderPrompt()
        {
            if(RoomInput&&!Board.Over&&!ResultKnown){
                Confirm("Xin thua ván này?","Đối thủ thắng ván này. Hai người vẫn có thể đổi bộ bài và tái đấu.","Xin thua",Concede);
                return;
            }
            // A confirmation is tied to the position that was visible when
            // the player opened it. Never submit a surrender on a newer one.
            bool ended=ResultKnown||Board.Over;
            Sheet(R(448,272,704,352),ended?"Ván đấu đã kết thúc":LinkDown?"Kết nối gián đoạn":"Bàn vừa thay đổi");
            string message=ended?"Đã có kết quả trong lúc bạn mở menu. Yêu cầu xin thua chưa được gửi.":
                LinkDown?"Yêu cầu xin thua chưa được gửi. Hãy xem lại bàn khi kết nối trở lại.":
                "Đã có nước mới. Hãy xem lại bàn rồi chọn Xin thua nếu bạn vẫn muốn nhường ván.";
            Para(R(496,392,608,112),message,21,Pale,Face.Plain,17);
            if(Button(R(496,520,608,56),ended?"Xem kết quả":"Trở lại bàn",Mint,true,19))
                overlay=returnTo=Overlay.None;
        }
        void RematchDeck(bool canChange)
        {
            // Arrows stay inside the chosen list, even at the first/last deck.
            // Only the group button can take a player out of the verified set.
            bool full=db.IsCurated(roomDeck);
            int start=full?db.decks.Length:0;
            int count=full?db.curated.Length:db.decks.Length;
            int index=roomDeck-start;
            if(Arrow(R(456,512,48,56),-1,canChange))PickRoomDeck(start+(index+count-1)%count);
            if(Arrow(R(888,512,48,56),1,canChange))PickRoomDeck(start+(index+1)%count);
            Mid(R(512,504,368,40),db.PlayDeck(roomDeck).name,22,Ivory,Face.Smash,15);
            Mid(R(512,544,368,24),RoomDeckLabel(roomDeck)+"   ·   "+(roomDeck-start+1)+" / "+count,16,full?Mint:Pale);
            if(Button(R(952,512,200,56),"Sang "+(full?StockLabel:FullArtLabel),null,canChange,16))
                PickRoomDeck(LastRoomDeck(!full));
        }
        void NextRoundPanel()
        {
            if(lan==null){
                string message=roomProblem??"Người kia đã rời phòng.";
                if(ReceiptMissing)message+=" Chưa rõ người kia đã nhận kết quả chưa.";
                Text(R(448,512,704,80),message,18,Pale,Face.Plain,TextAnchor.MiddleCenter,true,14);
                if(Button(R(456,616,696,56),"Về sảnh"))Home();
                return;
            }
            bool canChange=CanPickAgain;
            RematchDeck(canChange);
            string label=recovering?RejoinLabel:AwaitingReceipt?"Đang gửi kết quả. Hãy giữ phòng mở.":
                orderSent?"Đang xác nhận bộ bài…":retryVote?VoteAgain:theirReady?"Người kia đã sẵn sàng":
                myReady?"Đã chọn bộ. Đợi bạn đấu…":roomSeat==0?"Bạn đấu đã nhận kết quả. Ván sau tung xu lại.":"Tái đấu sẽ tung xu lại";
            Mid(R(456,568,688,40),label,16,recovering||AwaitingReceipt||retryVote?Sun:theirReady?Mint:Pale);
            if(MainButton(R(456,624,384,56),myReady?"Đã sẵn sàng":orderSent?"Đang gửi…":"TÁI ĐẤU",Mint,canChange,21))RequestRematch();
            if(Button(R(864,624,288,56),"Rời phòng")){
                if(AwaitingReceipt||recovering||myReady||orderSent||frames.Count>0)Pop(Overlay.LeaveRoom);
                else Home();
            }
        }
    }
}
