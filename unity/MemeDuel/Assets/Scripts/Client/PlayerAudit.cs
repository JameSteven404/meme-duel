using System;
using System.IO;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    // An opt-in deterministic player capture uses the same scenes and native commands as a duel.
    // Its save directory is isolated from normal play. It never takes input focus from the user.
    internal sealed partial class DuelClient
    {
        string audit,scenario;
        bool isAudit;
        int frame,sampleCount;
        readonly List<(string label,Rect rect)> controls=new List<(string,Rect)>();
        Texture2D capture;
        readonly List<string> surfaceLabels=new List<string>();
        void InitAudit()
        {
            audit=Option("-duelQA");isAudit=!string.IsNullOrWhiteSpace(audit);
            if(!isAudit)return;
            audit=Path.GetFullPath(audit);Directory.CreateDirectory(audit);
            AudioListener.volume=0;
            Journal.Root=Option("-duelProfile")??Path.Combine(audit,"profile");
            scenario=Option("-scenario")??"smoke";
            G.Probe=new Vector2(1,1);
            G.Drawn=CollectOldNames;
            G.Inspected=(name,r)=>{if(!string.IsNullOrEmpty(name)){controls.Add((name,r));if(scenario!="movie")surfaceLabels.Add(name+"    "+r);}};
        }
        void FailAudit(string why)
        {
            if(string.IsNullOrEmpty(audit))return;
            File.WriteAllText(Path.Combine(audit,"failure.txt"),why);
            Application.Quit(2);
        }
        void BeginAudit()
        {
            if(!isAudit)return;
            Debug.Log("Audit • "+audit+" • "+scenario);
            if(scenario=="book"||scenario=="candidates"||scenario=="companions"||scenario=="ornaments"||scenario=="movie"||scenario=="chain"||scenario=="impact"||scenario=="festival"||scenario=="feedback"||scenario=="sounds"||scenario=="clip")Time.captureFramerate=30;
            else if(scenario=="click")Time.captureFramerate=24;
            else if(scenario=="motion"||scenario=="fight"||scenario=="burst"||scenario=="clan"||scenario=="popcat")Time.captureFramerate=60;
            StartCoroutine(AuditGuard());
        }
        IEnumerator AuditGuard()
        {
            // Run nested tests here so failures in a sub-sequence cannot be mistaken for a pass.
            var stack=new Stack<IEnumerator>();
            stack.Push(AuditSequence());
            while(stack.Count>0){
                if(fatal!=null)yield break;
                object current;
                try{
                    var iter=stack.Peek();
                    if(!iter.MoveNext()){stack.Pop();continue;}
                    current=iter.Current;
                    if(current is IEnumerator nested){stack.Push(nested);continue;}
                }catch(Exception e){Fatal(e);yield break;}
                yield return current;
                if(recording&&current==Drawn)RecordMovieFrame();
            }
            if(fatal!=null)yield break;
            // Every scenario also reads all it drew in Vietnamese for a name the game gave up.
            if(oldNames.Count>0){Fatal(new Exception("old names on screen: "+string.Join(" | ",oldNames)));yield break;}
            File.WriteAllText(Path.Combine(audit,"done.txt"),"PASS "+scenario+" "+sampleCount);
            Debug.Log("Audit • complete "+scenario+" "+sampleCount);
            Application.Quit(0);
        }
        void AuditUpdate(float dt){surfaceLabels.Clear();controls.Clear();placed.Clear();badText.Clear();}
        void Snap(string key,bool jpeg=false)
        {
            sampleCount++;
            if(capture==null)capture=new Texture2D(Screen.width,Screen.height,TextureFormat.RGB24,false);
            capture.ReadPixels(new Rect(0,0,Screen.width,Screen.height),0,0,false);
            var file=Path.Combine(audit,key);
            File.WriteAllBytes(file+(jpeg?".jpg":".png"),jpeg?capture.EncodeToJPG(93):capture.EncodeToPNG());
            if(!jpeg)File.WriteAllLines(file+".log",surfaceLabels);
        }
        static readonly WaitForEndOfFrame Drawn=new WaitForEndOfFrame();
        IEnumerator AuditSequence()
        {
            // The other scenarios were set up against the bot in the middle.
            if(!Journal.Has("player")){
                Verify(profile.difficulty==3&&JsonUtility.FromJson<Profile>("{}").difficulty==1,"only a new player starts with the easiest bot");
                profile.difficulty=committed.difficulty=1;
            }
            if(scenario=="firstopen"){yield return FirstOpenTest();yield break;}
            if(scenario=="performance"){yield return PerformanceTest();yield break;}
            if(scenario=="gestures"){yield return MeasuredTable();yield break;}
            for(int i=0;i<14;i++)yield return Drawn;
            if(scenario=="preview"){yield return TablePreviewTest();yield break;}
            if(scenario=="reader"){yield return RulesTest();yield break;}
            if(scenario=="settings"){yield return SettingsTest();yield return ScreensTest();yield break;}
            if(scenario=="lan"){yield return NetworkTest();yield break;}
            if(scenario=="clip"){yield return ClipTest();yield break;}
            if(scenario=="clipaudio"){yield return ClipAudioTest();yield break;}
            if(scenario=="curated"){yield return CuratedTest();yield break;}
            if(scenario=="recovery"){yield return RecoveryTest();yield break;}
            if(scenario=="framing"){yield return FramingTest();yield break;}
            if(scenario=="newrules"){yield return NewRulesTest();yield break;}
            if(scenario=="chain"){yield return ChainTest();yield break;}
            if(scenario=="movie"){yield return Movie();yield break;}
            if(scenario=="menus"){yield return MenuTour();yield break;}
            if(scenario=="feedback"){yield return FeedbackTour();yield break;}
            if(scenario=="themes"){yield return ThemeTour();yield break;}
            if(scenario=="candidates"){yield return CandidateTour();yield break;}
            if(scenario=="fight"){yield return FightTest();yield break;}
            if(scenario=="burst"){yield return BurstTest();yield break;}
            if(scenario=="impact"||scenario=="festival"){yield return ImpactTest();yield break;}
            if(scenario=="click"){yield return ClickTest();yield break;}
            if(scenario=="album"){yield return AlbumTest();yield break;}
            if(scenario=="ledger"){yield return LedgerTest();yield break;}
            if(scenario=="book"){yield return BookTour();yield break;}
            if(scenario=="names"){yield return SummonNamesTest();yield break;}
            if(scenario=="stone"){yield return StoneTest();yield break;}
            if(scenario=="popcat"){yield return PopCatTest();yield break;}
            if(scenario=="measured"){yield return MeasuredTest();yield break;}
            if(scenario=="motion"){yield return MotionTest();yield break;}
            if(scenario=="clan"){yield return ClanTest();yield break;}
            if(scenario=="fieldstress"){yield return AuditSceneryCache();yield break;}
            if(scenario=="companions"){yield return CompanionTest();yield break;}
            if(scenario=="ornaments"){yield return InspectFields();yield break;}
            if(scenario=="controls"){yield return InteractionTest();yield break;}
            if(scenario=="windows"){yield return WindowsTest();yield break;}
            if(scenario=="viewer"){yield return ViewerTest();yield break;}
            if(scenario=="heir"){Verify(!Journal.ViewOnly&&SaveProfile(),"the profile is free again");yield break;}
            if(scenario=="drag"){yield return DragTest();yield break;}
            if(scenario=="languages"){yield return LanguageTest();yield break;}
            if(scenario=="rarity"){yield return RarityTest();yield break;}
            if(scenario=="clock"){yield return ClockTest();yield break;}
            if(scenario=="ending"){yield return EndingTest();yield break;}
            if(scenario=="sounds"){yield return SoundTest();yield break;}
            if(scenario=="toss"){yield return TossTest();yield break;}
            if(scenario=="entry"){yield return PassageTest();yield break;}
            if(scenario=="foils"){yield return FoilReel(false);yield break;}
            if(scenario=="academy"){yield return AcademyTest();yield break;}
            if(scenario=="practice"){yield return PracticeTest();yield break;}
            if(scenario=="long"){yield return LongTest();yield break;}
            if(scenario=="botframes"){yield return BotFramesTest();yield break;}
            if(scenario=="all"){yield return FramingTest();toastEnd=0;yield return Drawn;}
            // A player older than check-player.ps1 must not pass a scenario it does not have.
            Verify(scenario is "smoke" or "all","this build has no scenario "+scenario);
            Snap("home");
            GoSetup();yield return Drawn;yield return Drawn;Snap("setup");
            Change(Place.Mascots);yield return new WaitForSecondsRealtime(.48f);yield return Drawn;Snap("pets");
            stage.InspectMate(true);yield return Drawn;yield return Drawn;Snap("cat-close");stage.InspectMate(false);
            Change(Place.Chapters);yield return Drawn;yield return Drawn;Snap("chapters");
            BeginLines(0,0);yield return new WaitForSecondsRealtime(.55f);yield return Drawn;Snap("story");
            TalkNext();yield return new WaitForSecondsRealtime(.34f);yield return Drawn;Snap("bit");
            Change(Place.Home);OpenLibrary(false);yield return Drawn;yield return Drawn;Snap("collection");Home();
            Change(Place.Archive);clipPage=0;yield return Drawn;yield return Drawn;Snap("archive");
            Verify(reel.clips.Length==clipTitles.Length+1,"all scenes navigable");
            yield return Press("Xem Phá Phong Ấn");
            Verify(page==Place.Arena&&isReview&&!fromClipRoom&&reel.clips[archivePick].key=="seal"&&runAt<0,
                "direct six-piece showcase");
            ExitReview();yield return Drawn;
            Verify(page==Place.Archive&&clipPage==0,"back to summon selection");
            clipPage=1;yield return Drawn;yield return Drawn;Snap("fights");clipPage=0;
            StartGame(0,true);EndDeal();
            yield return Drawn;yield return Drawn;Snap("tutorial");
            GUIReset();yield return Drawn;yield return Drawn;Snap("board");
            Hint();yield return Drawn;Answer(Engine.Hint());
            for(int k=0;k<150 && (waiting||!human);k++)yield return Drawn;
            yield return Drawn;Snap("two");OpenPile(0,Zone.Extra);yield return Drawn;yield return Drawn;Snap("pile");
            ClosePopup();Hint();yield return Drawn;yield return Drawn;Snap("selected");
            Pop(Overlay.Options);yield return Drawn;yield return Drawn;Snap("options");ClosePopup();
            Pop(Overlay.Help);yield return Drawn;yield return Drawn;Snap("help");ClosePopup();
            Inspect(db.Id("Q18"));yield return Drawn;yield return Drawn;Snap("inspect");ClosePopup();
            profile.shortEffects=false;profile.reduced=false;
            int count=scenario=="all"?reel.clips.Length:2;
            for(int i=0;i<count;i++){
                profile.familiar=i%DuelFamiliar.Count;
                PlayClip(i);
                string key=reel.clips[i].key,code=null;
                bool reveal=false,strike=false,damage=false,finale=false;int links=0;
                for(int n=0;n<6000&&(playingReplay||stage.Busy||waitingForSeal);n++){
                    yield return Drawn;
                    if(stage.Responding)links=Math.Max(links,stage.ReplyCount);
                    if(stage.Finale&&!finale){finale=true;Snap("finish-"+key);}
                    if(stage.Striking&&!strike&&stage.ActionTime>.54f){strike=true;Snap("strike-"+key);}
                    if(stage.Busy&&!damage&&stage.PointFeedback>.52f&&(stage.LifeChange(0)<0||stage.LifeChange(1)<0)){damage=true;Snap("damage-"+key);}
                    if(stage.Spotlight&&!reveal&&stage.Elapsed>2.23f){
                        reveal=true;code=stage.SummonedCode;Snap("reveal-"+key);
                        Verify(stage.ClipOnScreen==prints.Plays(stage.Shot.id),"wrong 2D reveal "+code);
                    }
                }
                Snap("clip-"+key);
                Debug.Log("Audit clip "+key+" card="+code+" links="+links+" rev="+Board.rev+" end="+endStep);
                Verify(Board.rev==endStep&&stage.AtRest,"complete clip "+key);
                if(i<5)Verify(reveal,"the big arrival of "+key);
                if(key=="chain")Verify(links>=5,"a long chain");
                if(key is "duel" or "direct" or "final")Verify(strike,"a blow in "+key);
                if(key is "direct" or "final")Verify(damage,"life lost in "+key);
                if(key is "final" or "comeback" or "seal")Verify(Board.winner==0,"a win at the end of "+key);
            }
            if(scenario=="all"){
                // End of one clip, pause between scenes and carry speed over the transition.
                int last=clipTitles.Length-1;
                PlayClip(last-1,true);rate=2;
                Step(endStep-Board.rev,true);
                ToggleReview();Advance(2);Advance(.1f);
                Verify(!playingReplay&&runAt==last-1,"pause playlist");
                ToggleReview();Advance(.01f);
                Verify(playingReplay&&runAt==last&&rate==2&&!NextScene,"resume playlist to its last clip");
                ExitReview();
                Verify(runAt==-1&&!isReview&&page==Place.Archive,"exit playlist");
            }
        }

    }
}
