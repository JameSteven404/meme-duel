using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        bool needsSave,recordedAtEnd;
        float rate=1;
        // The light of the winning dance beats with its track. A fast review must not turn that into flashes.
        float Pace=>stage.SealShown?Mathf.Min(rate,1):rate;
        bool replayFrozen,waitingForSeal;
        void QueueSeal()=>waitingForSeal=Sealed(Board)&&!profile.reduced&&(isReview||!profile.shortEffects);
        void ToggleReview()
        {
            if(!isReview)return;
            // During the short hold after the last animation the button
            // already says Replay, but the automatic advance is still armed.
            // A playlist waiting for its next scene can still be paused.
            if(CanRestartReplay){
                Step(0);
                if(isReview)playingReplay=true;
                return;
            }
            playingReplay=!playingReplay;
            // A winning opening hand has a queued finale before its first animation frame.
            replayFrozen=!playingReplay&&(stage.Busy||waitingForSeal);
        }
        void NextRate()=>rate=rate<1?1:rate<1.5f?1.5f:rate<2?2:.75f;
        string RateLabel()=>rate.ToString("0.##")+"×";
        public string ActiveFile => episode>=0?"chapter":Training?PracticeFile(db.Preset(match.practice)):"table";
        int queuedAnswer;
        const string OldSave="Bản lưu trước không tương thích. Tệp cũ sẽ được giữ riêng.";
        // Start at the same hand as the demonstration, with a human in control.
        // Further launches continue the match. Leave finished or damaged saves intact.
        void OpenTablePreview()
        {
            if(freePending){LoadGame("table");return;}
            if(Journal.Has("table"))return;
            var demo=Array.Find(reel.clips,t=>t.key=="duo");
            if(demo?.tape==null)return;
            var tape=JsonUtility.FromJson<Tape>(JsonUtility.ToJson(demo.tape));
            tape.picks=Array.Empty<int>();tape.first=0;
            var start=Engine.Resume(tape);
            episode=-1;
            match=new MatchFile{episode=-1,first=tape.first,mine=0,rival=1,level=1,
                home=tape.decks[0].name,away=tape.decks[1].name,tape=tape};
            OpenMatch(start,false);
            SaveGame();
            BeginDeal();
        }
        void StartGame(int chapter,bool replace=false,int answer=0,string accepted=null)
        {
            if(ViewingOnly())return;
            queuedAnswer=answer;episode=chapter;
            string file=chapter>=0?"chapter":"table";
            if(!replace&&Journal.Has(file)){
                try{
                    var old=ReadMatch(file,out var prior);
                    if(old!=null&&!prior.Over&&(accepted==null||chapter<0||JsonUtility.ToJson(old)!=accepted)){
                        if(chapter<0){menuFree=old;freePending=true;}
                        Pop(Overlay.ConfirmNew);return;
                    }
                }catch(Exception){Tell(OldSave);}
            }
            if(chapter<0&&!replace){OpenFreeToss();return;}
            var ep=chapter<0?null:season.episodes[chapter];
            int home=profile.home,away=ep!=null?db.Preset(ep.away):profile.away;
            uint seed=ep!=null?(uint)ep.seed:(uint)(DateTime.UtcNow.Ticks^(DateTime.UtcNow.Ticks>>32));
            if(ep==null&&isAudit&&seedForTest.HasValue)seed=seedForTest.Value;
            int first=ep!=null?0:opener;
            var built=profile.custom;
            if(chapter<0&&curatedMatch){
                home=db.decks.Length+pickHome;
                away=db.decks.Length+pickAway;
                built=null;
            }
            // Chapter 1 offers a reproducible learning line with the cat deck. Other rounds honour
            // the player's current deck. This is labelled on the campaign screen.
            if(chapter==0){home=db.Preset("meo");built=null;}
            if(!NetworkMatch)prints.PrepareFaces(built??db.PlayDeck(home),db.PlayDeck(away));
            int pet=chapter<0?RivalPet(profile.familiar,away):StoryRival(profile.familiar,chapter);
            if(Enter(()=>StartGame(chapter,true,answer,accepted),profile.familiar,pet))return;
            try{
                // Behind the cover the core deals in one frame and the table is laid in the next.
                var started=passage?.dealt;
                if(started==null){
                    var watch=System.Diagnostics.Stopwatch.StartNew();
                    started=Engine.Start(db,home,away,seed,first,built);
                    Debug.Log("Opening • core "+watch.ElapsedMilliseconds+" ms");
                    // The coin toss opened the passage before it knew the match.
                    if(passage!=null){passage.dealt=started;passage.mine=profile.familiar;passage.rival=pet;passage.enter=()=>StartGame(chapter,true,answer,accepted);return;}
                }
                var laid=System.Diagnostics.Stopwatch.StartNew();
                match=new MatchFile {
                    episode=episode,answer=chapter<0?0:answer,first=first,mine=profile.familiar,rival=pet,
                    level=ep!=null?StoryLevel(chapter):profile.difficulty,
                    home=built?.name??db.PlayDeck(home).name,away=db.PlayDeck(away).name
                };
                OpenMatch(started,false);
                long table=laid.ElapsedMilliseconds;
                SaveMove();
                long kept=laid.ElapsedMilliseconds;
                if(chapter==0&&profile.coach)Hint();
                Debug.Log("Opening • table "+table+" ms, save "+(kept-table)+" ms, hint "+(laid.ElapsedMilliseconds-kept)+" ms");
                if(!NetworkMatch)prints.PrepareFaces(built??db.PlayDeck(home),db.PlayDeck(away));
                BeginDeal();
            }catch(Exception e){Tell(e.Message);}
        }
        void OpenMatch(Packet initial,bool playback)
        {
            FinishMoveSave();
            needsSave=false;ClearSaveIssue();
            trainingNotice=null;coached=null;isReview=playback;showResult=savedAtEnd=replayFrozen=recordedAtEnd=false;rate=1;
            packet=initial;raisedIndex=-1;stepLog=0;taken.Clear();replies=Replies.Auto;plan=null;WindClock();ForgetScenes();
            stage.CancelScene();
            Change(Place.Arena);
            if(playback)prints.ReadTogether(ShownFaces(initial.state));
            Apply();
            if(!playback)LandPassage();else passage=null;
            stage.ResetCompanions();
            stage.State(Board);
            if(Board.rev==0)QueueSeal();else waitingForSeal=false;
            wait=initial.state.actor==1?.87f:.24f;
            BeginHistory(Board);
            if(episode==0 && profile.coach && !playback && Board.rev==0 && match.tape!=null)Hint();
        }
        static IEnumerable<int> ShownFaces(Board b)
        {
            foreach(int id in b.sides[0].hand)yield return id;
            foreach(var side in b.sides){
                foreach(var unit in side.units)if(!unit.hidden)yield return unit.id;
                foreach(var card in side.supports)if(!card.hidden)yield return card.id;
                if(!side.groundHidden)yield return side.ground;
                if(side.grave.Length>0)yield return side.grave[side.grave.Length-1];
            }
        }
        void LoadGame(string file)
        {
            try{
                var saved=ReadMatch(file,out var _);
                if(saved==null||saved.tape==null)throw new InvalidOperationException("Chưa có ván để tiếp tục.");
                var next=Engine.Resume(saved.tape);
                if(next.state.Over){LoadReplay(saved);return;}
                if(!NetworkMatch)prints.PrepareFaces(saved.tape.decks[0],saved.tape.decks[1]);
                if(Enter(()=>LoadGame(file),saved.mine,saved.rival))return;
                match=saved;episode=match.episode;queuedAnswer=match.answer;
                OpenMatch(next,false);
                Tell("Đã trở lại lượt "+Board.turn+".");arenaNotice=true;
            }catch(Exception e){Tell("Không mở được bản lưu. "+e.Message);}
        }
        string recordingCaption;
        void LoadReplay(MatchFile saved,string caption=null)
        {
            if(saved?.tape==null||saved.tape.Length<0||!saved.KnownCompanions)throw new InvalidOperationException("Không tìm thấy ván gần nhất.");
            // Validate the entire tape on entry so a truncated ending cannot strand the player.
            Engine.Review(saved.tape,saved.tape.Length);
            var head=Engine.Review(saved.tape,0);
            archivePick=reel.clips.Length;runAt=-1;
            recordingCaption=caption;
            match=saved;episode=-1;clipStart=0;endStep=saved.tape.Length;
            playingReplay=true;
            OpenMatch(head,true);
        }
        bool NextScene=>runAt>=0&&runAt+1<clipTitles.Length;
        void PlayClip(int index,bool continuous=false)
        {
            if(index==reel.clips.Length){
                try{LoadReplay(Journal.Read<MatchFile>("last",m=>m.tape?.Length>=0?Engine.Review(m.tape,m.tape.Length)!=null:throw new InvalidOperationException(OldSave)));}catch(Exception e){Tell(e.Message);}
                return;
            }
            var clip=reel.clips[index];
            Packet initial;
            try{initial=Engine.Review(clip.tape,clip.step);}
            catch(InvalidOperationException e){if(isReview)ExitReview();Tell("Không mở được bản lưu. "+e.Message);return;}
            archivePick=index;
            recordingCaption=null;
            runAt=continuous?index:-1;
            match=new MatchFile{tape=clip.tape,mine=profile.familiar,rival=RivalPet(profile.familiar,1),
                home=clip.tape.decks[0].name,away=clip.tape.decks[1].name};
            endStep=clip.tape.Length;
            clipStart=clip.step;episode=-1;
            playingReplay=true;
            OpenMatch(initial,true);
            wait=.72f;
        }
        void ExitReview()
        {
            var next=FromAlbum?Place.Library:Place.Archive;
            playingReplay=false;isReview=false;runAt=exampleId=-1;recordingCaption=null;
            stage.CancelScene();match=null;
            if(fromClipRoom)OpenClipRoom();else Change(next);
        }
        void Step(int delta,bool keepGoing=false)
        {
            if(!isReview)return;
            replayFrozen=false;
            if(!keepGoing)playingReplay=false;
            int mark=Mathf.Clamp(Board.rev+delta,clipStart,endStep);
            bool restart=delta==0 || (mark==Board.rev&&delta>0);
            if(restart)mark=clipStart;
            // Most answers, such as passing, leave the table as it is. The replay walks past them.
            int by=restart?0:Math.Sign(delta);
            Packet after;
            try{
                after=Engine.Review(match.tape,by==0?mark:Board.rev,by);
                if(after.state.rev<clipStart)after=Engine.Review(match.tape,clipStart);
            }
            catch(Exception ex){ExitReview();Tell("Không đọc được nước tiếp theo. "+ex.Message);return;}
            waitingForSeal=false;
            if(by>0){
                // A step taken back leaves the log, as it did in play.
                if(after.undone&&stepLog<history.Count){
                    history.RemoveRange(stepLog,history.Count-stepLog);logFocus=chainFocus=-1;
                }
                if(after.fresh)stepLog=history.Count;
                eventsSeen=after.told;Observe(after);return;
            }
            stage.CancelScene();
            // A previous result may still ring after the scene has ended.
            audioBus.ResetReplaySound();
            stage.ResetCompanions();
            packet=after;ForgetScenes();stage.State(Board);GUIReset();
            if(restart&&Board.rev==0)QueueSeal();
            history.Clear();stepLog=0;logFocus=chainFocus=-1;Record(Board);
            wait=.35f;
        }
        const int LinkEvent=-2,TieEvent=-1,ChainEvent=-3;
        void AddHistory(string label,int side,int turn=0,int id=-1,Offering[] paid=null,ResolvedLink[] resolution=null)
        {
            if(history.Count==160){history.RemoveAt(0);if(stepLog>0)stepLog--;if(logFocus>=0)logFocus--;if(chainFocus>=0)chainFocus--;}
            history.Add((label,side,turn,id,paid,resolution));
        }
        void BeginHistory(Board first)
        {
            history.Clear();stepLog=0;logFocus=chainFocus=-1;
            Record(first);
        }
        void Record(Board state)
        {
            bool late=state.Over&&state.reason==OutOfTime;
            if(RoomStopped(state)&&(uint)state.winner<2)
                AddHistory(late?OutOfTime:"Xin thua ván này.",1-state.winner);
            // A final discard and the next draw share a Rust packet. Replay,
            // resume and live play must all show the discard on the old turn.
            int boundary=Array.FindIndex(state.cues,c=>c.kind=="turn");
            for(int n=0;n<state.cues.Length;n++){
                var evt=state.cues[n];
                // Without words of its own a cue only serves the scene.
                if(evt.kind is "sent" or "stopped" or "spared" or "changed"||evt.way=="alone"&&evt.text=="")continue;
                string label=evt.text;
                if(string.IsNullOrWhiteSpace(label))
                    label=evt.kind=="attack"?db.Name(evt.id)+" tấn công":evt.id>=0?db.Name(evt.id):null;
                if(string.IsNullOrEmpty(label))continue;
                bool shown=(evt.kind=="extra"||evt.kind=="summon")&&(uint)evt.id<db.cards.Length;
                int side=evt.kind=="finish"&&state.winner==-1?TieEvent:evt.side;
                int turn=n<boundary&&state.turn>1?state.turn-1:state.turn;
                AddHistory(label,side,turn,shown?evt.id:-1,shown?evt.paid:null);
            }
            if(state.resolution?.Length>0)
                AddHistory(state.resolution.Length>1?"Đã giải chuỗi":"Đã xử lý 1 mắt xích",ChainEvent,state.turn,resolution:state.resolution);
        }
        // Against the machine. In a room the host decides: see Concede.
        void Resign()
        {
            if(NetworkMatch||isReview||studying||dealing||Board.Over)return;
            FinishMoveSave();
            stage.CancelScene();waitingForSeal=false;
            Observe(Engine.Resign(Board.rev));
        }
        // Without its film, a step only puts the new table in place.
        void Observe(Packet next,bool film=true)
        {
            var prev=Board;
            packet=next;raisedIndex=-1;
            int told=eventsSeen;
            TellEvents(prev);
            // The rival's packets end a plan, too.
            KeepPlan();
            if(!film){
                // Giving up or running out of time adds no event. Whatever is told now got lost with the connection, and still belongs in the log.
                if(NetworkMatch&&RoomStopped(Board)&&told>=eventsSeen){Board.resolution=Array.Empty<ResolvedLink>();Board.cues=Array.Empty<Cue>();}
                stage.CancelScene();stage.ResetCompanions();stage.State(Board);GUIReset();Record(Board);wait=.18f;
                if(NetworkMatch&&RoomStopped(Board)&&!prev.Over&&!profile.shortEffects){stage.PlayEnding(Board);wait=0;}
                return;
            }
            bool focus=isReview||!profile.shortEffects;
            stage.AnswerComes=Board.chain.Length>0&&!Board.Over&&!NetworkMatch&&!Training&&!studying&&(isReview?playingReplay&&Board.rev<endStep:Board.actor==1);
            stage.AskComes=Asks;
            stage.Play(prev,Board,focus,isReview);
            GUIReset();
            Record(Board);
            CreditTurn();
            if(!isReview&&!NetworkMatch){
                botFrames?.BeginSave();
                SaveMove();
                botFrames?.EndSave();
            }
            wait=isReview?.53f:Board.actor==1?.42f:.08f;
            if(Board.Over)wait=stage.Closing&&!isReview?0:.34f;
            if(isReview&&NextScene&&Board.rev==endStep)wait=Board.Over?1.95f:1.04f;
        }
        // A scene can close before the scheduled bot move. Drain the
        // native call while the plug-in is still loaded, even on early exit.
        void OnDisable()=>Engine.FinishThought();

        // Use the existing pause to prepare a choice. Only Bot applies it.
        void ConsiderBotChoice()
        {
            if(wait>.27f||wait<=.06f||isReview||NetworkMatch||studying||Training||
               moveSave!=null||needsSave||overlay!=Overlay.None||waitingForSeal||
               stage.Busy&&!stage.AwaitsAnswer||match?.level!=2||packet==null||packet.thought||Board.Over||Board.actor!=1||
               Timed&&match.clock[1]<1)return;
            botFrames?.BeginThought();
            Engine.Think(Board.rev,match.level,botFrames);
            packet.thought=true;
            botFrames?.EndThought();
        }
        void Advance(float dt)
        {
            if(wait>0){
                ConsiderBotChoice();
                wait-=dt;return;
            }
            if(moveSave!=null||StudyAdvance())return;
            Coach();
            if(Training&&trainingNotice!=null){
                if(saveIssue==null){Tell(trainingNotice,4.2f);arenaNotice=true;}
                trainingNotice=null;
            }
            if(isReview){
                if(Board.rev>=endStep){
                    if(NextScene&&playingReplay){
                        float speed=rate;
                        PlayClip(runAt+1,true);
                        rate=speed;
                    }else playingReplay=false;
                    return;
                }
                if(playingReplay)Step(1,true);
                return;
            }
            if(Board.Over){
                if(!showResult){
                    showResult=true;
                    if(!NetworkMatch&&!savedAtEnd)SaveGame();
                    if(stage.Announced(Board))return;
                    for(int k=0;k<2;k++)stage.pets[k].React(Board.winner<0?"tap":Board.winner==k?"win":"lose");
                    audioBus.Cue(DuelAudio.ResultCue(Board.winner));
                }
            }else if(SkippedReply>=0){wait=.15f;Answer(SkippedReply);}
            else if(Planned>=0){int n=Planned;plan.sent=true;Answer(n);}
            else if(!NetworkMatch&&Board.actor==1){
                botFrames?.BeginBatch();
                var next=BotMove();
                botFrames?.BeginObserve();
                Observe(next);
                botFrames?.EndBatch();
            }
        }
        bool Ongoing(string file)=>OngoingMatch(file)!=null;
        MatchFile OngoingMatch(string file)
        {
            if(!Journal.Has(file))return null;
            try{
                var loaded=ReadMatch(file,out var saved);
                return loaded!=null&&!saved.Over?loaded:null;
            }catch(Exception){return null;}
        }
    }
}
