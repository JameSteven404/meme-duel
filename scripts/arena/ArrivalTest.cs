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
        float lastDuck=0;
        var tailEnergy=new double[2];
        for(int v=StrikeSound.Card;v<=StrikeSound.Final;v++){
            var shape=StrikeSound.Get(v);
            Need(shape.Duck>lastDuck&&shape.Duck<1,"independent music recovery");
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

    public static int Check(string folder)
    {
        var seen=new HashSet<int>();
        var frames=new HashSet<int>();
        for(int i=0;i<LandingSound.Count;i++){
            var cut=SummonTiming.For(Math.Min(i,6),i==6,false);
            var moving=SummonTiming.For(Math.Min(i,6),i==6,true);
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
}
