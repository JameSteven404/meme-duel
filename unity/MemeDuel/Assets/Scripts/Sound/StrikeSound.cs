using System;

namespace MemeDuel
{
    // Each battle cue uses its own original take. Render on the loader thread.
    // Keep the 190 ms approach of the two direct hits exactly where it was.
    internal static class StrikeSound
    {
        internal const int Card=LandingSound.Count+1,Away=Card+1,Home=Card+2,Final=Card+3;
        internal static bool Applies(string cue,int voice)=>cue switch{
            "slam"=>voice==Card,
            "directHit"=>voice==Away||voice==Home,
            "finishHit"=>voice==Final,
            _=>false
        };

        internal readonly struct Shape
        {
            internal readonly float Low,Body,Edge,Hold,Release,Peak,Duck;
            internal Shape(float low,float body,float edge,float hold,float release,float peak,float duck)
            {
                Low=low;Body=body;Edge=edge;Hold=hold;Release=release;Peak=peak;Duck=duck;
            }
        }

        // Small and dry on the table. An outgoing strike has a harder edge.
        // The close one has more body and a longer tail. Leave the widest
        // band and the longest ring for a single decisive collision. That one
        // keeps the music down until the collapse of the table takes over.
        internal static Shape Get(int voice)=>voice switch{
            Card=>new Shape(.42f,1.05f,1.03f,.017f,.085f,.67f,.26f),
            Away=>new Shape(.53f,1.13f,1.17f,.038f,.15f,.77f,.44f),
            Home=>new Shape(.77f,1.17f,.77f,.057f,.23f,.81f,.58f),
            Final=>new Shape(.91f,1.23f,1.11f,.094f,.54f,.89f,2.7f),
            _=>throw new ArgumentOutOfRangeException(nameof(voice))
        };
        internal static int Takes(int voice)=>voice==Card?3:2;
        internal static string Stem(int voice)=>voice==Card?"trung":"danh-thang";
        internal static string Key(int voice,int take)=>"strike "+voice+"-"+take;

        // From the approved horn. Keep both short calls and fade out the
        // sustained note. No pitch shift or stretching at the scene boundary.
        internal static float[] Answer(float[] stereo,int rate)
        {
            const float gain=.46f;
            int end=Math.Min(stereo.Length/2,(int)(rate*.70f));
            int start=Math.Min(end-1,(int)(rate*.39f));
            var output=new float[end*2];
            for(int f=0;f<end;f++){
                float x=Math.Max(0,f-start)/(float)Math.Max(1,end-1-start);
                float level=gain*(1-x*x*(3-2*x));
                output[2*f]=stereo[2*f]*level;
                output[2*f+1]=stereo[2*f+1]*level;
            }
            return output;
        }

        internal static float[] Render(float[] stereo,int rate,int voice)
        {
            if(rate<=0||stereo==null||stereo.Length<2||(stereo.Length&1)!=0)
                throw new ArgumentException("Expected stereo PCM.");
            var shape=Get(voice);
            var lowPole=(float)(1-Math.Exp(-2*Math.PI*182/rate));
            var highPole=(float)(1-Math.Exp(-2*Math.PI*2120/rate));
            int releaseAt=(int)Math.Round(((voice==Card?0:.19)+shape.Hold)*rate);
            float decay=(float)Math.Exp(-1/(rate*shape.Release));
            float peak=0;
            var output=new float[stereo.Length];
            for(int ch=0;ch<2;ch++){
                float bass=0,body=0,tail=1;
                for(int i=ch;i<stereo.Length;i+=2){
                    float x=stereo[i];
                    bass+=lowPole*(x-bass);
                    body+=highPole*(x-body);
                    if(i/2>=releaseAt)tail*=decay;
                    float gain=Math.Min(1,(stereo.Length/2-1-i/2)/(rate*.009f))*tail;
                    float value=(shape.Low*bass+shape.Body*(body-bass)+shape.Edge*(x-body))*gain;
                    output[i]=value;
                    peak=Math.Max(peak,Math.Abs(value));
                }
            }
            float trim=shape.Peak/Math.Max(.75f,peak);
            for(int i=0;i<output.Length;i++)output[i]*=trim;
            return output;
        }
    }
}
