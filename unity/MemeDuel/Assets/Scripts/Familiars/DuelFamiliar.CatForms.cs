using UnityEngine;
using V = UnityEngine.Vector3;
using C = UnityEngine.Color;
using FG = MemeDuel.FamiliarGeometry;
using static MemeDuel.FamiliarGeometry;

namespace MemeDuel
{
    public sealed partial class DuelFamiliar
    {
        // Each story and wardrobe ID has its own coat within a silhouette.
        bool Soot => rigOption == 1;
        bool Loaf => rigOption == 2;
        readonly struct Coat
        {
            public readonly C gold, coal, bib, iris, silk;
            public Coat(int gold, int coal, int bib, int iris, int silk)
            {
                this.gold=Hex(gold); this.coal=Hex(coal); this.bib=Hex(bib);
                this.iris=Hex(iris); this.silk=Hex(silk);
            }
        }
        static readonly Coat[] coats = {
            new Coat(0xf4943e,0x303044,0xfff1d8,0x49c5a0,0xe94e34),
            new Coat(0xd88a7b,0x442d43,0xffeced,0x7ed5de,0xfa7faf),
            new Coat(0xe9b04c,0x41322d,0xfff7de,0x75b765,0xffb539),
            new Coat(0x7fabbc,0x28354a,0xf0f8ff,0xe9b750,0x55d8e9),
            new Coat(0xb57740,0x302b2c,0xffefd6,0xb1d64e,0xbfe74a),
            new Coat(0xd85f33,0x45283c,0xffe5b3,0xf0ad48,0xf36640),
            new Coat(0x947189,0x31283a,0xffebdc,0x65cdbd,0xef87a8),
            new Coat(0xa497ce,0x302c4f,0xf7f4ff,0x91cffa,0xbda1ff)
        };
        Coat coat;
        C MainFur => Soot ? coat.coal : coat.gold;
        C Stripe => Soot ? C.Lerp(coat.coal,Ink,.66f) : C.Lerp(coat.gold,Hex(0x7c301f),.50f);
        C Sock => Soot ? C.Lerp(coat.coal,coat.bib,.07f) : coat.bib;
        V Chest => Loaf ? new V(.501f,.326f,.528f) :
            Soot ? new V(.287f,.407f,.287f) : new V(.344f,.378f,.332f);
        const float ChestPower=.87f;
        readonly Transform[] paws=new Transform[2];
        Transform smile, scarf;

        void BuildKitten(int model)
        {
            coat=coats[model];
            string seat=CatSeat(model,rigOption);
            firstPart=FindSeat(seat);
            Joint(root,seat,V.zero,KitHocks,sole:true);
            spine=Joint(root,"Bib",V.zero,KitBody);
            face=Joint(root,"Cheeks",V.zero,KitHead);
            for(int i=0;i<2;i++)
            {
                int side=2*i-1;
                ears[i]=Joint(face,"Velvet ear "+i,EarRoot(side),g=>KitEar(g,side));
                var eye=EyeRoot(side);
                eyes[i]=Joint(face,"Iris "+i,eye,g=>KitEye(g,eye,side,false));
                eyelids[i]=Joint(face,"Sleep "+i,eye,g=>KitEye(g,eye,side,true));
                upper[i]=Joint(root,"Shoulder "+i,V.zero,g=>KitLeg(g,side,false));
                lower[i]=Joint(root,"Wrist "+i,V.zero,g=>KitLeg(g,side,true));
                paws[i]=Joint(root,"Mittens "+i,V.zero,KitPaw);
            }
            smile=Joint(face,"Rest",V.zero,g=>KitMouth(g,0));
            grin=Joint(face,"Purr",V.zero,g=>KitMouth(g,1));
            frown=Joint(face,"Meow",V.zero,g=>KitMouth(g,2));
            if(Soot)scarf=Joint(spine,"Scarf knot",new V(-.266f,.179f,-.126f),KitScarf);
            KitTail();
        }

