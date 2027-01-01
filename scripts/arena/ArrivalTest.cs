using System;
using System.IO;
using System.Collections.Generic;
using MemeDuel;

// No player, graphics context, audio device or writes to the game asset store.
public static class ArrivalTest
{
    const int Rate=48000;
    static void Need(bool condition,string message)
    {
        if(!condition)throw new InvalidOperationException(message);
    }
    static void Near(float a,float b,string label)=>Need(Math.Abs(a-b)<.0001f,label);

    static float[] Source(string folder,int take,string stem="trung")
    {
        if(string.IsNullOrEmpty(folder)){
            // Isolated contact at the expected peak. Keep the right channel silent to
            // check the return path and prevent stereo crosstalk.
            var impulse=new float[Rate];impulse[stem=="trung"?0:2*(int)(Rate*.19f)]=.92f;
            return impulse;
        }
        var data=File.ReadAllBytes(Path.Combine(folder,stem+"-"+take+".wav"));
        int channels=BitConverter.ToInt16(data,22);
        Need((channels==1||channels==2)&&BitConverter.ToInt16(data,20)==1&&
             BitConverter.ToInt32(data,24)==Rate&&BitConverter.ToInt16(data,34)==16&&
             BitConverter.ToInt32(data,40)==data.Length-44,"expected packed 16-bit PCM");
        var stereo=new float[(data.Length-44)/channels];
        for(int f=0;f<stereo.Length/2;f++)
            for(int c=0;c<2;c++)
                stereo[2*f+c]=BitConverter.ToInt16(data,44+2*(f*channels+(c%channels)))/32768f;
        return stereo;
    }

    public static float[] Render(string folder,int voice)
    {
        var shape=LandingSound.Get(voice);
        return LandingSound.Render(Source(folder,shape.Take),Rate,shape);
    }

    public static float[] Strike(string folder,int voice,int take)
    {
        var raw=Source(folder,take,StrikeSound.Stem(voice));
        return StrikeSound.Render(raw,Rate,voice);
    }

    static void StrikeTests(string folder)
    {
        var keys=new HashSet<string>();
        var horn=Source(folder,1,"m-coi");
        var answer=StrikeSound.Answer(horn,Rate);
        Need(answer.Length>0&&StrikeTiming.HornAt+answer.Length/(2f*Rate)<new StrikeTiming(true,true,true,true).CountAt,
            "the last blow and counter have their own windows");
        for(int n=0;n<answer.Length;n++){
            if(n<2*Rate*.37f)Near(answer[n],horn[n]*.46f,"reduced horn onset");
            Need(Math.Abs(answer[n])<=Math.Abs(horn[n])*.46f+.00001f,"no boost on the tail");
        }
        Near(answer[answer.Length-2],0,"left tail");
        Near(answer[answer.Length-1],0,"right tail");
        float lastDuck=0;
        var tailEnergy=new double[2];
        for(int v=StrikeSound.Card;v<=StrikeSound.Final;v++){
            var shape=StrikeSound.Get(v);
            // The last blow starts .19 s early and holds the music until the collapse is heard, .60 s before its big fall.
            float collapse=.19f+new StrikeTiming(true,true,true,true).Tail+StrikeTiming.CollapseAt-.60f;
            Need(shape.Duck>lastDuck&&(v==StrikeSound.Final?shape.Duck>collapse&&shape.Duck<collapse+.2f:shape.Duck<1),"independent music recovery");
            lastDuck=shape.Duck;
            foreach(string key in new[]{"slam","directHit","finishHit","quake","attack"}){
                string expected=v==StrikeSound.Card?"slam":v==StrikeSound.Final?"finishHit":"directHit";
                Need(StrikeSound.Applies(key,v)==(key==expected)&&!StrikeSound.Applies(key,0),"cue mapping");
            }
            int contact=v==StrikeSound.Card?0:Rate*19/100;
            for(int take=1;take<=StrikeSound.Takes(v);take++){
                Need(keys.Add(StrikeSound.Key(v,take)),"duplicate cached sound");
                var raw=Source(folder,take,StrikeSound.Stem(v));
                var copy=(float[])raw.Clone();
                var a=StrikeSound.Render(raw,Rate,v);
                var b=Strike(folder,v,take);
                Need(a.Length==raw.Length&&b.Length==a.Length,"unaltered cue length");
                float peak=0;
                int at=0;
                double tail=0;
                for(int s=0;s<a.Length;s++){
                    float x=Math.Abs(a[s]);
                    if(peak<x){peak=x;at=s/2;}
                    Need(a[s]==b[s]&&raw[s]==copy[s]&&x<=.9001f,"stable battle sound");
                    if(string.IsNullOrEmpty(folder)&&s%2==1)Need(x==0,"battle crosstalk");
                    if(s/2>contact+Rate/9)tail+=x*x;
                }
                Need(peak>.3f&&Math.Abs(at-contact)<=Rate/200,"contact "+v+"-"+take+" at "+at);
                Need(a[a.Length-1]==0&&a[a.Length-2]==0,"rest after hit");
                if(v!=StrikeSound.Card&&!string.IsNullOrEmpty(folder)){
                    Need(tail>tailEnergy[take-1],"progressive decay "+v+"-"+take);
                    tailEnergy[take-1]=tail;
                }
            }
        }
        Need(keys.Count==9,"complete set of battle voices");
    }

