using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    // Account-free local profile. QA can substitute a private directory without touching a player's save.
    [Serializable] internal sealed class Profile
    {
        public int home=6, away=0, familiar, skin, stand, ring, print, difficulty=1, unlocked, choiceFlags;
        public bool reduced, shortEffects, muted, coach=true;
        public float music=.38f,effects=.68f;
        public int settingsVersion, windowWidth, fpsLimit, graphicsQuality=2, readerScale;
        public bool fullscreen;
        public float master=1f;
        // A preset can be selected without losing the last player-built deck.
        public Deck custom,parked;
        // An absent flag means a profile saved before the reviewed decks existed.
        public bool preferVerified;
        public string language="vi";
        public string verifiedHome,verifiedAway;
        public string[] learned=Array.Empty<string>();
        public int completed,shake,badge,answered;
        public string[] lessonsDone=Array.Empty<string>();
        public string lastLesson;
        public int nextExercise;
        public StudyMark[] bookmarks=Array.Empty<StudyMark>();
        // False shows the stone field, also for a profile saved before it existed. The number
        // in skin names a stone table or a printed field, whichever is in use. The one in print
        // is the printed field that was used before the stone.
        public bool neon;
        // gate is one-based. Older saves link the banished rim to the grave.
        public int sleeve,homeArt,gate;
        // Local previews. Neither the seat ID nor an earned cosmetic is replaced.
        public int defaultDesk,catForm;
        public string deckLooks;
        // True keeps every card on its print. Absent in a profile saved before the clips existed.
        public bool stillCards;
        // True plays against the bot without a clock.
        public bool untimed;
    }
    [Serializable] internal sealed class MatchFile
    {
        public int episode=-1,mine,rival,level,first,answer;
        // One-based so v1 files (missing fields) still derive the previous look.
        public int nearBoard,farBoard;
        public bool KnownCompanions=>DuelFamiliar.Valid(mine)&&DuelFamiliar.Valid(rival);
        public string home,away,result,practice;
        public bool openingCompleted;
        public long closedUtc;
        // Counts up with every match put on the shelf. Zero in a file saved before that.
        public long order;
        public int outcome,turns;
        public Tape tape;
        // Seconds left for each player. Missing in a file saved before duels had a clock.
        public float[] clock;
    }
    internal enum Place { Home, Setup, Rooms, Library, Framing, Mascots, Chapters, Lines, Archive, ClipRoom, Arena, Academy, Field, Toss, Themes, Book }
    internal enum Overlay { None, Pause, Options, Help, Log, Pile, Inspect, ConfirmNew, ConfirmQuit, EndTurn, LeaveEditor, LeaveFraming, Chain, Souvenirs, Training, ConfirmTraining, Roster, Abandon, LeaveRoom, Surrender, Language, Status, Journey, ConfirmChapter }
    [DefaultExecutionOrder(-500)]
    internal sealed partial class DuelClient:MonoBehaviour
    {
        Library db;
        Prints prints;
        DuelAudio audioBus;
        DuelStage stage;
        Season season;
        Highlights reel,practice;
        Profile profile;
        Place page;
        Overlay overlay;
        Overlay returnTo;
        Place returnPlace=Place.Home;
        MatchFile match;
        Packet packet;
        Board Board=>packet?.state;
        readonly int[] companions=new int[2];
        // One immutable entry per public event, including the public materials
        // on a successful summon. Never infer the move from the current board.
        readonly List<(string label,int side,int turn,int id,Offering[] paid,ResolvedLink[] resolution)> history=
            new List<(string,int,int,int,Offering[],ResolvedLink[])>(160);
        string fatal,toast;
        float toastEnd,wait,uiTime;
        int w,h,episode=-1,archivePick;
        bool playingReplay,isReview,showResult,savedAtEnd,hasLoaded;
        int endStep,clipStart;
        bool waiting=>dealing||stage.Busy||wait>0;
        bool human=>!isReview&&RoomInput&&Board!=null&&!Board.Over&&Board.actor==0;
        bool canPlay=>human&&!stage.Busy&&!dealing&&overlay==Overlay.None;
        static string[] args;
        static string Option(string flag)
        {
            int pos=Array.IndexOf(args,flag);
            return pos>=0 && pos+1<args.Length?args[pos+1]:null;
        }
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()=>new GameObject("Meme Duel • Client").AddComponent<DuelClient>();
        void Awake()
        {
            args=Environment.GetCommandLineArgs();
            Application.targetFrameRate=60;QualitySettings.vSyncCount=1;QualitySettings.antiAliasing=4;
            Application.runInBackground=true;
            try{
                InitAudit();
                // The optional one-click table preview has its own profile, saves and replays.
                // In QA this nests under the test directory instead of touching a real profile.
                bool preview=Array.IndexOf(args,"-tablePreview")>=0;
                if(preview)Journal.Root=Path.Combine(Journal.Root,"TablePreview");
                Journal.Claim();
                db=Engine.Load();
                bool firstStart=!Journal.Has("player");
                profile=ReadProfile();
                committed=Copy(profile);
                InitializePlayerSettings();
                DuelLanguage.Register(db);
                if(!DuelLanguage.Select(profile.language))DuelLanguage.Select("vi");
                profile.language=DuelLanguage.Code;
                pickHome=ReviewedPick(profile.verifiedHome,0);
                pickAway=ReviewedPick(profile.verifiedAway,1);
                profile.home=Mathf.Clamp(profile.home,0,db.decks.Length-1);
                profile.away=Mathf.Clamp(profile.away,0,db.decks.Length-1);
                profile.familiar=DuelFamiliar.Safe(profile.familiar);
                profile.shake=Mathf.Clamp(profile.shake,0,2);
                profile.difficulty=profile.difficulty==0?3:Mathf.Clamp(profile.difficulty,1,3);
                profile.unlocked=Mathf.Clamp(profile.unlocked,0,7);
                if(!Won(profile.badge-1))profile.badge=0;
                season=JsonUtility.FromJson<Season>(Resources.Load<TextAsset>("Season").text);
                CheckLooks();
                reel=JsonUtility.FromJson<Highlights>(Resources.Load<TextAsset>("GameArt/showcase").text);
                ReadPractice();
                RecoverProgress();
                RestoreTableReview();
                prints=new Prints(db);
                audioBus=gameObject.AddComponent<DuelAudio>();
                G.Touch=FeedbackTap;G.Point=FeedbackPoint;
                RestoreThemeRights();
                if(Array.IndexOf(args,"-neonField")>=0)profile.neon=true;
                if(preview||Array.IndexOf(args,"-stoneField")>=0)profile.neon=false;
                DuelStage.Stone=!Printed;
                stage=new DuelStage(transform,db,prints){sound=audioBus,HandPrint=HandPrint,live=true};
                chaptersPick=profile.unlocked;
                Apply();
                if(SystemInfo.graphicsDeviceType==UnityEngine.Rendering.GraphicsDeviceType.Null)
                    Debug.LogWarning("Không có GPU. Không thể ghi bản dựng 3D.");
                Change(Place.Home);
                TellUnopened();
                ShelveOutdated();
                if(Journal.ViewOnly)Tell(Journal.Newer?Journal.ViewOnlyText:"Một cửa sổ Meme Duel khác đang dùng hồ sơ này. Cửa sổ này chỉ để xem.",9);
                else if(preview)OpenTablePreview();
                // Said on the lobby, before the first flash. A test starts with an empty profile too, and reads its own notices there.
                else if(firstStart&&!isAudit)Tell("Game có cảnh ánh sáng chớp. Nếu bạn nhạy cảm với ánh sáng, hãy vào Cài đặt, mục Trận đấu, đặt Chuyển động là Giảm.",15);
                hasLoaded=true;
                if(!isAudit)Application.wantsToQuit+=ReadyToQuit;
                Debug.Log("Meme Duel • native Rust v"+db.version+" • "+db.cards.Length+" cards • "+db.decks.Length+
                    " decks • "+db.curated.Length+" curated • "+reel.clips.Length+" clips • "+season.episodes.Length+" episodes • "+Application.unityVersion);
                BeginAudit();
            }catch(Exception e){Fatal(e);}
        }
        static int RivalPet(int mine,int seed=0)=>
            (mine+1+Math.Max(0,seed)%(DuelFamiliar.Count-1))%DuelFamiliar.Count;
        // The first four speak in the story on the player's side. The far seat goes to one of the others.
        static int StoryRival(int mine,int chapter)
        {
            int cast=DuelFamiliar.Originals,free=DuelFamiliar.Count-cast,pet=cast+chapter%free;
            return pet==mine?cast+(chapter+1)%free:pet;
        }
        // The stone and the printed fields are built from different parts, so changing
        // between them builds the stage again. The match itself lives in the client.
        void UseField(bool stone)
        {
            if(DuelStage.Stone==stone)return;
            bool table=stage.IsDuel,wardrobe=stage.IsStudio;
            int look=stage.studioIndex;
            bool close=stage.CloseMate,own=stage.FieldStand;
            var film=stage.Selection;bool prints2D=stage.PrintsOnly;
            stage.CancelScene();stage.Remove();
            DuelStage.Stone=stone;
            stage=new DuelStage(transform,db,prints){sound=audioBus,HandPrint=HandPrint,live=true};
            stage.Resize(Screen.width/(float)Math.Max(1,Screen.height));
            stage.studioIndex=look;stage.Selection=film;stage.PrintsOnly=prints2D;
            stage.SetMode(table,wardrobe);
            if(close){stage.InspectMate(true);stage.MatchStand(own);}
            if(Board!=null&&page==Place.Arena)stage.State(Board);
        }
        void Apply()
        {
            if(page==Place.Arena||page==Place.Mascots)UseField(!Printed);
            ApplyAudioSettings();
            StoneArt.SetBoardOption(profile.defaultDesk);
            stage.SetCatOption(profile.catForm);
            ApplyLocalPieces();
            bool inMatch=page==Place.Arena&&match!=null;
            companions[0]=inMatch?DuelFamiliar.Safe(match.mine):profile.familiar;
            companions[1]=inMatch?DuelFamiliar.Safe(match.rival):RivalPet(profile.familiar);
            float shake=profile.reduced?0:profile.shake==0?1:profile.shake==1?.43f:0;
            if(page==Place.Arena&&packet!=null&&(stage.reduced!=profile.reduced||stage.Shake!=shake||stage.ClipOnScreen&&prints.ClipsOn&&profile.stillCards)){
                if(stage.Busy){stage.CancelScene();stage.State(Board);replayFrozen=false;}
                if(profile.reduced&&dealing)EndDeal();
            }
            stage.Shake=shake;
            stage.SetPropDetail(profile.graphicsQuality);
            int myField=NetworkMatch?roomNear.skin:profile.skin;
            // Against the machine the table is one set. Only a person brings a half of their own.
            int farField=NetworkMatch?roomFar.skin:inMatch&&!Stone?companions[1]%DuelStage.FieldCount:myField;
            if(inMatch){
                if(isReview){
                    if((uint)(match.nearBoard-1)<StoneArt.Count)myField=match.nearBoard-1;
                    if((uint)(match.farBoard-1)<StoneArt.Count)farField=match.farBoard-1;
                }else{
                    match.nearBoard=myField+1;
                    match.farBoard=farField+1;
                }
            }
            stage.stand=StoneArt.Shown(NetworkMatch?roomNear.stand:page==Place.Mascots?WardrobeStand:profile.stand);
            stage.ring=StoneArt.Shown(NetworkMatch?roomNear.ring:profile.ring);
            stage.Dress(myField,companions[0],companions[1],profile.reduced,farField,
                NetworkMatch?roomFar.stand:-1,NetworkMatch?roomFar.ring:-1);
        }
        void Change(Place next)
        {
            if(next!=Place.Toss&&next!=Place.Lines&&!(next==Place.Arena&&passage!=null))prints?.StopReadingFaces();
            CancelCarry();StopFieldDrag();clearView=null;phaseMenu=null;
            EndDeal();
            if((page==Place.Arena&&next!=Place.Arena&&arenaNotice)||(localNotice&&next!=page))toastEnd=0;
            if(page==Place.ClipRoom&&next!=Place.ClipRoom)CloseClipRoom();
            if(page==Place.Book&&next!=Place.Book)ClearBook();
            if(next!=Place.Arena){fromClipRoom=studying=false;}
            if(next!=Place.Arena&&next!=Place.ClipRoom)clipFromLibrary=false;
            if(next!=Place.Toss)toss=null;
            if(next!=Place.Arena)passage=null;
            if(page==Place.Mascots&&next!=Place.Mascots)stage.stand=StoneArt.Shown(profile.stand);
            page=next;overlay=Overlay.None;returnTo=Overlay.None;
            if(next==Place.Home)inShelf=false;
            if(next==Place.Home||next==Place.Chapters)RefreshMenuSaves();
            GUIReset();
            bool onField=next==Place.Arena||next==Place.Field;
            mateHeld=mateDragged=spinPet=false;
            if(next==Place.Mascots)BeginWardrobe();
            if(next==Place.Lines)stage.studioIndex=0;
            if(onField||next==Place.Mascots)UseField(!Printed);
            stage.SetMode(onField,next==Place.Mascots||next==Place.Lines);
            audioBus.EndProps();
            audioBus.SetBattle(next==Place.Arena);
        }
        void Home()
        {
            FinishMoveSave();StopRoom();if(!Journal.ViewOnly&&ProfileChanged)SaveProfile();stage.CancelScene();
            episode=-1;match=null;isReview=false;Change(Place.Home);
            RecoverPendingWins();
        }
        bool arenaNotice,toastOnResult,localNotice;
        bool HasToast=>toastEnd>Time.unscaledTime&&!string.IsNullOrEmpty(toast);
        // The room header carries the version both players must be able to compare.
        // In a duel a notice waits beside the table, between the rival and the commands.
        static readonly Rect ToastArea=R(1352,408,232,56);

        // Under the last row of every menu, off its title and its buttons.
        const float ToastTop=854;
        void Tell(string msg,float life=3.6f,bool overResult=false,bool local=false)
        {
            localNotice=local;
            arenaNotice=false;toastOnResult=overResult;toast=msg;toastEnd=Time.unscaledTime+life;
        }
        void Fatal(Exception e){clipDraft?.Pause();stage?.MixClip(0);fatal=e.Message;Debug.LogException(e);if(isAudit)FailAudit(e.Message);}
        // A table this machine cannot draw or play ends the room or the match, not the game with its unsaved progress.
        // The match keeps the moves saved so far, and home offers to go on from there.
        void Broken(Exception e)
        {
            bool room=NetworkMatch;
            if(isAudit||!room&&page!=Place.Arena){Fatal(e);return;}
            Debug.LogException(e);
            try{Home();}catch(Exception again){Fatal(again);return;}
            Tell(room?LanAddress.Explain("protocol"):"Trận đấu gặp lỗi. Có thể tải lại bản lưu.",6);
        }
        void Update()
        {
            if(fatal!=null||!hasLoaded)return;
            if(isAudit)frameWork.Restart();
            try{
                if(moveSave!=null&&moveSave.IsCompleted)FinishMoveSave(drain:false);
                if(w!=Screen.width||h!=Screen.height){FinishDrag();w=Screen.width;h=Screen.height;stage.Resize(w/(float)Math.Max(1,h));}
                bool fixedStep=recording||isAudit&&(scenario=="book"||scenario=="motion"||scenario=="popcat"||scenario=="chain"||scenario=="foils"||scenario=="ornaments"||scenario=="festival"||scenario=="impact"||scenario=="fight"||scenario=="burst"||scenario=="feedback"||scenario=="sounds"||scenario=="clip");
                var dt=fixedStep?1f/(scenario=="motion"||scenario=="popcat"?60:movieRate):Mathf.Min(.085f,Time.unscaledDeltaTime);
                uiTime+=dt;
                if(Journal.Warning!=null&&toastEnd<=Time.unscaledTime){Tell(Journal.Warning,5);Journal.DismissWarning();}
                if(page==Place.Home&&toastEnd<=Time.unscaledTime&&bank?.TakeLate() is int late&&late>0)Tell("Đã cộng bù "+late+" Cá khô của ván thắng trước.",6);
                if(lan!=null||tunnel!=null||frames.Count!=0)PollRoom();
                TickPlayerSettings();
                if(stage.IsDuel)stage.DockCorners(page==Place.Arena);
                stage.FinishCut();
                CheckKeys();
                TickPrints(dt);
                if(clearView!=null&&!WithoutPanels)Overview(false);
                if(page==Place.ClipRoom){
                    clipDraft?.Tick(LocalClipVolume);
                    if(overlay!=Overlay.None){clipDraft?.Pause();dragCue=false;}
                }
                stage.PacePets(page!=Place.Arena||!isReview?1:replayFrozen?0:Pace);
                if(overlay==Overlay.None){
                    bool paused=page==Place.Arena && isReview && replayFrozen;
                    var tempo=page==Place.Arena && isReview?Pace:1;
                    if(!paused){
                        if(page==Place.Arena&&waitingForSeal&&!dealing){
                            waitingForSeal=false;
                            stage.PlaySeal(Board);
                        }
                        stage.Tick(dt*tempo);
                    }
                    TickPassage(dt);
                    if(page==Place.Arena){
                        TrackLife();
                        if(dealing){if(!paused&&flying&&passage==null)TickDeal(dt*tempo);}
                        else if(!paused&&(!stage.Busy||stage.AwaitsAnswer)&&!LeavingTable&&(!isAudit||scenario!="long"&&scenario!="recovery"&&scenario!="room"))Advance(dt*tempo);
                    }else if(page==Place.Toss)TickToss(dt);
                    else if(page==Place.Lines)TalkTick(dt);
                    else if(page==Place.Mascots&&spinPet&&!profile.reduced)stage.spin=Mathf.Repeat(stage.spin+dt*51,360);
                }
                // A slow machine must not get more time to think. Only a long freeze is forgiven.
                TickClock(fixedStep?dt:Mathf.Min(.25f,Time.unscaledDeltaTime));
                audioBus.SetPlayback(PausedAction,
                    page==Place.Arena&&isReview?Pace:1,stage.OutroTime);
                if(page==Place.Arena)FollowMusic();
                stage.MixClip(page==Place.Arena&&!(isReview&&replayFrozen)?LocalClipVolume:0);
                PrepareMatch();
                if(isAudit)AuditUpdate(dt);
            }catch(Exception e){Broken(e);}
        }
        float LocalClipVolume=>overlay==Overlay.None&&!recording&&(isAudit?scenario=="clipaudio":Application.isFocused)?audioBus.ClipGain:0;
        // The last match of the season is the boss. After the verdict the table is silent, and a step back brings the calm song.
        void FollowMusic()
        {
            audioBus.Hush=Board.Over&&(!stage.Busy||stage.Announced(Board));
            if(Board.Over){if(!stage.Busy)audioBus.Playing=DuelAudio.Tune.Duel;return;}
            int low=Mathf.Min(stage.Points(0,Board.sides[0].lp),stage.Points(1,Board.sides[1].lp));
            audioBus.Playing=DuelAudio.TuneFor(match.episode==season.episodes.Length-1,low,audioBus.Playing);
        }
        void LateUpdate()
        {
            if(prints!=null&&prints.ReadingFaces){
                if(page==Place.Toss||page==Place.Lines||passage?.Landed==false||page==Place.Arena&&!isReview&&!NetworkMatch&&!Board.Over)prints.ReadNextFace();
                else prints.StopReadingFaces();
            }
            prints?.Trim();
            // Both docks have reserved space in the HUD, even while choosing a response.
        }
        void OnDestroy(){prints?.StopReadingFaces();prints?.ReleaseSleeves();Application.wantsToQuit-=ReadyToQuit;FinishMoveSave();StopRoom();CloseClipRoom();framer?.Dispose();stage?.DisposeView();G.Touch=null;G.Point=null;G.Inspected=null;StudioModel.Clear();}
        void CheckKeys()
        {
            if(isAudit)return;
            resultEnter=false;
            if(Input.GetKeyDown(KeyCode.F11))ToggleScreen();
            if(prints.HeldToInspect){
                if(Input.GetKeyDown(KeyCode.Escape))prints.ReleaseInspection();
                return;
            }
            if(GlossaryKeys())return;
            if(CarryKeys())return;
            if(Input.GetKeyDown(KeyCode.Escape)){Back();return;}
            if(Input.GetKeyDown(KeyCode.F1)){
                if(overlay==Overlay.Help)ClosePopup();
                // These pages have no "Cách chơi" to press either.
                else if((overlay==Overlay.Pause||overlay==Overlay.None)&&!RoomInterrupted&&
                    page is not (Place.Library or Place.Framing or Place.Lines or Place.Field)&&!(page==Place.Book&&(InPackReveal||BookBusy)))
                    Pop(Overlay.Help);
                return;
            }
            if(page==Place.Field){if(overlay==Overlay.None)FieldKeys();return;}
            if(page==Place.Themes){if(overlay==Overlay.None)ThemeKeys();return;}
            if(page==Place.Book){if(overlay==Overlay.None)BookKeys();return;}
            if(overlay!=Overlay.None||passage?.Landed==false)return;
            if(page==Place.Home){LobbyKeys();return;}
            if(page==Place.Academy){StudyKeys();return;}
            if(page==Place.Mascots){
                if(Input.GetKeyDown(KeyCode.RightArrow))CycleMate(1);
                if(Input.GetKeyDown(KeyCode.LeftArrow))CycleMate(-1);
                if(Input.GetKeyDown(KeyCode.Space))CueMate(stage.studioIndex,Motions[petCue]);
                return;
            }
            if(page==Place.Framing){FrameKeys();return;}
            if(page==Place.ClipRoom){ClipKeys();return;}
            if(page==Place.Lines){
                if(Input.GetKeyDown(KeyCode.Space)||Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.KeypadEnter))TalkNext();
                return;
            }
            if(page==Place.Toss){if(Input.GetKeyDown(KeyCode.Space))SkipCoin();return;}
            if(page!=Place.Arena)return;
            if(canPlay&&(Input.GetMouseButtonDown(0)||Input.GetMouseButtonDown(1)))return;
            if(showResult&&!isReview){resultEnter=Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.KeypadEnter);return;}
            if(Input.GetKeyDown(KeyCode.PageDown)){TurnRules(1);return;}
            if(Input.GetKeyDown(KeyCode.PageUp)){TurnRules(-1);return;}
            if(Input.GetKeyDown(KeyCode.Space)){
                if(dealing)SkipDeal();
                else if(isReview)ToggleReview();
                else if(stage.Busy)stage.CancelScene();
                return;
            }
            if(dealing)return;
            if(isReview){
                if(Input.GetKeyDown(KeyCode.RightArrow)&&CanSeekAhead)Step(1);
                else if(Input.GetKeyDown(KeyCode.LeftArrow)&&Board.rev>clipStart)Step(-1);
            }else if(canPlay){
                if(Input.GetKeyDown(KeyCode.H)){CommandKey(KeyCode.H);return;}
                if(DrawerOpen&&DecisionKeys())return;
                if(Input.GetKeyDown(KeyCode.RightArrow)){CommandKey(KeyCode.RightArrow);return;}
                if(Input.GetKeyDown(KeyCode.LeftArrow)){CommandKey(KeyCode.LeftArrow);return;}
                for(int i=0;i<Math.Min(9,Board.sides[0].hand.Length);i++){
                    var key=(KeyCode)((int)KeyCode.Alpha1+i);
                    if(!Input.GetKeyDown(key))continue;
                    CommandKey(key);
                    return;
                }
                if(Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.KeypadEnter))CommandKey(KeyCode.Return);
            }
        }
        void Back()
        {
            if(overlay!=Overlay.None){ClosePopup();return;}
            if(page==Place.Home)Pop(Overlay.ConfirmQuit);
            else if(page==Place.Themes)LeaveThemes();
            else if(page==Place.Book)LeaveBook();
            else if(page==Place.Academy)StudyBack();
            else if(page==Place.Rooms&&(editInvite||showCode))ConcealRoomCodes();
            else if(page==Place.Rooms&&RoomLocked)Pop(Overlay.LeaveRoom);
            else if(RoomInterrupted){if(lan==null)Home();else Pop(Overlay.LeaveRoom);}
            else if(page==Place.Toss){if(toss?.Online==true)Pop(Overlay.LeaveRoom);else if(match!=null)Home();else Change(Place.Setup);}
            else if(page==Place.Arena){
                if(WithoutPanels)Overview(false);
                else if(dealing)SkipDeal();
                else if(stage.Busy){stage.CancelScene();replayFrozen=false;}
                else if(isReview)ExitReview();
                else if(showResult&&!NetworkMatch)LeaveResult();
                else if(PhaseMenu){phaseMenu=null;GUIReset();}
                else if(hasChoice)GUIReset();
                else Pop(Overlay.Pause);
            }else if(page==Place.Field){if(stage.ViewingItem)EndLook();else LeaveField();}
            else if(page==Place.Mascots&&stage.CloseMate){spinPet=mateHeld=false;stage.InspectMate(false);}
            else if(page==Place.Mascots&&wardrobeFromSetup){GoSetup(curatedMatch);}
            else if(page==Place.Framing){LeaveFraming();}
            else if(page==Place.ClipRoom)Change(clipFromLibrary?Place.Library:Place.Archive);
            else if(page==Place.Library){EscapeLibrary();}
            // However the last ending is left, the season closes on its prizes.
            else if(page==Place.Lines){if(part==1&&episode==7)EndTalk();else Change(Place.Chapters);}
            else Home();
        }
        void ToggleScreen(){TogglePlayerFullscreen();}
        void Pop(Overlay next)
        {
            if(next==Overlay.Options)OpenPlayerSettings();
            bool fromPause=overlay==Overlay.Pause;
            bool fromChoice=overlay==Overlay.Training&&next==Overlay.ConfirmTraining;
            returnTo=fromPause||fromChoice?overlay:Overlay.None;
            overlay=next;
        }
        void ClosePopup()
        {
            if(overlay==Overlay.ConfirmQuit&&interruptQuit){RestoreMenu();return;}
            if(overlay==Overlay.Language){LeaveLanguages();return;}
            if(overlay==Overlay.Options&&!ClosePlayerSettings())return;
            if(overlay==Overlay.Log&&chainFocus>=0){chainFocus=-1;return;}
            if(overlay==Overlay.Log&&logFocus>=0){logFocus=-1;return;}
            if(overlay==Overlay.Inspect&&seeSource){seeSource=false;return;}
            // Card details can sit above a second panel opened from the pause menu.
            if(overlay==Overlay.Inspect){overlay=inspectParent;inspectParent=Overlay.None;return;}
            overlay=returnTo;returnTo=Overlay.None;
        }
        void OnGUI()
        {
            if(fatal!=null){
                GUI.Box(new Rect(30,40,Mathf.Max(460,Screen.width-60),145),"Meme Duel\n\n"+fatal);
                if(GUI.Button(new Rect(45,190,130,40),"Thoát"))Application.Quit();
                return;
            }
            if(!hasLoaded||Event.current.type==EventType.Layout)return;
            Begin();
            if(Event.current.type==EventType.Repaint&&stage.IsDuel)stage.HighlightProp();
            var previous=page;
            try{
                if(isAudit&&printIndex!=null){RarityProof();return;}
                // Nobody else sees a spent press. The settings would take it for a change of mind about the reset.
                if(GuardRepeatedPress())return;
                GlossaryInput();
                TrackFieldTap();
                TrackCarry();
                bool popup=overlay!=Overlay.None;
                G.Block=popup||passage!=null||RoomInterrupted||Carrying||pendingDrop!=null;
                if(Carrying||pendingDrop!=null)CarryBoard();
                else switch(page){
                    case Place.Home:Landing();break;
                    case Place.Academy:StudyMenu();break;
                    case Place.Setup:SetupPanel();break;
                    case Place.Rooms:RoomLobby();break;
                    case Place.Mascots:Wardrobe();break;
                    case Place.Field:FieldPicker();break;
                    case Place.Themes:ThemeRoom();break;
                    case Place.Book:BookRoom();break;
                    case Place.Chapters:Chapters();break;
                    case Place.Lines:Talk();break;
                    case Place.Archive:Archive();break;
                    case Place.ClipRoom:ClipRoom();break;
                    case Place.Arena:Hud();break;
                    case Place.Toss:CoinRoom();break;
                    case Place.Library:DrawLibrary();break;
                    case Place.Framing:DrawFraming();break;
                }
                G.Block=popup;
                if(!RoomInterrupted)DrawPassage();
                G.Block=false;
                if(page==Place.Toss&&!popup&&RoomInterrupted)BrokenLink();
                if(pendingDrop!=null&&overlay==Overlay.None)DropMenu();
                FinishGlossary();
                DrawReturningCard();
                if(previous==Place.Arena&&page==Place.Arena&&NetworkMatch&&!popup){
                    if(RoomInterrupted)BrokenLink();else NetworkBanner();
                }
                if(previous==page && popup && overlay!=Overlay.None)Popup();
                bool covering=passage!=null||overlay==Overlay.Training||page==Place.Arena&&overlay==Overlay.None&&(dealing||stage.Spotlight||stage.FullOverlay||(showResult&&!toastOnResult));
                if(!covering&&!RoomInterrupted&&!Carrying&&pendingDrop==null&&HasToast&&(!localNotice||overlay==Overlay.None)){
                    if(page==Place.Arena&&!showResult&&overlay==Overlay.None){
                        Border(ToastArea,Ink,Sky,8);
                        Text(Inset(ToastArea,4),toast,16,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,11);
                    }else{
                    float width=Mathf.Clamp(Width(toast,17,Face.Bold)+66,420,1290);
                    // The field viewer has its tabs at the bottom.
                    float top=page==Place.Field?144:ToastTop;
                    Border(R(800-width/2,top,width,40),Ink,Mint,6,2);
                    Mid(R(817-width/2,top,width-34,40),toast,17,Ivory,Face.Bold,12);
                    }
                }
                if(Event.current.type==EventType.Repaint)FinishFeedback();
                if(recording)MovieCursor();
            }catch(ExitGUIException){throw;}
            catch(Exception e){Broken(e);}
            finally{
                if(Event.current.rawType==EventType.MouseUp)pressBoard=null;
                G.End();
            }
        }
    }
}
