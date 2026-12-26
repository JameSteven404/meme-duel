using System;

namespace MemeDuel
{
    // Render once in the existing audio loader, never on the mixer thread.
    // The same three approved "trung" takes also drive the unaltered battle hit.
    // Only their spectral balance, contact echoes and decay change at a landing.
    internal static class LandingSound
    {
        internal const int Count=8;
        internal readonly struct Shape
        {
            internal readonly int Take;
            internal readonly int Bounces;
            internal readonly float Bass,Body,Edge,Decay,Touch,Return,Level,Duck;
            internal Shape(int take,float bass,float body,float edge,float decay,float touch,float again,float level,float duck,int bounces=1)
            {
                Take=take;Bass=bass;Body=body;Edge=edge;Decay=decay;
                Touch=touch;Return=again;Level=level;Duck=duck;Bounces=bounces;
            }
        }
        // Decay is a time constant. Touch (milliseconds) is a quiet, damped
        // return from the same plate. Only the edge returns. The card stack
        // settles a second time and the shortest link damps almost at once.
        internal static Shape Get(int voice)=>voice switch{
            1=>new Shape(2,.65f,1.08f,1.09f,.32f,67,.31f,.80f,.36f,2),
            2=>new Shape(3,.51f,1.16f,1.24f,.23f,46,.23f,.75f,.30f),
            3=>new Shape(2,.58f,1.17f,1.06f,.16f,89,.55f,.81f,.39f,2),
            4=>new Shape(1,.59f,1.45f,1.11f,.61f,120,.15f,.86f,.50f,0),
            5=>new Shape(3,.39f,1.01f,1.18f,.086f,15,.07f,.70f,.22f,0),
            6=>new Shape(1,.48f,1.30f,1.17f,.26f,66,.25f,.77f,.35f),
            7=>new Shape(2,.43f,1.17f,1.10f,.14f,37,.14f,.73f,.26f),
            8=>new Shape(1,.65f,1.49f,1.13f,.43f,53,.30f,.89f,.56f),
            _=>throw new ArgumentOutOfRangeException(nameof(voice))
        };

        internal static float[] Render(float[] stereo,int rate,in Shape shape)
        {
            if(rate<=0||stereo==null||stereo.Length<2||(stereo.Length&1)!=0)
                throw new ArgumentException("Expected stereo PCM.");
            int delay=Math.Max(1,(int)Math.Round(shape.Touch*rate/1000.0))*2;
            float lowPole=(float)(1-Math.Exp(-2*Math.PI*178/rate));
            float highPole=(float)(1-Math.Exp(-2*Math.PI*1580/rate));
            float release=(float)Math.Exp(-1/(rate*shape.Decay));
            int echoCount=shape.Bounces==0?0:Math.Min(stereo.Length,(int)(rate*.185f)*2);
            int dampAt=(int)((shape.Decay*.56f+.038f)*rate)*2;
            float damping=(float)Math.Exp(-1/(rate*.036f));
            var edge=new float[echoCount];
            float peak=0;
            float[] samples=new float[stereo.Length];
            for(int channel=0;channel<2;channel++){
                float low=0,mid=0,tail=1,pressure=1;
                for(int i=channel;i<samples.Length;i+=2){
                    float x=stereo[i];
                    low+=lowPole*(x-low);
                    mid+=highPole*(x-mid);
                    float y=shape.Bass*low+shape.Body*(mid-low)+shape.Edge*(x-mid);
                    if(i>rate*.08f)tail*=release;
                    y*=tail;
                    // After the initial compression the lighter surfaces stop
                    // resonating sooner. The layers of a stack can still settle
                    // sequentially, each quieter than the preceding layer.
                    if(i>dampAt){
                        pressure*=damping;
                        y*=pressure;
                    }
                    // A tabletop damps the low movement before the sleeve
                    // comes to rest. Keep only the first short edge of the take.
                    if(i<echoCount){
                        float gain=1f-(float)i/echoCount;
                        edge[i]=(mid-low+.63f*(x-mid))*gain*gain;
                    }
                    int pos=i-delay;
                    if(shape.Bounces>0&&(uint)pos<echoCount)y+=shape.Return*edge[pos];
                    pos-=delay;
                    if(shape.Bounces>1&&(uint)pos<echoCount)y+=shape.Return*.54f*edge[pos];
                    y*=Math.Min(1f,(samples.Length-i-1)/(rate*.016f));
                    samples[i]=y;
                    peak=Math.Max(peak,Math.Abs(y));
                }
            }
            float trim=shape.Level/Math.Max(.75f,peak);
            for(int i=0;i<samples.Length;i++)samples[i]*=trim;
            return samples;
        }
    }
}