        // Markings use the local surface, so that they wrap with the fur.
        static float Edge(float d,float width=.036f)=>Smooth(.5f+.5f*d/width);
        C BodyColour(V p,V q)
        {
            C fur=MainFur;
            if(Soot)
            {
                float band=Edge(q.z-.20f)*.53f*Edge(Mathf.Cos(q.x*14+3*q.y)-.59f);
                return C.Lerp(C.Lerp(fur,Stripe,band),Ink,.40f*Edge(q.y-.25f,.38f));
            }
            if(Loaf)
            {
                float taper=Edge(.58f-Mathf.Abs(q.x)+.45f*q.y,.12f);
                float band=Edge(Mathf.Cos(q.z*14f+2.6f*q.x*q.x-.33f)-.48f,.44f);
                fur=C.Lerp(fur,Stripe,taper*band);
            }
            else
            {
                float patch=.12f+q.x-.57f*q.y-.20f*Mathf.Sin(5*q.z);
                fur=C.Lerp(fur,coat.coal,Edge(patch,.073f));
            }
            float bib=Edge(-q.z-.56f-.29f*q.y+.14f*Mathf.Cos(4*q.x),.08f);
            float shade=.24f*Edge(q.y-.27f,.44f)+.12f*Edge(-q.y-.40f,.38f);
            return C.Lerp(C.Lerp(fur,coat.bib,bib),coat.coal,shade);
        }

        void KitBody(FG g)
        {
            g.Blob(V.zero,Chest,MainFur,.008f,Soft,ChestPower,Loaf?60:52,palette:BodyColour);
            if(!Loaf&&!Soot)
            {
                // The white ruff projects over the shoulders and tapers
                // to a point between the paws.
                g.Grid(24,15,(u,t)=>{
                    float a=u*Tau, x=Mathf.Sin(a), z=-Mathf.Cos(a);
                    float span=.218f*Mathf.Sqrt(1-t*t)*(1-.28f*t);
                    V p=new V(x*span,.225f-.330f*t,-.222f-.089f*t+z*(.092f-.047f*t));
                    V n=new V(x*.74f,-.09f-t*.64f,z);
                    return new Surface(p,n,C.Lerp(coat.bib,coat.coal,.20f*Edge(.37f-t,.39f)));
                },.0025f,Soft);
            }
            if(!Soot)return;
            // Two folds follow the shoulder line and cross on the chest.
            for(int i=0;i<2;i++)
            {
                float lift=i*.079f;
                C shade=i==0 ? C.Lerp(coat.silk,Hex(0x70092e),.28f) : coat.silk;
                g.Pipe(t=>{
                    float a=t*Tau,x=Mathf.Sin(a);
                    return new V(.260f*x,.175f+lift-.068f*Mathf.Cos(a)+x*(i==0?-.042f:.034f),
                        -.022f-.278f*Mathf.Cos(a));
                },t=>.064f-.012f*Mathf.Cos(Tau*t),t=>shade,.005f,Satin,38,10,true);
            }
        }

        void KitScarf(FG g)
        {
            g.Blob(V.zero,new V(.093f,.082f,.089f),coat.silk,.005f,Satin,.78f,16,new V(4,24,-18));
            for(int i=0;i<2;i++)
            {
                var b=new V(-.109f,-.036f,.014f);
                var c=new V(-.071f,-.239f,.099f);
                var d=i==0 ? new V(-.319f,-.262f,.228f) : new V(-.128f,-.316f,.017f);
                g.Grid(14,20,(u,t)=>{
                    float a=u*Tau,x=Mathf.Sin(a),z=Mathf.Cos(a);
                    V p=Bezier(V.zero,b,c,d,t);
                    V tangent=(Bezier(V.zero,b,c,d,t+.001f)-p).normalized;
                    V wide=V.Cross(tangent,V.forward).normalized;
                    V back=V.Cross(wide,tangent).normalized;
                    V n=wide*(x*.38f)+back*z;
                    V offset=wide*(x*(.040f+.045f*t))+back*(z*.019f);
                    C tint=C.Lerp(coat.silk,coat.bib,t>.74f&&t<.81f?.83f:0f);
                    return new Surface(p+offset*(1-Smooth((t-.89f)/.11f)),n,tint);
                },.0035f,Satin);
            }
        }

