using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // A second window writes its own copy of the profile between two saves here.
        void TwoWindows()
        {
            Verify(SaveProfile(),"first window saves");
            string path=Journal.PathOf("player"),start=File.ReadAllText(path);
            var other=ReadProfile();
            other.completed|=5;other.answered|=4;other.choiceFlags|=4;other.unlocked=3;
            other.learned=new[]{"meo"};other.lessonsDone=new[]{"one"};
            other.music=.2f;other.skin=2;other.away=5;other.preferVerified=true;
            Journal.Store("player",other);
            Verify(SaveProfile()&&ReadProfile().completed==5&&ReadProfile().unlocked==3&&ReadProfile().music==.2f,
                "saving with no change keeps the other window's progress");
            profile.completed|=2;profile.answered|=2;profile.unlocked=2;
            profile.learned=new[]{"toang"};profile.lessonsDone=new[]{"two"};
            profile.effects=.25f;profile.neon=true;profile.skin=1;profile.home=3;profile.preferVerified=false;
            Verify(SaveProfile(),"both windows made progress");
            var both=ReadProfile();
            Verify(both.completed==7&&both.answered==6&&both.choiceFlags==4&&both.unlocked==3,"story progress of both windows");
            Verify(both.learned.Length==2&&both.lessonsDone.Length==2,"lessons of both windows");
            Verify(both.music==.2f&&both.effects==.25f&&both.skin==1,"only settings changed here replace the other window's");
            Verify(both.home==3&&both.away==profile.away&&!both.preferVerified,"deck choice stays one consistent set");
            Verify(profile.music!=.2f&&profile.completed==2,"the other window never changes the open session");
            // A field is a kind and a number. One window's kind never pairs with the other's number.
            profile.neon=false;profile.skin=0;Verify(SaveProfile(),"a stone field in both windows");
            other=ReadProfile();other.neon=true;other.skin=0;Journal.Store("player",other);
            profile.skin=1;
            Verify(SaveProfile()&&!ReadProfile().neon&&ReadProfile().skin==1,"a field choice stays one consistent set");
            // While the other window is committing, wait. Never write over it.
            string committed=File.ReadAllText(path);
            profile.badge=2;
            using(new FileStream(Path.Combine(Journal.Root,"player.lock"),FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None))
                Verify(!SaveProfile()&&profileDirty&&File.ReadAllText(path)==committed,"a busy profile is not overwritten");
            Verify(SaveProfile()&&!profileDirty&&ReadProfile().badge==2&&ReadProfile().completed==7,"retry after the other window finishes");
            other=ReadProfile();
            other.answered|=1;other.choiceFlags&=~1;
            Journal.Store("player",other);
            var chapter=new MatchFile{episode=0,answer=2};
            Verify(RestoreChapter(chapter)&&(profile.choiceFlags&1)==0&&(ReadProfile().choiceFlags&1)==0,
                "a recovered choice never overrides an answer saved in another window");
            AwardChapter(chapter,false);
            Verify(SaveProfile()&&(ReadProfile().choiceFlags&1)==1,"a new direct choice can change that answer");
            // A keeps the completed chapter in memory. B saves a recovered
            // profile from before that victory, along with a new music level.
            var older=new Profile{music=.37f};
            Journal.Store("player",older);
            Verify(RestoreChapter(chapter),"restore after another window rolled back");
            var restored=ReadProfile();
            Verify(restored.completed==1&&restored.answered==1&&restored.choiceFlags==1&&restored.unlocked==1&&restored.music==.37f,
                "repair only the proven chapter even when A already knows it");
            var mode=File.GetAttributes(path);
            try{
                File.SetAttributes(path,mode|FileAttributes.ReadOnly);
                Verify(RestoreChapter(chapter)&&!profileDirty,"a complete proof needs no rewrite");
                File.SetAttributes(path,mode);
                Journal.Store("player",older);
                File.SetAttributes(path,mode|FileAttributes.ReadOnly);
                Verify(!RestoreChapter(chapter)&&profileDirty&&ReadProfile().completed==0,"no acknowledgement until repair commits");
            }finally{File.SetAttributes(path,mode);}
            other=ReadProfile();other.answered=other.completed=5;other.choiceFlags=4;other.unlocked=3;
            Journal.Store("player",other);
            Verify(RestoreChapter(chapter)&&!profileDirty,"retry against a newer answer");
            restored=ReadProfile();
            Verify(restored.completed==5&&restored.answered==5&&restored.choiceFlags==4&&restored.unlocked==3&&restored.music==.37f,
                "retry keeps unrelated work and the other window's answer");
            File.WriteAllText(path,start);
            profile=ReadProfile();
            Verify(SaveProfile()&&ReadProfile().completed==0,"restore the test profile");
            toastEnd=0;
        }

        // Use a real completed tape and a separate empty profile. No writes to
        // the chapter, wallet or recordings used by the surrounding checks.
        void CheckEndWrites(Tape tape,string previous)
        {
            string root=Journal.Root;
            void OpenWin()
            {
                episode=-1;
                match=new MatchFile{episode=-1,mine=0,rival=1,first=tape.first,tape=tape,
                    home=tape.decks[0].name,away=tape.decks[1].name};
                OpenMatch(Engine.Resume(tape),false);
                Verify(Board.winner==0&&CompatibleSlot("table",match),"free win fixture");
            }
            try{
                Journal.Root=Path.Combine(root,"end-writes");
                Verify(!Directory.Exists(Journal.Root)&&moveSave==null,"isolated end writes");
                Journal.Store("table",previous);
                string table=Journal.PathOf("table"),last=Journal.PathOf("last");
                OpenWin();
                CheckInterruptedWin(match,Board,previous);
                File.SetAttributes(table,FileAttributes.ReadOnly);
                try{
                    SaveMove();
                    Verify(resultWrite?.part==ResultPart.Table&&moveSave!=null&&needsSave,"queued result");
                    FinishMoveSave();
                    Verify(needsSave&&!savedAtEnd&&!RematchAllowed()&&File.ReadAllText(table)==previous&&
                        !Journal.Has(AlbumBank.FileKey)&&!Journal.Has("last")&&!Journal.Has(RecordingKey(0))&&
                        Directory.GetFiles(Journal.Root,"*.wait").Length==0,
                        "failed primary neither pays nor archives");
                }finally{File.SetAttributes(table,FileAttributes.Normal);}

                Journal.Store("last",previous);
                File.SetAttributes(last,FileAttributes.ReadOnly);
                try{
                    SaveMove();
                    moveSave.GetAwaiter().GetResult();
                    Verify(!savedAtEnd&&!Journal.Has(AlbumBank.FileKey),"worker cannot grant rewards");
                    FinishMoveSave(drain:false);
                    Verify(savedAtEnd&&!needsSave&&resultWrite?.part==ResultPart.Last&&
                        CardAlbum.Read().rewards.Count==1,"one receipt after durable table");
                    Verify(ReadyToQuit()&&moveSave==null&&resultWrite==null&&recordedAtEnd&&
                        File.ReadAllText(last)==previous&&File.ReadAllText(table+".bak")==previous&&
                        Journal.Read<MatchFile>(RecordingKey(0)).tape.seed==tape.seed,
                        "quit drains copies even if last is read-only");
                }finally{File.SetAttributes(last,FileAttributes.Normal);}

                // A directory in place of a free slot makes the final rename fail.
                Directory.CreateDirectory(Journal.PathOf(RecordingKey(1)));
                OpenWin();SaveMove();
                Verify(RematchAllowed()&&moveSave==null&&resultWrite==null&&savedAtEnd&&!recordedAtEnd&&
                    File.ReadAllText(last)==File.ReadAllText(table)&&CardAlbum.Read().rewards.Count==1&&
                    Directory.GetFiles(Journal.Root,"*.new").Length==0&&Directory.GetFiles(Journal.Root,"*.wait").Length==0,
                    "skip and rematch drain the result without a second award");
                using(var lease=Journal.Lock("recordings"))
                    Verify(lease.CanWrite,"replay lock released after a failed rename");
                CheckOldShelf(tape);
            }finally{
                FinishMoveSave();
                Journal.Root=root;
                toastEnd=0;
            }
        }

        // Matches of the rules before these can no longer be played back. A shelf
        // full of them must still take new matches, and a damaged file stays.
        void CheckOldShelf(Tape tape)
        {
            string root=Journal.Root;
            try{
                Journal.Root=Path.Combine(root,"old-shelf");
                MatchFile Made(int version,long time)
                {
                    var file=JsonUtility.FromJson<MatchFile>(JsonUtility.ToJson(match));
                    file.tape=JsonUtility.FromJson<Tape>(JsonUtility.ToJson(tape));
                    // The match copied here may have been given a place on another shelf already.
                    file.tape.version=version;file.closedUtc=time;file.order=file.outcome=0;
                    return file;
                }
                for(int i=0;i<RecordLimit;i++)Journal.Store(RecordingKey(i),Made(i<2?Tape.Current:Tape.Current-1,1000+i));
                File.WriteAllText(Journal.PathOf(RecordingKey(2)),"{bad");
                Verify(RecordingSlot(Made(Tape.Current,5000),Board,out var slot)&&slot==RecordingKey(3),
                    "a match of the old rules gives way before a playable one");
                for(int i=3;i<RecordLimit;i++)Journal.Store(RecordingKey(i),Made(Tape.Current,1000+i));
                Verify(RecordingSlot(Made(Tape.Current,5000),Board,out slot)&&slot==RecordingKey(0),"then the oldest match");
                // The clock ran a year ahead for the first matches, then it was set right.
                long ahead=DateTime.UtcNow.AddYears(1).Ticks;
                for(int i=0;i<RecordLimit;i++)Journal.Store(RecordingKey(i),Made(Tape.Current,ahead+i));
                for(int i=0;i<RecordLimit;i++){
                    var game=Made(Tape.Current,0);
                    Verify(RecordingSlot(game,Board,out slot)&&slot==RecordingKey(i),"a wrong clock never drops the newest match");
                    Journal.Store(slot,game);
                }
                RefreshRecordings();inShelf=false;
                Verify(recorded.Count==RecordLimit&&recorded[0].order==RecordLimit&&recorded[^1].order==1,"the last match played comes first");
            }finally{Journal.Root=root;}
        }

        // Window A stops after replacing table, before its main thread sees
        // completion. Window B already has a match and replaces even the backup.
        void CheckInterruptedWin(MatchFile game,Board end,string previous)
        {
            string root=Journal.Root;
            try{
                Journal.Root=Path.Combine(root,"interrupted");
                Verify(!Directory.Exists(Journal.Root),"fresh interrupted win check");
                var win=new ResultWrite("table",game,end);
                string table=Journal.PathOf("table"),wait=Path.Combine(Journal.Root,"table.win.wait");
                Journal.Store("table",previous);
                Journal.Store("last",win.json);
                File.WriteAllText(table+".bak",win.json);
                File.WriteAllText(wait,win.json);
                RecoverPendingWins();
                Verify(!File.Exists(wait)&&!Journal.Has(win.receipt)&&!Journal.Has(AlbumBank.FileKey),
                    "last, backup and uncommitted copy cannot prove a victory");

                Journal.StoreMove("table",win.json,win.receipt).GetAwaiter().GetResult();
                Verify(File.ReadAllText(wait)==File.ReadAllText(table)&&!Journal.Has(AlbumBank.FileKey),
                    "durable copy before observing completion");
                bool busy=false;
                using(new FileStream(wait,FileMode.Open,FileAccess.Read,FileShare.None)){
                    try{Journal.StoreMove("table",previous).GetAwaiter().GetResult();}
                    catch(IOException){busy=true;}
                }
                Verify(busy&&File.ReadAllText(table)==win.json,"cannot lose a win while its copy is busy");
                Journal.StoreMove("table",previous).GetAwaiter().GetResult();
                Journal.Store("table",previous);
                Verify(File.ReadAllText(table)==previous&&File.ReadAllText(table+".bak")==previous&&
                    !File.Exists(wait)&&Journal.Has(win.receipt)&&!Journal.Has(AlbumBank.FileKey),
                    "second writer rescues the proof without granting the reward");
                RecoverPendingWins();
                var paid=CardAlbum.Read();
                RecoverPendingWins();
                Verify(paid.rewards.Count==1&&paid.rewards.Contains(WinKey(game))&&
                    paid.Version==CardAlbum.Read().Version&&!Journal.Has(win.receipt),
                    "displaced victory recovered once");

                // A lost its staged copy. B publishes a different last while
                // A prepares a fallback, then starts yet another game.
                string last=Journal.PathOf("last"),temp=last+".delayed.new";
                var observed=File.ReadAllBytes(last);
                File.WriteAllText(temp,win.json);
                Journal.Store("last",previous);
                Journal.CommitLast(temp,last+".bak",true,observed);
                Verify(!File.Exists(temp)&&File.ReadAllText(last)==previous&&File.ReadAllText(last+".bak")==win.json,
                    "a delayed result cannot undo another window's later recording");
            }finally{Journal.Root=root;}
        }

        // Files that can be read, but whose content cannot be used.
        void DamagedContent(Tape won)
        {
            void Pair(string file,object bad,object good)
            {
                File.WriteAllText(Journal.PathOf(file),JsonUtility.ToJson(bad));
                File.WriteAllText(Journal.PathOf(file)+".bak",JsonUtility.ToJson(good));
            }
            MatchFile Kept(long at)=>new MatchFile{mine=0,rival=1,tape=JsonUtility.FromJson<Tape>(JsonUtility.ToJson(won)),
                closedUtc=at,outcome=0,home=won.decks[0].name,away=won.decks[1].name};
            long now=DateTime.UtcNow.Ticks;
            match.clock=new[]{float.NaN,-4f};WindClock();
            Verify(match.clock[0]==FullClock&&match.clock[1]==FullClock,"an impossible clock starts again");

            var broken=Kept(now);broken.tape.picks[^1]=9999;
            Pair("last",broken,Kept(now));
            Home();PlayClip(reel.clips.Length);
            Verify(page==Place.Arena&&isReview&&endStep==won.picks.Length,"the last match opens from its backup");
            ExitReview();

            var undated=Kept(now);undated.closedUtc=-1;
            Pair(RecordingKey(0),undated,Kept(now));
            RefreshRecordings();
            Verify(recorded.Exists(m=>m.closedUtc==now),"the shelf reads a backup");
            for(int i=0;i<RecordLimit;i++){
                var item=Kept(now+1+i);
                if(i==7)item.tape.picks[^1]=9999;
                File.WriteAllText(Journal.PathOf(RecordingKey(i)),JsonUtility.ToJson(item));
            }
            Verify(RecordingSlot(Kept(now+99),Engine.Review(won,won.Length).state,out var slot)&&slot==RecordingKey(7),
                "a replay that no longer opens goes first, not the oldest");

            var id=db.cards[0].original.id;
            var twin=db.decks[0].Copy();
            Pair("collection",new Shelf{pins=new string[0],slots=new[]{twin,twin}},
                new Shelf{pins=new[]{id},slots=new[]{twin}});
            Verify(new CollectionRoom(db,prints).ReadAgain()==1,"the deck shelf reads its backup");
            // A card this version does not have closes neither the shelf nor its decks.
            Pair("collection",new Shelf{pins=new[]{id,"no-such-card"},slots=new[]{twin,db.decks[1].Copy()}},new Shelf{slots=new Deck[0]});
            var shelf=new CollectionRoom(db,prints);
            Verify(shelf.ReadAgain()==2&&shelf.KeepPrevious(db.decks[2],twin,out bool added)&&added&&shelf.ReadAgain()==3,
                "an unknown pin leaves the shelf open");
            Verify(Array.IndexOf(Journal.Read<Shelf>("collection").pins,"no-such-card")>=0,"and stays in the file");

            var built=db.decks[3].Copy();built.main[0]=Array.Find(db.cards,c=>c.original.held).original.id;
            var older=ReadProfile();older.custom=built;
            Journal.Store("player",older);
            outdated.Clear();
            Verify(ReadProfile().custom==null&&outdated.Count==1,"a deck with a withdrawn card leaves the lobby");
            ShelveOutdated();
            Verify(shelf.ReadAgain()==4&&shelf.ArchivedCopies(built)==1,"and waits on the shelf");
            Verify(SaveProfile()&&ReadProfile().custom==null&&outdated.Count==0,"the profile saves without it");

            profile.deckLooks="{\"records\":[{\"deck\":\"\",\"parts\":[]}]}";CheckLooks();
            Verify(string.IsNullOrEmpty(profile.deckLooks)&&Journal.NeedsRecovery("player"),"a damaged map of outfits is set aside");
            Verify(SaveProfile()&&!Journal.NeedsRecovery("player"),"and the profile saves again");

            StartPractice(0);EndDeal();
            profile.learned=new string[0];match.openingCompleted=true;Coach();
            Verify(Array.IndexOf(ReadProfile().learned,match.practice)>=0,"a mark that was lost comes back");
            Home();

            var frames=Journal.PathOf("framing");var photos=Path.Combine(Journal.Root,"photos");
            int before=Directory.GetFiles(photos).Length;
            File.SetAttributes(frames,FileAttributes.ReadOnly);
            try{
                int third=db.Id("Q20");bool refused=false;
                using(var edit=new FramingSession(prints,db.cards[third],third)){
                    edit.Shift(5,7);
                    try{prints.Commit(third,edit.crop,null,edit.Capture());}catch(Exception){refused=true;}
                }
                Verify(refused&&!prints.Customized(third)&&Directory.GetFiles(photos).Length==before,"a frame that was not saved leaves no picture");
            }finally{File.SetAttributes(frames,FileAttributes.Normal);}

            var dead=Kept(now);dead.tape.data="other rules";
            Pair("table",dead,dead);
            Verify(!Ongoing("table")&&Unfinished("table"),"a match that cannot go on is told");
            File.WriteAllText(Journal.PathOf("last"),JsonUtility.ToJson(dead));
            Verify(!Unfinished("table"),"a finished one is not");
        }
        [Serializable] sealed class Shelf{public string[] pins;public Deck[] slots;}
        IEnumerator RecoveryTest()
        {
            // Only create scratch files in a brand-new profile below an explicit test run.
            Verify(isAudit&&scenario=="recovery"&&Journal.Root==Path.Combine(audit,"profile")&&
                Array.TrueForAll(Directory.GetFiles(Journal.Root),f=>Path.GetFileName(f)=="window.lock"),"recovery sandbox");
            profile.home=db.Preset("meo");profile.away=db.Preset("ai-hoi");
            opener=0;seedForTest=981;
            Verify(SaveProfile()&&ReadProfile().custom==null&&!Journal.NeedsRecovery("player"),"empty inline deck");
            profile.custom=db.decks[profile.home].Copy();
            profile.custom.id="player";profile.custom.name="Bộ để dành";
            Verify(SaveProfile()&&ReadProfile().custom?.name=="Bộ để dành","custom deck restored");
            profile.custom=null;
            TwoWindows();
            StartGame(-1,true);EndDeal();FinishMoveSave();
            var table=Journal.PathOf("table");
            var first=File.ReadAllText(table);
            Verify(Board.rev==0&&CompatibleSlot("table",match)&&!CompatibleSlot("chapter",match),"slot boundary");
            Home();StartGame(-1);
            Verify(overlay==Overlay.ConfirmNew,"replace fresh hand asks");
            ClosePopup();LoadGame("table");
            Pop(Overlay.Pause);yield return Drawn;
            yield return Press("Đấu lại từ đầu");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.Pause,"cancel rematch restores pause");
            yield return Press("Xem khu loại đối thủ");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.Pause,"return from rival cards");
            profile.home=0;profile.away=2;profile.difficulty=2;
            yield return Press("Đấu lại từ đầu");
            yield return Press("Chơi ván mới");
            EndDeal();FinishMoveSave();
            Verify(Board.rev==0&&match.level==1&&match.tape.seed!=981&&match.tape.decks[0].id=="meo"
                &&match.tape.decks[1].id=="ai-hoi","a new game keeps the pair and deals a new hand");
            first=File.ReadAllText(table);ulong dealt=match.tape.seed;
            var oldAttributes=File.GetAttributes(table);
            File.SetAttributes(table,oldAttributes|FileAttributes.ReadOnly);
            try{
                Answer(Engine.Hint());
                Verify(moveSave!=null&&needsSave,"move waits for storage");
                for(int i=0;i<600&&moveSave!=null;i++)yield return Drawn;
                Verify(moveSave==null&&Board.rev==1&&needsSave&&saveIssue!=null&&File.ReadAllText(table)==first,"read-only save does not lose data");
                stage.CancelScene();
                Pop(Overlay.Pause);
                yield return Drawn;Snap("retry");
                yield return Press("Thử lưu lại");
                Verify(needsSave&&page==Place.Arena&&Board.rev==1&&overlay==Overlay.Pause,"failed retry remains in match");
                yield return Press("Rời không lưu");
                Verify(overlay==Overlay.Abandon,"explicit abandon");
                Verify(!ReadyToQuit()&&!ReadyToQuit()&&overlay==Overlay.ConfirmQuit,"quit catches failed save");
                Verify(PreferBack&&HasToast&&!localNotice,"stay first and keep the save failure visible");
                yield return Drawn;Snap("quit");
                yield return Press("Quay lại");
                Verify(overlay==Overlay.Abandon&&returnTo==Overlay.Pause,"preserve nested dialog");
                yield return Press("Quay lại");
            }finally{File.SetAttributes(table,oldAttributes);}
            var previousWarning=saveIssue;
            yield return Press("Thử lưu lại");
            Verify(saveIssue==null&&(!HasToast||toast!=previousWarning),"no stale save warning at home");
            Verify(page==Place.Home&&!needsSave&&Ongoing("table"),"successful retry goes home");
            Verify(File.ReadAllText(table+".bak")==first&&Directory.GetFiles(Journal.Root,"*.new").Length==0,"backup and no temporary leftovers");
            File.WriteAllText(table,"{bad save");
            var rescued=ReadMatch("table",out var initial);
            Verify(initial.rev==0&&rescued.tape.seed==dealt&&Journal.NeedsRecovery("table"),"recover legal backup");
            Verify(Journal.Warning?.Contains("ván đấu")==true&&!Journal.Warning.Contains("table"),"describe recovered slot without its storage key");
            LoadGame("table");
            Verify(SaveGame()&&!Journal.NeedsRecovery("table"),"resume and save recovered position");
            Verify(Journal.Warning?.StartsWith("Đã lưu ván đấu",StringComparison.Ordinal)==true,"describe preserved copy");
            var older=Directory.GetFiles(Journal.Root,"table.json.old-*.json");
            Verify(older.Length==1&&File.ReadAllText(older[0])=="{bad save","archive damaged bytes");
            var wrong=JsonUtility.FromJson<MatchFile>(first);
            wrong.episode=0;
            File.WriteAllText(table,JsonUtility.ToJson(wrong));
            Verify(ReadMatch("table",out var valid)?.episode== -1&&valid.rev==0&&Journal.NeedsRecovery("table"),"wrong mode uses legal backup");
            Home();
            var chapter=Search("a chapter that was won",(_,p)=>p.state.Over&&p.state.winner==0,"meo",season.episodes[0].away);
            CheckEndWrites(chapter,first);
            match=new MatchFile{episode=0,mine=0,rival=1,level=0,home=chapter.decks[0].name,away=chapter.decks[1].name,
                first=0,answer=2,tape=chapter};
            episode=0;
            OpenMatch(Engine.Resume(chapter),false);
            Verify(Board.winner==0&&CompatibleSlot("chapter",match),"won chapter fixture");
            var last=Journal.PathOf("last");
            File.WriteAllText(last,"unchanged");
            File.SetAttributes(last,FileAttributes.ReadOnly);
            try{
                Verify(SaveGame()&&savedAtEnd&&profile.completed==1&&profile.unlocked==1&&File.ReadAllText(last)=="unchanged",
                    "replay failure independent of main save");
            }finally{File.SetAttributes(last,FileAttributes.Normal);}
            profile.completed=profile.answered=profile.unlocked=profile.choiceFlags=0;
            Verify(SaveProfile(),"simulate interrupted reward");
            RecoverProgress();
            Verify(profile.completed==1&&profile.unlocked==1&&profile.answered==1&&profile.choiceFlags==1&&
                ReadProfile().choiceFlags==1,"recovered reward survives restart");
            profile.choiceFlags=0;
            RecoverProgress();
            Verify(profile.choiceFlags==0,"do not replace a newer choice");
            Home();OpenLibrary(false);
            int id=db.Id("Q18"),second=db.Id("Q19");
            OpenFraming(id);
            framer.Shift(18,-34);
            var at=framer.Offset;
            movingImage=true;
            framer.Position(at+new Vector2(.1f,.1f));
            LeaveFraming();
            Verify(overlay==Overlay.LeaveFraming&&!movingImage&&!ReadyToQuit()&&overlay==Overlay.ConfirmQuit,"draft photo protected");
            Verify(PreferBack,"quit protects unsaved image");
            yield return Drawn;Snap("photo-exit");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.LeaveFraming,"preserve second confirmation");
            yield return Press("Quay lại");
            framer.Undo(-1);Verify(framer.Offset==at,"exactly one touch undone");
            SaveFraming();
            var key=prints.Frame(id).output;
            var saved=ImageFile.Local(key,false);
            File.WriteAllBytes(saved,new byte[]{1,2,3});
            var other=new Prints(db);
            Verify(other.Get(id)!=null&&other.NeedsRepair(id),"corrupt image detected");
            using(var edit=new FramingSession(other,db.cards[second],second)){
                edit.Shift(2,3);
                other.Commit(second,edit.crop,null,edit.Capture());
            }
            var again=new Prints(db);
            Verify(again.Frame(id).output==key&&again.Customized(second),"broken image retains original reference");
            again.Get(id);
            using(var repair=new FramingSession(again,db.cards[id],id)){
                Verify(repair.Dirty&&repair.Offset==at,"retain position after corruption");
                again.Commit(id,repair.crop,null,repair.Capture());
            }
            Verify(again.Customized(id)&&again.Frame(id).output==key&&ImageFile.Hash(ImageFile.Read(saved))==key,"regenerate from unchanged source");
            Home();OpenLibrary(true);yield return Drawn;
            yield return Press("− Bớt");
            Verify(draftDeck&&!ReadyToQuit(),"draft deck protected");
            Verify(PreferBack&&!(localNotice&&HasToast),"protect deck without stale image acknowledgement");
            yield return Drawn;Snap("deck-exit");
            yield return Press("Quay lại");
            yield return Press("Hoàn tác");
            Verify(!draftDeck&&ReadyToQuit(),"no false blocker after undo");
            // No yield between the move and quit request. Either the first
            // move is on disk or the player must see an unsaved-game prompt.
            Home();profile.custom=null;profile.home=db.Preset("meo");
            profile.away=db.Preset("ai-hoi");opener=0;seedForTest=981;
            StartGame(-1,true);EndDeal();
            Answer(Array.FindIndex(Picks,p=>p.act=="go"&&p.stage=="end"));
            Verify(moveSave!=null&&needsSave&&Board.rev==1,"turn change pending before immediate quit");
            stage.CancelScene();wait=0;
            Advance(.1f);
            Verify(Board.rev==1,"bot waits for first commit");
            Verify(ReadyToQuit()&&moveSave==null&&!needsSave,"quit drains pending move");
            var onDisk=ReadMatch("table",out var finalMove);
            Verify(onDisk.tape.picks.Length==1&&finalMove.rev==1&&
                JsonUtility.FromJson<MatchFile>(File.ReadAllText(table+".bak")).tape.picks.Length==0,
                "quit has one current turn and its predecessor");
            // Check that a normal move can complete while a menu is open.
            RestartMatch(false);EndDeal();
            var clock=System.Diagnostics.Stopwatch.StartNew();
            Answer(Engine.Hint());
            double queued=clock.Elapsed.TotalMilliseconds;
            Pop(Overlay.Pause);
            int framesWaiting=0;
            while(moveSave!=null&&framesWaiting<600){framesWaiting++;yield return Drawn;}
            double elapsed=clock.Elapsed.TotalMilliseconds;
            Verify(!needsSave&&moveSave==null&&saveIssue==null&&overlay==Overlay.Pause&&
                Journal.Read<MatchFile>("table").tape.picks.Length==1,"save completes under pause");
            Debug.Log(FormattableString.Invariant($"Pause save • submit {queued:0.0} ms • observed {elapsed:0.0} ms • {framesWaiting} frames"));
            ClosePopup();Home();
            // Two successive player choices on the same frame must never
            // discard an input or reverse the order of the two commits.
            StartPractice(0);EndDeal();
            Answer(Engine.Hint());stage.CancelScene();
            Verify(canPlay&&Board.rev==1&&moveSave!=null,"second choice on same frame");
            Answer(Engine.Hint());
            Verify(Board.rev==2&&moveSave!=null,"rapid choice accepted");
            string slot=ActiveFile;
            FinishMoveSave();
            Verify(!needsSave&&saveIssue==null&&Journal.Read<MatchFile>(slot).tape.picks.Length==2&&
                JsonUtility.FromJson<MatchFile>(File.ReadAllText(Journal.PathOf(slot)+".bak")).tape.picks.Length==1,
                "rapid actions commit in order");
            Home();
            // Exercise the actual loss button, not just the reshuffle helper.
            // opener=1 simulates returning from a free duel won by the other seat.
            profile.home=db.Preset("meo");profile.custom=null;profile.difficulty=1;
            StartGame(3,true,2);EndDeal();
            var originalMatch=match;
            var originalSeed=match.tape.seed;
            opener=1;
            RestartMatch(false);EndDeal();
            Verify(match.tape.seed==originalSeed&&match.tape.first==0,"restart preserves the opening");
            BeginLines(3,2);yield return Drawn;
            yield return Press("Thử lại");
            Verify(page==Place.Arena&&episode==3&&match.answer==2&&match.level==originalMatch.level&&
                match.tape.seed!=originalSeed&&match.first==0&&CompatibleSlot("chapter",match)&&
                JsonUtility.ToJson(originalMatch.tape.decks[0])==JsonUtility.ToJson(match.tape.decks[0])&&
                JsonUtility.ToJson(originalMatch.tape.decks[1])==JsonUtility.ToJson(match.tape.decks[1]),
                "retry keeps both decks, answer, difficulty and starter, and changes seed");
            var retrySave=ReadMatch("chapter",out var retryBoard);
            Verify(retrySave.tape.seed==match.tape.seed&&retryBoard.rev==0&&retrySave.answer==2,
                "retry opens a valid fresh save");
            Debug.Log("Chapter retry PASS • restored deal, fresh deal, same decks and seat");
            DamagedContent(chapter);
            Home();
            // A duel saved by the rules before these: said once, taken off the menu, never thrown away.
            {
                var old=JsonUtility.FromJson<MatchFile>(first);
                old.tape.version=Tape.Current-1;
                string bytes=JsonUtility.ToJson(old);
                foreach(string end in new[]{"",".bak"})File.WriteAllText(table+end,bytes);
                Verify(!Ongoing("table"),"a duel of older rules is not offered");
                TellUnopened();
                Verify(toast==OldSave,"the menu says why it is gone");
                yield return Drawn;Snap("older-rules");
                profile.home=db.Preset("meo");profile.custom=null;
                StartGame(-1,true);EndDeal();FinishMoveSave();
                Verify(match.tape.version==Tape.Current&&Ongoing("table"),"a new duel takes the slot");
                Verify(Array.Exists(Directory.GetFiles(Journal.Root,"table.json.old-*.json"),p=>File.ReadAllText(p)==bytes),"the older duel is kept");
                Home();
            }
            Debug.Log("Recovery PASS • profile, slots, retry, backup, corrupt data, nested pause, progress, photo repair and unsaved edits");
        }
    }
}