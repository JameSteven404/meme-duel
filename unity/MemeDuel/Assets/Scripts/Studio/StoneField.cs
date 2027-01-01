using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Rendering;
using static MemeDuel.DuelStage;
using static MemeDuel.StudioModel;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // The stone table: both halves are pictures of a modelled table (StonePicture.cs). Every
    // duel uses it unless the player picks one of the printed fields.
    internal sealed partial class DuelStage
    {
        // Decided before a stage is built. DuelClient.UseField rebuilds the stage to change it.
        public static bool Stone=true;
        // Inside of the low wall, and how far the decks lean towards the middle.
        internal const float WallX=5.76f,WallZ=4.27f,DeckTurn=-21;
        // Outer edge of the graveyard's frame and of the smaller one for banished cards.
        internal const float PitLip=.69f,VoidLip=.51f;
        // Decks, graveyards and banished holes stand on masonry: their tops are this high over the places.
        const float PitDepth=.3f,PlinthTop=.28f,PitTop=.37f,VoidTop=.38f;
        // The near seat's places outside the five columns. The far ones are opposite, through the centre.
        internal static readonly Vector2 MainPile=new Vector2(5,-4.53f),SidePile=new Vector2(-5,-4.53f),
            Pit=new Vector2(4.84f,-2.74f),Exile=new Vector2(5.17f,-1.54f),Ground=new Vector2(-4.67f,-1.90f);
        // Constants: the docks are set up from them before this file's own statics exist.
        internal const float MateX=-7f,MateZ=-1.33f;
        // The smaller hole next to a graveyard holds the banished cards.
        public Rect VoidBounds(int side)
        {
            var at=side==0?Exile:-Exile;
            var a=ToUI(new Vector3(at.x-VoidLip,VoidTop,at.y+VoidLip));
            var b=ToUI(new Vector3(at.x+VoidLip,VoidTop,at.y-VoidLip));
            return Rect.MinMaxRect(a.x,a.y,b.x,b.y);
        }

        public Vector2 PitMouth(int side)=>ToUI(new Vector3(side==0?Pit.x:-Pit.x,PitTop,side==0?Pit.y:-Pit.y));

        void LayStone()
        {
            foreach(var part in frame)part.enabled=false;
            foreach(var half in halfFields)half.enabled=false;
            if(cove)cove.enabled=false;
            var stone=Paint("Print","stone",Color.white,2);
            for(int n=0;n<2;n++)table[n]=Bind(Node("Table "+n,dressing),null,stone);
        }
        readonly Renderer[] table=new Renderer[2];
        readonly StoneArt.Half[] halves=new StoneArt.Half[2];
        internal int personalGate=-1;
        readonly (int skin,int ring,int stand,int gate)[] laid={(-1,-1,-1,-1),(-1,-1,-1,-1)},wanted={(-1,-1,-1,-1),(-1,-1,-1,-1)};
        internal bool ShowsDefault(int draft)=>laid[0].skin==StoneArt.Count+draft&&laid[1].skin==StoneArt.Count+draft;
        public int BanishStyle(int seat)=>wanted[seat].gate;
        public int RingStyle(int seat)=>wanted[seat].ring;
        // Set on a stage that is on show. A new choice then keeps the old half until its picture is ready.
        // shortcut: the first picture of a rebuilt stage still holds the game for about a quarter of a second.
        public bool live;
        void LayTable(int seat,int skin,int ringStyle,int standStyle)
        {
            skin=StoneArt.PictureID(skin);
            var old=wanted[seat];
            // The LAN field carries a single rim ID. A visitor's pair keeps
            // that look. The local banished zone may have its own finish.
            int gate=seat==0&&personalGate>=0?StoneArt.Safe(personalGate):ringStyle;
            wanted[seat]=(skin,ringStyle,standStyle,gate);
            if(old.skin>=0&&old!=wanted[seat])StoneArt.Forget(old.skin,old.ring,old.stand,seat,old.gate);
            if(laid[seat]==wanted[seat])return;
            StoneArt.Prepare(skin,ringStyle,standStyle,seat,gate);
            if(!live||halves[seat]==null)Show(seat);
        }
        // Every frame, under an open menu too. One half at a time.
        public void FinishCut()
        {
            if(!Stone)return;
            for(int n=0;n<2;n++)if(wanted[n].skin>=0&&laid[n]!=wanted[n]&&StoneArt.Ready(wanted[n].skin,wanted[n].ring,wanted[n].stand,n,wanted[n].gate)){Show(n);return;}
        }
        public bool Cutting=>Stone&&(laid[0]!=wanted[0]||laid[1]!=wanted[1]);
        void Show(int seat)
        {
            var (skin,ringStyle,standStyle,gate)=laid[seat]=wanted[seat];
            if(halves[seat]!=null&&!StoneArt.Ready(skin,ringStyle,standStyle,seat,gate))StoneArt.Stops++;
            var now=StoneArt.Take(skin,ringStyle,standStyle,seat,gate);
            table[seat].GetComponent<MeshFilter>().sharedMesh=now.mesh;
            Tint(table[seat],Color.white,now.print);
            halves[seat]?.Drop();halves[seat]=now;
            SetFace(seat,now);
        }
        // How far a pile leans. Both decks and both extra decks point at the centre.
        static float Lean(Station s)=>!Stone?0:s.zone==Zone.Deck?DeckTurn:s.zone==Zone.Extra?-DeckTurn:0;
        // Half the width and depth of a place, as its plate is cut.
        static Vector2 Reach(Station s)=>s.zone switch{
            Zone.Grave=>new Vector2(PitLip,PitLip),Zone.Ground=>new Vector2(.505f,.655f),Zone.Deck or Zone.Extra=>new Vector2(.50f,.77f),
            Zone.Back=>new Vector2(.774f,.655f),_=>s.index>=5?new Vector2(.774f,.80f):new Vector2(.774f,.765f)};
        void Settle(Station s)
        {
            foreach(var part in s.rim.GetComponentsInChildren<Renderer>())part.enabled=false;
            s.pad.enabled=false;
            bool pit=s.zone==Zone.Grave,deck=s.zone==Zone.Deck||s.zone==Zone.Extra;
            var reach=Reach(s);
            float x=reach.x,z=reach.y,r=pit?PitLip:.06f;
            string id=x+"x"+z;
            // A lit place fills with light: a tint inside, a bright rim, and a glow that fades out on the stone.
            // Around a pit the light lies on top of the frame.
            float over=pit?PitTop:0;
            s.fill=Bind(Node("Fill",dressing,s.at+Vector3.up*.002f),Shape("Stone.fill."+id,()=>Patch(x-.04f,z-.04f,Mathf.Max(.02f,r-.04f))),Paint("Atmosphere","0",Color.white));
            s.halo=Bind(Node("Halo",dressing,s.at+Vector3.up*(.003f+over)),pit?PitHalo(false):Shape("Stone.halo."+id,()=>Band(x,z,r,.012f,.15f,1)),Paint("Atmosphere","0",Color.white));
            s.pad=Bind(Node("Glow",dressing,s.at+Vector3.up*(.004f+over)),Shape("Stone.glow."+id,()=>Band(x,z,r,-.04f,.014f)),Paint("Atmosphere","0",Color.white));
            s.fill.transform.localRotation=s.halo.transform.localRotation=s.pad.transform.localRotation=Quaternion.Euler(0,Lean(s),0);
            s.fill.enabled=s.halo.enabled=s.pad.enabled=false;
            s.rim.localScale=new Vector3(x/.584f,1,z/.878f);
            // The mouth of the pit is what a player sees and presses, not the ground under it.
            if(pit)s.rim.localPosition+=Vector3.up*(PitTop-.033f);
            s.shadow.GetComponent<MeshFilter>().sharedMesh=Shape("Stone.shadow",SoftCard);
            // The shadow of a card at the bottom of the pit is lost in the dark.
            s.shadow.transform.localPosition=s.at+(pit?new Vector3(0,.02f-PitDepth,0):new Vector3(.05f,.012f,-.06f));
            Tint(s.shadow,SoftShade);
            // Seen past the near lip, the floor of the pit sits a little further away.
            if(pit)s.at+=Vector3.forward*.08f;
        }
        public bool Shaded(int seat)=>platforms[seat].Shaded;
        // Around the cat the light starts under the head, so that none of its own edge shows.
        static Mesh PitHalo(bool cat)=>cat?Shape("Stone.halo.cat",()=>Band(PitLip,PitLip,PitLip,-.14f,.19f,1)):Shape("Stone.halo.pit",()=>Band(PitLip,PitLip,PitLip,.012f,.15f,1));
        void LightStone(Station s,bool glowing,bool pointed)
        {
            s.halo.enabled=glowing||pointed;
            // The hard inner band would cut through the head of the cat.
            s.pad.enabled=s.halo.enabled&&!(s.zone==Zone.Grave&&Swallows(s.side));
            s.fill.enabled=glowing&&s.zone!=Zone.Grave;
            if(!glowing&&!pointed)return;
            // Hovering an inert card does not make it look playable. A destination
            // changes from jade to amber as the pointer actually crosses its rim.
            // A usable card shines more than an empty place, in the colour of what it can do.
            bool card=glowing&&s.occupied;
            var accent=glowing?pointed||s.effect?EffectLight:card?Mint:C(0x08b786):C(0xffedbd);
            Tint(s.fill,Alpha(accent,pointed?.36f:.18f));
            Tint(s.halo,Alpha(accent,pointed||card?.95f:.52f));
            Tint(s.pad,glowing?pointed||s.effect?EffectLight:card?Mint:C(0x1adfa1):Color.white);
        }
        // The companion's face for its player's plate, photographed once on its own podium.
        readonly Texture2D[,] badges=new Texture2D[2,DuelFamiliar.Count];
        public Texture2D Badge(int seat)=>badges[seat,petKinds[seat]];
        void TakeBadge(int seat)
        {
            var pet=pets[seat];
            if(!pet||!pet.isActiveAndEnabled)return;
            // At rest with open eyes: the badge would keep a blink for the whole session.
            pet.SetReducedMotion(true);
            try{MakeBadge(seat,petKinds[seat],pet);}finally{pet.SetReducedMotion(reduced);}
        }
        public void SetCatOption(int option)
        {
            option=StoneArt.Draft(option);
            if(DuelFamiliar.CatOption==option)return;
            DuelFamiliar.SetCatOption(option);
            for(int seat=0;seat<2;seat++)for(int model=0;model<DuelFamiliar.Count;model++){
                if(badges[seat,model])UnityEngine.Object.Destroy(badges[seat,model]);
                badges[seat,model]=null;
            }
            BindPropShadow();
        }
        public Texture2D ThemeBadge(int model)
        {
            if(!badges[0,model]){
                // Do not move either player's live companion for a menu photo.
                var actor=new GameObject("Companion preview");
                try{
                    actor.transform.position=Vector3.down*60;
                    var pet=NewMate(model,actor.transform,Vector3.zero);
                    pet.SetReducedMotion(true);
                    MakeBadge(0,model,pet);
                }finally{actor.SetActive(false);UnityEngine.Object.Destroy(actor);}
            }
            return badges[0,model];
        }
        void MakeBadge(int seat,int model,DuelFamiliar pet)
        {
            const int w=188,h=184;
            Texture2D print;
            try{
                print=Photograph("Badge "+seat,w,h,seat==0?C(0x0e4a5e):C(0x5c1330),lens=>{
                    pet.SetLookElevation(8);
                    var head=pet.HeadBounds();
                    // The resting cat is wider and closer to the ground.
                    // Include both ears inside the hexagon without shrinking the seated cats.
                    bool resting=DuelFamiliar.CatOption==2;
                    lens.orthographic=true;lens.orthographicSize=head.extents.y*(resting?1.48f:1.26f);
                    lens.transform.rotation=Quaternion.Euler(8,seat==0?-12:12,0);
                    // Nothing behind the companion gets into the picture.
                    var center=head.center+(resting?Vector3.up*(.16f*head.extents.y):Vector3.zero);
                    lens.transform.position=center-lens.transform.forward*3;
                    lens.nearClipPlane=.1f;lens.farClipPlane=3+head.extents.magnitude*1.1f;
                });
            }finally{pet.SetLookElevation(Tilt);}
            var px=print.GetPixels32();
            Color team=Team(seat);
            for(int j=0;j<h;j++)for(int i=0;i<w;i++){
                float d=StoneArt.Hexagon((i+.5f)/w*2-1,(j+.5f)/h*2-1,.97f);
                // Inside the rim the picture stays as it was taken.
                if(d<=-.115f){px[j*w+i].a=255;continue;}
                Color c=px[j*w+i];
                c=Color.Lerp(c,C(0x0c1024),Mathf.Clamp01((d+.115f)*60));
                c=Color.Lerp(c,team,Mathf.Clamp01((d+.08f)*60));
                c.a=1-Mathf.Clamp01((d+.012f)*70);
                px[j*w+i]=c;
            }
            print.SetPixels32(px);print.Apply(true,true);
            badges[seat,model]=print;
        }
        // Heights measured on the original table. Its cards are wider than ours for the same height.
        // shortcut: the width follows our narrower print, widen the print to 0.686 to match it too.
        static float StoneSize(Station s)=>s.zone switch{
            Zone.Unit=>1.565f/D,Zone.Back=>1.305f/D,Zone.Ground=>1.165f/D,Zone.Grave=>.4f,_=>1.485f/D};
        // Every card in play floats a little over its plate.
        const float Float=.15f;

        // Flat pieces ---------------------------------------------------------
        static Mesh Build(List<Vector3> v,List<Vector2> uv,List<int> ix)
        {
            var m=new Mesh{indexFormat=IndexFormat.UInt16};
            m.SetVertices(v);m.SetUVs(0,uv);m.SetTriangles(ix,0,true);
            m.UploadMeshData(true);
            return m;
        }
        static Vector2[] Rounded(float x,float z,float r)
        {
            const int n=9;
            var p=new Vector2[n*4];
            for(int q=0;q<4;q++)for(int k=0;k<n;k++){
                float a=(q+k/(n-1f))*Mathf.PI*.5f;
                float sx=q==0||q==3?1:-1,sz=q<2?1:-1;
                p[q*n+k]=new Vector2(sx*(x-r)+Mathf.Cos(a)*r,sz*(z-r)+Mathf.Sin(a)*r);
            }
            return p;
        }
        // The flat Atmosphere paint fades towards UV 0 and 1. Its middle is solid.
        static Mesh Patch(float x,float z,float r)
        {
            var v=new List<Vector3>{Vector3.zero};var uv=new List<Vector2>{Vector2.one*.5f};var ix=new List<int>();
            var edge=Rounded(x,z,r);
            for(int i=0;i<edge.Length;i++){
                v.Add(new Vector3(edge[i].x,0,edge[i].y));uv.Add(Vector2.one*.5f);
                ix.AddRange(new[]{0,i+1,(i+1)%edge.Length+1});
            }
            return Build(v,uv,ix);
        }
        // With fade, the shader's own soft border runs from the inner edge to the outer one.
        static Mesh Band(float x,float z,float r,float inner,float outer,float fade=0)
        {
            var v=new List<Vector3>();var uv=new List<Vector2>();var ix=new List<int>();
            var a=Rounded(x+inner,z+inner,Mathf.Max(.02f,r+inner));
            var b=Rounded(x+outer,z+outer,r+outer);
            for(int i=0;i<a.Length;i++){
                v.Add(new Vector3(a[i].x,0,a[i].y));v.Add(new Vector3(b[i].x,0,b[i].y));
                uv.Add(new Vector2(Mathf.Lerp(.5f,.965f,fade),.5f));uv.Add(new Vector2(Mathf.Lerp(.5f,1,fade),.5f));
                int k=i*2,n=(i+1)%a.Length*2;
                ix.AddRange(new[]{k,k+1,n,n,k+1,n+1});
            }
            return Build(v,uv,ix);
        }
        // Nested translucent prints add up to one soft edge. The caller scales the
        // shadow to the card plus .09 m, so author it in that space.
        static Mesh SoftCard()
        {
            var v=new List<Vector3>();var uv=new List<Vector2>();var ix=new List<int>();
            for(int layer=0;layer<SoftLayers;layer++){
                float grow=.14f-.022f*layer;
                var edge=Rounded(W*.5f+grow,D*.5f+grow,.06f+Mathf.Max(0,grow));
                int centre=v.Count;
                v.Add(Vector3.zero);uv.Add(Vector2.one*.5f);
                foreach(var p in edge){v.Add(new Vector3(p.x/(W+.09f),0,p.y/(D+.09f)));uv.Add(Vector2.one*.5f);}
                for(int i=0;i<edge.Length;i++)ix.AddRange(new[]{centre,centre+1+(i+1)%edge.Length,centre+1+i});
            }
            return Build(v,uv,ix);
        }
        static Mesh SoftFoot()
        {
            var v=new List<Vector3>();var uv=new List<Vector2>();var ix=new List<int>();
            for(int layer=0;layer<SoftLayers;layer++){
                var edge=Rounded(.62f-.045f*layer,.50f-.045f*layer,.50f-.045f*layer);
                int centre=v.Count;
                v.Add(Vector3.zero);uv.Add(Vector2.one*.5f);
                foreach(var p in edge){v.Add(new Vector3(p.x,0,p.y));uv.Add(Vector2.one*.5f);}
                for(int i=0;i<edge.Length;i++)ix.AddRange(new[]{centre,centre+1+(i+1)%edge.Length,centre+1+i});
            }
            return Build(v,uv,ix);
        }
        // A pile on its plinth is one solid block, as thick as it has cards. Its place and its top card
        // tell the two decks apart, so both have the same quiet edges.
        static float Thickness(Station s)=>.0088f*Mathf.Max(1,s.count);
        void StackBlock(Station s)
        {
            var block=s.stack[0];
            block.enabled=true;
            block.GetComponent<MeshFilter>().sharedMesh=Shape("Stone.block",Sides);
            block.transform.localPosition=s.at;
            block.transform.localRotation=Quaternion.Euler(0,s.yaw,0);
            block.transform.localScale=new Vector3(W*StoneSize(s),Thickness(s),D*StoneSize(s));
            Tint(block,C(0x858597),StoneArt.Edges());
        }
        // Four upright sides of a unit box. Each has its own column in the picture of the card edges.
        static Mesh Sides()
        {
            var v=new List<Vector3>();var uv=new List<Vector2>();var ix=new List<int>();
            var foot=new[]{new Vector2(-.5f,-.5f),new Vector2(.5f,-.5f),new Vector2(.5f,.5f),new Vector2(-.5f,.5f)};
            for(int n=0;n<4;n++){
                Vector2 a=foot[n],b=foot[(n+1)%4];
                int k=v.Count;
                v.Add(new Vector3(a.x,0,a.y));v.Add(new Vector3(b.x,0,b.y));v.Add(new Vector3(b.x,1,b.y));v.Add(new Vector3(a.x,1,a.y));
                for(int c=0;c<4;c++)uv.Add(new Vector2((n+.5f)/4,c<2?0:1));
                ix.AddRange(new[]{k,k+2,k+1,k,k+3,k+2});
            }
            return Build(v,uv,ix);
        }
        // Lasting cracks stay inside the wall and stop at the lips of the holes.
        static bool Spared(Vector3 p)
        {
            var at=new Vector2(p.x,p.z);
            bool Near(Vector2 hole,float lip)=>(at-hole).sqrMagnitude<lip*lip||(at+hole).sqrMagnitude<lip*lip;
            return Mathf.Abs(p.x)>WallX-.2f||Mathf.Abs(p.z)>WallZ-.2f||Near(Pit,PitLip)||Near(Exile,VoidLip);
        }
        const int SoftLayers=8;
        static readonly Color SoftShade=C(0x1d1206,.12f);
    }

    internal static partial class StudioModel
    {
        internal static Mesh Shape(string key,Func<Mesh> make)
        {
            if(!library.TryGetValue(key,out var parts)){
                var mesh=make();mesh.name=key;
                parts=library[key]=new[]{new Section{mesh=mesh}};
            }
            return parts[0].mesh;
        }
    }

    // Every texel is a function of its place on the table in metres.
    internal static partial class StoneArt
    {
        // Rows are handed out one at a time. A quiet thread can start early, and every core
        // joins in on what is left as soon as the picture is needed.
        sealed class Canvas
        {
            public readonly int w,h;
            readonly Color32[] px;
            readonly float x0,z0;
            readonly int perMetre;
            readonly Func<float,float,Color> paint;
            int next,done;
            public Canvas(float x0,float z0,float x1,float z1,int perMetre,Func<float,float,Color> paint)
            {
                w=Mathf.RoundToInt((x1-x0)*perMetre);h=Mathf.RoundToInt((z1-z0)*perMetre);
                px=new Color32[w*h];
                this.x0=x0;this.z0=z0;this.perMetre=perMetre;this.paint=paint;
            }
            public void Paint()
            {
                for(int j;(j=Interlocked.Increment(ref next)-1)<h;Interlocked.Increment(ref done)){
                    float z=z0+(j+.5f)/perMetre;
                    for(int i=0;i<w;i++)px[j*w+i]=paint(x0+(i+.5f)/perMetre,z);
                }
            }
            public Color32[] Finish()
            {
                Parallel.For(0,Environment.ProcessorCount,_=>Paint());
                SpinWait.SpinUntil(()=>Volatile.Read(ref done)==h);
                return px;
            }
        }
        static Texture2D Upload(string name,Canvas canvas)
        {
            var px=canvas.Finish();
            var tex=new Texture2D(canvas.w,canvas.h,TextureFormat.RGBA32,true){name="Stone "+name,wrapMode=TextureWrapMode.Clamp,
                filterMode=FilterMode.Trilinear,anisoLevel=8};
            tex.SetPixels32(px);tex.Apply(true,true);
            return tex;
        }
        // The edges of a pile: about thirty lines, darker on the sides that face away from the light.
        static Texture2D edges;
        internal static Texture2D Edges()
        {
            if(edges)return edges;
            const int h=128;
            var px=new Color32[4*h];
            var side=new[]{.80f,.62f,.70f,.94f};
            for(int j=0;j<h;j++)for(int i=0;i<4;i++)
                px[j*4+i]=Times(Color.white,side[i]*((j&3)==0?.62f:1-.10f*Hash(j>>2,i))*Mathf.Lerp(.7f,1,j/(h*.2f)));
            edges=new Texture2D(4,h,TextureFormat.RGBA32,true){name="Card edges",wrapMode=TextureWrapMode.Clamp,filterMode=FilterMode.Trilinear};
            edges.SetPixels32(px);edges.Apply(true,true);
            return edges;
        }

        static float Hash(int x,int y)
        {
            unchecked{
                uint h=(uint)(x*374761393+y*668265263);
                h=(h^(h>>13))*1274126177u;
                return ((h^(h>>16))&0xffff)/65535f;
            }
        }
        static float Noise(float x,float y)
        {
            int i=Mathf.FloorToInt(x),j=Mathf.FloorToInt(y);
            float u=x-i,v=y-j;
            u=u*u*(3-2*u);v=v*v*(3-2*v);
            return Mathf.Lerp(Mathf.Lerp(Hash(i,j),Hash(i+1,j),u),Mathf.Lerp(Hash(i,j+1),Hash(i+1,j+1),u),v);
        }
        static float Step(float a,float b,float x){x=Mathf.Clamp01((x-a)/(b-a));return x*x*(3-2*x);}
        // 1 inside [a,b], with one soft texel at both ends.
        static float Within(float a,float b,float x){const float e=.006f;return Step(a-e,a+e,x)*(1-Step(b-e,b+e,x));}
        static float RoundBox(float x,float z,float hx,float hz,float r)
        {
            float a=Mathf.Abs(x)-hx+r,b=Mathf.Abs(z)-hz+r;
            float ox=Mathf.Max(a,0),oz=Mathf.Max(b,0);
            return Mathf.Sqrt(ox*ox+oz*oz)+Mathf.Min(Mathf.Max(a,b),0)-r;
        }
        static Color Times(Color c,float f)=>new Color(c.r*f,c.g*f,c.b*f,1);
        static Color Course(float x,float z,float shade)
        {
            int row=Mathf.FloorToInt(z/.98f);
            float shift=x+((row&1)==0?0:.47f);
            int col=Mathf.FloorToInt(shift/.94f);
            float u=shift-col*.94f,v=z-row*.98f;
            float chip=.012f*(Noise(x*9,z*9)-.5f);
            float edge=Mathf.Min(Mathf.Min(u,.94f-u),Mathf.Min(v,.98f-v))+chip;
            float tone=Hash(col,row)-.5f,heat=Hash(col+71,row+13)-.5f;
            var c=new Color(.612f+.05f*heat,.357f,.247f-.03f*heat);
            float speck=Hash(Mathf.FloorToInt(x*17),Mathf.FloorToInt(z*17))-.5f;
            c=Times(c,1+.15f*tone+.10f*(Noise(x*2.6f,z*2.6f)-.5f)+.055f*speck);
            float moss=(1-shade)*Step(.56f,.74f,Noise(x*.62f+20,z*.62f+4)*.7f+Noise(x*2.3f+8,z*2.3f)*.3f);
            c=Color.Lerp(c,Times(C(0x7c6a3a),1+.15f*tone),.46f*moss);
            // Lit upper left arris, shaded lower right one, then the joint.
            float lift=Mathf.Min(u,.98f-v)+chip,sink=Mathf.Min(.94f-u,v)+chip;
            c=Times(c,1+.09f*(1-Step(.03f,.06f,lift))-.11f*(1-Step(.03f,.075f,sink)));
            return Color.Lerp(C(0x5b2f1d),c,Step(.016f,.028f,edge));
        }

        // The wall behind every menu: the bricks around the table at night, brightest behind the title.
        internal const string WallKey="MenuStoneWall";
        public static Texture2D Wall()
        {
            if(!wall)wall=Resources.Load<Texture2D>(WallKey)??MakeWall();
            return wall;
        }
        internal static Texture2D MakeWall()=>Upload("Wall",new Canvas(0,0,16,9,80,(x,z)=>{
            float dx=(x-8)/10.5f,dz=(z-6.2f)/7.4f;
            float light=Mathf.Clamp01(1-dx*dx-dz*dz);
            return Color.Lerp(C(0x070b1c),Times(Course(x,z,0),.34f),.25f+.6f*light);
        }));
        static Texture2D wall;

        // Interface pieces cut from the same material: a rimmed disc and a gold star.
        static readonly Dictionary<string,Texture2D> pieces=new Dictionary<string,Texture2D>();
        static Texture2D Piece(string key,int size,Func<float,float,Color> paint)
        {
            if(pieces.TryGetValue(key,out var tex))return tex;
            return pieces[key]=PaintPiece(key,size,paint);
        }
        static Texture2D PaintPiece(string name,int size,Func<float,float,Color> paint)
        {
            var px=new Color32[size*size];
            // As for the slab, paint independent rows on the CPU. Texture creation and upload
            // stay on the main thread. Never stall the first click baking a disc serially.
            Parallel.For(0,size,j=>{
                float y=(j+.5f)/size*2-1;
                for(int i=0;i<size;i++)px[j*size+i]=paint((i+.5f)/size*2-1,y);
            });
            var tex=new Texture2D(size,size,TextureFormat.RGBA32,true){name=name,wrapMode=TextureWrapMode.Clamp,filterMode=FilterMode.Trilinear};
            tex.SetPixels32(px);tex.Apply(true,true);
            return tex;
        }
        // Cut upper right and lower left corners echo the bevel of the table.
        public static Texture2D Plaque()=>Piece("HUD plate",256,(x,y)=>{
            float d=Mathf.Abs(x*2.9f+y);
            return new Color(1,1,1,Step(3.51f,3.47f,d));
        });
        // The disc fills 86% of the picture, the rest holds its shadow.
        public const float DiscFill=.86f;
        // A finite palette. Only bake on a new material, never at a particular animation frame.
        static readonly Dictionary<(int,Color,Color,Color),Texture2D> dials=new Dictionary<(int,Color,Color,Color),Texture2D>();
        public static Texture2D Disc(int size,Color face,Color low,Color rim)
        {
            var key=(size,face,low,rim);
            if(dials.TryGetValue(key,out var tex))return tex;
            float weight=size==288?.118f:size==224?.14f:.18f;
            return dials[key]=PaintDisc(size,face,low,rim,Ink,weight,size==288?.952f:.935f);
        }
        static Texture2D PaintDisc(int size,Color face,Color low,Color rim,Color dark,float weight,float edge)=>
            PaintPiece(size==288?"Seal":"Dial",size,(x,y)=>{
                float r=Mathf.Sqrt(x*x+y*y)/DiscFill,e=2.4f/size/DiscFill;
                float sy=(y+.07f)/DiscFill,shade=Mathf.Sqrt(x*x/DiscFill/DiscFill+sy*sy);
                var c=Color.Lerp(face,low,Step(.15f,1,new Vector2(x*.9f,y-.34f).magnitude));
                c=Color.Lerp(c,Times(low,.55f),Step(1-weight-.16f,1-weight,r)*.65f);
                c=Color.Lerp(c,Color.white,.07f*Step(.15f,.21f,y+x*.28f));
                c=Color.Lerp(c,Times(dark,.74f),Step(1-weight-.04f-e,1-weight-.04f+e,r));
                var metal=Times(rim,.9f+.17f*y-.07f*x);
                metal=Color.Lerp(metal,Color.white,Step(edge-.035f,edge-.025f,r)*.4f);
                c=Color.Lerp(c,metal,Step(1-weight-e,1-weight+e,r));
                c=Color.Lerp(c,dark,Step(edge-e,edge+e,r));
                float a=1-Step(1-e,1+e,r);
                float drop=.5f*(1-Step(.93f,1.13f,shade));
                c=Color.Lerp(C(0x120a04),c,a);
                c.a=a+(1-a)*drop;
                return c;
            });
        // A soft light in the shape of a card, 16 units wide around one of 118 by 190.
        public static Texture2D Glow()=>Piece("Glow",256,(x,y)=>{
            float d=RoundBox(x*76,y*112,57,93,7);
            float a=1-Mathf.Clamp01(d/17);
            return new Color(1,1,1,a*a);
        });
        // Distance outside a hexagon that points left and right, as wide as it is high.
        public static float Hexagon(float x,float y,float size)
        {
            x=Mathf.Abs(x);y=Mathf.Abs(y);
            return Mathf.Max(y-size,(x*2+y-size*2)*.4472f);
        }
        // The mark of a level: a drop with a leaning tip and a lighter heart.
        public static Texture2D Flame()=>Piece("Flame",96,(x,y)=>{
            float Edge(float scale,float foot){
                float v=(y-foot)/scale,t=Mathf.Clamp01(v);
                float half=v<0?.56f*Mathf.Sqrt(Mathf.Max(0,1-v*v/.31f)):.56f*Mathf.Pow(1-t,.8f)*(1+.35f*t);
                float lean=.2f*Mathf.Sin(t*4.2f)*t;
                return Mathf.Max(Mathf.Abs(x/scale-lean)-half,Mathf.Max(v-1,-v-.56f))*scale;
            }
            float d=Edge(1.04f,-.2f);
            var c=Color.Lerp(C(0xff5a1f),C(0xffa21f),Step(.6f,-.6f,y));
            c=Color.Lerp(Sun,c,Step(-.03f,.05f,Edge(.55f,-.36f)));
            c=Color.Lerp(c,Ink,Step(-.03f,.03f,d));
            c.a=1-Step(.11f,.16f,d);
            return c;
        });
    }
}
