using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Clock=System.Diagnostics.Stopwatch;
using static System.FormattableString;

namespace MemeDuel
{
    // Created only by -scenario botframes. Keep the measured path free of log
    // strings and file I/O. The probe gets counts and timings, never an answer.
    internal sealed class BotFrameRecorder
    {
        struct Frame
        {
            internal int round,frame,turn,actor,from,to,seen,events,calls,gc,botGc,queued;
            internal long wall,batch,move,save,thread,request,decode,json,map,think;
            internal string phase;
        }
        struct Call
        {
            internal int round,frame,rev;
            internal long request,decode,json,map;
        }

        readonly List<Frame> frames;
        readonly List<Call> calls=new List<Call>(1024);
        Frame row;
        long lastFrame,batchStart,saveStart,threadStart,requestStart,decodeStart,jsonStart,mapStart;
        int lastGc,botGc;
        bool inBatch;
        long thinkingAt;
        readonly List<(long run,long join)> prepared=new List<(long,long)>();
        internal void CompletedThought(long runTicks,long joinTicks)
        {
            if(runTicks<0||joinTicks<0||prepared.Count>=Thoughts)
                throw new InvalidOperationException("Unexpected bot preparation completion");
            prepared.Add((runTicks,joinTicks));
        }
        internal int Thoughts {get;private set;}
        internal int Count=>calls.Count;
        internal int Batches{get;private set;}

        internal BotFrameRecorder(int rounds)
        {
            frames=new List<Frame>(32768*rounds);
            // Resolve the Windows timing functions before the first decision.
            PerformanceRecorder.Windows.Cpu(out _,out _,out _);
        }

        internal void StartRound()
        {
            lastGc=GC.CollectionCount(0);
            lastFrame=Clock.GetTimestamp();
        }
        internal void BeginFrame(int round,int frame,int turn,int actor,int rev,int seen,string phase)
        {
            row=new Frame{round=round,frame=frame,turn=turn,actor=actor,from=rev,seen=seen,phase=phase,thread=-1};
        }
        internal void BeginThought()
        {
            if(inBatch||row.calls!=0||row.actor!=1||row.think!=0)
                throw new InvalidOperationException("Unexpected bot preparation");
            thinkingAt=Clock.GetTimestamp();
        }
        internal void EndThought()
        {
            row.think=Clock.GetTimestamp()-thinkingAt;
            row.phase="think";
            Thoughts++;
        }
        internal void BeginBatch()
        {
            if(inBatch||row.calls!=0||row.actor!=1)throw new InvalidOperationException("Unexpected bot frame");
            inBatch=true;
            row.save=-1;
            PerformanceRecorder.Windows.Cpu(out _,out threadStart,out _);
            botGc=GC.CollectionCount(0);
            batchStart=Clock.GetTimestamp();
        }
        internal void BeginRequest()=>requestStart=Clock.GetTimestamp();
        internal void BeginDecode()=>decodeStart=Clock.GetTimestamp();
        internal void BeginJson()=>jsonStart=Clock.GetTimestamp();
        internal void BeginMap()=>mapStart=Clock.GetTimestamp();
        internal void EndCall(int revision)
        {
            long now=Clock.GetTimestamp();
            if(!inBatch||revision!=row.from+row.calls+1||requestStart<batchStart||
                decodeStart<requestStart||jsonStart<decodeStart||mapStart<jsonStart||now<mapStart)
                throw new InvalidOperationException("Unexpected bot reply or probe order");
            var call=new Call{round=row.round,frame=row.frame,rev=revision,
                request=decodeStart-requestStart,decode=jsonStart-decodeStart,json=mapStart-jsonStart,map=now-mapStart};
            calls.Add(call);
            row.calls++;
            row.request+=call.request;
            row.decode+=call.decode;
            row.json+=call.json;
            row.map+=call.map;
        }
        internal void BeginObserve()=>row.move=Clock.GetTimestamp()-batchStart;
        // SaveMove also runs after human input. Only include it inside a bot batch.
        internal void BeginSave(){if(inBatch)saveStart=Clock.GetTimestamp();}
        internal void EndSave(){if(inBatch)row.save=Clock.GetTimestamp()-saveStart;}
        internal void EndBatch()
        {
            row.batch=Clock.GetTimestamp()-batchStart;
            row.botGc=GC.CollectionCount(0)-botGc;
            PerformanceRecorder.Windows.Cpu(out _,out long thread,out _);
            row.thread=threadStart>=0&&thread>=threadStart?thread-threadStart:-1;
            if(!inBatch||row.calls<1||row.calls>61||row.save<0||saveStart<batchStart+row.move||
                row.move<row.request+row.decode+row.json+row.map||row.batch<row.move+row.save)
                throw new InvalidOperationException("Incomplete bot batch");
            row.phase="bot";
            inBatch=false;
            Batches++;
        }
        internal void EndFrame(int frame,int rev,int events,bool pending)
        {
            long now=Clock.GetTimestamp();
            int gc=GC.CollectionCount(0);
            row.wall=now-lastFrame;
            row.gc=gc-lastGc;
            lastFrame=now;
            lastGc=gc;
            row.to=rev;
            row.events=events;
            row.queued=pending?1:0;
            if(row.think>0&&(row.from!=rev||row.calls!=0||row.seen!=events||row.wall<row.think))
                throw new InvalidOperationException("Preparing a reply changed the visible state");
            if(inBatch||frame!=row.frame||row.wall<row.batch||
                (row.actor==1?rev-row.from!=row.calls:rev<row.from||rev>row.from+1))
                throw new InvalidOperationException("Missed frame or unexpected change of revision");
            if(row.calls==0&&row.from!=rev&&row.phase!="hint")row.phase="auto";
            frames.Add(row);
        }

