using System;
using System.Collections.Generic;

namespace MemeDuel
{
    // What sets one arrival apart from another. The family gives the two colours of the ribbon, the type of card
    // gives the way it opens, and what the family's deck is about gives the pattern, so nothing rests on colour alone.
    internal static class SummonLook
    {
        internal enum Cut { Slide, Open, Tune, Cross, Lanes, Stack, Blocks, Rite }
        // The ribbon and its pattern, 0xrrggbb: white words lie on the first. Then the sign of the deck, as strategy.tsv
        // names it: 1 answers back, 2 returns, 3 goes live, 4 stands together, 5 competes, 6 has a pet, 7 spreads. 0 is free.
        static readonly Dictionary<string,(int main,int accent,int motif)> families=new Dictionary<string,(int,int,int)>(StringComparer.Ordinal)
        {
            {"trung-lap",(0x4a5578,0xcfdcff,0)},{"ai-hoi",(0x1d6be0,0xbfe3ff,1)},{"ca-khia",(0xd3263a,0xc6ff5e,1)},{"toang",(0x5b2a86,0xff8a3d,2)},
            {"hoi-ae",(0xa85a0c,0xfff0b0,4)},{"lat-keo",(0x0b7f5f,0xffe45c,1)},{"brainrot",(0xb8138a,0x6dffb8,7)},{"meo",(0xc2511a,0x9ff3ff,6)},
            {"sinh-vien",(0x2a4fa3,0xffe14d,2)},{"doraemon",(0x0878b4,0xffc9d6,6)},{"trieu-dinh",(0x8c1010,0xffc83d,6)},{"mixi",(0x127a3c,0xffb48c,3)},
            {"ckg",(0x6b4720,0x7ef0ff,3)},{"ngot",(0xd03f7c,0xfff3f8,3)},{"f1",(0x2b2f3a,0xff5a4d,5)},{"vocaloid",(0x0b7a80,0xff9ad2,3)},
            {"chiikawa",(0xa3557c,0xfff3a0,6)},{"sekai",(0x5a4fd0,0x7dffe3,3)},{"dau-do",(0xc8321f,0x2a0d12,1)},{"jojo",(0x6a1fb0,0xffe54a,4)},
            {"500bro",(0x5e4a2e,0xff9ad0,5)},{"one-piece",(0x0b5c8f,0xf7a25a,4)},{"vtuber",(0x8a4bdc,0xffd0f0,3)},{"bong-da",(0x2f7f14,0xf4ffe6,5)},
            {"hoyo",(0x3a3f9e,0xc9b8ff,2)},{"pokemon",(0x8a6800,0xfff04d,6)},{"streamer",(0x5614b8,0x4dff9a,3)},{"naruto",(0xb85200,0x1a2a72,4)},
            {"cs",(0x5a661a,0xffca6b,5)},{"khoi",(0x6e6a6a,0xff9f6b,2)},{"truyen-tranh",(0x141416,0xffffff,1)},{"murica",(0x26357f,0xff8794,7)},
            {"lol",(0x0c4f58,0xe0ba62,5)},{"genshin",(0x1c7d74,0xf8eab8,2)},{"reels",(0xa81e62,0xffb066,7)},{"phong-an",(0x3c1230,0x9dffdf,2)}
        };

        public static bool Knows(string family)=>families.ContainsKey(family);
        public static (int main,int accent,int motif) Of(string family)=>families.TryGetValue(family??"",out var c)?c:families["trung-lap"];
        public static Cut CutOf(string style,bool tuner)=>style switch{
            "fusion"=>Cut.Cross,"synchro"=>Cut.Lanes,"xyz"=>Cut.Stack,"link"=>Cut.Blocks,"ritual"=>Cut.Rite,
            _=>tuner?Cut.Tune:style=="normal"?Cut.Slide:Cut.Open
        };
        public static int Pieces(Cut cut)=>cut switch{Cut.Tune=>5,Cut.Cross=>2,Cut.Lanes=>3,Cut.Stack=>3,Cut.Blocks=>8,_=>1};
        // One part of the ribbon after t seconds: 0 to 1 along it, -.5 to .5 across. All parts together are the ribbon.
        public static (float x0,float y0,float x1,float y1) Piece(Cut cut,int i,float t)
        {
            int n=Pieces(cut);
            float p=Math.Max(0,Math.Min(1,(t-i*.2f/n)/.32f));
            p=1-(1-p)*(1-p)*(1-p);
            float away=1-p,lane=-.5f+i/(float)n,next=-.5f+(i+1f)/n;
            switch(cut){
                case Cut.Slide:return (-away,-.5f,p,.5f);
                case Cut.Tune:{float mid=(lane+next)*.5f,half=.5f/n*p;return (0,mid-half,1,mid+half);}
                case Cut.Cross:{float x=i==0?-away:away;return (x,lane,1+x,next);}
                case Cut.Lanes:return (-away,lane,p,next);
                case Cut.Stack:{int row=n-1-i;float y=-.5f+row/(float)n-1.5f*away;return (0,y,1,y+1f/n);}
                case Cut.Blocks:return (i/(float)n,-.5f*p,(i+1f)/n,.5f*p);
                case Cut.Rite:return (.5f-.5f*p,-.5f,.5f+.5f*p,.5f);
                default:return (0,-.5f*p,1,.5f*p);
            }
        }
    }
}
