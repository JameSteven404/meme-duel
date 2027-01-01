using UnityEngine;
using V = UnityEngine.Vector3;
using C = UnityEngine.Color;
using FG = MemeDuel.FamiliarGeometry;
using static MemeDuel.FamiliarGeometry;

namespace MemeDuel
{
    public sealed partial class DuelFamiliar
    {
        V Skull => Loaf ? new V(.528f,.352f,.380f) :
            Soot ? new V(.445f,.364f,.352f) : new V(.505f,.405f,.393f);
        float SkullPower => Loaf?.85f:Soot?.99f:.91f;
        static readonly C lash=Hex(0x221927), pupil=Hex(0x110e20), rose=Hex(0xf0928c);
        static float Sq(float x)=>x*x;
        static float WidthAt(float y)=>1-.15f*y-.038f*y*y;
        static float Snout(float x,float y)=>.022f*Mathf.Exp(-Sq((Mathf.Abs(x)-.060f)/.078f)-Sq((y+.085f)/.075f));

        // The same pear-shaped section is used for the head and the details on
        // its surface. The two small bulges around the nose are part of the skull.
        V Skin(float x,float y,float lift=0)
        {
            V size=Skull;
            float v=y/size.y, n=2/SkullPower;
            float q=1-Mathf.Pow(Mathf.Abs(x/(size.x*WidthAt(v))),n)-Mathf.Pow(Mathf.Abs(v),n);
            return new V(x,y,-size.z*Mathf.Pow(Mathf.Max(0,q),1/n)-Snout(x,y)-lift);
        }

        C HeadColour(V p)
        {
            float x=p.x,y=p.y,z=p.z,w=Mathf.Abs(x);
            C fur=MainFur;
            if(!Soot&&!Loaf)
            {
                // Asymmetric orange mask and charcoal cap, split by a white blaze.
                float blaze=x-.033f+.052f*Mathf.Sin(6*y+3*z);
                float border=Mathf.Abs(blaze)+.50f*y+.49f*z+.012f*Mathf.Sin(15*x+9*y);
                float cheek=y+.28f-.11f*x-.067f*Mathf.Cos(7*x)+.76f*z;
                C patch=C.Lerp(coat.gold,coat.coal,Edge(blaze));
                float streak=Edge(Mathf.Cos(23*w+7*y-5*z)-.57f,.34f)*Edge(y-.26f,.12f)*Edge(w-.26f);
                patch=C.Lerp(patch,blaze<0?Stripe:Ink,.61f*streak);
                fur=C.Lerp(coat.bib,patch,Edge(Mathf.Min(border+.218f,cheek+.46f),.054f+.085f*Smooth(z+.18f)));
            }
            else
            {
                float notch=.135f+.29f*y+.024f*Mathf.Sin(10*y);
                float brow=Mathf.Min(w,Mathf.Abs(w-notch));
                float broad=Edge(.075f+.025f*y-brow,.031f+.033f*Smooth(z+.32f))*Edge(y-.30f-.37f*w,.14f+.12f*Smooth(z+.3f));
                float bands=Edge(w-.72f,.08f)*Edge(Mathf.Cos(y*17f-5*w-2*z)-.52f,.41f);
                fur=C.Lerp(fur,Stripe,Mathf.Max(broad,bands));
                float chin=-y-.49f+.32f*Mathf.Exp(-10*x*x)+.05f*Mathf.Cos(10*x);
                float patch=Edge(chin,.05f)*Edge(-z-.30f,.10f);
                fur=C.Lerp(fur,Soot?Sock:coat.bib,patch);
            }
            float blush=Mathf.Exp(-Sq((w-.59f)/.142f)-Sq((y+.237f)/.105f));
            return C.Lerp(fur,rose,(Soot?.34f:.61f)*blush*Edge(-z-.34f));
        }

