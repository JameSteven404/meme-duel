using System;
using System.Collections;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class Prints
    {
        internal int CachedForBotAudit=>cache.Count;
        internal int SpareForBotAudit=>unusedFaces.Count;
    }
    internal sealed partial class DuelClient
    {
        BotFrameRecorder botFrames;

        IEnumerator BotFramesTest()
        {
            Verify(isAudit&&page==Place.Home&&Time.captureFramerate==0&&Journal.Root==Path.Combine(audit,"profile"),
                "isolated real-time bot benchmark");
            // Avoid the text and rectangle logs used by the screenshot tests.
            G.Inspected=null;
            G.Drawn=null;
            G.Probe=noPointer;
            yield return MatchPrepared();
            const int level=2;
            const uint seed=161017;
            int rounds=int.TryParse(Option("-rounds"),out int count)?Mathf.Clamp(count,1,6):1;
            var log=new BotFrameRecorder(rounds);
            string previous=null;
            Debug.Log($"Bot frames • {Screen.width}x{Screen.height}, target={Application.targetFrameRate}, vSync={QualitySettings.vSyncCount}");
            for(int round=1;round<=rounds;round++){
                // Same deck pair, first seat and seed as game 1 (zero-based) in bot_abi.py.
                curatedMatch=false;profile.custom=null;
                profile.home=db.Preset("ca-khia");profile.away=db.Preset("mixi");
                profile.difficulty=level;opener=1;seedForTest=seed;
                StartGame(-1,true);
                Verify(page==Place.Arena&&!NetworkMatch&&!isReview&&Board.rev==0&&match.level==level&&
                    match.tape.seed==seed&&match.tape.first==1&&match.tape.decks[0].id=="ca-khia"&&
                    match.tape.decks[1].id=="mixi"&&!profile.shortEffects&&!profile.reduced&&!profile.untimed,
                    "fresh level 2 match with normal clocks and scenes");
                int before=log.Batches,answers=log.Count,thoughts=log.Thoughts,hints=0;
                bool queuedEnd=false;
                botFrames=log;
                try{
                    log.StartRound();
                    while(!showResult){
                        Verify(page==Place.Arena&&Board.rev<4000&&saveIssue==null,"live bot match");
                        bool hint=canPlay&&!waiting&&!waitingForSeal&&moveSave==null&&SkippedReply<0&&Planned<0;
                        string phase=hint?"hint":dealing?"deal":stage.Busy||waitingForSeal?"scene":
                            moveSave!=null?"save":wait>0?"wait":"idle";
                        int rev=Board.rev;
                        log.BeginFrame(round,Time.frameCount+1,Board.turn,Board.actor,rev,eventsSeen,phase);
                        if(hint){
                            Answer(Engine.Hint());
                            Verify(Board.rev==rev+1,"one legal hinted move");
                            hints++;
                        }
                        // Only normal Update advances the machine, clock, scenes and saves.
                        yield return Drawn;
                        log.EndFrame(Time.frameCount,Board.rev,eventsSeen,moveSave!=null);
                        if(Board.Over&&Board.rev>rev){
                            queuedEnd=moveSave!=null&&resultWrite!=null;
                            Verify(queuedEnd,"the last move also leaves disk writes to the worker");
                        }
                    }
                }finally{botFrames=null;}
                FinishMoveSave();
                Verify(hints>0&&log.Batches>before&&Board.Over&&queuedEnd&&!needsSave&&saveIssue==null&&
                    savedAtEnd&&recordedAtEnd&&resultWrite==null,"bot moves and durable result");
                Verify(log.Count-answers>log.Batches-before,"at least one multi-answer batch");
                Verify(!prints.ReadingFaces,"no work left after the match");
                if(round==1&&SystemInfo.graphicsMemorySize>=4096)
                    Verify(prints.PreparedFaces>0&&prints.PreparedFaces<=76,"bounded, local texture preparation");
                Debug.Log($"Prints • round={round}, prepared={prints.PreparedFaces}, cached={prints.CachedForBotAudit}");
                Verify(log.Thoughts>thoughts&&log.Thoughts-thoughts<=log.Batches-before,"separate idle updates for level 2 decisions");
                var saved=Journal.Read<MatchFile>(ActiveFile);
                Verify(saved.level==level&&saved.tape.Length==Board.rev&&!saved.tape.late,"complete level 2 tape");
                var replay=Engine.Review(saved.tape,Board.rev);
                Verify(JsonUtility.ToJson(replay.view)==JsonUtility.ToJson(packet.view),"same final board on replay");
                string tape=JsonUtility.ToJson(saved.tape);
                Verify(Journal.Read<MatchFile>("last") is MatchFile last&&JsonUtility.ToJson(last.tape)==tape,
                    "latest replay holds the committed tape");
                Verify(previous==null||previous==tape,"same moves with the same seed");
                previous=tape;
                if(round<rounds){
                    int beforeExit=prints.CachedForBotAudit,spare=prints.SpareForBotAudit;
                    Home();
                    Verify(!prints.ReadingFaces&&prints.SpareForBotAudit==0&&prints.CachedForBotAudit<=beforeExit,
                        "unseen faces released on leaving a duel");
                    Debug.Log($"Prints • unseen={spare}, after leaving={prints.CachedForBotAudit}");
                    yield return Drawn;
                }
            }
            log.Write(audit,level,seed);
            sampleCount=log.Batches;
            Debug.Log($"Bot frames • rounds={rounds}, batches={sampleCount}, native={log.Count}, prepared={log.Thoughts}");
        }
    }
}