    static void CheckStrikeTiming()
    {
        Need(!default(StrikeTiming).Full,"compact attacks have no extended timing");
        foreach(bool direct in new[]{false,true})
        foreach(bool last in new[]{false,true})
        foreach(bool broken in new[]{false,true}){
            var scene=new StrikeTiming(direct,last,broken,true);
            Need(scene.Full&&scene.WindUp>.64f&&scene.WindUp<.87f,"anticipation");
            // The last blow still counts while the cards break, but not when the table falls.
            Need(scene.CountAt>=1.09f&&scene.CountEnd+.06f<scene.Tail+(last?StrikeTiming.CollapseAt:0),"room to read the count");
            if(broken)Need(StrikeTiming.Split+.66f<=scene.Tail,"room for broken cards");
            float word=scene.Tail+StrikeTiming.VerdictAt;
            if(last)Need(word>5.5f&&word<6.1f&&word-(scene.Tail+StrikeTiming.StillAt)>=1.49f,"quiet before result");
            Near(scene.DirectPose(scene.WindUp,.46f),.46f,"pose reaches contact");
            Near(scene.DirectPose(scene.Duration,.46f),1,"attacker is home");
            foreach(float fps in new[]{12f,18f,24f,30f,60f,144f})
            foreach(float speed in new[]{.5f,1,1.5f,2}){
                float prev=0,ruin=0,dt=speed/fps;
                bool hit=false,count=false;
                for(float time=0;time<scene.Duration+StrikeTiming.VerdictAt;time+=dt){
                    float pose=scene.DirectPose(time,.46f);
                    Need(pose>=prev&&pose<=1,"pose moves forward");
                    prev=pose;
                    if(pose>=.46f)hit=true;
                    if(time<scene.Duration&&time>=scene.WindUp+scene.CountAt)count=true;
                    if(time<scene.Duration)continue;
                    float progress=StrikeTiming.RuinTime(time-scene.Duration,1.42f,3.82f);
                    Need(progress>=ruin&&progress<=3.82f,"collapse stays monotonic");
                    ruin=progress;
                }
                Need(hit&&count&&ruin==3.82f,"all stages sampled");
            }
        }
    }

