using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        int practicedCount,lessonCount,nextTraining;
        void OpenJourney()
        {
            LoadStudyBook();
            lessonCount=practicedCount=0;
            nextTraining=-1;
            foreach(var lesson in book.lessons)if(StudyDone(lesson))lessonCount++;
            for(int deck=0;deck<db.decks.Length;deck++){
                if(Learned(deck))practicedCount++;
                else if(nextTraining<0)nextTraining=deck;
            }
            if(nextTraining<0||!Learned(profile.home))nextTraining=profile.home;
            Pop(Overlay.Journey);
        }
        static bool JourneyLane(float y,int icon,Color tint,string name,string pick,int count,int total)
        {
            var area=R(304,y,992,140);
            bool hot=Hot(area);
            Color fill=hot?Band:Card;
            Border(area,fill,hot?tint:Thin,6,2);
            Box(R(304,y+16,5,108),tint,2);
            MenuSymbol(icon,361,y+64,tint,fill);
            Text(R(416,y+14,564,44),name,24,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,17);
            SummaryText(R(416,y+58,650,34),pick,19,Pale,Face.Plain,15,TextAnchor.MiddleLeft,true);
            Right(R(1072,y+22,140,64),count+" / "+total,36,tint,Face.Number);
            float step=796f/total;
            for(int i=0;i<total;i++)Box(R(416+i*step,y+106,step-5,8),i<count?tint:Thin,2);
            Chevron(new Vector2(1256,y+69),1,tint,9);
            G.Place(area,name);
            return Hit(area,name);
        }
        void JourneySouvenirs(int chapter)
        {
            // The return button promises the episode list, even from the lobby.
            chaptersPick=chapter;
            Change(Place.Chapters);
            OpenSouvenirs(chapter);
        }
        void JourneyPanel()
        {
            Sheet(R(256,80,1088,740),"Hành trình của bạn");
            if(overlay!=Overlay.Journey)return;
            if(JourneyLane(192,8,Mint,"HƯỚNG DẪN CHƠI",DuelLanguage.Display(CurrentStudy.title),lessonCount,book.lessons.Length)){
                Change(Place.Academy);return;
            }
            int selected=storyPending?SavedChapter:profile.unlocked;
            if(JourneyLane(348,9,Sun,"Danh sách tập",DuelLanguage.Display(season.episodes[selected].title),PrizeCount(),season.episodes.Length)){
                OpenDock(5);return;
            }
            if(JourneyLane(504,6,Sky,"Tập mở màn",DuelLanguage.DeckName(db.decks[nextTraining].name),practicedCount,db.decks.Length)){
                ShowTraining(nextTraining);return;
            }
            for(int i=0;i<season.episodes.Length;i++){
                var cell=R(304+80*i,692,66,66);
                bool won=Won(i);
                Border(cell,won?(Hot(cell)?Band:Lit):Panel,won?Sun:Thin,6);
                if(won){
                    Picture(Inset(cell,4),Award(i));
                    string key="Kỷ vật "+(i+1);
                    G.Place(cell,key);
                    if(Hit(cell,key)){JourneySouvenirs(i);return;}
                }
                else Mid(cell,(i+1).ToString("00"),24,Mute,Face.Number);
            }
            if(Button(R(976,694,320,62),"Kỷ vật   "+PrizeCount()+" / 8",null,true,19,true))JourneySouvenirs(selected);
        }

        // Ask before the dialogue. Consent applies only to the precise
        // unfinished game shown. If another window advances it, ask again.
        bool chapterWithIntro;
        string acceptedChapter;
        void ChooseChapter(bool intro)
        {
            chapterWithIntro=intro;
            menuStory=OngoingMatch("chapter");
            storyPending=menuStory!=null;
            if(storyPending){Pop(Overlay.ConfirmChapter);return;}
            if(intro)BeginLines(chaptersPick,0);
            else StartGame(chaptersPick);
        }
        // The other window may save a new free duel while the coin flies.
        // Consent from the setup page only covers the game we showed there.
        void OpenFreeToss(MatchFile approved=null)
        {
            if(ViewingOnly())return;
            string expected=approved==null?null:JsonUtility.ToJson(approved);
            OpenToss(()=>{
                var current=OngoingMatch("table");
                if(current!=null&&JsonUtility.ToJson(current)!=expected){
                    menuFree=current;freePending=true;
                    Change(Place.Setup);
                    Pop(Overlay.ConfirmNew);
                    return;
                }
                StartGame(-1,true);
            });
            if(page!=Place.Toss)return;
            if(curatedMatch)prints.PrepareFaces(db.PlayDeck(db.decks.Length+pickHome),db.PlayDeck(db.decks.Length+pickAway));
            else prints.PrepareFaces(profile.custom??db.PlayDeck(profile.home),db.PlayDeck(profile.away));
        }
        void ReplacementPanel(bool story)
        {
            string key=story?"chapter":"table";
            Sheet(R(384,228,832,444),"Bắt đầu ván mới?");
            if(overlay!=Overlay.ConfirmChapter&&overlay!=Overlay.ConfirmNew)return;
            string current=story?DuelLanguage.Display("Tập "+(SavedChapter+1))+"   /   "+DuelLanguage.Display(season.episodes[SavedChapter].title):
                menuFree!=null?DuelLanguage.DeckName(menuFree.home)+"   /   "+DuelLanguage.DeckName(menuFree.away):DuelLanguage.Exact("Đấu tự do");
            SummaryText(R(432,326,736,50),current,25,Sun,Face.Bold,16,TextAnchor.MiddleLeft,true);
            Para(R(432,390,736,88),"Bạn còn một ván đang chơi trong chế độ này. Ván mới sẽ thay bản lưu đó.",21,Ivory,Face.Plain,16);
            if(Button(R(432,486,736,60),"Tiếp tục trận đã lưu",Mint,true,20,true)){overlay=returnTo=Overlay.None;LoadGame(key);return;}
            if(Button(R(432,566,288,56),"Quay lại")){ClosePopup();return;}
            if(!Button(R(736,566,432,56),"Chơi ván mới",Rose,true,19))return;
            overlay=returnTo=Overlay.None;
            if(!story){OpenFreeToss(menuFree);return;}
            string consent=JsonUtility.ToJson(menuStory);
            if(chapterWithIntro)BeginLines(chaptersPick,0,consent);
            else StartGame(chaptersPick,accepted:consent);
        }
    }
}
