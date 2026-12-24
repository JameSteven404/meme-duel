using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        bool spinPet,settingsAway,freePending,storyPending;
        int petCue,deckPage,chaptersPick;
        static readonly string[] PetNotes={
            "Bình luận viên tam thể. Ngồi đâu, chỗ đó thành bàn phím.",
            "Một chiếc máy chơi game đang học cách thổi nến.",
            "Đã mua trà. Có thể bình tĩnh trước mọi biến cố.",
            "Quán quân đua ghế văn phòng. Không ai chắc cậu ấy có bằng lái.",
            "Cún Shiba mê phá kỷ lục máy thùng.",
            "Lân con giữ nhịp cho đêm hội đèn lồng.",
            "Bạch tuộc đeo kính lặn, tám tay đón sóng.",
            "Thỏ phi hành gia mang một vì sao nhỏ."
        };
        static readonly string[] HeroNames={"Mướp Atlas","Bit Nova","Yuzu Zen","Quạc Nitro"};
        static readonly string[] CueNames={"Mừng ra bài","Cổ vũ","Tấn công","Mất LP","Hồi LP","Lật bẫy","Thắng","Thua","Chào"};
        // IMGUI adds glyphs on first measurement. Use short runs while the
        // player is reading the menu, not a whole font atlas in one frame.
        int labelBatch, labelOffset;
        const string Digits = "0123456789";
        const string Codes = "ABCDEFGHIJKLMNOPQRSTUVWXYZ" + Digits + "-";
        const string Titles = Codes + "abcdefghijklmnopqrstuvwxyz Đđàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệ" +
            "ìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ…·/×";
        static readonly (Face face, int px, string glyphs)[] MenuLabels = {
            (Face.Bold, 16, Titles),
            (Face.Bold, 14, Titles),
            (Face.Bold, 12, Codes),
            (Face.Bold, 13, "BỘ ĐANG XEM ×" + Digits),
            (Face.Bold, 17, Titles),
            (Face.Bold, 15, Titles),
            (Face.Plain, 15, Titles),
            (Face.Plain, 17, Titles),
            (Face.Smash, 37, "KHO BÀI"),
            (Face.Smash, 20, "SỬA BỘ"),
            (Face.Smash, 19, Titles),
            (Face.Bold, 18, Titles + "LÁ"),
        };
        void PrepareLabels()
        {
            if (Event.current.type != EventType.Repaint || Time.frameCount < 6 ||
                labelBatch == MenuLabels.Length || libraryRoom != null) return;
            var label = MenuLabels[labelBatch];
            int count = Math.Min(8, label.glyphs.Length - labelOffset);
            Width(label.glyphs.Substring(labelOffset, count), label.px, label.face);
            labelOffset += count;
            if (labelOffset == label.glyphs.Length) { labelBatch++; labelOffset = 0; }
        }

        void Landing()
        {
            PrepareLabels();
            bool lantern=profile.neon&&profile.skin==1;
            Picture(R(0,0,1600,900),Tile(lantern?"menu":"global-menu"));
            if(lantern)Box(R(0,0,626,900),C(0x07132b,.56f));
            const float x=Edge,w=496,half=(w-8)/2;
            Picture(R(x-8,32,64,64),Tile("duo"));
            Text(R(x+64,40,400,48),"MÙA 01    /    ĐẤU TRƯỜNG MEME",16,Ivory,Face.Bold);
            float dy=profile.reduced?0:Mathf.Sin(uiTime*1.31f)*3;
            var prev=GUI.matrix;
            G.Rotate(-5,new Vector2(x+230,214));
            Picture(R(x+8,90+dy,444,248),Tile("meme-duel-stack"));
            GUI.matrix=prev;
            bool beginner=string.IsNullOrEmpty(profile.lastLesson)&&(profile.lessonsDone?.Length??0)==0&&!storyPending&&!freePending;
            Text(R(x,344,w,32),beginner?"Lần đầu chơi? Học ngay trên bàn.":"RA BÀI. BẺ LÁI. BẬT CƯỜI.",22,Mint,Face.Bold,TextAnchor.MiddleLeft,false,16);
            // One gold way in, three more ways to play, then the rooms. Only a way to play carries an arrow.
            for(int i=0;i<4;i++){
                bool main=i==0,lesson=i==(beginner?0:1),story=i==(beginner?1:0);
                string way=lesson?"HƯỚNG DẪN CHƠI":story?storyPending?"TIẾP TỤC CÂU CHUYỆN":"CHƠI CỐT TRUYỆN":
                    i==2?freePending?"TIẾP TỤC ĐẤU TỰ DO":"ĐẤU TỰ DO":"ĐẤU VỚI BẠN";
                if(!Button(main?R(x,392,w,64):R(x,472+56*(i-1),w,48),way,main?Sun:(Color?)null,true,main?24:19,true))continue;
                if(lesson)OpenAcademy();
                else if(story){if(storyPending)LoadGame("chapter");else BeginLines(profile.unlocked,0);}
                else if(i==3)GoRooms();
                else if(freePending)LoadGame("table");
                else GoSetup(OpenVerified);
                return;
            }
            string[] rooms={"Kho bài","Linh thú","Trang trí sân","Xem triệu hồi","Ván đã chơi","Danh sách tập",
                freePending?"Chọn trận mới":OpenVerified?StockLabel:FullArtLabel,"Tra cứu luật"};
            for(int i=0;i<rooms.Length;i++){
                if(!Tab(R(x+(half+8)*(i%2),664+48*(i/2),half,40),rooms[i],false))continue;
                if(i==0)OpenLibrary(false);
                else if(i==1){wardrobeFromSetup=false;Change(Place.Mascots);}
                else if(i==2){stage.studioIndex=profile.familiar;TryField();}
                else if(i==3){clipPage=0;Change(Place.Archive);}
                else if(i==4){clipPage=RecordingShelf;Change(Place.Archive);RefreshRecordings();}
                else if(i==5)Change(Place.Chapters);
                else if(i==6)GoSetup(freePending?OpenVerified:!OpenVerified);
                else Pop(Overlay.Help);
                return;
            }
            Border(R(1008,24,560,80),C(0x0b1024,.94f),Thin,6);
            LanguageButton(R(1024,40,256,48));
            if(Button(R(1296,40,120,48),"Cài đặt",null,true,16))Pop(Overlay.Options);
            if(Button(R(1432,40,120,48),"Thoát",null,true,16))Pop(Overlay.ConfirmQuit);
        }
        void GoSetup(bool fullArt=false)
        {
            curatedMatch=fullArt;
            settingsAway=false;deckPage=profile.home/10;episode=-1;Change(Place.Setup);
        }
        // Every menu stands in front of the same wall, so the screens differ only in what they hold.
        void DarkBackdrop()=>Picture(R(0,0,1600,900),StoneArt.Wall());
        // Back, the name of the game, the name of the screen, then the two buttons every screen has.
        void Header(string caption,bool onRoom=false)
        {
            if(!onRoom)DarkBackdrop();
            Box(R(0,0,1600,112),C(0x101629,onRoom?.80f:.92f));Box(R(0,110,1600,2),Thin);
            if(Arrow(R(Edge,32,48,48),-1))Back();
            Picture(R(120,36,238,40),Tile("meme-duel"));
            Box(R(376,36,2,40),Thin);
            Text(R(400,28,832,56),caption,28,Ivory,Face.Bold);
            if(Button(R(1248,32,144,48),"Cách chơi",null,true,16))Pop(Overlay.Help);
            if(Button(R(1408,32,144,48),"Cài đặt",null,true,16))Pop(Overlay.Options);
        }
        void StockPicks(int selected)
        {
            for(int row=0;row<10;row++){
                int n=deckPage*10+row;
                if(n>=db.decks.Length)break;
                var plan=db.plans[n];
                var here=R(Edge,200+row*58,640,50);
                bool sel=n==selected&&(settingsAway||profile.custom==null);
                var col=settingsAway?Rose:Mint;
                Border(here,sel?Band:Hot(here)?Lit:Panel,sel?col:Thin,4,2);
                Mid(R(here.x+8,here.y,56,50),(n+1).ToString("00"),24,sel?col:Mute,Face.Number);
                Text(R(here.x+72,here.y,328,50),db.decks[n].name,18,sel?Ivory:Pale,Face.Bold,TextAnchor.MiddleLeft,false,14);
                if(!settingsAway&&Learned(n))Mid(R(here.x+400,here.y,80,50),"Đã tập",14,Mint);
                Right(R(here.x+488,here.y,136,50),plan.theme,16,sel?col:Pale,Face.Bold,12);
                if(Hit(here,"deck "+n)){
                    if(settingsAway)profile.away=n;
                    else{profile.home=n;profile.custom=null;}
                    selected=n;SaveProfile();
                }
            }
            int pages=(db.decks.Length+9)/10;
            deckPage=G.Page(R(Edge,Foot-48,224,48),deckPage,pages);
            deckPage=Scroll(R(Edge,200,640,572),deckPage,pages);
            if(Button(R(288,Foot-48,400,48),"Chỉnh bộ trong kho bài",null,true,17,true))OpenLibrary(true);
        }
        void SetupPanel()
        {
            Header("ĐẤU TỰ DO");
            if(Tab(R(624,32,176,48),StockLabel,!curatedMatch))curatedMatch=false;
            if(Tab(R(808,32,208,48),FullArtLabel,curatedMatch))curatedMatch=true;
            Right(R(1032,32,200,48),curatedMatch?"Meme đã đối chiếu":"Đã tập "+(profile.learned?.Length??0)+" / "+db.decks.Length+" bộ",16,Mint,Face.Bold,13);
            if(Tab(R(Edge,136,316,48),"Bộ của bạn",!settingsAway)){settingsAway=false;deckPage=profile.home/10;}
            if(Tab(R(Edge+324,136,316,48),"Bộ của máy",settingsAway)){settingsAway=true;deckPage=profile.away/10;}
            if(curatedMatch)FullArtPicks();
            else StockPicks(settingsAway?profile.away:profile.home);
            int home=curatedMatch?db.decks.Length+pickHome:profile.home;
            int away=curatedMatch?db.decks.Length+pickAway:profile.away;
            int selected=settingsAway?away:home;
            var own=curatedMatch?db.PlayDeck(home):profile.custom??db.PlayDeck(home);
            var d=settingsAway?db.PlayDeck(away):own;
            var selectedPlan=db.PlayPlan(selected);
            var example=CoverCard(selected,d);
            const float left=720,right=1552;
            Border(R(left,136,right-left,416),Panel,Thin,6,2);
            var face=R(left+24,160,229,368);
            prints.DrawFace(face,example,11);
            if(Hit(face,"Chi tiết chủ lực"))Inspect(example);
            const float x=1000,w=528;
            var accent=settingsAway?Rose:Mint;
            Text(R(x,160,256,24),settingsAway?"ĐỐI THỦ":"BỘ ĐANG CHỌN",16,accent,Face.Bold);
            ReviewCount(d,R(x+264,160,w-264,24),true);
            Text(R(x,192,w,56),DuelLanguage.DeckName(d.name),36,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,16,true);
            Text(R(x,256,w-176,48),d.main.Length+" lá chính    /    "+d.extra.Length+" lá phụ",18,Pale,Face.Bold);
            if(Button(R(x+w-160,256,160,48),"Xem từng lá",null,true,16))OpenRoster(d);
            Box(R(x,320,w,2),Thin);
            bool custom=!settingsAway&&!curatedMatch&&profile.custom!=null;
            Para(R(x,344,w,88),custom?"Bộ tự chọn. Nhấn vào ảnh để xem hiệu ứng của lá đại diện.":selectedPlan.plan,20,Ivory,Face.Bold,15);
            Para(R(x,440,w,88),custom?"Mở kho bài để tiếp tục đổi lá.":selectedPlan.backup,17,Pale,Face.Plain,14);
            Text(R(left,568,right-left,48),DuelLanguage.DeckName(own.name)+"    /    "+DuelLanguage.DeckName(db.PlayDeck(away).name),28,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,15,true);
            const float third=224;
            Text(R(left,632,136,48),"Đi trước",18,Pale,Face.Bold);
            for(int n=0;n<3;n++)if(Tab(R(864+(third+8)*n,632,third,48),n==0?"Bạn":n==1?"Đối thủ":"Ngẫu nhiên",profile.first==n))profile.first=n;
            Text(R(left,696,136,48),"Máy",18,Pale,Face.Bold);
            if(Tab(R(864,696,third,48),"Tập sự",profile.difficulty==3))profile.difficulty=3;
            if(Tab(R(864+third+8,696,third,48),"Chiến thuật",profile.difficulty==1))profile.difficulty=1;
            if(Tab(R(864+2*(third+8),696,third,48),"Cao thủ",profile.difficulty==2))profile.difficulty=2;
            if(Button(R(left,Foot-64,240,64),"Linh thú  /  "+Names[profile.familiar],null,true,16)){
                wardrobeFromSetup=true;Change(Place.Mascots);
            }
            if(curatedMatch){
                if(Button(R(976,Foot-64,240,64),"Đổi hai bên"))(pickHome,pickAway)=(pickAway,pickHome);
            }else if(Button(R(976,Foot-64,240,64),profile.custom==null?"Học cách đánh":"Chọn bộ mẫu để học",null,profile.custom==null,17))
                ShowTraining(profile.home);
            if(Button(R(1232,Foot-64,320,64),"VÀO TRẬN",Sun,true,24,true)){RememberDecks();StartGame(-1);}
        }

        int clipPage;
        const int RecordingShelf=3;
        // IDs are stable in replays, display order groups summons, portraits and combat.
        static readonly int[] clipOrder={0,1,2,3,4,5,18, 9,10,11,15,16,17, 6,7,12,13,8,14};
        static readonly int[] clipStartAt={0,7,13,19};
        int runAt=-1;
        static readonly string[] clipTitles={
            "Dung hợp","Đồng bộ","Xyz","Nghi lễ","Link","Con lắc","Bốn mắt xích","Phản đòn từ tay","Phá Phong Ấn",
            "Cú đáp hạng nặng","Treo mình trên mép","Mèo gật gù","Đối đầu","Đánh trực tiếp","Đòn quyết định",
            "Mắt rưng rưng","Doge và Cheems","Buông tay","Hiến tế"
        };
        static readonly string[] clipCovers={
            "BR-E4","MM-E1","CE1-SV-E1","PK5","AH-E2","DD3","BR-17","LK-02","X1",
            "MM-E4","MM-E2","CE1-MM-E1","MM-03","CE1-MM-E1","LC1",
            "TG-E3","Q16","DD23","BR-02"
        };
        void ArchiveArt(float x,float y,string code,Color tint)
        {
            // The grid uses the same approved square as the album. Loading a
            // full print waits until the actual replay or a private override.
            var box=R(x+16,y+16,136,136);
            Box(box,Alpha(tint,.52f),3);
            prints.Artwork(Inset(box,2),db.Id(code));
        }

        void Archive()
        {
            Header("SÂN KHẤU TRIỆU HỒI");
            if(Button(R(976,32,256,48),stage.Selection==null?"Clip X1 của bạn":"Căn lại clip X1",null,true,17,true)){OpenClipRoom();return;}
            if(Tab(R(48,136,240,48),"Triệu hồi",clipPage==0))clipPage=0;
            if(Tab(R(296,136,240,48),"Khoảnh khắc meme",clipPage==1))clipPage=1;
            if(Tab(R(544,136,304,48),"Giao tranh và đáp trả",clipPage==2))clipPage=2;
            if(Tab(R(856,136,240,48),"Ván đã chơi",clipPage==RecordingShelf)){clipPage=RecordingShelf;RefreshRecordings();}
            if(clipPage==RecordingShelf){Right(R(1112,136,440,48),"Lưu trên máy này",17,Pale);Recordings();return;}
            if(Button(R(1112,136,440,48),"Phát liên tục  ·  "+reel.clips.Length+" cảnh",Sun,true,18,true)){PlayClip(clipOrder[0],true);return;}
            const float wide=(1504-2*16)/3f;
            int first=clipStartAt[clipPage],end=clipStartAt[clipPage+1];
            for(int k=first;k<end;k++){
                int i=clipOrder[k];
                var e=reel.clips[i];
                int j=k-first;
                float x=Edge+(j%3)*(wide+16),y=200+j/3*184;
                var rect=R(x,y,wide,168);
                var color=i<6?StylesColor[i]:i==18?StylesColor[6]:i==6||i==12?Rose:i==7||i==13?Sky:i==8||i==14?Sun:Mint;
                bool hot=Hot(rect);
                Border(rect,hot?Lit:Panel,hot?color:Thin,6,2);
                ArchiveArt(x,y,clipCovers[i],color);
                Text(R(x+168,y+24,232,32),(k+1).ToString("00"),25,color,Face.Number);
                Text(R(x+168,y+60,wide-184,48),clipTitles[i],26,Ivory,Face.Smash,TextAnchor.MiddleLeft,false,17);
                Text(R(x+168,y+112,wide-184,32),e.label,16,Pale,Face.Bold,TextAnchor.MiddleLeft,false,12);
                Chevron(new Vector2(x+wide-32,y+40),1,color);
                if(Hit(rect,clipTitles[i])){PlayClip(i);return;}
            }
            bool combat=clipPage==2;
            if(clipPage==0){
                var feature=R(Edge+wide+16,568,wide*2+16,168);
                bool active=Hot(feature);
                Border(feature,active?C(0x353050):C(0x201e3b),active?Sun:C(0x756441),14,2);
                ArchiveArt(feature.x,feature.y,"X1",Sun);
                float at=feature.x+168;
                Text(R(at,592,472,32),"X1 – X6    /    ĐỦ SÁU MẢNH",17,Sun,Face.Bold);
                Text(R(at,628,472,48),"Vũ Công Người Brazil",29,Ivory,Face.Smash);
                Text(R(at,676,480,48),profile.reduced?"Đang giảm chuyển động. Clip X1 sẽ không phát.":
                    stage.ClipUnavailable?"Clip X1 không khả dụng. Dùng sáu lá trong kho.":
                    stage.Selection==null?"Thắng ngay khi đủ sáu mảnh trên tay và ngửa trên sân.":"Đã chọn clip X1 trên máy cho lần chơi này.",
                    16,Pale,Face.Bold,TextAnchor.MiddleLeft,true,13);
                var call=R(1256,628,272,48);
                Border(call,active?C(0x2b3769):C(0x1b2447),active?Ivory:Thin,4,2);
                Mid(R(1264,628,224,48),"Xem Phá Phong Ấn",18,Ivory,Face.Smash);
                Chevron(new Vector2(1504,652),1,Ivory,7);
                if(Hit(feature,"Xem Phá Phong Ấn")){TrySealReplay();return;}
            }else{
                Border(R(48,568,1504,168),Panel,Thin,13);
                ArchiveArt(48,568,combat?"LK-02":"MM-E1",Mint);
                Text(R(216,592,combat?600:832,48),combat?"Ai đáp trả sau sẽ xử lý trước":"Xem thêm trong mục Triệu hồi",25,Mint,Face.Smash);
                Text(R(216,648,combat?600:808,56),combat?"Thử cả hai cách đáp trả cùng một lần gọi quái.":
                    "Khi bạn thay ảnh, game sẽ dùng toàn bộ mặt lá đã chỉnh.",17,Pale,Face.Bold,TextAnchor.MiddleLeft,true,14);
            }
            if(combat){
                if(Button(R(832,628,224,48),"Thử đáp trả",Mint,true,18)){StartChainStudy();return;}
                if(Button(R(1072,628,200,48),"Xem luật")){Pop(Overlay.Help);return;}
                if(Button(R(1288,628,240,48),"Đấu tự do")){GoSetup(OpenVerified);return;}
            }else if(clipPage==1){
                if(Button(R(1072,628,200,48),"Hoàng Thượng")){PlayClip(1);return;}
                if(Button(R(1288,628,240,48),"The Cat King")){PlayClip(10);return;}
            }
            Text(R(Edge,768,712,40),clipPage==0?"7 cách triệu hồi":clipPage==1?prints.ClipCount+" lá có tranh chuyển động riêng":"Phát lại từ nước đi thật trong ván đấu",22,Mint,Face.Smash);
            Text(R(Edge,808,784,40),"Dùng phím mũi tên để xem từng nước. Phím cách để tạm dừng, Esc để bỏ qua.",17,Pale);
            if(Button(R(848,Foot-64,288,64),clipPage==1?"Mở kho tranh 2D":"Xem kho bài")){
                bool animated=clipPage==1;OpenLibrary(false);
                if(animated)libraryRoom.AnimatedArt();
                return;
            }
            if(Button(R(1152,Foot-64,400,64),"Xem ván gần nhất",null,Journal.Has("last"),21,true))PlayClip(reel.clips.Length);
        }
    }
}
