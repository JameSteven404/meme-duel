using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using MemeDuel;

// The ribbon of an arrival tells the card's family and type apart, and the leap never jerks.
static class LookTest
{
    static void Need(bool ok,string what){if(!ok)throw new InvalidOperationException(what);}
    static double Linear(int c){double v=c/255.0;return v<=.04045?v/12.92:Math.Pow((v+.055)/1.055,2.4);}
    static double Light(int rgb)=>.2126*Linear(rgb>>16&255)+.7152*Linear(rgb>>8&255)+.0722*Linear(rgb&255);
    static double Contrast(int a,int b){double x=Light(a)+.05,y=Light(b)+.05;return Math.Max(x,y)/Math.Min(x,y);}
    static double[] Lab(int rgb)
    {
        double r=Linear(rgb>>16&255),g=Linear(rgb>>8&255),b=Linear(rgb&255);
        double F(double v)=>v>.008856?Math.Pow(v,1/3.0):7.787*v+16/116.0;
        double x=F((.4124*r+.3576*g+.1805*b)/.9505),y=F(.2126*r+.7152*g+.0722*b),z=F((.0193*r+.1192*g+.9505*b)/1.089);
        return new[]{116*y-16,500*(x-y),200*(y-z)};
    }
    static double Far(int a,int b){var p=Lab(a);var q=Lab(b);return Math.Sqrt(p.Zip(q,(u,v)=>(u-v)*(u-v)).Sum());}

    public static string Run(string root)
    {
        string source=File.ReadAllText(Path.Combine(root,"arena/data/source.json"));
        var families=Regex.Matches(source,"\"family\": ?\"([^\"]+)\"").Select(m=>m.Groups[1].Value).Distinct().OrderBy(f=>f).ToArray();
        Need(families.Length>=35,"families read "+families.Length);
        foreach(var f in families){
            Need(SummonLook.Knows(f),"no ribbon colour for "+f);
            var (main,accent,_)=SummonLook.Of(f);
            Need(Contrast(main,0xffffff)>=3.5,$"white name on {f} {Contrast(main,0xffffff):0.0}");
            Need(Contrast(main,accent)>=1.6,$"pattern on {f} {Contrast(main,accent):0.0}");
        }
        for(int i=0;i<families.Length;i++)for(int j=0;j<i;j++){
            var a=SummonLook.Of(families[i]);var b=SummonLook.Of(families[j]);
            double far=Far(a.main,b.main)+.6*Far(a.accent,b.accent);
            Need(far>=38,$"{families[i]} and {families[j]} look alike {far:0}");
        }
        var signs=File.ReadLines(Path.Combine(root,"arena/data/strategy.tsv")).Skip(1).Where(l=>l.Length>0).Select(l=>l.Split('\t'))
            .Select(r=>(motif:r[1],sign:SummonLook.Of(r[0]).motif)).Distinct().ToArray();
        Need(signs.Length==7&&signs.Select(p=>p.sign).Distinct().Count()==7&&signs.All(p=>p.sign>0),"one sign for each kind of deck "+signs.Length);
        var kinds=new[]{("normal",false),("effect",false),("effect",true),("fusion",false),("synchro",false),("xyz",false),("link",false),("ritual",false)};
        Need(kinds.Select(k=>SummonLook.CutOf(k.Item1,k.Item2)).Distinct().Count()==8,"every type opens its own way");
        var half=new HashSet<string>();
        foreach(var (style,tuner) in kinds){
            var cut=SummonLook.CutOf(style,tuner);
            float Area(float t)=>Enumerable.Range(0,SummonLook.Pieces(cut)).Select(i=>SummonLook.Piece(cut,i,t))
                .Sum(p=>Math.Max(0,Math.Min(1,p.x1)-Math.Max(0,p.x0))*Math.Max(0,Math.Min(.5f,p.y1)-Math.Max(-.5f,p.y0)));
            Need(Area(0)<.001f&&Math.Abs(Area(.6f)-1)<.001f,cut+" opens from nothing to the whole ribbon "+Area(0)+" "+Area(.6f));
            half.Add(string.Join(" ",Enumerable.Range(0,SummonLook.Pieces(cut)).Select(i=>SummonLook.Piece(cut,i,.1f).ToString())));
        }
        Need(half.Count==8,"no two types open alike");
        // The flight of the figure, on a clock four times finer than the screen.
        const float up=.18f,fall=1.53f,end=1.95f,dt=1/240f;
        Need(LeapPath.Out(up-.01f,up)==0&&Math.Abs(LeapPath.Out(fall,up)-1)<.002f,"from the window to full size");
        Need(LeapPath.Home(fall,fall,end)==0&&Math.Abs(LeapPath.Home(end,fall,end)-1)<.0001f,"and back to the card");
        float peak=0,dip=0;
        foreach(Func<float,float> path in new Func<float,float>[]{t=>LeapPath.Out(t,up),t=>LeapPath.Home(t,fall,end),t=>.2f*LeapPath.Arc(t,up,.4f)}){
            float speed=0;
            for(float t=0;t<end-2*dt;t+=dt){
                float now=(path(t+dt)-path(t))/dt;
                // The old jump went from rest to full speed within one frame: 7.8 a second.
                Need(Math.Abs(now-speed)<1.05f,$"a jerk of {now-speed:0.00} at {t:0.000}");
                speed=now;
            }
        }
        for(float t=0;t<end;t+=dt){peak=Math.Max(peak,LeapPath.Out(t,up));dip=Math.Min(dip,LeapPath.Home(t,fall,end));}
        Need(peak>1.01f&&peak<1.05f&&dip<-.03f&&dip>-.12f,"a little too far, then a wind-up "+peak+" "+dip);
        return families.Length+" families, 8 types, 7 signs, smooth leap";
    }
}
