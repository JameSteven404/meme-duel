using System;
using System.Collections;
using System.Diagnostics;
using System.Reflection;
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
            "Ngồi đâu, chỗ đó thành bàn phím.",
            "Chuyên nằm lên phím cách lúc bạn cần xác nhận.",
            "Canh ly trà. Chợp mắt đúng một lượt.",
            "Biết giả tiếng vịt. Thường chọn sai thời điểm.",
            "Chạy ba vòng quanh bàn mỗi khi bạn rút bài.",
            "Thích tiếng trống hơn tiếng mở hộp cá.",
            "Mực đen trên giấy là do dấu chân ai?",
            "Cứ thấy trăng là đòi với tay tắt đèn."
        };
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
            (Face.Title, 40, "KHO BÀI"),
            (Face.Smash, 20, "SỬA BỘ"),
            (Face.Smash, 19, Titles),
            (Face.Bold, 18, Titles + "LÁ"),
        };
        void PrepareLabels()
        {
            if (Event.current.type != EventType.Repaint || Time.frameCount < 6 || libraryRoom != null) return;
            // Interleave short batches. Entering the gallery early completes
            // just the remaining names before computing the first results.
            if (preparedTitles == null) preparedTitles = new CollectionRoom.TitleKeys(db);
            if (!preparedTitles.Ready && ((Time.frameCount & 1) == 0 || labelBatch == MenuLabels.Length))
            {
                preparedTitles.Advance(finish: false);
                return;
            }
            if (labelBatch == MenuLabels.Length) return;
            var label = MenuLabels[labelBatch];
            int count = Math.Min(8, label.glyphs.Length - labelOffset);
            Width(label.glyphs.Substring(labelOffset, count), label.px, label.face);
            labelOffset += count;
            if (labelOffset == label.glyphs.Length) { labelBatch++; labelOffset = 0; }
        }

        // The first use of a thing stops the picture. Mono compiles a method when it is first called, 5 to 10 ms for
        // the big ones of a match, and the tunnel and the round buttons are painted when they are first drawn.
        // Do that a few ms a frame while the player is in the menus. A match that starts sooner makes what it needs.
        // Not on another thread: compiling a method can also set up the static fields of a class.
        IEnumerator matchParts;
        bool matchReady;
        void PrepareMatch()
        {
            if(matchReady||page==Place.Arena||page==Place.Toss||passage!=null||Time.frameCount<6)return;
            matchReady=!(matchParts??=MatchParts()).MoveNext();
        }
        IEnumerator MatchParts()
        {
            Mist();yield return null;
            Hole();yield return null;
            // What the library needs when it first opens, one thing a frame.
            examples??=new AlbumExamples(db);yield return null;
            db.Evidence(0);yield return null;
            GradeOf(0);yield return null;
            var wall=Resources.LoadAsync<Texture2D>(StoneArt.WallKey);
            while(!wall.isDone)yield return null;
            StoneArt.Wall();yield return null;
            var watch=Stopwatch.StartNew();
            foreach(var type in new[]{typeof(DuelStage),typeof(DuelClient),typeof(DuelFamiliar)})
                foreach(var method in type.GetMethods(BindingFlags.Instance|BindingFlags.Static|BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.DeclaredOnly)){
                    if(method.IsAbstract||method.ContainsGenericParameters)continue;
                    // One that cannot be compiled reports it where it is called.
                    try{method.MethodHandle.GetFunctionPointer();}catch(Exception){}
                    if(watch.ElapsedMilliseconds<3)continue;
                    yield return null;watch.Restart();
                }
            if(!Stone)yield break;
            yield return null;
            var off=C(0x6d7796);
            foreach(var (mine,hot,rim) in new[]{(true,false,Mint),(false,false,RoseText),(true,false,PhaseGold),
                (true,true,PhaseGold),(true,true,Mint),(true,false,FocusGold),(true,true,FocusGold)}){SealFace(mine,hot,rim);yield return null;}
            foreach(var (size,hot,rim) in new[]{(224,false,Mint),(224,false,CoolLine),(224,false,Sun),(224,false,RoseText),(224,true,Color.white),
                (160,false,CoolLine),(160,false,BrassLight),(160,false,Mint),(160,false,off),(160,true,Color.white)}){DialFace(size,hot,rim);yield return null;}
        }

        // Lobby routes live with the keyboard and dock controls in MenuNavigation.
        void GoSetup(bool fullArt=false)
        {
            curatedMatch=fullArt;setupPreview=default;
            settingsAway=false;deckPage=profile.home/10;episode=-1;Change(Place.Setup);
        }
        // Every menu stands in front of the same wall, so the screens differ only in what they hold.
        void DarkBackdrop()=>Picture(R(0,0,1600,900),StoneArt.Wall());
        // Back, the name of the game, the name of the screen, then the two buttons every screen has.
        void Header(string caption,bool onRoom=false)
        {
            if(!onRoom)DarkBackdrop();
            Box(R(0,0,1600,112),C(0x101629,onRoom?.80f:.92f));
            if(Arrow(R(Edge,32,48,48),-1))Back();
            Picture(R(120,36,238,40),Tile("meme-duel"));
            // The name leans like the logo. Some screens have controls beside it. Marks over a capital need the height.
            Text(R(384,12,page==Place.Setup?224:page==Place.Rooms||page==Place.ClipRoom?336:500,88),caption.ToUpperInvariant(),
                40,Ivory,Face.Title,TextAnchor.MiddleLeft,false,20);
            if(Button(R(1248,32,144,48),"Cách chơi",null,true,16))Pop(Overlay.Help);
            if(Button(R(1408,32,144,48),"Cài đặt",null,true,16))Pop(Overlay.Options);
        }
        void SetHomePreset(int index)
        {
            if(profile.custom!=null)profile.parked=profile.custom;
            profile.home=index;
            profile.custom=null;
        }
        void ChooseStock(int index)
        {
            var old=profile.custom;var kept=profile.parked;
            int home=profile.home,away=profile.away;
            bool prefer=profile.preferVerified;
            if(settingsAway)profile.away=index;
            else if(index>=0)SetHomePreset(index);
            else if(kept!=null){profile.custom=kept;profile.parked=null;}
            else return;
            profile.preferVerified=false;
            if(SaveProfile()){
                if(!settingsAway&&localNotice)toastEnd=0;
                return;
            }
            // A failed save should not make a private deck disappear even
            // temporarily. The usual profile warning stays on the screen.
            profile.home=home;profile.away=away;profile.preferVerified=prefer;
            profile.custom=old;profile.parked=kept;
        }
        void StockPicks(int selected)
        {
            var mine=settingsAway?null:profile.custom??profile.parked;
            float step=mine==null?58:52;
            if(mine!=null){
                var pin=R(Edge,200,640,48);
                bool active=profile.custom!=null;
                Color fill=active?Band:Hot(pin)?Lit:Panel;
                Border(pin,fill,active?Mint:Sun,5,2);
                MenuSymbol(6,Edge+36,224,Sun,fill);
                SummaryText(R(Edge+72,200,342,48),mine.name,18,Ivory,Face.Bold,14,TextAnchor.MiddleLeft,true);
                Right(R(Edge+420,200,202,48),"Bộ tự chọn",17,active?Mint:Sun,Face.Bold,14);
                G.Place(pin,"Bộ tự chọn");
                if(Hit(pin,"Bộ tự chọn")&&!active)ChooseStock(-1);
            }
            for(int row=0;row<10;row++){
                int n=deckPage*10+row;
                if(n>=db.decks.Length)break;
                var plan=db.plans[n];
                var here=R(Edge,(mine==null?200:256)+row*step,640,step-8);
                bool sel=n==selected&&(settingsAway||profile.custom==null);
                var col=settingsAway?RoseText:Mint;
                Border(here,sel?Band:Hot(here)?Lit:Panel,sel?col:Thin,4,2);
                if(sel)Box(R(here.x,here.y+9,5,here.height-18),col,2);
                Mid(R(here.x+8,here.y,56,here.height),(n+1).ToString("00"),24,sel?col:Mute,Face.Number);
                Text(R(here.x+72,here.y,328,here.height),db.decks[n].name,18,sel?Ivory:Pale,Face.Bold,TextAnchor.MiddleLeft,false,14);
                if(!settingsAway&&Learned(n))Mid(R(here.x+400,here.y,80,here.height),"Đã tập",14,Mint);
                Right(R(here.x+488,here.y,136,here.height),plan.theme,16,sel?Ivory:Pale,Face.Bold,12);
                if(Hit(here,"deck "+n)){ChooseStock(n);selected=settingsAway?profile.away:profile.home;}
            }
            int pages=(db.decks.Length+9)/10;
            deckPage=G.Page(R(Edge,Foot-48,224,48),deckPage,pages);
            deckPage=Scroll(R(Edge,200,640,572),deckPage,pages);
            if(!settingsAway&&Button(R(288,Foot-48,400,48),"Chỉnh bộ trong kho bài",null,true,17,true))OpenLibrary(true);
        }
        // The two decks are unchanged during a hover. Avoid looking up every
        // card in their lists each time the setup screen is repainted.
        readonly (Deck deck,int index,int revision,int id)[] menuCovers=new (Deck,int,int,int)[3];
        int MenuCover(int slot,int index,Deck deck)
        {
            var saved=menuCovers[slot];
            if(saved.deck!=deck||saved.index!=index||saved.revision!=prints.ArtRevision)
                menuCovers[slot]=(deck,index,prints.ArtRevision,CoverCard(index,deck));
            return menuCovers[slot].id;
        }
        void MatchSide(bool rival,int index,Deck deck)
        {
            var r=R(rival?1184:720,568,368,88);
            var tone=rival?RoseText:Mint;
            bool selected=rival==settingsAway;
            Border(r,selected?Lit:Hot(r)?Band:Panel,selected?tone:Thin,6,2);
            prints.Artwork(R(r.x+10,578,68,68),MenuCover(rival?1:0,index,deck));
            Text(R(r.x+94,575,248,30),rival?"Máy":"Bạn",16,tone,Face.Bold);
            SummaryText(R(r.x+94,603,258,46),DuelLanguage.DeckName(deck.name),21,Ivory,Face.Bold,14,TextAnchor.MiddleLeft,true);
            string key=rival?"Đổi bộ của máy":"Đổi bộ của bạn";
            G.Place(r,key);
            if(Hit(r,key)){settingsAway=rival;deckPage=(rival?profile.away:profile.home)/10;}
        }
        void SetupPanel()
        {
            Header("ĐẤU TỰ DO");
            if(page!=Place.Setup)return;
            bool wasCurated=curatedMatch;
            if(Tab(R(624,32,176,48),StockLabel,!curatedMatch))curatedMatch=false;
            if(Tab(R(808,32,208,48),FullArtLabel,curatedMatch))curatedMatch=true;
            if(curatedMatch!=wasCurated&&localNotice)toastEnd=0;
            if(!curatedMatch)Right(R(1032,32,200,48),"Đã tập "+(profile.learned?.Length??0)+" / "+db.decks.Length+" bộ",16,Mint,Face.Bold,13);
            if(Tab(R(Edge,136,316,48),"Bộ của bạn",!settingsAway)){settingsAway=false;deckPage=profile.home/10;}
            if(Tab(R(Edge+324,136,316,48),"Bộ của máy",settingsAway)){settingsAway=true;deckPage=profile.away/10;}
            if(curatedMatch)FullArtPicks();
            else StockPicks(settingsAway?profile.away:profile.home);
            if(page!=Place.Setup)return;
            int home=curatedMatch?db.decks.Length+pickHome:profile.home;
            int away=curatedMatch?db.decks.Length+pickAway:profile.away;
            int selected=settingsAway?away:home;
            var own=curatedMatch?db.PlayDeck(home):profile.custom??db.PlayDeck(home);
            var d=settingsAway?db.PlayDeck(away):own;
            var selectedPlan=db.PlayPlan(selected);
            var example=MenuCover(settingsAway?1:0,selected,d);
            const float left=720,right=1552;
            Box(R(left,136,right-left,416),Panel,4);
            var face=R(left+24,176,229,229f*Prints.FaceH/Prints.FaceW);
            prints.DrawFace(face,example,11);
            if(Hit(face,"Chi tiết chủ lực"))Inspect(example);
            const float x=1000,w=528;
            var accent=settingsAway?RoseText:Mint;
            Text(R(x,160,256,24),settingsAway?"ĐỐI THỦ":"BỘ ĐANG CHỌN",16,accent,Face.Bold);
            ReviewCount(d,R(x+264,160,w-264,24),true);
            SummaryText(R(x,188,w,64),DuelLanguage.DeckName(d.name),36,Ivory,Face.Bold,16,TextAnchor.MiddleLeft,true);
            Text(R(x,256,w-176,48),d.main.Length+" lá chính    /    "+d.extra.Length+" lá phụ",18,Pale,Face.Bold);
            if(Button(R(x+w-160,256,160,48),"Xem từng lá",null,true,16))OpenRoster(d);
            Box(R(x,320,w,2),Thin);
            bool custom=!settingsAway&&!curatedMatch&&profile.custom!=null;
            Para(R(x,344,w,88),custom?"Bộ tự chọn. Nhấn vào ảnh để xem hiệu ứng của lá đại diện.":selectedPlan.plan,20,Ivory,Face.Bold,15);
            Para(R(x,440,w,88),custom?"Mở kho bài để tiếp tục đổi lá.":selectedPlan.backup,17,Pale,Face.Plain,14);
            MatchSide(false,home,own);
            MatchSide(true,away,db.PlayDeck(away));
            Mid(R(1096,568,80,88),"VS",34,Sun,Face.Smash);
            const float third=224;
            Text(R(left,688,136,48),"Máy",18,Pale,Face.Bold);
            if(Tab(R(864,688,third,48),"Tập sự",profile.difficulty==3))profile.difficulty=3;
            if(Tab(R(864+third+8,688,third,48),"Chiến thuật",profile.difficulty==1))profile.difficulty=1;
            if(Tab(R(864+2*(third+8),688,third,48),"Cao thủ",profile.difficulty==2))profile.difficulty=2;
            string style=profile.difficulty==3?"Chọn nước có lợi đầu tiên. Hợp để thử bộ mới.":
                         profile.difficulty==2?"Tính trước nhiều nước, kể cả cách bạn có thể đáp trả.":
                         "So sánh hiệu ứng, chi phí và mục tiêu trước khi ra bài.";
            Text(R(864,740,right-864,36),style,17,Pale,Face.Plain,TextAnchor.MiddleLeft,false,14);
            if(Button(R(left,Foot-64,240,64),"Linh thú  /  "+Names[SetupPet(own)],null,true,16)){
                wardrobeFromSetup=true;Change(Place.Mascots);
            }
            if(curatedMatch){
                if(Button(R(976,Foot-64,240,64),"Đổi hai bên"))(pickHome,pickAway)=(pickAway,pickHome);
            }else if(Button(R(976,Foot-64,240,64),profile.custom==null?"Học cách đánh":"Chọn bộ mẫu để học",null,profile.custom==null,17))
                ShowTraining(profile.home);
            if(Button(R(1232,Foot-64,320,64),"VÀO TRẬN",Sun,true,24,true)){RememberDecks();StartGame(-1);}
        }

        int clipPage;
        const int RecordingShelf=2;
        // The clips stand in the order that samples.rs writes them: summons, then combat. The last one has its own frame.
        static readonly int[] clipStartAt={0,7,13};
        int runAt=-1;
        static readonly string[] clipTitles={
            "Dung hợp","Đồng bộ","Xyz","Nghi lễ","Link","Quái lớn","Hai quái một lúc",
            "Chuỗi dài","Bẫy đúng lúc","Đối đầu","Đánh trực tiếp","Đòn quyết định","Lội ngược dòng"
        };
        void ArchiveArt(float x,float y,string code,Color tint)
        {
            // The grid uses the same approved square as the album. Loading a
            // full print waits until the actual replay or a private override.
            var box=R(x+16,y+16,136,136);
            Box(box,Alpha(tint,.52f),3);
            int id=db.Id(code);
            if(!prints.Pending(id)){prints.Artwork(Inset(box,2),id);return;}
            // A missing card illustration is never substituted with another
            // card. Give the replay its own graphic and keep its exact code.
            Color fill=Color.Lerp(Panel,tint,.09f);
            Box(Inset(box,2),fill,3);
            for(int i=0;i<4;i++){
                float left=box.x+10+i*10;
                Line(left,box.y+20,left+6,box.y+10,tint,3);
                Line(box.xMax-10-i*10,box.yMax-20,box.xMax-16-i*10,box.yMax-10,tint,3);
            }
            MenuSymbol(code=="AH-14"?10:code=="JJ-E5"?6:3,box.center.x,box.y+46,tint,fill);
            Text(R(box.x+4,box.y+74,128,38),code,23,Ivory,Face.Bold,TextAnchor.MiddleCenter,false,15,true);
        }

        void Archive()
        {
            Header(clipPage==RecordingShelf?"Ván đã chơi":"SÂN KHẤU TRIỆU HỒI");
            if(page!=Place.Archive)return;
            if(clipPage!=RecordingShelf&&Button(R(976,32,256,48),stage.Selection==null?"Clip X1 của bạn":"Căn lại clip X1",null,true,17,true)){OpenClipRoom();return;}
            if(Tab(R(48,136,240,48),"Triệu hồi",clipPage==0))clipPage=0;
            if(Tab(R(296,136,304,48),"Giao tranh và đáp trả",clipPage==1))clipPage=1;
            if(Tab(R(608,136,240,48),"Ván đã chơi",clipPage==RecordingShelf)){clipPage=RecordingShelf;RefreshRecordings();}
            if(clipPage==RecordingShelf){Right(R(1112,136,440,48),"Lưu trên máy này",17,Pale);Recordings();return;}
            if(Button(R(1112,136,440,48),"Phát liên tục  ·  "+clipTitles.Length+" cảnh",Sun,true,18,true)){PlayClip(0,true);return;}
            const float wide=(1504-2*16)/3f;
            int first=clipStartAt[clipPage],end=clipStartAt[clipPage+1];
            for(int i=first;i<end;i++){
                var e=reel.clips[i];
                int j=i-first;
                float x=Edge+(j%3)*(wide+16),y=200+j/3*184;
                var rect=R(x,y,wide,168);
                var color=i<5?StylesColor[i]:i%3==0?RoseText:i%3==1?Sky:Sun;
                bool hot=Hot(rect);
                Border(rect,hot?Lit:Panel,hot?color:Thin,6,2);
                ArchiveArt(x,y,e.codes[0],color);
                Text(R(x+168,y+24,232,32),(i+1).ToString("00"),25,color,Face.Number);
                Text(R(x+168,y+60,wide-184,48),clipTitles[i],26,Ivory,Face.Smash,TextAnchor.MiddleLeft,false,17);
                Text(R(x+168,y+112,wide-184,32),e.label,16,Pale,Face.Bold,TextAnchor.MiddleLeft,false,12);
                Chevron(new Vector2(x+wide-32,y+40),1,color);
                if(Hit(rect,clipTitles[i])){PlayClip(i);return;}
            }
            bool combat=clipPage==1;
            if(clipPage==0){
                var feature=R(Edge+wide+16,568,wide*2+16,168);
                bool active=Hot(feature);
                Border(feature,active?C(0x353050):C(0x201e3b),active?Sun:C(0x756441),14,2);
                ArchiveArt(feature.x,feature.y,"X1",Sun);
                float at=feature.x+168;
                Text(R(at,592,472,32),"X1 – X5    /    ĐỦ NĂM MẢNH",17,Sun,Face.Bold);
                Text(R(at,628,472,48),"Vũ Công Người Brazil",29,Ivory,Face.Smash);
                Text(R(at,676,480,48),profile.reduced?"Đang giảm chuyển động. Clip X1 sẽ không phát.":
                    stage.ClipUnavailable?"Clip X1 không khả dụng. Dùng năm lá trong kho.":
                    stage.Selection==null?"Thắng ngay khi đủ năm mảnh trên tay.":"Đã chọn clip X1 trên máy cho lần chơi này.",
                    16,Pale,Face.Bold,TextAnchor.MiddleLeft,true,13);
                var call=R(1256,628,272,48);
                Keycap(call,active);
                Mid(R(1264,628,224,48),"Xem Phá Phong Ấn",18,Ivory,Face.Smash);
                Chevron(new Vector2(1504,652),1,Ivory,7);
                if(Hit(feature,"Xem Phá Phong Ấn")){TrySealReplay();return;}
            }else{
                Box(R(48,568,1504,168),Panel,4);
                ArchiveArt(48,568,"LK-02",Mint);
                Text(R(216,592,600,48),"Ai đáp trả sau sẽ xử lý trước",25,Mint,Face.Smash);
                Text(R(216,648,600,56),"Bài học về chuỗi cho bạn tự đáp trả ngay trên bàn đấu.",17,Pale,Face.Bold,TextAnchor.MiddleLeft,true,14);
                if(Button(R(832,628,224,48),"Tập đáp trả",Mint,true,18)){
                    LoadStudyBook();ChooseLesson(Array.FindIndex(book.lessons,l=>l.key=="chain"));Change(Place.Academy);return;
                }
                if(Button(R(1072,628,200,48),"Xem luật")){Pop(Overlay.Help);return;}
                if(Button(R(1288,628,240,48),"Đấu tự do")){GoSetup(OpenVerified);return;}
            }
            Text(R(Edge,768,712,40),combat?"Phát lại từ nước đi thật trong ván đấu":"Các cách triệu hồi",22,Mint,Face.Smash);
            Text(R(Edge,808,784,40),"Dùng phím mũi tên để xem từng nước. Phím cách để tạm dừng, Esc để bỏ qua.",17,Pale);
            if(Button(R(848,Foot-64,288,64),"Xem kho bài")){OpenLibrary(false);return;}
            if(Button(R(1152,Foot-64,400,64),"Xem ván gần nhất",null,Journal.Has("last"),21,true))PlayClip(reel.clips.Length);
        }
    }
}
