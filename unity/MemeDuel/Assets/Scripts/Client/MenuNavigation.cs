using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Keep the validated metadata from the two reads on entry. Drawing
        // the menu, including keyboard navigation, never replays a save.
        MatchFile menuStory,menuFree;
        int menuFocus=-1;
        Vector2 focusMouse;
        enum Route { Lesson, Story, Free, Friends }
        static readonly Route[] learnFirst={Route.Lesson,Route.Story,Route.Free,Route.Friends};
        static readonly Route[] storyFirst={Route.Story,Route.Free,Route.Lesson,Route.Friends};
        static readonly Route[] freeFirst={Route.Free,Route.Story,Route.Lesson,Route.Friends};
        bool Learning=>profile.nextExercise>0&&!string.IsNullOrEmpty(profile.lastLesson);
        bool Newcomer=>string.IsNullOrEmpty(profile.lastLesson)&&(profile.lessonsDone?.Length??0)==0&&!storyPending&&!freePending;
        // Between two lessons no step is open. The next one keeps the main slot until the basics are done or an episode is won.
        bool BasicsLeft
        {
            get{
                if(profile.unlocked>0||string.IsNullOrEmpty(profile.lastLesson))return false;
                book??=JsonUtility.FromJson<StudyBook>(Engine.BookJson());
                foreach(var lesson in book.lessons)if(lesson.level==0&&Array.IndexOf(profile.lessonsDone??Array.Empty<string>(),lesson.key)<0)return true;
                return false;
            }
        }
        Route[] Routes=>storyPending?storyFirst:freePending?freeFirst:Learning||Newcomer||BasicsLeft?learnFirst:storyFirst;
        int SavedChapter=>menuStory?.episode??profile.unlocked;
        void RefreshMenuSaves()
        {
            menuFree=OngoingMatch("table");
            menuStory=OngoingMatch("chapter");
            freePending=menuFree!=null;storyPending=menuStory!=null;
            menuFocus=-1;
        }
        string RouteLabel(Route entry)
        {
            switch(entry){
                case Route.Lesson:return "HƯỚNG DẪN CHƠI";
                case Route.Story:return storyPending?"TIẾP TỤC CÂU CHUYỆN":"CHƠI CỐT TRUYỆN";
                case Route.Free:return freePending?"TIẾP TỤC ĐẤU TỰ DO":"ĐẤU TỰ DO";
                default:return "ĐẤU VỚI BẠN";
            }
        }
        (Route route,int language,int episode,string lesson,int step,bool first,MatchFile free) detailSource;
        string detailText,lessonCaption;
        string RouteDetail(Route entry)
        {
            // Rebuild the subtitle only when its content changes. In
            // particular, never intern user-created deck names as UI labels.
            int n=storyPending?SavedChapter:profile.unlocked;
            var source=(entry,DuelLanguage.Current,n,profile.lastLesson,profile.nextExercise,Newcomer,menuFree);
            if(detailText!=null&&source==detailSource)return detailText;
            detailSource=source;
            lessonCaption=Learning?"HỌC TIẾP • BƯỚC "+profile.nextExercise:"HƯỚNG DẪN CHƠI";
            if(entry==Route.Lesson){
                if(Newcomer)return detailText=DuelLanguage.Display("Lần đầu chơi? Học ngay trên bàn.");
                book??=JsonUtility.FromJson<StudyBook>(Engine.BookJson());
                var lesson=Array.Find(book.lessons,t=>t.key==profile.lastLesson);
                return detailText=DuelLanguage.Display(lesson?.title??"HƯỚNG DẪN CHƠI");
            }
            if(entry==Route.Story)
                return detailText=DuelLanguage.Display("Tập "+(n+1))+"   /   "+DuelLanguage.Display(season.episodes[n].title);
            if(entry==Route.Free&&menuFree!=null)
                return detailText=DuelLanguage.DeckName(menuFree.home)+"   /   "+DuelLanguage.DeckName(menuFree.away);
            if(entry==Route.Friends)return detailText=DuelLanguage.Exact("Tạo phòng")+"   /   "+DuelLanguage.Exact("Vào phòng");
            return detailText=DuelLanguage.Exact("Bộ của bạn")+"   VS   "+DuelLanguage.Exact("Bộ của máy");
        }
        void OpenRoute(Route entry)
        {
            switch(entry){
                case Route.Lesson:OpenAcademy();break;
                case Route.Story:
                    if(storyPending)LoadGame("chapter");
                    else if(profile.unlocked>0)OpenDock(5); // preview the campaign deck before the dialogue
                    else BeginLines(0,0);
                    break;
                case Route.Free:if(freePending)LoadGame("table");else GoSetup(OpenVerified);break;
                default:GoRooms();break;
            }
        }
        // Keep the original route ids (including story and help) stable.
        static readonly int[] dockItems={0,14,1,2,3,4,5,6,7};
        int DockCount=>dockItems.Length;
        int DockIndex(int n)=>dockItems[n];
        string DockLabel(int item)=>item switch {
            0=>"Kho bài",1=>"Linh thú",2=>DuelStage.AllDecor?"Trang trí sân":"Bộ chủ đề",3=>"Xem triệu hồi",4=>"Ván đã chơi",
            5=>"Danh sách tập",6=>freePending?"Chọn trận mới":OpenVerified?StockLabel:FullArtLabel,14=>BookCopy("book.title"),_=>"Tra cứu luật"
        };
        void OpenDock(int item)
        {
            switch(item){
                case 0:OpenLibrary(false);break;
                case 14:OpenBook();break;
                case 1:wardrobeFromSetup=false;Change(Place.Mascots);break;
                case 2:
                    if(DuelStage.AllDecor){stage.studioIndex=profile.familiar;TryField();}
                    else OpenThemes();
                    break;
                case 3:clipPage=0;Change(Place.Archive);break;
                case 4:clipPage=RecordingShelf;Change(Place.Archive);RefreshRecordings();break;
                case 5:chaptersPick=storyPending?SavedChapter:profile.unlocked;Change(Place.Chapters);break;
                case 6:GoSetup(freePending?OpenVerified:!OpenVerified);break;
                default:Pop(Overlay.Help);break;
            }
        }

        // Ordered like the screen. Arrows cross the two rows. Tab also
        // reaches the header. Do not make the first Enter quit or join a room.
        void LobbyKeys()
        {
            foreach(var key in menuKeys)if(Input.GetKeyDown(key)){LobbyKey(key,Input.GetKey(KeyCode.LeftShift)||Input.GetKey(KeyCode.RightShift));return;}
        }
        static readonly KeyCode[] menuKeys={KeyCode.Return,KeyCode.KeypadEnter,KeyCode.Tab,KeyCode.DownArrow,KeyCode.RightArrow,KeyCode.LeftArrow,KeyCode.UpArrow};
        void LobbyKey(KeyCode key,bool reverse=false)
        {
            if(page!=Place.Home||overlay!=Overlay.None)return;
            int top=4+DockCount,total=top+4;
            focusMouse=G.Mouse;
            if(key==KeyCode.Return||key==KeyCode.KeypadEnter){
                int pick=Math.Max(0,menuFocus);
                G.Touch?.Invoke();
                if(pick<4)OpenRoute(Routes[pick]);
                else if(pick<top)OpenDock(DockIndex(pick-4));
                else if(pick==top)OpenJourney();
                else if(pick==top+1){languageParent=Overlay.None;overlay=Overlay.Language;}
                else Pop(pick==top+2?Overlay.Options:Overlay.ConfirmQuit);
                return;
            }
            int move=(key==KeyCode.UpArrow||key==KeyCode.LeftArrow||key==KeyCode.Tab&&reverse)?-1:1;
            if(menuFocus<0)menuFocus=move==1?0:total-1;
            else if(key==KeyCode.UpArrow&&menuFocus>=4&&menuFocus<top)menuFocus=3;
            else if(key==KeyCode.DownArrow&&menuFocus>=top)menuFocus=0;
            else if(key==KeyCode.UpArrow&&menuFocus==0)menuFocus=top;
            else menuFocus=(menuFocus+move+total)%total;
            FeedbackFocus();
        }
        void FocusFrame(Rect r,int index)
        {
            if(G.Block||menuFocus!=index)return;
            const float b=3;
            Box(R(r.x-4,r.y-4,r.width+8,b),Ivory);
            Box(R(r.x-4,r.yMax+1,r.width+8,b),Ivory);
            Box(R(r.x-4,r.y-1,b,r.height+2),Ivory);
            Box(R(r.xMax+1,r.y-1,b,r.height+2),Ivory);
        }
        void Landing()
        {
            PrepareLabels();
            if(menuFocus>=0&&(G.Mouse-focusMouse).sqrMagnitude>16&&!G.Block)menuFocus=-1;
            int poster=Printed&&profile.skin==1?1:StoneArt.Shown(profile.homeArt);
            bool lantern=poster==1;
            ThemeBackdrop(R(0,0,1600,900),poster);
            if(lantern)Box(R(0,0,626,900),C(0x07132b,.56f));
            const float x=Edge,w=504;
            int head=4+DockCount;
            Rect journey=R(x,32,w,64);
            FocusFrame(journey,head);
            bool interested=menuFocus==head||menuFocus<0&&Hot(journey);
            Border(journey,interested?Lit:C(0x101734,.94f),interested?Mint:Thin,6,2);
            Picture(R(x+10,36,56,56),profile.badge>0&&Won(profile.badge-1)?Award(profile.badge-1):Tile("duo"));
            Text(R(x+78,32,264,64),"Hành trình của bạn",20,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,15);
            Box(R(x+348,48,2,32),Thin);
            Mid(R(x+356,32,110,64),"MÙA 01",16,Mint,Face.Bold,13);
            Chevron(new Vector2(x+w-22,64),1,Mint,6);
            G.Place(journey,"Hành trình của bạn");
            if(Hit(journey,"Hành trình của bạn")){OpenJourney();return;}
            var prev=GUI.matrix;
            G.Rotate(-5,new Vector2(x+233,227));
            Picture(R(x+14,107,435,243),Tile("meme-duel-stack"));
            GUI.matrix=prev;

            var routes=Routes;
            int preview=menuFocus>=0&&menuFocus<routes.Length?menuFocus:0;
            if(menuFocus<0)for(int i=1;i<routes.Length;i++)
                if(Hot(ModeButton(i))){preview=i;break;}
            var hint=routes[preview];
            var tint=preview==0?Mint:hint==Route.Friends?Sky:hint==Route.Story?Rose:Mint;
            Racing(x+4,379,16,tint);
            SummaryText(R(x+44,360,w-44,52),RouteDetail(hint),21,tint,Face.Bold,15,TextAnchor.MiddleLeft,true);
            for(int i=0;i<routes.Length;i++){
                var r=ModeButton(i);
                var entry=routes[i];
                bool main=i==0,hot=menuFocus==i||menuFocus<0&&Hot(r);
                var accent=main?Sun:entry==Route.Friends?Sky:entry==Route.Story?Rose:Mint;
                var ink=main?Ink:Ivory;
                FocusFrame(r,i);
                if(main)Box(R(r.x+5,r.y+5,r.width,r.height),C(0xff4574),5);
                Border(r,main?Color.Lerp(Sun,Ivory,hot?.38f:0):hot?Band:C(0x161f44,.98f),hot?Ivory:main?Sun:Thin,6,2);
                MenuSymbol(8+(int)entry,r.x+37,r.center.y,main?Ink:accent,main?Sun:Card);
                Box(R(x+68,r.center.y-15,2,30),main?Alpha(Ink,.25f):Thin);
                string key=RouteLabel(entry);
                string caption=entry==Route.Lesson?lessonCaption:key;
                Text(R(x+88,r.y,w-136,r.height),caption,main?24:19,ink,Face.Bold,TextAnchor.MiddleLeft,false,15);
                float rise=ModeHighlight(i,hot);
                if(hot&&!main)Box(R(r.x+2,r.y+7,4,(r.height-14)*rise),accent,2);
                Chevron(new Vector2(x+w-26+rise*4,r.center.y),1,main?Ink:accent,8);
                G.Place(r,key);
                if(Hit(r,key)){OpenRoute(entry);return;}
            }
            Box(R(0,736,1600,164),C(0x090e23,.96f));
            Box(R(0,736,1600,2),Thin);
            const float gap=12;
            float span=(1504+gap)/DockCount;
            for(int i=0;i<DockCount;i++){
                int item=DockIndex(i);
                var r=R(Edge+span*i,762,span-gap,106);
                bool hot=menuFocus==4+i||menuFocus<0&&Hot(r);
                var tone=item==0||item==6?Sun:item==1||item==5?Rose:item==4||item==7?Sky:item==14?Violet:Mint;
                FocusFrame(r,4+i);
                Color fill=hot?Color.Lerp(Card,tone,.17f):C(0x141d3e);
                Border(r,fill,hot?tone:C(0x374578),7,2);
                MenuSymbol(item,r.center.x,r.y+33,tone,fill);
                if(hot)Box(R(r.center.x-17,r.yMax-7,34,3),tone,2);
                string label=DockLabel(item);
                Text(R(r.x+12,r.y+54,r.width-24,42),label,18,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,14);
                G.Place(r,label);
                if(Hit(r,label)){OpenDock(item);return;}
            }
            if(Journal.ViewOnly){
                var note=R(672,40,304,48);
                Border(note,Ink,Sun,6,2);
                Mid(Inset(note,8),"Chỉ xem, không lưu",18,Sun,Face.Bold,13);
            }
            Border(R(1008,24,560,80),C(0x0b1024,.96f),Thin,6);
            FocusFrame(R(1024,40,256,48),head+1);
            LanguageButton(R(1024,40,256,48));
            FocusFrame(R(1296,40,120,48),head+2);
            if(Button(R(1296,40,120,48),"Cài đặt",null,true,16))Pop(Overlay.Options);
            FocusFrame(R(1432,40,120,48),head+3);
            if(Button(R(1432,40,120,48),"Thoát",null,true,16))Pop(Overlay.ConfirmQuit);
        }
    }
}