        void KitHocks(FG g)
        {
            for(int s=-1;s<=1;s+=2)
            {
                float x=s*(Loaf?.298f:Soot?.201f:.252f);
                C fur=Loaf||Soot||s<0 ? MainFur : coat.coal;
                V hip=Loaf ? new V(x,.204f,.144f) : new V(x,.191f,.069f);
                V muscle=Loaf ? new V(.160f,.184f,.236f) :
                    Soot ? new V(.139f,.184f,.209f) : new V(.186f,.184f,.249f);
                g.Blob(hip,muscle,fur,.006f,Soft,.91f,24,new V(0,-8*s,0));
                V pad=new V(x,.098f,Loaf?.073f:Soot?-.097f:-.143f);
                g.Blob(pad,new V(.132f,.098f,.166f),Sock,.005f,Soft,.84f,18);
                for(int i=-1;i<=1;i++)
                    g.Blob(pad+new V(.056f*i,-.012f,-.110f+.015f*i*i),new V(.054f,.067f,.069f),
                        Sock,.002f,Soft,1,10);
            }
        }

        const float Limb=.209f;
        void KitLeg(FG g,int side,bool wrist)
        {
            float width=(Soot?.069f:.084f)*(wrist?1f:1.14f);
            C fur=Loaf||Soot||side<0 ? MainFur : coat.coal;
            g.Blob(V.down*(Limb*.50f),new V(width,Limb*.5f+.051f,width),fur,.0035f,Soft,.84f,16,
                palette:(p,q)=>wrist ? C.Lerp(fur,Sock,Edge(.13f-q.y,.18f)) : fur);
        }
        void KitPaw(FG g)
        {
            C beans=Soot ? Hex(0xd98687) : Hex(0xff9b91);
            g.Blob(V.zero,new V(.111f,.095f,.111f),Sock,.005f,Soft,.95f,18);
            g.Blob(new V(0,-.089f,.024f),new V(.056f,.018f,.042f),beans,.001f,Soft,.88f,12);
            for(int i=-1;i<=1;i++)
            {
                var at=new V(.058f*i,-.006f,-.066f+.016f*i*i);
                g.Blob(at,new V(.059f,.071f,.066f),Sock,.001f,Soft,.95f,14);
                g.Blob(at+new V(0,-.068f,.002f),new V(.022f,.012f,.024f),beans,.001f,Soft,1f,10);
            }
        }

        V TailBase => Loaf?new V(.325f,.192f,.194f):new V(.134f,.187f,.184f);

        void KitTail()
        {
            // The bend lives at the outside of the curl, clear of the hip.
            V a=TailBase;
            V b=Soot ? new V(.443f,.095f,.270f) : Loaf ? new V(.545f,.204f,.211f) : new V(.472f,.232f,.340f);
            V c=Soot ? new V(.538f,.246f,.188f) : Loaf ? new V(.552f,.191f,-.055f) : new V(.515f,.149f,.087f);
            V d=Soot ? new V(.565f,.512f,.140f) : Loaf ? new V(.538f,.166f,-.156f) : new V(.479f,.131f,-.168f);
            V e=d+(d-c)*.87f;
            V f=Soot ? new V(.818f,.886f,.079f) : Loaf ? new V(.486f,.136f,-.366f) : new V(.170f,.113f,-.527f);
            V tip=Soot ? new V(.657f,.966f,.116f) : Loaf ? new V(.357f,.132f,-.393f) : new V(-.220f,.122f,-.416f);
            float radius=Soot?.067f:Loaf?.081f:.096f;
            tail=Joint(root,"Tail",a,g=>{
                g.Pipe(t=>Bezier(V.zero,b-a,c-a,d-a,t),t=>radius*(1+.11f*t),t=>TailBand(.5f*t),
                    .006f,Soft,27,12);
                g.Blob(d-a,V.one*(radius*1.11f),TailBand(.50f),.005f,Soft,1,12);
            });
            flourish=Joint(tail,"Curl",d-a,g=>{
                g.Pipe(t=>Bezier(V.zero,e-d,f-d,tip-d,t),t=>radius*(1.11f-.28f*t),t=>TailBand(.5f+.5f*t),
                    .006f,Soft,32,12);
                g.Blob(tip-d,V.one*(radius*.83f),TailBand(1),.005f,Soft,1,14);
            });
        }
        C TailBand(float t)
        {
            C under=Soot||Loaf?MainFur:coat.coal;
            C band=Soot?Stripe:Loaf?Stripe:coat.gold;
            var ring=C.Lerp(under,band,Edge(Mathf.Cos(27*t)-.23f,.20f));
            return C.Lerp(ring,Soot?C.Lerp(coat.coal,coat.bib,.19f):coat.bib,Edge(t-.88f,.018f));
        }
    }
}
