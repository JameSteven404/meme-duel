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
            float margin=(page==Place.Arena||page==Place.Guided)&&overlay==Overlay.None?10:24;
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
            profile.lastLesson=null;profile.lessonsDone=null;freePending=storyPending=false;yield return Laid("home-first");
            profile.lastLesson=lesson??"duo-0";profile.lessonsDone=done;freePending=storyPending=true;yield return Laid("home");
            yield return Press("Trang trí sân");yield return Frames(3);
            Verify(page==Place.Field,"the field room opens from the home screen");
            yield return Press("Quay lại");yield return Frames(3);
            Verify(page==Place.Home,"the field room returns to the home screen");
            Pop(Overlay.ConfirmQuit);yield return Laid("quit");ClosePopup();
            GoSetup();yield return Laid("setup");
            settingsAway=true;yield return Laid("setup-rival");
            OpenRoster(db.PlayDeck(profile.home));yield return Laid("roster");ClosePopup();
            GoSetup(true);yield return Laid("setup-art");
            ShowTraining(profile.home);yield return Laid("practice");ClosePopup();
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
            OpenAcademy();yield return Laid("academy");
            if(page==Place.Guided){StudyBack();yield return Laid("academy-list");}
            Change(Place.Chapters);yield return Laid("story");
            Pop(Overlay.Souvenirs);yield return Laid("souvenirs");ClosePopup();
            BeginLines(0,0);yield return Laid("story-lines");
            Home();
            for(int tab=0;tab<3;tab++){Pop(Overlay.Options);settingsTab=tab;yield return Laid("settings-"+tab);}
            ClosePopup();
            Pop(Overlay.Help);yield return Laid("help");ClosePopup();
            Pop(Overlay.Language);yield return Laid("languages");overlay=Overlay.None;
            yield return Scenario("hoyo","doraemon",568,0,35);
            Pop(Overlay.Pause);yield return Laid("pause");ClosePopup();
            OpenLog();yield return Laid("journal");ClosePopup();
            Inspect(db.Id("MM-E1"));yield return Laid("card");ClosePopup();
            Inspect(db.Id("Q15"));yield return Laid("card-plain");ClosePopup();
            profile.reduced=false;
            bool neon=profile.neon;
            profile.neon=false;yield return Replays("replay");
            if(DuelLanguage.Native){profile.neon=true;yield return Replays("neon-replay");}
            profile.neon=neon;
        }
        // The replay room: at rest, over a scene, won, with an example and through the chain study.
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
            ExitReview();Home();PlayClip(14);Step(endStep-Board.rev);stage.CancelScene();
            Verify(ReplayWon,"a won clip");yield return Laid(name+"-won");
            ExitReview();Home();OpenLibrary(false);yield return Drawn;
            ShowExample(db.Id("PK14"));playingReplay=false;yield return Laid(name+"-example");
            ExitReview();Home();StartChainStudy();
            for(int k=0;k<1800&&!stage.Responding;k++)yield return Drawn;
            Verify(stage.Responding,"a chain in the replay room");
            replayFrozen=true;yield return Laid(name+"-chain");
            replayFrozen=false;stage.CancelScene();
            Step(chainStudy.prefix.moves.Length-Board.rev);stage.CancelScene();yield return Laid(name+"-choice");
            TryReply(true);stage.CancelScene();yield return Laid(name+"-answer");
            ExitReview();Home();
        }
    }
}