        void KitHead(FG g)
        {
            var size=Skull;
            var inv=new V(1/size.x,1/size.y,1/size.z);
            float power=SkullPower;
            g.Grid(96,54,(u,v)=>{
                // Concentrate samples on the face for a smooth mask at portrait size.
                float a=u*Tau-.515f*Mathf.Sin(u*Tau),b=(v-.5f)*Mathf.PI;
                b-=.178f*Mathf.Sin(2*b);
                float r=Mathf.Cos(b);
                V unit=new V(Mathf.Sin(a)*r,Mathf.Sin(b),-Mathf.Cos(a)*r);
                V q=SuperPoint(unit,V.one,power);
                V p=V.Scale(q,size);
                V n=SuperPoint(unit,inv,2-power);
                float width=WidthAt(q.y);
                n.x/=width;
                n.y+=n.x*p.x*(.15f+.076f*q.y)/size.y;
                p.x*=width;
                if(p.z<0)
                {
                    float d=Snout(p.x,p.y);
                    p.z-=d;
                    n.x+=2*d*n.z*(.060f*Mathf.Sign(p.x)-p.x)/Sq(.078f);
                    n.y-=2*d*n.z*(p.y+.085f)/Sq(.075f);
                }
                return new Surface(p,n,HeadColour(q));
            },.009f,Soft);

            var nose=Skin(0,-.055f,.007f);
            C noseTip=Soot?Hex(0xf4aaa1):Hex(0xd36d65);
            g.Grid(18,12,(u,v)=>{
                float a=u*Tau,b=(v-.5f)*Mathf.PI;
                V n=new V(Mathf.Sin(a)*Mathf.Cos(b),Mathf.Sin(b),-Mathf.Cos(a)*Mathf.Cos(b));
                V p=V.Scale(n,new V(.040f+.016f*n.y,.029f,.022f));
                C c=C.Lerp(Hex(0x532736),noseTip,Edge(n.y+.23f,.29f));
                return new Surface(nose+p,n,c);
            },.0015f,Satin);
            for(int s=-1;s<=1;s+=2)
            {
                // Tapered whiskers leave the cheek at its tangent.
                for(int i=0;i<3;i++)
                {
                    V start=Skin(.276f*s,-.095f-.030f*i,.003f);
                    V end=new V(s*(size.x+.090f-.016f*i),-.044f-.093f*i,-.206f+.010f*i);
                    V a=start+new V(s*.128f,.031f-.017f*i,.039f);
                    V b=end+new V(-s*.096f,.017f,.001f);
                    C rootInk=Soot?Hex(0xc4b9ae):Hex(0x78443c);
                    g.Arc(start,a,b,end,.0055f,.0004f,rootInk,0,Flat,10,6);
                }
                for(int i=0;i<3;i++)
                {
                    var at=Skin(s*(.117f+i*.022f),-.106f-.015f*(i%2),.002f);
                    g.Blob(at,V.one*.005f,Soot?Hex(0xa99fb1):Hex(0x955744),0,Flat,1,8);
                }
            }
        }

        V EarRoot(int s)=>Loaf ? new V(s*.319f,.118f,.010f) :
            Soot ? new V(s*.245f,.117f,-.009f) : new V(s*.278f,.131f,.003f);

        void KitEar(FG g,int side)
        {
            float height=Loaf?.311f:Soot?.492f:.408f;
            float lean=Loaf?.122f:Soot?.153f:.107f;
            float width=Soot?.194f:.186f;
            C outer=Loaf||Soot||side<0 ? MainFur : coat.coal;
            C edge=C.Lerp(outer,coat.bib,Soot?.28f:.54f);
            g.Grid(40,24,(u,t)=>{
                float a=u*Tau,x=Mathf.Sin(a),z=-Mathf.Cos(a);
                // Close the base deep in the skull. The bowl has a raised rim
                // around a recessed inner surface and a rounded, forward tip.
                float root=Smooth(t/.258f);
                float taper=Mathf.Pow(1-t,.71f)*(.48f+.53f*root);
                float fold=.072f*Sq(1-x*x)*Edge(-z,.14f);
                V p=new V(side*(x*width*taper+lean*t-.035f*(1-root)),height*t,
                    (.143f*z+fold+.052f*x)*taper-.028f*Sq(t));
                V n=new V(side*(1.16f*x-.25f*z-.32f*Mathf.Sin(4*x)*Edge(-z)),
                    .32f-.25f*x+.56f*t-.59f*(1-root),z);
                float inside=Mathf.Min(.76f-.15f*t-Mathf.Abs(x),Mathf.Min((.85f-t)*3,(t-.145f)*4));
                C core=C.Lerp(Hex(0xa34359),Hex(0xffbf9e),.04f+.87f*t+.17f*x);
                C lining=C.Lerp(edge,core,Edge(inside-.118f,.095f));
                C fur=C.Lerp(outer,lining,Edge(-z)*Edge(inside,.056f));
                return new Surface(p,n,fur);
            },.006f,Soft);

            C down=C.Lerp(outer,coat.bib,Soot?.34f:.87f);
            for(int i=0;i<2;i++)
            {
                V a=new V(-side*.008f,height*(Soot?.211f:.274f),-.041f);
                V b=a+new V(side*(.070f+.022f*i),height*(.252f-.089f*i),-.059f);
                g.Arc(a,a+V.back*.047f,b+V.left*side*.014f,b,.023f,.001f,down,0,Soft,9,7);
            }
        }

