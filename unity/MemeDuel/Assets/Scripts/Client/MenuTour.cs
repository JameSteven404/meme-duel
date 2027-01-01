using System.Collections;
using UnityEngine;

namespace MemeDuel
{
    // The dry run and the film take the same route through a fresh QA profile.
    // Only the pointer animation and the time to read each screen differ.
    internal sealed partial class DuelClient
    {
        IEnumerator MenuTour()
        {
            Verify(isAudit&&page==Place.Home&&Newcomer,"the tour needs a fresh, isolated profile");
            filmingMatch=true;
            if(!recording){
                LobbyKey(KeyCode.DownArrow);
                Verify(menuFocus==0,"start on the recommended action");
                LobbyKey(KeyCode.UpArrow);
                Verify(menuFocus==4+DockCount,"move up to the player card");
                LobbyKey(KeyCode.Return);
                Verify(overlay==Overlay.Journey,"open progress from the keyboard");
                Back();yield return Drawn;
                LobbyKey(KeyCode.Tab,true);
                Verify(menuFocus==3+DockCount,"reverse tab to the last dock item");
                LobbyKey(KeyCode.UpArrow);
                Verify(menuFocus==3,"up from the dock returns to game modes");
                menuFocus=-1;
                OpenJourney();yield return Drawn;
                yield return Press("Kỷ vật   ",-1,true);
                Verify(overlay==Overlay.Souvenirs,"inspect the awards from progress");
                yield return Press("Về danh sách tập");
                Verify(page==Place.Chapters&&overlay==Overlay.None&&chaptersPick==0,"return from progress awards to the episode list");
                Home();yield return Drawn;
            }
            Mark("Sảnh chính · Lần đầu chơi");
            yield return Observe("home",85);
            yield return Press("Hành trình của bạn");
            Verify(overlay==Overlay.Journey&&lessonCount==0&&practicedCount==0,"progress for a new player");
            Mark("Hành trình · Ba lối luyện tập");
            yield return Observe("progress",94);
            yield return Press("HƯỚNG DẪN CHƠI");
            Verify(page==Place.Academy&&studyPick==0,"go to the lesson map");
            yield return Observe("lessons",82);
            yield return Press("VÀO BÀI HỌC");
            yield return TourLessonStep(0);
            Mark("Bước đầu trên bàn đấu");
            yield return Observe("first-move",68);
            yield return TourAnswer();
            yield return TourLessonStep(1);
            yield return Observe("second-move",45);
            yield return Press("Tạm dừng");
            Verify(overlay==Overlay.Pause,"pause the second step");
            yield return Observe("lesson-pause",42);
            yield return Press("Danh sách bài");
            Verify(page==Place.Academy&&ResumeStep==1,"map remembers step 2");
            yield return Observe("map-resume",40);
            yield return Press("Về sảnh");
            Verify(Routes[0]==Route.Lesson&&Learning&&ReadProfile().nextExercise==2,"the lobby offers step 2");
            Mark("Học tiếp đúng bước vừa rời");
            yield return Observe("home-resume",78);
            yield return Press("HƯỚNG DẪN CHƠI");
            yield return TourLessonStep(1);
            yield return Observe("resume",36);
            yield return TourAnswer();
            for(int k=0;k<1000&&page==Place.Arena;k++)yield return Drawn;
            Verify(page==Place.Academy&&studySummary&&StudyDone(book.lessons[0]),"first lesson complete");
            Mark("Hoàn thành bài đầu");
            yield return Observe("lesson-finished",78);
            yield return Press("Về sảnh");
            Verify(Routes[0]==Route.Lesson&&!Learning&&profile.lastLesson==book.lessons[1].key,"the next lesson keeps the main slot between two lessons");
            yield return Press("Hành trình của bạn");
            Verify(lessonCount==1,"journey counts the finished lesson");
            yield return Observe("earned",58);
            yield return Press("Danh sách tập");
            Mark("Cốt truyện · Danh sách tập và kỷ vật");
            yield return Observe("episodes",76);
            yield return Press("Kỷ vật   ",-1,true);
            yield return Observe("prizes",70);
            yield return Press("Về danh sách tập");
            yield return Press("VÀO TẬP 1");
            Verify(page==Place.Lines&&episode==0,"intro to episode one");
            Mark("Tập 1 · Đoạn mở đầu");
            yield return Observe("intro",87);
            yield return Press("Tiếp lời");
            yield return Observe("intro-next",85);
            yield return Press("Bỏ qua đoạn thoại");
            yield return WaitForHuman(false);
            yield return Observe("chapter-board",60);
            yield return Press("Tạm dừng");
            yield return Observe("pause",45);
            yield return Press("LƯU VÀ VỀ SẢNH");
            Verify(page==Place.Home&&storyPending&&SavedChapter==0,"episode save on the landing screen");
            Mark("Giữ trận đang chơi trước khi xem lại tập");
            yield return Observe("home-story",54);
            yield return Press("Danh sách tập");
            yield return Observe("story-resume",56);
            var saved=JsonUtility.ToJson(menuStory);
            yield return Press("VÀO TẬP 1");
            Verify(overlay==Overlay.ConfirmChapter&&page==Place.Chapters,"prompt before dialogue");
            yield return Observe("save-prompt",88);
            yield return Press("Quay lại");
            Verify(JsonUtility.ToJson(OngoingMatch("chapter"))==saved,"cancel keeps the exact chapter");
            yield return HitPoint(Control("Trước",0),"Trước");
            yield return Press("ĐẤU TỰ DO");
            Verify(page==Place.Setup&&curatedMatch,"preferred decks");
            Mark("Đấu tự do · Chọn bộ cho hai bên");
            yield return Observe("setup",75);
            yield return Press("Đổi bộ của máy");
            yield return Press("Chọn "+db.curated[2].deck.name);
            Verify(pickAway==2&&settingsAway&&pickHome==0,"only the opponent changed");
            yield return Observe("rival",58);
            yield return Press("Đổi bộ của bạn");
            yield return Press("Xem từng lá");
            Verify(overlay==Overlay.Roster,"full deck roster");
            yield return Observe("list",78);
            yield return Press("Quay lại");
            Mark("Kho bài · Thêm lá thứ 41");
            yield return Press("Chỉnh bộ trong kho bài");
            Verify(page==Place.Library&&libraryRoom.ValidMovieDeck(40),"editor uses the player's starter");
            yield return Observe("editor",54);
            yield return FilmSearch("SV-11");
            yield return Press("+ Thêm");
            Verify(libraryRoom.ValidMovieDeck(41)&&libraryRoom.HasDraft,"a legal change to the main deck");
            yield return Observe("edited",46);
            yield return Press("Rút thử 5 lá");
            Verify(libraryRoom.ShowingSample(0),"draw from the new deck");
            yield return Observe("draw",70);
            yield return Press("Quay lại");
            yield return Press("DÙNG BỘ NÀY");
            Verify(page==Place.Setup&&!curatedMatch&&profile.custom?.main.Length==41,"activate without a separate shelf entry");
            Verify(localNotice,"deck confirmation belongs to this setup");
            Mark("Đổi bộ mẫu mà vẫn giữ bộ tự chọn");
            string edited=JsonUtility.ToJson(profile.custom);
            yield return Observe("my-deck",66);
            yield return Press("deck 1");
            Verify(profile.custom==null&&JsonUtility.ToJson(ReadProfile().parked)==edited,"one preset click keeps all 41 cards");
            Verify(!(localNotice&&HasToast),"previous deck name hidden after switching");
            yield return Observe("stock",65);
            yield return Press("Học cách đánh");
            Verify(overlay==Overlay.Training,"opening practice");
            Mark("Cách đánh của bộ mẫu");
            yield return Observe("practice",84);
            yield return Press("×");
            yield return Press("Bộ tự chọn");
            Verify(JsonUtility.ToJson(ReadProfile().custom)==edited,"restore the same deck from the pinned row");
            yield return Observe("restored",62);
            yield return HitPoint(Control("Trước",0),"Trước");
            yield return Press("Linh thú");
            Verify(!(localNotice&&HasToast),"no previous deck notice in the companion room");
            Mark("Linh thú · Chọn bạn đồng hành");
            yield return Observe("mascots",70);
            yield return Press("Thử Yuzu");
            yield return Observe("yuzu",69);
            yield return Press(DuelStage.AllDecor||Won(0)?"CHỌN YUZU":"Xem cách mở");
            if(DuelStage.AllDecor||Won(0)){
                Verify(profile.familiar==2,"companion chosen");
                yield return Observe("chosen",58);
            }else{
                Verify(page==Place.Themes&&themePick==2&&profile.familiar!=2,"show chapter without equipping a locked cat");
                Mark("Bộ chủ đề · Quà khi thắng chương đầu");
                yield return Observe("locked",83);
                yield return HitPoint(Control("Trước",0),"Trước");
                Verify(page==Place.Mascots&&stage.studioIndex==2,"return from theme preview");
            }
            yield return HitPoint(Control("Trước",0),"Trước");
            // Never show a host address, invite, clipboard or real room in a recording.
            roomHost=false;
            yield return Press("ĐẤU VỚI BẠN");
            Verify(page==Place.Rooms&&!roomHost&&lan==null&&!editInvite&&!showCode,"empty guest room form");
            Mark("Đấu với bạn · Màn hình vào phòng");
            yield return Observe("guest",78);
            yield return HitPoint(Control("Trước",0),"Trước");
            yield return Press("Cài đặt");
            Mark("Cài đặt · Âm thanh, hình ảnh và cỡ chữ");
            yield return Observe("audio",65);
            yield return Press("Hiển thị");
            yield return Observe("display",60);
            yield return Press("Trận đấu");
            yield return Press("Rất lớn");
            Verify(profile.readerScale==2,"large card text");
            yield return Observe("duel-options",67);
            yield return Press("Ngôn ngữ");
            yield return Observe("languages",64);
            yield return Press("locale/vi");
            yield return Press("Đã xong");
            Verify(page==Place.Home&&overlay==Overlay.None,"language returns to settings");
            yield return Press("Ván đã chơi");
            Verify(clipPage==RecordingShelf&&recorded.Count==0,"an unfinished duel doesn't count as a recording");
            Mark("Tủ ván · Xem thử khi chưa đấu xong");
            yield return Observe("recordings",70);
            yield return Press("Xem triệu hồi");
            yield return Observe("archive",68);
            yield return ShootClip(0,true);
            yield return Press("Khoảnh khắc khác");
            yield return HitPoint(Control("Trước",0),"Trước");
            Verify(page==Place.Home&&storyPending&&JsonUtility.ToJson(OngoingMatch("chapter"))==saved,"return without changing the save");
            Mark("Sẵn sàng tiếp tục câu chuyện");
            yield return Observe("finish",82);
            filmingMatch=false;
            if(!recording)yield return TourRecovery();
            Debug.Log("Menu tour PASS • "+clicks+" clicks • first lesson, story, setup, wardrobe, guest, settings and theatre");
        }

