using UnityEngine;
using System;
using System.Collections.Generic;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        CollectionRoom libraryRoom;
        void OpenLibrary(bool edit)
        {
            returnPlace=page;
            var clock=isAudit&&scenario=="performance"?System.Diagnostics.Stopwatch.StartNew():null;
            double examplesMs=0,indexMs=0;
            if(libraryRoom==null){
                examples=new AlbumExamples(db);
                if(clock!=null)examplesMs=clock.Elapsed.TotalMilliseconds;
                libraryRoom=new CollectionRoom(db,prints,examples,ShowExample,OpenClipRoom);
                if(clock!=null)indexMs=clock.Elapsed.TotalMilliseconds-examplesMs;
            }
            libraryRoom.Open(profile.home,profile.custom,edit);
            Change(Place.Library);
            if(clock!=null)Debug.Log(FormattableString.Invariant(
                $"Library setup (ms) • examples {examplesMs:0.0} • index {indexMs:0.0} • open {clock.Elapsed.TotalMilliseconds-examplesMs-indexMs:0.0}"));
        }
        void EscapeLibrary(){if(!libraryRoom.Escape())Change(returnPlace);}
        void DrawLibrary()
        {
            libraryRoom.CurrentReaderScale=profile.readerScale;
            libraryRoom.Draw(()=>Change(returnPlace),deck=>{
                int previous=profile.home;var custom=profile.custom;
                int pos=Array.FindIndex(db.decks,d=>d.id==deck.id);
                if(pos>=0){profile.home=pos;profile.custom=null;}
                else profile.custom=deck.Copy();
                if(!SaveProfile()){profile.home=previous;profile.custom=custom;return;}
                Tell(DuelLanguage.Keep("Đã chọn bộ "+DuelLanguage.DeckName(deck.name)+"."));
                if(returnPlace==Place.Chapters)Change(returnPlace);else GoSetup();
            },OpenFraming);
        }
        void Sheet(Rect r,string title,bool close=true,float titleWidth=0,bool verbatim=false)
        {
            Border(r,C(0x101629),C(0x44568c),8,2);
            Box(R(r.x+2,r.y+2,r.width-4,80),C(0x323e6f),6);
            Text(R(r.x+48,r.y+11,(titleWidth>0?Mathf.Min(titleWidth,r.width-173):r.width-173)+13,62),title,26,Color.white,Face.Bold,TextAnchor.MiddleLeft,false,17,verbatim);
            if(close&&Button(R(r.xMax-96,r.y+18,48,48),"×",null,true,34))ClosePopup();
        }
        bool MotionSwitch(Rect area)
        {
            Border(area,Hot(area)?Card:Night,profile.reduced?Mint:Thin,9,2);
            var state=R(area.xMax-79,area.center.y-18,67,36);
            Text(R(area.x+12,area.y,area.width-97,area.height),"Giảm chuyển động",17,Ivory,
                Face.Bold,TextAnchor.MiddleLeft,true,13);
            Box(state,profile.reduced?Mint:Card,7);
            Mid(state,profile.reduced?"Bật":"Tắt",16,profile.reduced?Ink:Ivory,Face.Bold,12);
            if(!Hit(area,"Giảm chuyển động"))return false;
            profile.reduced=!profile.reduced;
            Apply();SaveProfile();
            return true;
        }
        void Popup()
        {
            if(!LogAside)Box(R(0,0,1600,900),C(0x000417,.73f));
            switch(overlay){
                case Overlay.LeaveFraming:
                    Confirm("Bỏ thay đổi ảnh?","Ảnh đang căn chưa được lưu. Bạn có thể quay lại để tiếp tục chỉnh.","Bỏ thay đổi",CloseFraming);break;
                case Overlay.ConfirmQuit:
                    Confirm("Thoát Meme Duel?",AwaitingReceipt?PendingResultWarning:QuitText(),
                        Unsaved?"Thoát và bỏ thay đổi":"Thoát game",ExitGame,AwaitingReceipt);break;
                case Overlay.Training: PracticeSheet();break;
                case Overlay.ConfirmTraining:
                    Confirm("Tập lại từ đầu?",page!=Place.Arena&&olderTraining
                        ?"Bài tập mới sẽ thay ván cũ của bộ này. Ván tự do và cốt truyện vẫn được giữ."
                        :"Ván tập của bộ này sẽ bắt đầu lại ở nước đầu tiên. Ván đấu tự do và cốt truyện vẫn được giữ.","Tập lại",()=>{if(page==Place.Arena)RestartMatch(false);else StartPractice(trainingPick);});break;
                case Overlay.ConfirmNew:
                    Confirm("Bắt đầu ván mới?","Bạn còn một ván đang chơi trong chế độ này. Ván mới sẽ thay bản lưu đó.","Chơi ván mới",()=>{if(page==Place.Arena)RestartMatch(false);else StartGame(episode,true,queuedAnswer);});break;
                case Overlay.Abandon:
                    Confirm("Rời khi chưa lưu?", "Nước vừa đi hoặc phần thưởng mới có thể mất. Bạn có thể quay lại để thử lưu lần nữa.",
                        "Rời không lưu",()=>{needsSave=false;Home();});break;
                case Overlay.EndTurn:
                    Confirm("Kết thúc lượt?","Bạn vẫn còn nước đi trên sân. Bạn muốn chuyển lượt cho đối thủ ngay?","Kết thúc lượt",()=>Do(Verb("end")));break;
                case Overlay.LeaveRoom:
                    if(AwaitingReceipt)Confirm("Đang chờ xác nhận",PendingResultWarning,"Vẫn rời phòng",Home,true);
                    else Confirm(RoomText("Rời phòng LAN?"),RoomText("Kết nối với người kia sẽ đóng. Ván LAN không được lưu để chơi lại."),"Rời phòng",Home);
                    break;
                case Overlay.Surrender:
                    SurrenderPrompt();break;
                case Overlay.Pause:
                    if(NetworkMatch){RoomMenu();break;}
                    // Back to the duel, then what can be read, then the ways out.
                    bool unsaved=needsSave&&!string.IsNullOrEmpty(saveIssue);
                    Sheet(R(504,168,592,560),"TẠM DỪNG");
                    if(Button(R(552,280,496,64),"TIẾP TỤC",unsaved?Mint:Sun,true,22,true))ClosePopup();
                    if(Button(R(552,368,244,48),"Cách chơi",null,true,16))Pop(Overlay.Help);
                    if(ViewButton(R(804,368,244,48)))return;
                    if(Button(R(552,424,244,48),"Nhật ký trận đấu",null,true,16))OpenLog();
                    if(Button(R(804,424,244,48),"Xem bộ của bạn",null,StartingList!=null,16))ViewStartingList();
                    if(Button(R(552,480,244,48),"Xem khu loại đối thủ",null,true,16))OpenPile(1,Zone.Out);
                    if(Button(R(804,480,244,48),"Cài đặt",null,true,16))Pop(Overlay.Options);
                    if(MotionSwitch(R(552,536,496,48)))return;
                    float exits=(496-8*(unsaved?2:1))/(unsaved?3f:2f);
                    if(studying){
                        if(Button(R(552,616,exits,64),"Tập lại bài này",null,true,16)){StartStudy(0,true);return;}
                        if(Button(R(1048-exits,616,exits,64),"Danh sách bài",null,true,17))LeaveStudy(false);
                        break;
                    }
                    if(Button(R(552,616,exits,64),"Đấu lại từ đầu",null,true,16)&&RematchAllowed()){
                        if(Training){trainingPick=db.Preset(match.practice);Pop(Overlay.ConfirmTraining);}
                        else {queuedAnswer=match.answer;Pop(Overlay.ConfirmNew);}
                    }
                    if(unsaved&&Button(R(560+exits,616,exits,64),"Rời không lưu",null,true,16))Pop(Overlay.Abandon);
                    if(Button(R(1048-exits,616,exits,64),unsaved?"Thử lưu lại":Fresh?"VỀ SẢNH":"LƯU VÀ VỀ SẢNH",unsaved?Sun:(Color?)null,true,17)&&(Fresh||SaveGame()))Home();
                    break;
                case Overlay.Options: Options();break;
                case Overlay.Language: Languages();break;
                case Overlay.Help: Help();break;
                case Overlay.Inspect: Detail();break;
                case Overlay.Pile: Pile();break;
                case Overlay.Roster: Roster();break;
                case Overlay.Materials: Payments();break;
                case Overlay.Chain: ChainSheet();break;
                case Overlay.Souvenirs: Souvenirs();break;
                case Overlay.Status: FieldStatus();break;
                case Overlay.Log: LogPanel();break;
            }
            if(overlay!=Overlay.None&&(NetworkMatch||RoomStarting))RoomNoticeStrip();
        }
        void Confirm(string title,string body,string ok,Action act,bool preferBack=false)
        {
            Sheet(R(448,272,704,352),title);
            Para(R(496,392,608,112),body,22,Pale,Face.Plain,17);
            if(Button(R(496,528,248,48),"Quay lại",preferBack?Mint:(Color?)null))ClosePopup();
            if(Button(R(768,528,336,48),ok,preferBack?(Color?)null:Sun,true,19)){
                overlay=Overlay.None;returnTo=Overlay.None;act();
            }
        }
        void Options()
        {
            Sheet(R(272,56,1056,792),"CÀI ĐẶT",false);
            LanguageButton(R(928,72,288,48));
            if(overlay!=Overlay.Options)return;
            if(Button(R(1232,72,48,48),"×",null,true,34)){ClosePopup();return;}
            SettingsTab(0,"Âm thanh");
            SettingsTab(1,"Hiển thị");
            SettingsTab(2,"Trận đấu");
            Border(R(320,240,960,384),C(0x101e41),Thin,12);
            for(int i=1;i<SettingsRows;i++)Box(R(344,240+384f*i/SettingsRows,912,1),Thin);
            string hint=settingsTab==0?SoundOptions():settingsTab==1?DisplayOptions():DuelOptions();
            SettingsFooter(hint);
        }
        bool Toggle(int row,string name,string no,string yes,ref bool value)
        {
            var area=SettingsRow(row,name);
            bool prior=value;
            if(SettingsChoice(area,0,2,no,!value))value=false;
            if(SettingsChoice(area,1,2,yes,value))value=true;
            return prior!=value;
        }
        void Volume(int row,string label,ref float value)
        {
            var area=SettingsRow(row,label);
            var track=R(area.x+66,area.y,area.width-230,area.height);
            var grip=R(track.x-10,track.y,track.width+20,track.height);
            int percent=Mathf.RoundToInt(value*100);
            bool less=Arrow(R(area.x,area.y,48,48),-1,percent>0);
            bool more=Arrow(R(area.xMax-48,area.y,48,48),1,percent<100);
            if(less||more)AdjustVolume(ref value,percent+(less?-5:5),true);
            if(Hit(grip,"Âm lượng",true)){
                // Pointer probes model a complete click. A real drag keeps the
                // same channel even if the pointer leaves the original row.
                volumeDrag=Probe.HasValue?-1:row;
                AdjustVolume(ref value,VolumePercent(track,Mouse.x),Probe.HasValue);
            }
            var e=Event.current;
            if(volumeDrag==row&&e.button==0&&(e.type==EventType.MouseDrag||e.type==EventType.MouseUp)){
                AdjustVolume(ref value,VolumePercent(track,Mouse.x),false);
                if(e.type==EventType.MouseUp)EndVolumeDrag();
                ConsumePointer();e.Use();
            }
            bool hot=Hot(grip)||volumeDrag==row;
            Color color=profile.muted?Mute:Mint;
            float center=track.center.y,knob=track.x+track.width*value;
            Box(R(track.x,center-5,track.width,10),Steel,5);
            Box(R(track.x,center-5,track.width*value,10),color,5);
            if(hot)Box(R(knob-17,center-17,34,34),Alpha(color,.20f),17);
            Border(R(knob-10,center-10,20,20),hot?Ivory:color,Ink,10,2);
            Mid(R(area.xMax-144,area.y,88,area.height),Mathf.RoundToInt(value*100)+"%",20,profile.muted?Mute:Ivory,Face.Bold);
        }
        static readonly string[] lessons={"Mục tiêu","Đặt và gọi bài","Giao tranh","Đáp trả","Bộ phụ","Lối chơi khác","Phối hợp","Thao tác"};
        static readonly string[] guidance={
            "Mỗi bên có 8.000 LP và 5 lá trên tay. Bạn thắng khi LP của đối thủ về 0 hoặc khi họ phải rút mà bộ bài đã hết. Bộ Phong Ấn còn có cách thắng riêng.\n\nĐầu lượt của mình, bạn rút 1 lá. Lượt đầu tiên chưa được tấn công. Nút tròn bên phải bàn cho biết ai đang đi. Nút xanh dương có mũi tên chỉ xuống: lượt của bạn. Nút đỏ có mũi tên chỉ lên: lượt đối thủ.",
            "Kéo lá tới ô muốn đặt rồi thả. Chọn công, thủ, úp hoặc kích hoạt trong các lệnh hiện ra. Nhấn Esc để hủy. Bạn cũng có thể bấm lá rồi bấm lệnh để tự xếp, hoặc kéo thẳng nút lệnh tới ô muốn đặt.\n\nQuái ở hàng trước, phép và bẫy ở hàng sau. Thường bạn cần hiến tế 1 quái để gọi quái cấp 5–6 và 2 quái để gọi quái từ cấp 7 trở lên. Bẫy chưa dùng được trong lượt vừa úp.",
            "Từ lượt 2, bấm nút tròn bên phải bàn rồi chọn “Vào giao tranh”. Kết thúc lượt cũng bằng nút đó. Bấm quái ở thế công, chọn “Tấn công” rồi bấm quái địch. Bạn cũng có thể kéo quái đến mục tiêu. Nếu đối thủ không có quái, kéo đến linh thú của họ để đánh trực tiếp.\n\nCông ở bên trái, thủ ở bên phải. So công với công nếu cả hai ở thế công. Nếu quái địch nằm ngang, so công của bạn với thủ của nó. Sau đó có thể chọn “Sang Chính 2”.",
            "Lá có viền sáng xanh là lá dùng được ngay. Bấm trực tiếp vào lá, rồi chọn lệnh. Khi được hỏi, bạn có thể chọn “Không đáp trả” để bỏ qua.\n\nKhi bạn đáp trả trong lượt đối thủ, họ vẫn giữ lượt. Bạn trả phí trước và không được hoàn phí nếu hiệu ứng bị chặn. Chuỗi được xử lý từ mắt xích cuối về đầu.",
            "Mở Bộ phụ, chọn lá sáng, bấm lệnh rồi bấm từng nguyên liệu. Bấm lại để bỏ chọn. Xem kỹ chi phí trước khi xác nhận. Đồng bộ cần đúng một Tuner và tổng cấp khớp. Xyz thường chồng quái cùng cấp. Link vào ô chung hoặc ô có mũi tên trỏ tới.\n\nDung hợp có thể dùng quái ngửa hoặc dùng cả tay qua phép Dung hợp. Xem Điều kiện trong phần chi tiết của từng lá.",
            "Nghi lễ dùng phép, quái đích và nguyên liệu trên tay hoặc trên sân. Đặt hai thang con lắc ở hai mép hàng hỗ trợ để gọi quái có cấp nằm giữa hai thang.\n\nĐủ sáu mã Phong Ấn khác nhau trên tay và trên sân ngửa của bạn thì thắng ngay. Nếu cuối lượt có quá 6 lá, bạn chọn lá bỏ xuống mộ cho tới khi còn 6.",
            "Hai lá tính là cùng chủ đề nếu trùng chủ đề, cùng hệ hoặc có chung một nhãn nhóm. Hệ Trung lập không tự nối các lá. Khi cần khác hệ, hãy so hai hệ chính.\n\nTrong Kho bài, bấm Phóng to rồi chọn Lá phối hợp. Hãy kiểm tra thêm cấp, vị trí và điều kiện trên từng lá. Bấm vào ảnh lớn để xem mặt sau.",
            "Bấm phải vào một lá để đọc lớn. Dùng phím 1–9 chọn lá trên tay, H gợi ý, Enter xác nhận và Esc quay lại. Phím cách bỏ qua màn triệu hồi, F11 đổi toàn màn hình.\n\nTự do và cốt truyện có hai bản lưu riêng. Ở phòng LAN, máy chủ xử lý nước đi. Mất mạng thì cả hai cứ giữ phòng mở để nối lại trong 45 giây. Ván LAN không lưu khi rời phòng."
        };
        void Help()
        {
            Sheet(R(248,136,1104,632),"CÁCH CHƠI");
            for(int n=0;n<lessons.Length;n++)
                if(Tab(R(296,248+56*n,256,48),lessons[n],helpPage==n))helpPage=n;
            Text(R(600,256,672,56),lessons[helpPage],31,Mint,Face.Smash);
            Para(R(600,328,672,312),guidance[helpPage],22,Ivory,Face.Plain,16);
            if(Button(R(1040,656,264,64),helpPage<lessons.Length-1?"Tiếp theo":"Đã rõ",Sun,true,19,true)){
                if(helpPage<lessons.Length-1)helpPage++;else{helpPage=0;ClosePopup();}
            }
        }
        bool seeSource;
        int detailPiece;
        // The largest type, down to 18, that leaves room for the effect and for the way to summon under it.
        // Both rectangles end with their words.
        static (Rect body,int size,Rect rule,int small) DetailRules(string text,string condition)
        {
            const float w=754,room=372;
            int size=30,low=18;
            float Body(int px)=>Tall(text,px,w)+3;
            float Rule(int px)=>condition.Length==0?0:Tall(condition,Math.Max(16,px-4),w)+3;
            float gap=condition.Length==0?0:48;
            while(low<size){
                int px=(low+size+1)/2;
                if(Body(px)+gap+Rule(px)<=room)low=px;else size=px-1;
            }
            var body=R(649,372,w,Mathf.Min(Body(size),room));
            var rule=R(649,body.yMax+gap,w,Rule(size));
            rule.yMax=Mathf.Min(rule.yMax,372+room);
            return (body,size,rule,Math.Max(16,size-4));
        }
        void Detail()
        {
            int id=seeSource?detailPiece:inspectId;
            var card=db.cards[id];
            const float x=633,w=786;
            Sheet(R(128,48,1339,800),seeSource?"GỐC MEME":"CHI TIẾT LÁ BÀI");
            var print=R(176,152,408,664);
            if(seeSource){
                Picture(print,prints.MovingFace(id,false)??prints.Reference(id),null,17);
                if(DuelLanguage.Native)prints.DrawCardLanguage(print,id);
                detailPiece=db.Evidence(id).Draw(x,154,w,577,db,prints,id);
                if(Button(R(x,768,w,48),"Về chi tiết lá",null,true,18))seeSource=false;
                return;
            }
            prints.InspectFace(print,id,false);
            Text(R(936,72,408,40),"Kéo lá để nghiêng",17,Mint,Face.Bold,TextAnchor.MiddleRight,false,13);
            var accent=card.kind=="trap"?C(0xff96c8):card.kind=="spell"?Mint:Sun;
            string words=DuelLanguage.Exact(card.text),condition=string.IsNullOrWhiteSpace(card.recipe)?"":DuelLanguage.Exact(card.recipe);
            var rules=DetailRules(words,condition);
            float end=condition.Length>0?rules.rule.yMax:rules.body.yMax,air=Mathf.Min(24,(744-end)/4);
            Text(R(x,153,490,32),card.original.code+"    /    "+card.original.rarity+"    /    "+DuelLanguage.Exact(card.kind=="monster"?Clans.Name(card):card.Kind),18,Mint,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
            Right(R(x+493,153,w-493,32),card.GroupNames,17,Sky,Face.Bold,11);
            // A short effect leaves room, and that room goes between the groups.
            Text(R(x,184+air,w,64),card.Name,40,Ivory,Face.Smash,TextAnchor.MiddleLeft,true,17);
            // Every fact is a small word over its value, on one line across the sheet.
            float fact=x,line=256+2*air;
            void Fact(float width,string word,string value)
            {
                if(fact>x)Box(R(fact-12,line+4,1,48),Thin);
                Text(R(fact,line,width-24,22),word,15,Pale,Face.Plain,TextAnchor.MiddleLeft,false,11);
                Text(R(fact,line+24,width-24,32),value,24,accent,Face.Bold,TextAnchor.MiddleLeft,false,13);
                fact+=width;
            }
            if(card.kind=="monster"){
                Fact(120,card.style=="link"?"Link":card.style=="xyz"?"Hạng":"Cấp",card.level.ToString());
                Fact(120,"Công",card.atk.ToString());
                if(card.style!="link")Fact(120,"Thủ",card.def.ToString());
            }else Fact(240,"Loại",card.Net);
            Fact(213,"Vai trò",card.role);
            Fact(213,"Chủ đề",card.theme);
            float down=3*air;
            rules.body.y+=down;rules.rule.y+=down;end+=down;
            Border(R(x,328+down,w,end+8-328-down),Night,Thin,6);
            Text(R(x+16,340+down,w-32,28),RuleTag(card),17,Mint,Face.Bold);
            Text(rules.body,words,rules.size,Ivory,Face.Plain,TextAnchor.UpperLeft,true,18,true);
            if(condition.Length>0){
                Box(R(x+16,rules.rule.y-40,w-32,1),Thin);
                Text(R(x+16,rules.rule.y-32,w-32,28),"Triệu hồi và quy tắc",17,Mint,Face.Bold);
                Text(rules.rule,condition,rules.small,Pale,Face.Plain,TextAnchor.UpperLeft,true,16,true);
            }
            float keys=end+24+air;
            if(Button(R(x,keys,385,48),"Gốc meme",null,true,18)){detailPiece=id;seeSource=true;return;}
            if(Button(R(x+401,keys,385,48),"Quay lại",null,true,18))ClosePopup();
        }
        void Pile()
        {
            int side=pileSide;var p=Board.sides[side];
            var z=pileZone;
            string title=z==Zone.Extra?"Bộ phụ":z==Zone.Grave?"Mộ":"Khu loại";
            Sheet(R(72,56,1456,792),title+"    /    "+(side==0?"Bạn":"Đối thủ"));
            var visible=new List<(Zone,int,int,bool)>();
            void Add(Zone zone,int[] cards){
                for(int n=0;n<cards.Length;n++)if(cards[n]>=0){
                    bool valid=canChoose(zone,n);
                    visible.Add((zone,n,cards[n],valid));
                }
            }
            bool canChoose(Zone zone,int idx){
                if(Fresh)return human&&FirstPick(zone,side,idx)>=0;
                if(!human||side!=0)return false;
                if(zone==Zone.Grave)return choosingTarget&&AimAt(zone,side,idx)>=0;
                foreach(var a in Board.actions)if(Matches(a,zone,idx))return true;
                return false;
            }
            if(z==Zone.Extra){Add(z,p.extra);Add(Zone.High,p.high);}
            else if(z==Zone.Grave)Add(z,p.grave);else Add(z,p.@out);
            // The shelf starts with sourced faces. Let the viewer inspect the
            // entire original list on demand. Never filter a playable choice.
            int unverified=0;
            if(isReview&&archivePick>=0&&archivePick<reel.clips.Length&&side==0&&z==Zone.Extra){
                foreach(var item in visible)if(!prints.Matched(item.Item3))unverified++;
                if(unverified>0){
                    if(Button(R(968,80,216,40),"Đã khớp  ·  "+(visible.Count-unverified),!showAllPrints?(Color?)Mint:null,true,17)){
                        showAllPrints=false;pilePage=0;
                    }
                    if(Button(R(1192,80,224,40),"Đủ bộ  ·  "+visible.Count,showAllPrints?(Color?)Mint:null,true,17)){
                        showAllPrints=true;pilePage=0;
                    }
                    if(!showAllPrints)visible.RemoveAll(item=>!prints.Matched(item.Item3));
                }
            }
            visible.Sort((a,b)=>a.Item4==b.Item4?a.Item2.CompareTo(b.Item2):b.Item4.CompareTo(a.Item4));
            int pages=Math.Max(1,(visible.Count+15)/16);
            pilePage=Scroll(R(112,160,1376,560),pilePage,pages);
            if(visible.Count==0)Mid(R(208,368,1192,80),unverified>0?"Chưa có ảnh đã khớp. Bấm Đủ bộ để đọc các lá.":"Chưa có lá công khai ở đây.",23,Pale);
            for(int n=0;n<16;n++){
                int k=16*pilePage+n;
                if(k>=visible.Count)break;
                var (zone,i,id,valid)=visible[k];
                var r=R(120+174*(n%8),167+284*(n/8),141,227);
                if(valid||Hot(r))Box(Inset(r,-5),valid?Mint:Sun,10);
                prints.DrawFace(r,id,7);
                string status=valid?Fresh?"Dùng được":(zone==Zone.Grave?"Chọn đích":"Chọn gọi"):zone==Zone.High?"Thang ngửa":"Xem lá";
                bool pending=unverified>0&&!prints.Matched(id);
                if(pending)status=prints.PrivateArt(id)?"Ảnh riêng":prints.Pending(id)?"Chờ ảnh":"Cần đối chiếu";
                Mid(R(r.x-6,r.yMax+7,r.width+12,27),status,14,pending?Sun:valid?Mint:Pale);
                if(valid&&zone!=Zone.Grave&&HoldCard(r,zone,side,i,id,true))return;
                if(Hit(r,db.Name(id))){
                    if(valid){
                        int asked=Asks?faces.IndexOf(FirstPick(zone,side,i)):-1;
                        ClosePopup();
                        if(asked>=0){GUIReset();reply=asked;}
                        else if(zone==Zone.Grave&&!Fresh){
                            // A click on a marked grave target is an explicit confirmation.
                            // Resolve it after dismissing a paused drawing/phase transition.
                            int action=AimAt(zone,side,i);
                            if(stage.Busy)stage.CancelScene();
                            Do(action);
                        }
                        else Select(zone,side,i);
                    }else Inspect(id);
                    return;
                }
                if(Hit(r,null,true,1)){Inspect(id);return;}
            }
            pilePage=G.Page(R(120,756,256,48),pilePage,pages);
            string hint=unverified>0?(showAllPrints?"Chọn một lá rồi bấm Gốc meme để xem phần còn thiếu.":
                "Còn "+unverified+" lá chờ ảnh hoặc nguồn. Chọn Đủ bộ để xem cả danh sách."):
                "Chuột phải để đọc chi tiết. Viền bạc hà là lựa chọn hợp lệ.";
            Text(R(408,756,784,48),hint,16,Pale);
            if(Button(R(1256,768,224,48),"Quay lại",null))ClosePopup();
        }
    }
}