    public static int Check(string folder)
    {
        CheckStrikeTiming();
        var seen=new HashSet<int>();
        var frames=new HashSet<int>();
        for(int i=0;i<LandingSound.Count;i++){
            var cut=SummonTiming.For(Math.Min(i,6),i==6,false);
            var moving=SummonTiming.For(Math.Min(i,6),i==6,true);
            for(int n=0;n<=8;n++){
                var group=SummonTiming.For(Math.Min(i,6),i==6,false,n);
                float extra=n==0?0:(12+3*Math.Min(5,n-1))/30f;
                if(n>0){
                    float scale=cut.Open/1.25f;
                    float still=(SummonTiming.Rise+(n-1)*SummonTiming.Offset)*scale;
                    float fold=SummonTiming.Fold(group.Voice==3)*scale+extra;
                    Near(group.ArtTime(still),cut.ArtTime(still),"last partner arrives at speed");
                    Near(group.ArtTime(fold),cut.ArtTime(fold-extra),"fold starts at the original pose");
                    Need(fold-still>=(n==1?.67f:n==2?.75f:.78f),"complete partner row visible");
                    for(int f=1;f<=170;f++){
                        float t=f*group.Contact/170;
                        Need(group.ArtTime(t)>group.ArtTime((f-1)*group.Contact/170),"no frozen frame");
                    }
                }
                Near(group.Contact,cut.Contact+extra,"extra reading frames");
                Near(group.Open,cut.Open+extra,"only the partner row is extended");
                Near(group.ArtTime(group.Descent),3.048f,"aligned descent");
                Near(SummonTiming.For(Math.Min(i,6),i==6,true,n).Contact,moving.Contact,"no clip drift");
            }
            Need(seen.Add(cut.Voice)&&cut.Voice==i+1,"unique gestures");
            Need(frames.Add((int)Math.Round(cut.Contact*30)),"distinct contacts");
            Need(cut.Open>.96f&&cut.Read>=1.28f&&cut.Fall>=.4f,"lead, dwell and fall");
            Near(cut.ArtTime(cut.Open),1.25f,"on reveal");
            Near(cut.ArtTime(cut.Descent),3.048f,"leave portrait");
            Near(cut.ArtTime(cut.Contact),3.59f,"contact");
            for(int sample=0;sample<=450;sample++){
                float t=sample*.01f;
                Near(moving.ArtTime(t),t,"unchanged moving print clock");
                Need(cut.ArtTime(t+.01f)>cut.ArtTime(t),"clock must advance");
            }
            foreach(var hz in new[]{24,30,60,75,120,144}){
                foreach(var rate in new[]{.75f,1f,1.5f,2f}){
                    float frame=rate/hz;
                    float at=(float)Math.Ceiling((cut.Open-.96f)/frame)*frame;
                    Need(Math.Abs(at+.96f-cut.Open)<=frame+.0001f,"audio within one update");
                }
            }
            var shape=LandingSound.Get(cut.Voice);
            Need(shape.Duck>0&&shape.Duck<=.6f&&shape.Take>=1&&shape.Take<=3,"approved shape");
            var raw=Source(folder,shape.Take);
            var copy=(float[])raw.Clone();
            var mixed=LandingSound.Render(raw,Rate,shape);
            var again=Render(folder,cut.Voice);
            Need(mixed.Length==raw.Length&&again.Length==mixed.Length,"no delayed cue");
            int first=-1;float peak=0;
            for(int s=0;s<mixed.Length;s++){
                float x=Math.Abs(mixed[s]);
                if(x>.01f&&first<0)first=s;
                if(peak<x)peak=x;
                Need(raw[s]==copy[s]&&mixed[s]==again[s]&&x<=.9f,"determinism and peak");
                if(string.IsNullOrEmpty(folder)&&s%2==1)Need(x==0,"right channel leakage");
            }
            Need(peak>.3f&&first>=0&&first<Rate/100,"onset within 5 ms");
            Need(Math.Abs(mixed[mixed.Length-1])<.00001f,"end at rest");
        }
        StrikeTests(folder);
        return frames.Count;
    }

    // check-arrivals.ps1 passes the folder with the real sounds, if any, before its scratch folder.
    static void Main(string[] args)
    {
        int count=Check("");
        if(args.Length>1)Need(Check(args[0])==count,"voice count");
        Console.WriteLine($"PASS arrivals · {count} gestures · phase, strikes and quiet verdict · 6 frame rates · 4 playback speeds · 9 battle voices · audio onsets and peaks");
    }
}