        // Destructive cases only use the throwaway folder of -Scenario menus.
        // The filmed tour stops with the original QA save unchanged.
        IEnumerator TourRecovery()
        {
            var a=book.lessons[0];var b=book.lessons[1];
            var legacy=new Profile{lastLesson=a.key,nextExercise=2};
            var window=Copy(legacy);
            SaveStep(window,b.key,1);
            Verify(StepFor(window,a)==2&&StepFor(window,b)==1,"opening a second lesson preserves a legacy step");
            var other=Copy(legacy);SaveStep(other,book.lessons[2].key,1);
            var merged=MergeProfile(Copy(legacy),Copy(window),Copy(other));
            Verify(StepFor(merged,a)==2&&StepFor(merged,b)==1&&StepFor(merged,book.lessons[2])==1,"merge two windows' lessons by ID");
            SaveStep(merged,b.key,0);
            Verify(StepFor(merged,b)==0&&StepFor(merged,a)==2,"finishing one lesson keeps the others");

            var previous=profile.custom;
            Verify(previous?.main.Length==41,"the edited list survived the tour");
            var another=db.decks[1].Copy();
            var original=new Profile();
            var opponent=Copy(original);opponent.away=1;opponent.verifiedAway="changed";
            var fresh=Copy(original);fresh.custom=previous.Copy();
            var savedSlot=MergeProfile(Copy(original),opponent,Copy(fresh));
            Verify(savedSlot.away==1&&savedSlot.verifiedAway=="changed"&&SameSlot(fresh,savedSlot),
                "changing the opponent cannot erase another window's deck");
            // Another window selected a different setup as well as editing
            // a custom deck. Keep the latest pair together, plus its deck.
            var pair=Copy(original);pair.home=3;pair.preferVerified=true;
            pair.verifiedHome="pair-a";pair.verifiedAway="pair-b";
            var incoming=Copy(fresh);incoming.away=5;incoming.verifiedAway="other";
            var both=MergeProfile(Copy(original),pair,incoming);
            Verify(both.home==3&&both.away==pair.away&&both.preferVerified&&both.verifiedHome=="pair-a"&&
                both.verifiedAway=="pair-b"&&SameSlot(fresh,both),"a consistent preset pair and the other window's private deck");
            var conflict=Copy(original);conflict.custom=another.Copy();
            bool stopped=false;
            try{MergeProfile(Copy(original),conflict,Copy(fresh));}catch(DeckConflict){stopped=true;}
            Verify(stopped,"concurrent incompatible edits to the active deck cannot overwrite one another");
            var storySlot=menuStory;
            menuStory=new MatchFile{episode=1,home=another.name,tape=new Tape{decks=new[]{another,previous}}};
            Verify(storyPending&&ChapterDeck(1)==DuelLanguage.DeckName(another.name),"the campaign shows the deck in the actual save");
            menuStory=storySlot;
            Verify(libraryRoom.KeepPrevious(previous,another,out bool saved)&&saved,"move the old deck to the shelf before replacement");
            Verify(libraryRoom.KeepPrevious(previous,another,out saved)&&!saved&&libraryRoom.ArchivedCopies(previous)==1,
                "one shelf copy with a fresh ID, even after reloading");
            var replacement=another.Copy();replacement.id="test-deck";
            using(Journal.Lock("collection")){
                Verify(!libraryRoom.KeepPrevious(replacement,previous,out saved)&&!saved,"a busy shelf aborts the exchange");
            }
            Verify(ReadProfile().custom.id==previous.id,"a failed shelf write cannot change the active deck");
            // Save another legal tape to the free-duel slot while the coin
            // is in play. Neither this test nor the film uses the real profile.
            var late=ReadMatch("chapter",out _);
            late.episode=-1;
            var beforeToss=seedForTest;
            seedForTest=8100;filmingMatch=true;
            GoSetup(true);yield return Drawn;
            for(int attempt=0;attempt<2;attempt++){
                yield return Press("VÀO TRẬN");
                if(attempt>0)yield return Press("Chơi ván mới");
                Verify(page==Place.Toss&&toss!=null,"coin before replacing a free duel");
                yield return Press(CoinSides[0]);
                late.level=attempt+1;
                Journal.Store("table",late);
                SkipCoin();yield return Drawn;
                yield return Press("ĐI TRƯỚC");
                for(int k=0;k<600&&page==Place.Toss;k++)yield return Drawn;
                Verify(page==Place.Setup&&overlay==Overlay.ConfirmNew&&menuFree?.level==late.level,
                    "a new or changed save during the coin toss needs fresh consent");
                if(attempt==1)Snap("late-free-save");
                yield return Press("Quay lại");
                Verify(JsonUtility.ToJson(OngoingMatch("table"))==JsonUtility.ToJson(late),"cancel keeps the other game's tape");
            }
            filmingMatch=false;
            yield return Press("VÀO TRẬN");
            yield return Press("Chơi ván mới");
            Verify(page==Place.Arena&&episode<0&&overlay==Overlay.None,"an unchanged free duel needs just one confirmation");
            EndDeal();seedForTest=beforeToss;
            Home();yield return Drawn;
            yield return Press("Danh sách tập");
            yield return Press("VÀO TẬP 1");
            yield return Press("Chơi ván mới");
            Verify(page==Place.Lines,"consent precedes the dialogue");
            yield return Press("Bỏ qua đoạn thoại");
            Verify(page==Place.Arena&&overlay==Overlay.None&&episode==0,"one confirmation for the same saved revision");
            yield return WaitForHuman(false);
            Home();yield return Drawn;
            storyPending=false;profile.unlocked=1;
            OpenRoute(Route.Story);
            Verify(page==Place.Chapters&&chaptersPick==1,"preview the campaign deck before the next episode");
            yield return TourDoublePress();
        }
        // On each of these spots the first press puts another control under the pointer.
        IEnumerator TourDoublePress()
        {
            Home();yield return Drawn;
            yield return HitTwice(Control(DockLabel(6)),"dock");
            Verify(page==Place.Setup&&overlay==Overlay.None,"a double click on the dock starts no match");
            yield return Press("Xem từng lá");
            yield return HitTwice(Control("Quay lại"),"close the deck list");
            Verify(page==Place.Setup&&overlay==Overlay.None,"closing the deck list starts no match");
            yield return HitTwice(Control("Trước",0),"back");
            Verify(page==Place.Home&&overlay==Overlay.None,"going back opens no journey");

            yield return Press("Kho bài");
            int kept=libraryRoom.SavedDecks;
            yield return HitTwice(Control("SỬA BỘ"),"edit");
            Verify(libraryRoom.SavedDecks==kept,"opening the editor saves no copy");
            do{
                kept=libraryRoom.SavedDecks;
                yield return HitTwice(Control("Lưu bản sao"),"save a copy");
                Verify(libraryRoom.SavedDecks==kept+1,"one copy for a double click");
            }while(kept+1<5);
            yield return HitTwice(Control("Tủ bộ bài"),"shelf");
            Verify(libraryRoom.ShelfOpen,"the shelf stays open");
            // The lower edge of the fifth delete button lies on the button that confirms it.
            kept=libraryRoom.SavedDecks;
            var delete=controls.FindAll(c=>c.label=="Xóa")[4].rect;
            yield return HitTwice(new Vector2(delete.center.x,delete.yMax-8),"delete");
            Verify(libraryRoom.Asking&&libraryRoom.SavedDecks==kept,"the question waits for an answer");
            yield return Press("Hủy");
            yield return Press("Đóng");
            yield return HitTwice(Control("Quay lại"),"leave the editor");
            Verify(page==Place.Library,"leaving the editor stays in the collection");

            Home();yield return Drawn;
            yield return Press("Cài đặt");
            yield return HitTwice(Control("Đặt lại mục này"),"reset");
            Verify(resetPending,"the reset still asks");
            yield return HitTwice(Control("Đặt lại"),"confirm the reset");
            Verify(!resetPending&&overlay==Overlay.Options,"the settings stay open after a reset");
            yield return Press("Đã xong");

            BeginLines(0,0);
            while(lineNumber+1<dialogue.Length)TalkNext();
            while(lineAge<.2f)yield return Drawn;
            var reply=controls.Find(c=>c.label=="Trả lời").rect;
            yield return HitTwice(new Vector2(reply.center.x,reply.yMax-8),"reply");
            Verify(deciding&&lineChoice==0,"both answers can be read first");
            Home();yield return Drawn;
        }