        static double Ms(long ticks)=>1000.0*ticks/Clock.Frequency;
        static void Summary(TextWriter csv,string name,IEnumerable<long> samples)
        {
            var ticks=samples.ToArray();
            if(ticks.Length==0)throw new InvalidOperationException("No samples for "+name);
            Array.Sort(ticks);
            double P(int percent)=>Ms(ticks[(ticks.Length*percent+99)/100-1]);
            int Over(int hz)=>ticks.Count(t=>t>Clock.Frequency/(double)hz);
            csv.WriteLine(Invariant($"{name},{ticks.Length},{P(50):F4},{P(95):F4},{P(99):F4},{P(100):F4},{Over(60)},{Over(30)}"));
        }
        internal void Write(string directory,int level,uint seed)
        {
            using(var csv=new StreamWriter(Path.Combine(directory,"bot-frames.csv"))){
                csv.WriteLine("round,level,seed,frame,phase,turn,actor,from_rev,to_rev,seen_before,events_after,calls,gc,bot_gc,save_pending,wall_ms,batch_ms,thread_ms,move_ms,request_ms,decode_ms,json_ms,map_ms,observe_ex_save_ms,save_ms,think_ms");
                foreach(var f in frames){
                    double thread=f.thread<0?-1:f.thread/10000.0;
                    csv.Write(Invariant($"{f.round},{level},{seed},{f.frame},{f.phase},{f.turn},{f.actor},{f.from},{f.to},{f.seen},{f.events},{f.calls},{f.gc},{f.botGc},{f.queued},"));
                    csv.WriteLine(Invariant($"{Ms(f.wall):F4},{Ms(f.batch):F4},{thread:F4},{Ms(f.move):F4},{Ms(f.request):F4},{Ms(f.decode):F4},{Ms(f.json):F4},{Ms(f.map):F4},{Ms(f.batch-f.move-f.save):F4},{Ms(f.save):F4},{Ms(f.think):F4}"));
                }
            }
            using(var csv=new StreamWriter(Path.Combine(directory,"bot-calls.csv"))){
                csv.WriteLine("round,frame,to_rev,request_ms,decode_ms,json_ms,map_ms");
                foreach(var c in calls)
                    csv.WriteLine(Invariant($"{c.round},{c.frame},{c.rev},{Ms(c.request):F4},{Ms(c.decode):F4},{Ms(c.json):F4},{Ms(c.map):F4}"));
            }
            using(var csv=new StreamWriter(Path.Combine(directory,"bot-summary.csv"))){
                csv.WriteLine("metric,n,p50_ms,p95_ms,p99_ms,max_ms,over_60hz,over_30hz");
                var bot=frames.Where(f=>f.calls>0).ToArray();
                var thought=frames.Where(f=>f.think>0).ToArray();
                Summary(csv,"other_frames",frames.Where(f=>f.calls==0&&f.think==0).Select(f=>f.wall));
                if(thought.Length>0){
                    if(prepared.Count!=thought.Length||prepared.Count!=Thoughts)
                        throw new InvalidOperationException("Unfinished bot preparation");
                    Summary(csv,"think_frames",thought.Select(f=>f.wall));
                    // think_ms in the per-frame file still measures time on the UI thread.
                    Summary(csv,"think",thought.Select(f=>f.think));
                    Summary(csv,"think_worker",prepared.Select(p=>p.run));
                    Summary(csv,"think_join",prepared.Select(p=>p.join));
                }
                Summary(csv,"bot_frames",bot.Select(f=>f.wall));
                Summary(csv,"batch",bot.Select(f=>f.batch));
                Summary(csv,"move",bot.Select(f=>f.move));
                Summary(csv,"request",bot.Select(f=>f.request));
                Summary(csv,"decode",bot.Select(f=>f.decode));
                Summary(csv,"json",bot.Select(f=>f.json));
                Summary(csv,"map",bot.Select(f=>f.map));
                Summary(csv,"observe_ex_save",bot.Select(f=>f.batch-f.move-f.save));
                Summary(csv,"save",bot.Select(f=>f.save));
                Summary(csv,"one_request",calls.Select(c=>c.request));
            }
        }
    }
}