        V EyeRoot(int s)=>Skin(s*(Loaf?.217f:Soot?.178f:.204f),Loaf?-.012f:.018f);
        C IrisTone => Soot ? (modelIndex==0 ? Hex(0xffbb42) : coat.iris) :
            Loaf ? C.Lerp(coat.iris,Hex(0x935122),.47f) : coat.iris;

        void KitEye(FG g,V at,int side,bool shut)
        {
            float w=Loaf?.086f:Soot?.123f:.104f;
            float h=Loaf?.075f:Soot?.124f:.121f;
            if(shut)
            {
                g.Pipe(t=>{
                    float x=2*t-1;
                    return Skin(at.x+x*w,at.y-.019f+.027f*(1-x*x),.011f)-at;
                },t=>.002f+.012f*Mathf.Sin(t*Mathf.PI),t=>Soot?Hex(0x988091):lash,0,Flat,16,7);
                return;
            }
            C iris=IrisTone;
            C glint=C.Lerp(iris,White,.66f);
            // Shape the whole cornea in cheek coordinates. The visible iris
            // follows that convex surface all the way around a three-quarter view.
            g.Grid(46,36,(u,v)=>{
                float x=u*2-1;
                float cap=Mathf.Sqrt(Mathf.Max(0,1-x*x));
                float top=Loaf?.30f*cap:cap;
                float y=Mathf.Lerp(-cap,top,v);
                float lift=(Soot?.023f:Loaf?-.005f:.011f)*x*side;
                float shell=Mathf.Max(0,1-x*x-y*y);
                V p=Skin(at.x+x*w,at.y+y*h+lift,.008f+.019f*shell);
                float edge=Mathf.Min(shell,(top-y)*1.27f);
                float pupilD=Sq((x+.073f*side)/(Soot?.53f:.52f))+Sq((y-.035f)/.770f);
                C gem=C.Lerp(C.Lerp(iris,glint,Edge(-.38f-y,.44f)),pupil,Edge(y-.16f,.45f)*.84f);
                float spokes=Mathf.Sin(Mathf.Atan2(x,y)*19f);
                gem=C.Lerp(gem,White,Edge(-y-.40f,.24f)*(.078f+.069f*spokes));
                gem=C.Lerp(pupil,gem,Edge(edge-.19f,.06f)*Edge(pupilD-1,.13f));
                float halo=Sq((x+.277f)/.207f)+Sq((y-(Loaf?-.036f:.309f))/.172f);
                float dot=Sq((x-.307f)/.088f)+Sq((y+.253f)/.082f);
                gem=C.Lerp(gem,glint,Edge(1-dot,.75f));
                gem=C.Lerp(gem,White,Edge(1-halo,.30f));
                V n=new V(.88f*p.x+.30f*x,.88f*p.y+.35f*y,-1);
                return new Surface(p-at,n,gem);
            },0,Flat);
        }

        void KitMouth(FG g,int mood)
        {
            bool purr=mood==1,sad=mood==2;
            C line=Soot?Hex(0xc48e81):Hex(0x542f34);
            if(purr)
            {
                // Project the smile around the muzzle. The tongue is inside
                // the open mouth, including in a side view of a tilted head.
                g.Grid(24,14,(u,v)=>{
                    float x=2*u-1;
                    float top=-.094f-.027f*Mathf.Sin(Mathf.Abs(x)*2.36f);
                    float y=top-v*(.076f*Mathf.Sqrt(Mathf.Max(0,1-x*x)));
                    C tint=C.Lerp(Hex(0x542333),rose,Edge(-y-.143f-.039f*Sq(x+.115f),.005f));
                    if(Soot)tint=C.Lerp(tint,White,Edge(.164f-Mathf.Abs(x-.51f)-v*.63f,.022f));
                    return new Surface(Skin(x*.068f,y,.009f),V.back,tint);
                },0,Flat);
            }
            else if(Loaf&&!sad)
                g.Blob(Skin(.018f,-.129f,.009f),new V(.032f,.035f,.012f),rose,.001f,Flat,.78f,16);
            g.Arc(Skin(0,-.068f,.009f),Skin(0,-.081f,.007f),Skin(0,-.090f,.008f),
                Skin(0,-.097f,.010f),.006f,.008f,line,0,Flat,6,7);
            for(int s=-1;s<=1;s+=2)
            {
                float span=s*(sad?.068f:.087f);
                g.Pipe(t=>{
                    float y=-.094f+(sad?-.031f*t*t:-.028f*Mathf.Sin(t*3.02f));
                    if(Soot&&s>0&&!sad)y+=.017f*t;
                    return Skin(t*span,y,.012f);
                },t=>.008f-.005f*Sq(t),t=>line,0,Flat,12,7);
            }
        }
    }
}
