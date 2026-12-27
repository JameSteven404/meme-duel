using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // The ribbon, the pattern and the blow of an arrival. SummonLook says which card gets which.
    internal sealed partial class DuelStage
    {
        readonly struct Style
        {
            public readonly Color main,accent,glow;
            public readonly SummonLook.Cut cut;
            public readonly int motif;
            public Style(Entry card)
            {
                var (a,b,sign)=SummonLook.Of(card.original.family);
                main=C(a);accent=C(b);glow=main.grayscale>accent.grayscale?main:accent;
                cut=SummonLook.CutOf(card.style,card.tuner);motif=sign;
            }
        }
        static void Disc(Vector2 at,float size,Color c)=>Box(Central(at,size,size),c,size*.5f);
        static void Ring(Vector2 at,float size,float width,Color c)
        {
            if(size>1&&c.a>.004f)GUI.DrawTexture(Central(at,size,size),Texture2D.whiteTexture,ScaleMode.StretchToFill,true,0,Shown(c),width,size*.5f);
        }
        // One sign of the family, s points tall. t moves it.
        static void Motif(int kind,Vector2 p,float s,Color c,float t)
        {
            if(s<2||c.a<.01f)return;
            float w=s*.13f;
            switch(kind){
                case 1: // Two lines being said.
                    Box(Central(p,s*1.2f,s*.72f),c,s*.2f);
                    Stroke(p+new Vector2(-s*.3f,s*.3f),p+new Vector2(-s*.42f,s*.58f),c,w*1.5f);break;
                case 2: // Back again.
                    Chevron(p+Vector2.right*s*.24f,-1,c,s*.4f);Chevron(p-Vector2.right*s*.24f,-1,c,s*.4f);break;
                case 3: // The bars of a live sound.
                    for(int n=-2;n<=2;n++){
                        float h=s*(.35f+.6f*Mathf.Abs(Sin(t*7+n*1.9f+p.x*.01f)));
                        Box(Central(p+Vector2.right*n*s*.24f,s*.14f,h),c,s*.07f);
                    }break;
                case 4: // Two who stand together.
                    for(int n=-1;n<=1;n+=2){
                        Disc(p+new Vector2(n*s*.28f,-s*.24f),s*.36f,c);
                        Box(Central(p+new Vector2(n*s*.28f,s*.22f),s*.5f,s*.46f),c,s*.2f);
                    }break;
                case 5: // The flag of the last lap.
                    for(int n=0;n<9;n+=2)Box(Central(p+new Vector2(n%3-1,n/3-1)*s*.33f,s*.33f,s*.33f),c);
                    break;
                case 6: // A paw.
                    Box(Central(p+Vector2.up*s*.2f,s*.62f,s*.5f),c,s*.24f);
                    for(int n=0;n<4;n++){float a=Mathf.PI*(1.18f+.213f*n);Disc(p+new Vector2(Cos(a)*s*.52f,s*.16f+Sin(a)*s*.56f),s*.22f,c);}
                    break;
                case 7: // One tells three.
                    for(int n=0;n<3;n++){var d=Rot2(n*Tau/3-.5f)*s*.5f;Stroke(p,p+d,c,w*.7f);Disc(p+d,s*.26f,c);}
                    Disc(p,s*.34f,c);break;
                default:Stroke(p+new Vector2(s*.3f,-s*.7f),p+new Vector2(-s*.3f,s*.7f),c,s*.4f);break;
            }
        }
        // A strip across the whole screen, t seconds after it began. It runs the way the figure looks.
        void Strip(in Style look,float t,float shown,float way,float middle,float tall,Color edge)
        {
            if(t<=0||shown<=.01f)return;
            tall*=shown;
            var cut=look.cut;
            int parts=SummonLook.Pieces(cut);
            Rect At(int i){
                var (x0,y0,x1,y1)=SummonLook.Piece(cut,i,t);
                if(way<0)(x0,x1)=(1-x1,1-x0);
                return Rect.MinMaxRect(-200+2000*x0,middle+tall*y0,-200+2000*x1,middle+tall*y1);
            }
            float rim=13*shown;
            // The rims first, so that finished parts close into one ribbon.
            for(int i=0;i<parts;i++){var r=At(i);if(r.width>1&&r.height>1)Box(R(r.x,r.y-rim,r.width,r.height+2*rim),Alpha(edge,shown));}
            for(int i=0;i<parts;i++){
                var r=At(i);
                if(r.width>1&&r.height>1)Box(r,Alpha(i%2==0?look.main:Color.Lerp(look.main,Night,.16f),shown));
            }
            float sign=Ease(.12f,.4f,t)*shown;
            for(int n=0;n<16&&sign>.02f;n++){
                float x=Mathf.Repeat(n*137.5f+t*120*way,2200)-300;
                float row=n%2==0?-.25f:.25f;
                Motif(look.motif,new Vector2(x,middle+row*tall),tall*.27f*(.6f+.4f*sign),Alpha(look.accent,.4f*sign),t);
            }
        }
        // Signs of the family thrown out of one point.
        void Throw(in Style look,Vector2 from,float inner,float reach,float u,int count,float size,float opacity=1)
        {
            if(u<=0||u>=1)return;
            for(int n=0;n<count;n++){
                var dir=Rot2(n*Tau/count+.23f);
                float far=inner+EaseOut(u)*reach*(1+.3f*(n%3));
                var c=Alpha(n%3==0?Ivory:n%3==1?look.accent:look.main,(1-u*u)*opacity);
                Motif(look.motif,from+dir*far,size*(1-.55f*u)*(n%2==0?1:.7f),c,u);
            }
        }
        // An ordinary card draws its ribbon behind it, all the way from where it left.
        void Trail(in Style look,in Pose a,in Pose b,float f,float p)
        {
            float shown=Ease(.04f,.2f,p)*(1-Ease(.72f,1,p));
            if(shown<=.02f)return;
            float late=Mathf.Max(0,f-.42f*(1-.5f*p));
            Vector2 from=Vector2.Lerp(a.at,b.at,late),to=Vector2.Lerp(a.at,b.at,f);
            var way=to-from;
            if(way.sqrMagnitude<16)return;
            float width=Mathf.Lerp(a.size.x,b.size.x,f)*.74f*shown;
            Stroke(from,to,Alpha(Ivory,.9f*shown),width+7);
            Stroke(from,to,Alpha(look.main,shown),width);
            for(int n=1;n<4;n++)Motif(look.motif,Vector2.Lerp(to,from,n/4f),width*.42f,Alpha(look.accent,.8f*shown*(1-n*.2f)),p);
        }

        // The blow of a great scene lands with the sound: the picture holds its breath, then everything goes at once.
        const float Breath=.085f;
        internal float BlowAge=>Elapsed-staging.Open;
        Vector2 Jolt(float age)
        {
            if(age<=0||age>.5f)return default;
            float fade=Mathf.Exp(-8.5f*age)*(1-Ease(.36f,.5f,age))*Shake;
            return new Vector2(Sin(61*age+.6f)*15,Cos(74*age)*21)*fade;
        }
        // Behind the new card: the dark, then what is thrown out of it.
        void Blow(in Style look,float age)
        {
            if(age>-Breath&&age<0){
                // Dark and still for five frames, with one bright seam where it will break.
                float k=Ease(-Breath,-Breath*.4f,age);
                Box(R(-40,-40,1680,980),Alpha(Night,.86f*k));
                Seam(age,k);
                return;
            }
            if(age<0||age>1.1f)return;
            float u=age/1.1f;
            Rays(age);
            for(int n=0;n<3;n++){
                float v=Mathf.Clamp01((age-.055f*n)/(.5f+.1f*n));
                Ring(origin,EaseOut(v)*(1500+260*n),(1-v)*(74-20*n)+1,Alpha(n==0?Ivory:n==1?hue:look.accent,(1-v)*.9f));
            }
            Throw(look,origin,250,560,u,14,96);
        }
        // One flash over everything, never a second.
        void Flash(float age)
        {
            if(age>=0&&age<.4f)Box(R(-40,-40,1680,980),Alpha(Color.Lerp(Color.white,hue,Mathf.Clamp01(age*9)),.72f*Mathf.Exp(-15*age)));
        }
        // Before the blow the signs of the family are pulled in, slowly and then all at once. Without partners
        // to show, this alone says who is coming.
        void Gather(in Style look,float t,float amount)
        {
            float end=staging.Open-Breath;
            if(t<=.08f||t>=end||amount<=0)return;
            for(int n=0;n<36;n++){
                float from=.08f+(end-.3f)*Mathf.Repeat(n*.618034f,1)*.7f,q=Mathf.InverseLerp(from,end,t);
                if(q<=0)continue;
                float pull=q*q*q,far=Mathf.Lerp(1010,30,pull),turn=n*2.39996f+pull*1.1f;
                var dir=Rot2(turn);
                var p=origin+new Vector2(dir.x*far,dir.y*far*.72f);
                var c=Alpha(n%3==0?Ivory:n%3==1?look.accent:hue,amount*Mathf.Min(1,q*5)*.9f);
                // The faster it goes, the longer the line behind it.
                var tail=new Vector2(dir.x,dir.y*.72f)*(330*q*q);
                Stroke(p,p+tail,Alpha(c,c.a*.45f),2+5*q);
                Motif(look.motif,p,(30+n%4*13)*(1-.45f*pull),c,t);
            }
            float core=Ease(.35f,1,t/end);
            Ring(origin,Mathf.Lerp(420,70,core*core),3+15*core,Alpha(hue,amount*core));
        }
        // A special summon without a great scene is still not an ordinary one: a door of light stands
        // open over its zone, and the card steps out of it.
        void Door(in Style look,Vector2 at,float width,float p)
        {
            float open=EaseOut(p/.22f)*(1-Ease(.80f,1,p));
            if(open<=.01f)return;
            float w=width*1.5f*open,h=Mathf.Lerp(40,430,EaseOut(p/.4f));
            var r=R(at.x-w*.5f,at.y+width*.62f-h,w,h);
            Box(Inset(r,-6*open),Alpha(Ivory,.95f*open),4);
            Box(r,Alpha(look.main,open),3);
            for(int n=0;n<4;n++){
                float y=r.yMax-Mathf.Repeat(p*1.5f+n*.25f,1)*h;
                Motif(look.motif,new Vector2(at.x+(n%2==0?-.22f:.22f)*w,y),width*.34f*open,Alpha(look.accent,.8f*open),p);
            }
        }
        // How the dark breaks open is the way the card was called.
        void Seam(float age,float k)
        {
            var c=Alpha(Ivory,k);
            float reach=900*k;
            switch(Channel){
                case 0:Disc(origin,46*k,c);Disc(origin,24*k,Alpha(hue,k));break;
                case 1:Stroke(origin-Vector2.right*reach,origin+Vector2.right*reach,c,7);break;
                case 2:Diamond(origin.x,origin.y,60*(1.4f-k)+14,c);break;
                case 3:Ring(origin,260*(1.5f-k),6,c);break;
                case 4:for(int n=0;n<4;n++){var d=Rot2(n*Tau/8);Stroke(origin-d*reach*.35f,origin+d*reach*.35f,c,4);}break;
                case 6 when Shot.way!="special":Stroke(origin-Vector2.right*reach*.5f,origin+Vector2.right*reach*.5f,c,11);break;
                default:Stroke(origin-Vector2.up*reach*.6f,origin+Vector2.up*reach*.6f,c,8);break;
            }
        }
        void Rays(float age)
        {
            float u=Mathf.Clamp01(age/.62f);
            if(u>=1)return;
            float go=EaseOut(u),left=1-u;
            Color pair=signalColors[Mathf.Clamp(Channel,0,6)];
            switch(Channel){
                case 0: // Two melts burst apart in one turning splash.
                    for(int n=0;n<26;n++){
                        float a=n*2.39996f+go*1.5f,far=(260+Mathf.Repeat(n*97.3f,520))*go;
                        var p=origin+Rot2(a)*far+Vector2.up*(190*u*u);
                        Disc(p,(26+n%5*13)*left,Alpha(n%2==0?hue:pair,1));
                        Disc(p-Vector2.one*4*left,(9+n%5*4)*left,Alpha(Ivory,.8f));
                    }break;
                case 1: // It tears past, straight across.
                    for(int n=0;n<30;n++){
                        float y=Mathf.Repeat(n*173.7f,860)+20,x=(n%2==0?-1:1)*(1+n%4*.3f)*go*1500+800,l=(260+n%5*120)*left;
                        Stroke(new Vector2(x-l,y),new Vector2(x+l,y),Alpha(n%3==0?Ivory:n%3==1?hue:pair,left),3+n%4*4*left);
                    }break;
                case 2: // Everything was pulled in, and is thrown back as slabs.
                    for(int n=0;n<16;n++){
                        var d=Rot2(n*Tau/16+.1f);
                        float far=(300+n%4*130)*go;
                        var m=GUI.matrix;var p=origin+d*far;
                        G.Rotate(n*41+u*190*(n%2==0?1:-1),p);
                        Box(Central(p,(96+n%3*34)*left,(34+n%2*22)*left),Alpha(n%3==0?Ivory:n%3==1?hue:pair,1),3);
                        GUI.matrix=m;
                    }break;
                case 3: // Fire climbs around the circle.
                    for(int n=0;n<22;n++){
                        float a=n*Tau/22;
                        var root=origin+new Vector2(Cos(a)*470,Sin(a)*150+190);
                        float h=(230+n%4*90)*Sin(Mathf.PI*Mathf.Min(1,u*1.25f));
                        Stroke(root,root-Vector2.up*h,Alpha(hue,.75f*left),30*left+3);
                        Stroke(root,root-Vector2.up*h*.68f,Alpha(pair,left),13*left+2);
                    }break;
                case 4: // The locks fly open along the arrows printed on the card.
                    var arrows=db.cards[Shot.id].original.arrows;
                    for(int i=0;arrows!=null&&i<8;i++){
                        if(System.Array.IndexOf(arrows,compass[i])<0)continue;
                        Vector2 d=Rot2(i*Tau/8),side=new Vector2(-d.y,d.x);
                        for(int n=0;n<5;n++){
                            var tip=origin+d*(300+(170+150*n)*go);float w=(74-9*n)*left;
                            var c=Alpha(n%2==0?Ivory:hue,left);
                            Stroke(tip-d*w+side*w,tip,c,20*left);Stroke(tip-d*w-side*w,tip,c,20*left);
                        }
                    }break;
                default: // The slit of light bursts wide, or the offering is pressed out flat.
                    bool upright=Shot.way=="special";
                    for(int n=0;n<24;n++){
                        float a=n*Tau/24+.07f;
                        var d=Rot2(a);d=upright?new Vector2(d.x*1.5f,d.y*.8f):new Vector2(d.x*1.9f,d.y*.55f);
                        Stroke(origin+d*(230+330*go),origin+d*(300+(420+n%3*140)*go),Alpha(n%3==0?Ivory:n%3==1?hue:pair,left),(n%2==0?26:12)*left);
                    }break;
            }
        }
    }
}
