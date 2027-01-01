using System;
using System.IO;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Decks this version no longer accepts, until they are on the shelf.
        readonly List<Deck> outdated=new List<Deck>();
        Profile ReadProfile()
        {
            Profile player;
            // A new player meets the easiest bot. A saved profile without a level keeps the one it was playing.
            try{player=Journal.Read<Profile>("player")??new Profile{preferVerified=true,difficulty=3};}
            catch(Exception e){
                Debug.LogWarning(e.Message);
                Tell("Không đọc được cài đặt cũ. Đang dùng mặc định.");
                return new Profile{preferVerified=true,difficulty=3};
            }
            player.music=float.IsFinite(player.music)?Mathf.Clamp01(player.music):.38f;
            player.effects=float.IsFinite(player.effects)?Mathf.Clamp01(player.effects):.68f;
            // JsonUtility materializes an inline null deck as an empty object.
            // Normalize both halves before the editor or the lobby sees them.
            Deck Validated(Deck deck)
            {
                if(deck==null||string.IsNullOrEmpty(deck.id)&&string.IsNullOrEmpty(deck.name)&&
                   (deck.main?.Length??0)==0&&(deck.extra?.Length??0)==0)return null;
                try{
                    Engine.Validate(deck);
                    // The core still knows cards by names this library has dropped.
                    if(deck.main.Concat(deck.extra).Any(key=>db.Id(key)<0))
                        throw new InvalidDataException("Không đọc được cài đặt cũ. Đang dùng mặc định.");
                    return deck;
                }
                catch(Exception e){Journal.Protect("player");Tell(e.Message);outdated.Add(deck);return null;}
            }
            player.custom=Validated(player.custom);
            player.parked=Validated(player.parked);
            return player;
        }
        // The next save drops such a deck from the profile. On the shelf the player can change the card.
        void ShelveOutdated()
        {
            if(outdated.Count==0||Journal.ViewOnly)return;
            var shelf=new CollectionRoom(db,prints);
            var none=new Deck{main=Array.Empty<string>(),extra=Array.Empty<string>()};
            bool kept=true;
            foreach(var deck in outdated)kept&=shelf.KeepPrevious(deck,none,out _);
            outdated.Clear();
            if(kept)Tell("Bộ cũ chứa lá không hợp lệ. Dữ liệu trong tủ vẫn được giữ.",9);
        }
        // A damaged map of outfits must not shut the dressing room. The old file is kept.
        void CheckLooks()
        {
            try{ReadLooks(profile.deckLooks);}
            catch(Exception e){Journal.Protect("player");Debug.LogWarning(e.Message);profile.deckLooks=null;}
        }
        bool profileDirty;
        string saveIssue;

        // Validate the slot as well as the moves. A copied or stale practice file
        // must never cause the next autosave to use a different game mode.
        bool CompatibleSlot(string file,MatchFile m)
        {
            var t=m.tape;
            if(t==null||t.Length<0||t.decks?.Length!=2||t.decks[0]==null||t.decks[1]==null||
                t.first!=m.first||m.level<0||m.level>3||!m.KnownCompanions||
                m.answer<0||m.answer>2||m.episode< -1||m.episode>=season.episodes.Length)return false;
            if(m.episode>=0){
                var ep=season.episodes[m.episode];
                return file=="chapter"&&string.IsNullOrEmpty(m.practice)&&t.first==0&&ep.away==t.decks[1].id&&
                    (m.episode!=0||t.decks[0].id=="meo");
            }
            if(string.IsNullOrEmpty(m.practice))return file=="table";
            int index=db.Preset(m.practice);
            return db.decks[index].id==m.practice&&file==PracticeFile(index)&&t.first==0&&t.decks[0].id==m.practice;
        }

        MatchFile ReadMatch(string file,out Board final)
        {
            Board state=null;
            var result=Journal.Read<MatchFile>(file,saved=>{
                if(!CompatibleSlot(file,saved))return false;
                state=Engine.Review(saved.tape,saved.tape.Length).state;
                return true;
            });
            final=state;
            // A committed, won match can repair an interrupted album write.
            if(result!=null)CreditLocalWin(file,result,state);
            return result;
        }

        // Restoration may fill a missing answer, never replace one already
        // committed in a different window. Retain this mask across retries.
        int recoveredAnswers;
        bool GrantChapter(Profile target,MatchFile game,bool recovery)
        {
            int i=game.episode,flag=1<<i,next=Math.Min(i+1,season.episodes.Length-1);
            bool answer=(game.answer==1||game.answer==2)&&(!recovery||(target.answered&flag)==0);
            bool changed=(target.completed&flag)==0||target.unlocked<next||answer;
            target.completed|=flag;
            target.unlocked=Math.Max(target.unlocked,next);
            if(answer){
                target.answered|=flag;
                if(game.answer==2)target.choiceFlags|=flag;else target.choiceFlags&=~flag;
            }
            return changed;
        }
        bool AwardChapter(MatchFile game,bool recovery)
        {
            int before=profile.answered;
            bool changed=GrantChapter(profile,game,recovery);
            if(recovery)recoveredAnswers|=profile.answered&~before;
            else if(game.answer==1||game.answer==2)recoveredAnswers&=~(1<<game.episode);
            chaptersPick=profile.unlocked;
            return changed;
        }

        void RecoverProgress()
        {
            RecoverPendingWins();
            // A crash after committing the chapter but before committing the profile
            // is recoverable from the legal winning tape. Never replay a reward twice.
            try{ReadMatch("chapter",out _);}
            catch(Exception e){Debug.LogWarning("Meme Duel • chapter: "+e.Message);}
        }
        // A match of other rules cannot go on, and its button leaves the menu. Say so once the menu shows.
        void TellUnopened()
        {
            if(Unfinished("table"))Tell(OldSave,9);
            else if(Unfinished("chapter"))Tell("Chưa đọc được ván cốt truyện cũ. Tệp này sẽ được giữ riêng.",9);
        }
        // Whether a match that no longer opens was still going on. A finished one is also among the recordings.
        bool Unfinished(string file)
        {
            if(!Journal.NeedsRecovery(file))return false;
            try{ReadMatch(file,out _);return false;}catch(Exception){}
            MatchFile Raw(string key){try{return Journal.Read<MatchFile>(key);}catch(Exception){return null;}}
            var game=Raw(file);
            if(game==null)return true;
            if(game.episode>=0&&(profile.completed>>game.episode&1)!=0)return false;
            string moves=JsonUtility.ToJson(game.tape);
            for(int i=-1;i<RecordLimit;i++)
                if(JsonUtility.ToJson(Raw(i<0?"last":RecordingKey(i))?.tape)==moves)return false;
            return true;
        }

        bool RestoreChapter(MatchFile completed)
        {
            int selected=chaptersPick;
            bool changed=AwardChapter(completed,true);
            chaptersPick=selected;
            if(changed||profileDirty)return SaveProfile(proof:completed);

            // Another window can restore a backup older than this win. Check
            // the primary under its lock before releasing the only proof.
            // A clean window repairs just this chapter, never its other fields.
            try{
                using(Journal.Lock("player")){
                    var saved=Journal.Read<Profile>("player",refresh:true);
                    bool replace=saved==null||Journal.NeedsRecovery("player");
                    saved??=Copy(profile);
                    if(GrantChapter(saved,completed,true)||replace)Journal.Store("player",saved);
                }
                return true;
            }catch(Exception e){
                profileDirty=true;
                Tell("Không lưu được hồ sơ. "+e.Message);
                return false;
            }
        }

        // The profile as this window last loaded or saved it. Another window may
        // have written since, so commit only what changed here.
        Profile committed;
        // Keep both players and the format together. A setup change must
        // not replace a personal deck edited in a different window.
        static readonly string[] deckChoice={"home","away","preferVerified","verifiedHome","verifiedAway"};
        static readonly string[] privateDeck={"custom","parked"};
        sealed class DeckConflict:Exception{}
        static bool SameSlot(Profile a,Profile b)=>
            JsonUtility.ToJson(a.custom)==JsonUtility.ToJson(b.custom)&&
            JsonUtility.ToJson(a.parked)==JsonUtility.ToJson(b.parked);
        static readonly string[] lessonPlace={"lastLesson","nextExercise"};
        // skin counts within the kind of field that neon names.
        static readonly string[] fieldChoice={"neon","skin","print"};
        static readonly string[] themeChoice={"neon","skin","print","stand","ring","familiar","sleeve","homeArt","gate","deckLooks"};
        // Unity stores null strings, arrays and decks as empty ones. Compare like with like.
        static Profile Copy(Profile p)=>JsonUtility.FromJson<Profile>(JsonUtility.ToJson(p));

        Profile ProfileForDisk(bool strict=false,bool choosingDeck=false)
        {
            if(!strict&&committed==null)return profile;
            // Re-check the primary under the lock before falling back to this
            // window. Another writer may have repaired it and saved new choices.
            Profile disk;
            try{disk=Journal.Read<Profile>("player",refresh:true);}catch(Exception) when(!strict){return profile;}
            if(!strict&&Journal.NeedsRecovery("player"))return profile;
            // A purchase needs a detached draft so failure cannot equip an item.
            if(disk==null||committed==null)return strict?Copy(profile):profile;
            var mine=Copy(profile);
            int keep=recoveredAnswers&disk.answered;
            mine.choiceFlags=mine.choiceFlags&~keep|disk.choiceFlags&keep;
            return MergeProfile(committed,mine,Copy(disk),choosingDeck);
        }

        static Profile MergeProfile(Profile before,Profile mine,Profile disk,bool choosingDeck=false)
        {
            // Neither window has permission to discard a different edit made
            // after it opened the slot. Leave the draft open for Save a copy.
            if(!SameSlot(before,mine)&&!SameSlot(before,disk)&&!SameSlot(mine,disk))throw new DeckConflict();
            var fields=typeof(Profile).GetFields();
            bool Changed(string name)
            {
                var field=typeof(Profile).GetField(name);
                object a=field.GetValue(before),b=field.GetValue(mine);
                return a is Deck?JsonUtility.ToJson(a)!=JsonUtility.ToJson(b):!Equals(a,b);
            }
            var set=new[]{deckChoice,privateDeck,lessonPlace,fieldChoice}.Where(names=>names.Any(Changed)).SelectMany(names=>names).ToArray();
            // Choosing the same deck again also counts if the other window moved on.
            if(choosingDeck)set=set.Union(deckChoice).ToArray();
            if(Changed("deckLooks")){
                // A different window must not silently substitute another bundle
                // or lose its own saved combinations. Keep the disk version.
                if(disk.deckLooks!=before.deckLooks&&disk.deckLooks!=mine.deckLooks)
                    throw new IOException("Bộ chủ đề vừa đổi ở cửa sổ khác. Hãy kiểm tra lại.");
                set=set.Union(themeChoice).ToArray();
            }
            foreach(var field in fields){
                object a=field.GetValue(before),b=field.GetValue(mine),c=field.GetValue(disk);
                switch(field.Name){
                    case "completed":case "answered":case "choiceFlags":
                        // One bit per chapter.
                        field.SetValue(disk,(int)c&~((int)a&~(int)b)|(int)b&~(int)a);
                        break;
                    case "unlocked":
                        if((int)b!=(int)a)field.SetValue(disk,(int)b<(int)a?b:Math.Max((int)b,(int)c));
                        break;
                    case "bookmarks":
                        disk.bookmarks=MergeSteps((StudyMark[])a,(StudyMark[])b,(StudyMark[])c);
                        break;
                    case "learned":case "lessonsDone":
                        string[] was=(string[])a,now=(string[])b;
                        field.SetValue(disk,((string[])c).Except(was.Except(now)).Union(now.Except(was)).ToArray());
                        break;
                    default:
                        if(set.Contains(field.Name)||Changed(field.Name))field.SetValue(disk,b);
                        break;
                }
            }
            return disk;
        }

        void ProfileSaved()
        {
            committed=Copy(profile);
            recoveredAnswers=0;
            profileDirty=false;
        }

        // A save waits for the disk, often longer than three frames. Going home needs none when nothing here has changed.
        bool ProfileChanged=>profileDirty||committed==null||!Journal.Has("player")||Journal.NeedsRecovery("player")||
            JsonUtility.ToJson(profile)!=JsonUtility.ToJson(committed);

        // A second window on the same profile starts no match that would have to be saved.
        bool ViewingOnly()
        {
            if(!Journal.ViewOnly)return false;
            Tell(Journal.ViewOnlyText,6);
            return true;
        }
        bool SaveProfile(Deck wearing=null,MatchFile proof=null)
        {
            // Choices still work here until this window closes, so nothing is left waiting to be saved.
            if(ViewingOnly()){profileDirty=false;return false;}
            profileDirty=true;
            bool dressed=false;
            try{
                using(Journal.Lock("player")){
                    var saved=ProfileForDisk(strict:proof!=null,choosingDeck:wearing!=null);
                    // The ordinary merge only carries local changes. A proof
                    // must restore missing bits even if they did not change here.
                    if(proof!=null)GrantChapter(saved,proof,true);
                    if(wearing!=null)dressed=WearDeckLook(wearing,saved);
                    Journal.Store("player",saved);
                    profile.choiceFlags=profile.choiceFlags&~recoveredAnswers|saved.choiceFlags&recoveredAnswers;
                    if(dressed)profile.deckLooks=saved.deckLooks;
                }
                ProfileSaved();
                return true;
            }catch(DeckConflict){
                Tell("Bộ bài đã đổi ở cửa sổ khác. Hãy lưu bản sao rồi mở lại game.",7);
                return false;
            }catch(Exception e){Tell("Không lưu được hồ sơ. "+e.Message);return false;}
            finally{if(dressed)Apply();}
        }

        // At most one immutable turn is in flight. Let the scene play while
        // the disk commits it, but accept no subsequent move until completion.
        Task moveSave;
        void CaptureMove()
        {
            match.tape=Engine.Recorded();
            if(match.tape.Length!=Board.rev||!CompatibleSlot(ActiveFile,match))
                throw new InvalidDataException("Bản ghi chưa khớp với ván đang mở.");
            ClockCaptured();
        }
        void SaveFailed(Exception error)
        {
            needsSave=true;
            saveIssue="Chưa lưu được ván. "+error.Message;
            Tell(saveIssue,6);
        }
        void ClearSaveIssue()
        {
            if(saveIssue!=null&&toast==saveIssue)toastEnd=0;
            saveIssue=null;
        }
        // Update polls only completed writes. Leaving the table, quitting and
        // another move must also finish any copies started by this completion.
        void FinishMoveSave(bool drain=true)
        {
            while(moveSave!=null&&(drain||moveSave.IsCompleted)){
                var done=moveSave;moveSave=null;
                Exception fault=null;
                try{done.GetAwaiter().GetResult();}
                catch(Exception e){fault=e;}
                if(resultWrite==null||resultWrite.part==ResultPart.Table){
                    if(fault!=null){resultWrite=null;SaveFailed(fault);return;}
                    needsSave=false;ClearSaveIssue();
                    if(resultWrite==null)return;
                    // Reward only the durable, captured result. The caller may
                    // already be preparing a new match when draining this one.
                    savedAtEnd=true;
                    winReceiptPending=!CreditLocalWin(resultWrite.file,resultWrite.game,resultWrite.state,out resultWrite.secured);
                }
                FinishResultPart(done,fault!=null);
                if(!drain)return;
            }
        }
        void SaveMove()
        {
            if(studying||isReview||NetworkMatch)return;
            string file=ActiveFile;
            // Chapter progress, practice and damaged copies keep their
            // foreground recovery path. An ordinary duel can play its ending.
            if(profileDirty||Journal.NeedsRecovery(file)||
               Board.Over&&(episode>=0||Training||Journal.NeedsRecovery("last"))){
                SaveGame();
                return;
            }
            needsSave=true;ClearSaveIssue();
            try{
                CaptureMove();
                var result=Board.Over?new ResultWrite(file,match,Board):null;
                moveSave=Journal.StoreMove(file,result==null?(object)match:result.json,result?.receipt);
                resultWrite=result;
            }catch(Exception error){SaveFailed(error);}
        }

        bool SaveGame()
        {
            bool finishing=resultWrite!=null&&resultWrite.game==match;
            FinishMoveSave();
            if(isReview||NetworkMatch||studying||match==null||packet==null)return false;
            if(finishing&&savedAtEnd&&!needsSave&&!profileDirty)return true;
            needsSave=true;
            ResultWrite result=null;
            try{
                CaptureMove();
                if(Board.Over)result=new ResultWrite(ActiveFile,match,Board);
                Journal.Store(ActiveFile,result==null?(object)match:result.json,result?.receipt);
                if(Board.Over&&episode>=0&&Board.winner==0){
                    AwardChapter(match,false);
                    if(!SaveProfile())throw new IOException("Chưa lưu được phần thưởng vào hồ sơ.");
                }
                if(profileDirty&&!SaveProfile())throw new IOException("Chưa lưu được hồ sơ.");
                needsSave=false;ClearSaveIssue();
            }catch(Exception e){
                SaveFailed(e);return false;
            }
            if(Board.Over){
                // A failed album write must not invalidate the saved game or block quit.
                savedAtEnd=true;
                winReceiptPending=!CreditLocalWin(ActiveFile,match,Board,out bool secured);
                try{Journal.Store("last",result.json,secured?result.receipt:null);}
                catch(Exception){LastCopyWarning();}
                if(!recordedAtEnd){
                    try{recordedAtEnd=SaveRecording();}
                    catch(Exception){recordedAtEnd=false;}
                    if(!recordedAtEnd)RecordingWarning();
                }
            }
            return true;
        }

        bool winReceiptPending;
        const string PendingWinMessage="Đã lưu ván. Chưa ghi được phần thưởng, sẽ thử lại khi đọc kết quả.";
        bool FreeWinPending=>winReceiptPending&&savedAtEnd&&episode<0&&!isReview&&!NetworkMatch&&match!=null;

        // A rematch skips the lobby's ReadMatch and immediately replaces table.
        // Retry just the receipt, using the win already committed by SaveGame.
        bool RetryFreeWin()
        {
            if(!FreeWinPending)return true;
            if(!CreditLocalWin("table",match,Board,out _))return false;
            winReceiptPending=false;
            if(toast==PendingWinMessage)toastEnd=0;
            return true;
        }

        // A tape may legally contain a card retired after its deal. Keep it
        // resumable, but check both lists as new decks before a fresh deal.
        bool RematchAllowed()
        {
            // A skipped ending can reach Pause before the results panel.
            if(resultWrite!=null)FinishMoveSave();
            if(Board.Over&&needsSave)return false;
            if(!RetryFreeWin())return false;
            try{
                foreach(var deck in match.tape.decks)Engine.Validate(deck);
                return true;
            }catch(Exception e){
                Tell("Về sảnh để chọn bộ mới. "+e.Message,5,overResult:true);
                arenaNotice=true;
                return false;
            }
        }

        void RestartMatch(bool shuffle)
        {
            if(!RematchAllowed())return;
            prints.PrepareFaces(match.tape.decks[0],match.tape.decks[1]);
            if(Enter(()=>RestartMatch(shuffle),match.mine,match.rival))return;
            // Respect the saved lists even if the player has since changed a preset
            // or deleted a local deck from the collection. A rematch gets a fresh draw.
            var last=match.tape;
            // A coin toss only chooses the starter in free duels. A previous
            // free game must not leak its starter into a chapter retry.
            int turn=shuffle&&match.episode<0?opener:last.first;
            ulong seed=last.seed;
            if(shuffle){
                long ticks=DateTime.UtcNow.Ticks;
                seed=unchecked((uint)(ticks^(ticks>>32)));
                if(seed==last.seed)seed^=1UL;
            }
            var initial=new Tape{version=last.version,first=turn,decks=last.decks,
                seed=seed,
                data=last.data,decoy=last.decoy,picks=Array.Empty<int>()};
            try{
                var first=Engine.Resume(initial);
                match=new MatchFile{episode=match.episode,answer=match.answer,practice=match.practice,
                    home=match.home,away=match.away,level=match.level,mine=match.mine,rival=match.rival,first=turn,
                    nearBoard=match.nearBoard,farBoard=match.farBoard};
                OpenMatch(first,false);
                SaveGame();
                if(episode==0&&profile.coach)Hint();
                BeginDeal();
            }catch(Exception e){Tell("Chưa thể đấu lại. "+e.Message);}
        }
        bool allowQuit,interruptQuit;
        Overlay beforeQuit,parentBeforeQuit;
        bool draftPhoto=>page==Place.Framing&&framer!=null&&framer.Dirty;
        bool draftDeck=>(page==Place.Framing||page==Place.Library||FromAlbum||clipFromLibrary)&&libraryRoom!=null&&libraryRoom.HasDraft;
        bool Unsaved=>needsSave||profileDirty||draftPhoto||draftDeck;

        bool ReadyToQuit()
        {
            if(allowQuit||!hasLoaded||fatal!=null)return true;
            if(overlay==Overlay.ConfirmQuit)return false;
            FinishDrag();
            FinishMoveSave();
            if(needsSave||ClockUnsaved)SaveGame();
            if(profileDirty)SaveProfile();
            if(!Unsaved&&!RoomLocked)return true;
            // Alt+F4 may interrupt a confirmation, a deck example or the image editor.
            // Cancel must restore the entire navigation path, not resume a paused duel.
            interruptQuit=true;beforeQuit=overlay;parentBeforeQuit=returnTo;
            overlay=Overlay.ConfirmQuit;returnTo=Overlay.None;
            return false;
        }
        string QuitText()
        {
            if(RoomLocked)return RoomText("Thoát trò chơi sẽ đóng phòng LAN. Trận đấu này không được lưu.");
            if(!Unsaved&&Journal.ViewOnly)return Journal.ViewOnlyText;
            if(!Unsaved)return "Tiến trình chơi được lưu trên máy này.";
            var pending=new System.Collections.Generic.List<string>();
            if(needsSave)pending.Add("ván đấu");
            if(profileDirty)pending.Add("hồ sơ");
            if(draftPhoto)pending.Add("ảnh đang căn");
            if(draftDeck)pending.Add("bộ bài đang sửa");
            return "Chưa lưu xong "+string.Join(" và ",pending)+". Thoát bây giờ có thể làm mất thay đổi. Bạn có thể quay lại để lưu.";
        }
        void RestoreMenu()
        {
            interruptQuit=false;
            // A room can close while Alt+F4 covers its leave prompt. Pending
            // board updates still lock navigation, but there is no link to leave.
            if(beforeQuit==Overlay.LeaveRoom&&lan==null){
                overlay=returnTo=Overlay.None;
                return;
            }
            overlay=beforeQuit;returnTo=parentBeforeQuit;
        }
        void ExitGame(){allowQuit=true;Application.Quit();}
        void OnApplicationQuit()
        {
            // Once its room is gone, a network match passes for a free one and could be saved as that.
            FinishMoveSave();
            if(needsSave||ClockUnsaved)SaveGame();
            if(profileDirty)SaveProfile();
            StopRoom();
            OnlineTunnel.WaitClosed();
        }
    }
}