        IEnumerator TourLessonStep(int expected)
        {
            for(int n=0;n<1200&&page==Place.Arena&&!(studyStep==expected&&canPlay&&!packet.auto&&isHint&&!studyEnding);n++)
                yield return Drawn;
            yield return Drawn;
            bool ready=page==Place.Arena&&studying&&studyStep==expected&&canPlay&&isHint&&packet.hint>=0;
            if(!ready&&!recording)Snap("lesson-stopped");
            Verify(ready,"ready for step "+(expected+1)+" • "+page+" • "+overlay+" • "+studyStep+"/"+packet?.step+
                " • move "+Board?.rev+" hint "+packet?.hint+" • "+isHint+" / "+canPlay+" / "+stage.Busy);
        }
        IEnumerator TourAnswer()
        {
            // One teaching step can contain several choices, e.g. selecting a
            // monster and then selecting a slot for it. Verify each revision.
            int step=studyStep;
            for(int count=0;count<16&&page==Place.Arena&&studyStep==step&&!studyEnding;count++){
                if(!canPlay||packet.auto||!isHint){
                    for(int k=0;k<1200&&page==Place.Arena&&studyStep==step&&!studyEnding&&
                        (!canPlay||packet.auto||!isHint);k++)yield return Drawn;
                    if(page!=Place.Arena||studyStep!=step||studyEnding)break;
                }
                if(count>0||!recording)yield return Frames(recording?28:15);
                int rev=Board.rev;
                Verify(canPlay&&isHint&&!packet.auto&&packet.hint>=0,"the highlighted move is playable");
                if(recording){
                    if(FreeTurn)yield return Press(PickLabel(packet.hint));
                    else yield return PressPick(packet.hint,"study",false);
                }else yield return StudyPress(false);
                for(int k=0;k<180&&page==Place.Arena&&Board.rev==rev&&!studyEnding;k++)yield return Drawn;
                bool played=page!=Place.Arena||Board.rev!=rev||studyEnding;
                if(!played&&!recording)Snap("lesson-input");
                Verify(played,"lesson input at "+rev+" • "+overlay+" • picked "+picked+" / "+packet?.hint);
            }
        }
    }
}
