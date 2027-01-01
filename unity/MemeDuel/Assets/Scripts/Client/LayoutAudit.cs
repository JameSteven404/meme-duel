using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class CollectionRoom
    {
        internal void LongNamesForLayout(){results.Sort((a,b)=>db.cards[b].Name.Length-db.cards[a].Name.Length);page=0;Select(results[0],false);}
        internal void OpenForLayout(string window){modal=(Window)Enum.Parse(typeof(Window),window);if(modal==Window.Sample){modal=Window.None;DealSample();}}
    }

    internal sealed partial class DuelClient
    {
        readonly List<(string label,Rect rect)> placed=new List<(string,Rect)>();
        readonly List<string> badText=new List<string>(),layoutFaults=new List<string>();

        // Two controls stay 8 apart, a menu keeps 24 clear at the edge of the screen, a duel table 10.
        // Every text is whole in every language, and the words of a control stay 12 clear of its border.
        IEnumerator Laid(string screen)
        {
            float margin=page==Place.Arena&&overlay==Overlay.None?10:24;
            G.Probe=noPointer;
            yield return Frames(3);
            int before=layoutFaults.Count;
            void Fault(string what)=>layoutFaults.Add(DuelLanguage.Code+"\t"+screen+"\t"+what);
            if(placed.Count==0)Fault("no controls drawn");
            foreach(string fault in badText)Fault(fault);
            if(page==Place.Arena&&isReview)foreach(var panel in new[]{ReplaySide,ReplayBar}){
                foreach(var s in stage.slots)if(panel.Overlaps(stage.SlotBounds(s)))Fault("table\t"+panel+" over "+s.zone+" "+s.side+" "+s.index);
                for(int side=0;side<2;side++)if(panel.Overlaps(stage.VoidBounds(side)))Fault("table\t"+panel+" over the banished hole "+side);
            }
            for(int i=0;i<placed.Count;i++){
                var (label,r)=placed[i];
                if(r.xMin<margin||r.yMin<margin||r.xMax>1600-margin||r.yMax>900-margin)Fault("edge\t"+label+" "+r);
                for(int n=0;n<i;n++){
                    var o=placed[n].rect;
                    float apart=Mathf.Max(Mathf.Max(r.xMin-o.xMax,o.xMin-r.xMax),Mathf.Max(r.yMin-o.yMax,o.yMin-r.yMax));
                    if(apart<7.9f)Fault((apart<0?"overlap\t":"close "+apart.ToString("0.#")+"\t")+label+" "+r+" / "+placed[n].label+" "+o);
                }
            }
            if(DuelLanguage.Native||DuelLanguage.Code=="en"||layoutFaults.Count>before)
                Snap("layout-"+screen+(DuelLanguage.Native?"":"-"+DuelLanguage.Code),!DuelLanguage.Native);
        }
        IEnumerator ScreensTest()
        {
            var measure=new GUIContent();
            var old=G.Drawn;
            G.Placed=(label,r)=>placed.Add((label,r));
            G.Drawn+=(source,text,r,style)=>{
                measure.text=text;
                float wide=style.CalcSize(measure).x;
                if(style.wordWrap?style.CalcHeight(measure,r.width)>r.height+1.5f:wide>r.width+1.5f)badText.Add("cut\t“"+text+"” "+r);
                if(placed.Count==0||placed[placed.Count-1].label!=source)return;
                // A square key only holds a sign.
                var box=placed[placed.Count-1].rect;
                wide=Mathf.Min(wide,r.width);
                int side=(int)style.alignment%3;
                float left=side==0?r.x:side==1?r.center.x-wide*.5f:r.xMax-wide,air=Mathf.Min(left-box.xMin,box.xMax-left-wide);
                if(box.width>72&&air<11.5f)badText.Add("tight "+air.ToString("0.#")+"\t“"+text+"” "+box);
            };
            layoutFaults.Clear();
            foreach(string code in DuelLanguage.Codes){
                Verify(DuelLanguage.Select(code),"language "+code);
                profile.language=code;
                // The text of a tray button marked with a key is 106 wide, the choice on the reply switch 90.
                foreach(var (label,size,room) in new[]{("Thế công",20,104),("Tự động",16,88),("Luôn hỏi",16,88),("Không hỏi",16,88)})
                    foreach(string word in DuelLanguage.Display(label).Split(' '))
                        Verify(DuelLanguage.Script(word)!=0||G.Width(word,G.Unbroken(label,size,room),Face.Bold,true)<=room,
                            "no word of a button is broken "+code+" "+word);
                yield return Screens();
            }
            G.Drawn=old;G.Placed=null;
            File.WriteAllLines(Path.Combine(audit,"layout.tsv"),layoutFaults);
            Verify(layoutFaults.Count==0,layoutFaults.Count+" layout faults, see layout.tsv: "+string.Join(" | ",layoutFaults.GetRange(0,Math.Min(6,layoutFaults.Count))));
        }
        IEnumerator Screens()
        {
            profile.reduced=true;
            Home();
            string lesson=profile.lastLesson;var done=profile.lessonsDone;
            int nextStep=profile.nextExercise;
            profile.nextExercise=0;
            profile.lastLesson=null;profile.lessonsDone=null;freePending=storyPending=false;yield return Laid("home-first");
            Verify(Routes[0]==Route.Lesson,"first visit starts with a lesson");
            OpenJourney();yield return Laid("journey");Back();
            profile.lastLesson=book.lessons[0].key;profile.nextExercise=2;
            yield return Laid("home-study");
            Verify(Routes[0]==Route.Lesson&&Learning,"resume an unfinished lesson");
            freePending=true;
            Verify(Routes[0]==Route.Free&&Learning,"a saved match comes before an open lesson");
            profile.nextExercise=0;
            yield return Laid("home-free");
            Verify(Routes[0]==Route.Free,"a saved free duel has priority over a new story");
            profile.lastLesson=lesson??"first";profile.lessonsDone=done;storyPending=true;yield return Laid("home");
            Verify(Routes[0]==Route.Story,"story and free save are both reachable");
            profile.nextExercise=nextStep;
            Verify(DuelStage.AllDecor||controls.Exists(c=>c.label=="Bộ chủ đề")&&!controls.Exists(c=>c.label=="Trang trí sân"),"public themes replace the debug showroom");
            Pop(Overlay.ConfirmQuit);yield return Laid("quit");ClosePopup();
            GoSetup();yield return Laid("setup");
            var kept=profile.parked;
            profile.parked=db.decks[profile.home].Copy();
            profile.parked.name=new string('W',48);
            yield return Laid("setup-custom");
            var active=profile.custom;
            profile.custom=profile.parked;profile.parked=null;
            yield return Laid("setup-active");profile.parked=kept;profile.custom=active;
            Pop(Overlay.ConfirmNew);yield return Laid("replace-table");ClosePopup();
            settingsAway=true;yield return Laid("setup-rival");
            OpenRoster(db.PlayDeck(profile.home));yield return Laid("roster");ClosePopup();
            GoSetup(true);yield return Laid("setup-art");
            ShowTraining(profile.home);yield return Laid("practice");ClosePopup();
            bool wasHost=roomHost;roomHost=false;
            profile.custom=db.decks[profile.home].Copy();
            GoRooms();
            Verify(page==Place.Rooms&&!roomHost&&lan==null&&!editInvite&&!showCode,"empty guest form before recording");
            yield return Laid("guest");
            profile.custom=active;roomHost=wasHost;
            Home();OpenLibrary(false);yield return Laid("library");
            foreach(var window in new[]{"Inspect","Filter","Shelf","Sample"}){
                libraryRoom.OpenForLayout(window);yield return Laid("library-"+window.ToLowerInvariant());
                libraryRoom.Escape();
            }
            // Card names are the same in every language.
            if(DuelLanguage.Native)foreach(bool edit in new[]{false,true}){
                OpenLibrary(edit);libraryRoom.LongNamesForLayout();yield return Frames(20);yield return Laid(edit?"editor-long":"library-long");
            }
            OpenLibrary(true);yield return Laid("editor");
            libraryRoom.ChangeDraftForTest();yield return Laid("editor-changed");
            Home();
            for(clipPage=0;clipPage<=RecordingShelf;clipPage++){
                Change(Place.Archive);yield return Laid("theatre-"+clipPage);
            }
            clipPage=0;
            LoadStudyBook();Change(Place.Academy);yield return Laid("academy");
            if(studying){LeaveStudy(false);yield return Laid("academy-list");}
            Change(Place.Chapters);yield return Laid("story");
            storyPending=true;yield return Laid("story-saved");
            Pop(Overlay.ConfirmChapter);yield return Laid("replace-story");ClosePopup();
            storyPending=menuStory!=null;
            Pop(Overlay.Souvenirs);yield return Laid("souvenirs");ClosePopup();
            // The gate speaks third, under a name of its own in each language.
            BeginLines(0,0);TalkNext();TalkNext();yield return Laid("story-lines");
            Home();
            for(int tab=0;tab<3;tab++){Pop(Overlay.Options);settingsTab=tab;yield return Laid("settings-"+tab);}
            ClosePopup();
            Pop(Overlay.Help);yield return Laid("help");ClosePopup();
            Pop(Overlay.Language);yield return Laid("languages");overlay=Overlay.None;
            yield return Crowded();
            var asked=replies;
            foreach(Replies way in Enum.GetValues(typeof(Replies))){
                replies=way;yield return Frames(3);
                Verify(controls.Exists(c=>c.label=="Đáp trả"),"the reply switch is on the table");
                foreach(string fault in badText)if(fault.EndsWith(" "+ReplyValue))layoutFaults.Add(DuelLanguage.Code+"\treplies\t"+fault);
            }
            replies=asked;
            Pop(Overlay.Pause);yield return Laid("pause");ClosePopup();
            OpenLog();yield return Laid("journal");ClosePopup();
            Inspect(db.Id("MM-E1"));yield return Laid("card");ClosePopup();
            Inspect(db.Id("Q15"));yield return Laid("card-plain");ClosePopup();
            profile.reduced=false;
            bool neon=profile.neon;
            profile.neon=false;yield return Replays("replay");
            if(DuelStage.AllDecor&&DuelLanguage.Native){profile.neon=true;yield return Replays("neon-replay");}
            profile.neon=neon;
        }
        // The replay room: at rest, over a scene, won, with an example and over a chain.
        IEnumerator Replays(string name)
        {
            Home();PlayClip(0);ToggleReview();yield return Laid(name);
            Verify(DuelStage.Stone!=profile.neon,"the table of "+name);
            if(DuelLanguage.Native){
                // The bar over a scene has the same words as over a chain, so one language is enough here.
                ToggleReview();
                for(int k=0;k<600&&!(stage.Spotlight&&stage.Elapsed>1.9f);k++)yield return Drawn;
                Verify(stage.Spotlight,"a summon scene in the replay room");
                replayFrozen=true;yield return Laid(name+"-summon");
            }
            ExitReview();Home();PlayClip(Array.FindIndex(reel.clips,k=>k.key=="final"));Step(endStep-Board.rev);stage.CancelScene();
            Verify(ReplayWon,"a won clip");yield return Laid(name+"-won");
            ExitReview();Home();OpenLibrary(false);yield return Drawn;
            ShowExample(db.Id("PK14"));playingReplay=false;yield return Laid(name+"-example");
            ExitReview();Home();PlayClip(Array.FindIndex(reel.clips,k=>k.key=="chain"));
            for(int k=0;k<1800&&!stage.Responding;k++)yield return Drawn;
            Verify(stage.Responding,"a chain in the replay room");
            replayFrozen=true;yield return Laid(name+"-chain");
            replayFrozen=false;stage.CancelScene();
            ExitReview();Home();
        }
    }
}
