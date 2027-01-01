using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using Object=UnityEngine.Object;

namespace MemeDuel
{
    // A summon is a 2D composition in points, with the table held at its natural angle.
    // At the last frame the actual zone takes over. Animation cannot modify a single move.
    internal sealed partial class DuelStage
    {
        static readonly string[] compass={"right","bottomRight","bottom","bottomLeft","left","topLeft","top","topRight"};
        static Color[] signalColors=>SummonNames.Pair;
        static Color[] summonColors=>SummonNames.Ink;
        static readonly Vector2 origin=new Vector2(800,390);
        const float Tau=2*Mathf.PI;
        RenderTexture paper;
        Material printSignal;
        public void DisposeView()
        {
            FreePropShadow();
            for(int i=0;i<mateMeshes.Length;i++)if(!baked[i]&&mateMeshes[i]!=null)
                foreach(var mesh in mateMeshes[i])Object.Destroy(mesh);
            prints.ReleaseFinishes();
            if(printSignal)Object.Destroy(printSignal);
            if(hitInk)Object.Destroy(hitInk);
            if(paper){paper.Release();Object.Destroy(paper);}
            for(int n=0;n<2;n++){
                halves[n]?.Drop();halves[n]=null;
                // A picture still being made for this stage has nobody else to take it.
                if(wanted[n].skin>=0&&laid[n]!=wanted[n])StoneArt.Forget(wanted[n].skin,wanted[n].ring,wanted[n].stand,n,wanted[n].gate);
            }
            foreach(var badge in badges)Object.Destroy(badge);
            CloseSeal();
            DisposeSurface();
        }
        public void Remove()
        {
            DisposeView();
            root.gameObject.SetActive(false);
            Object.Destroy(root.gameObject);
        }
        static Vector2 Rot2(float angle)=>new Vector2(Cos(angle),Sin(angle));
        static void Stroke(Vector2 a,Vector2 b,Color color,float w)=>Line(a.x,a.y,b.x,b.y,color,w);
        static Rect Central(Vector2 center,float width,float height)=>R(center.x-width*.5f,center.y-height*.5f,width,height);
        bool SignalReady()
        {
            if(printSignal)return true;
            var shader=Resources.Load<Shader>("Studio/Signal");
            if(!shader||!shader.isSupported)return false;
            printSignal=new Material(shader);
            return true;
        }
        // The first use of a shader stops the picture. Each sequence is drawn once behind the cover of a match, one a frame.
        internal int warmed;
        internal bool WarmScenes()
        {
            if(warmed>12||reduced)return true;
            int step=warmed++;
            if(step==8){if(HitReady())Stamp(hitInk);}
            // The first blow: its beam, the cracks, the chips and a card that breaks.
            else if(step>8)Stamp(step==9?trails[0].sharedMaterial:step==10?blast.sharedMaterial:step==11?spall.sharedMaterial:StudioModel.Paint("Shatter","pieces",Color.white));
            else if(SignalReady()){printSignal.SetFloat("_Mode",step);printSignal.SetFloat("_Clock",.6f);Stamp(printSignal);}
            return false;
        }
        void Signal(float t,Vector2 center,float amount)
        {
            if(amount<=0)return;
            if(!SignalReady()){Box(R(0,0,1600,900),Alpha(Ink,amount));return;}
            int route=Mathf.Clamp(Channel,0,6);
            printSignal.SetFloat("_Clock",t);
            printSignal.SetFloat("_Mode",route==6&&Shot.way=="special"?7:route);
            printSignal.SetVector("_Center",new Vector4(center.x/1600,1-center.y/900,0,0));
            printSignal.SetVector("_Ink",summonColors[route]);
            printSignal.SetVector("_Accent",signalColors[route]);
            Composite(printSignal,amount);
        }
        void Composite(Material material,float amount)
        {
            Stamp(material);
            Picture(R(0,0,1600,900),paper,Alpha(Color.white,amount));
        }
        void Stamp(Material material)
        {
            if(!paper){
                int h=SystemInfo.graphicsMemorySize>0&&SystemInfo.graphicsMemorySize<1536?540:900;
                paper=new RenderTexture(h*16/9,h,0,RenderTextureFormat.ARGB32,RenderTextureReadWrite.sRGB)
                    {name="Meme Duel • 2D",filterMode=FilterMode.Bilinear,wrapMode=TextureWrapMode.Clamp};
            }
            var target=RenderTexture.active;
            var srgb=GL.sRGBWrite;
            try{
                GL.sRGBWrite=QualitySettings.activeColorSpace==ColorSpace.Linear;
                Graphics.Blit(Texture2D.whiteTexture,paper,material);
            }finally{RenderTexture.active=target;GL.sRGBWrite=srgb;}
        }

        // All card faces come from the persistent library and keep the same printed aspect.
        static Rect FaceRect(Vector2 pos,float height)=>Central(pos,height*Prints.FaceW/Prints.FaceH,height);
        void FlatPrint(int id,Rect rect,float rotation,float alpha,Color edge,float aura=0,float reveal=-1,float plate=1)
        {
            if(rect.width<.01f||alpha<=.001f)return;
            var old=GUI.matrix;
            G.Rotate(rotation,rect.center);
            float r=rect.height*.027f;
            Box(R(rect.x-rect.width*.021f,rect.y+rect.height*.022f,rect.width*1.05f,rect.height*1.013f),
                C(0x01051d,.83f*alpha*plate),r+2);
            if(aura>0){
                float turn=Mathf.Min(1,rect.width*.007f);
                Box(Inset(rect,-4*turn),Alpha(edge,aura*.18f*alpha),r+3);
                Box(Inset(rect,-1.75f*turn),Alpha(Color.Lerp(edge,Color.white,.45f),aura*.85f*alpha),r+1);
            }
            prints.DrawFace(rect,id,r,alpha);
            JewelBeat(id,rect,reveal,alpha);
            GUI.matrix=old;
        }
        // One short beat beyond the corners. The centre stays clear even on a small card.
        void JewelBeat(int id,Rect rect,float progress,float opacity)
        {
            if(reduced||progress<=0||progress>=1||rect.width<50||opacity<.01f)return;
            int grade=prints.Finish(id);
            if(grade==0)return;
            float unit=Mathf.Clamp(rect.width/240f,.55f,1.46f);
            for(int n=0;n<2*grade;n++){
                float u=(progress-.068f*n)/.78f;
                if(u<=0||u>=1)continue;
                float pulse=Sin(Mathf.PI*u);
                float size=unit*(grade==1?12:16)*pulse;
                float a=opacity*pulse;
                float sx=(n==1||n==2)?1:-1;
                float sy=(n&1)==0?-1:1;
                float gap=(5+27*u*u)*unit;
                var p=new Vector2(rect.center.x+sx*(rect.width*.5f+gap),rect.center.y+sy*(rect.height*.5f+gap*.72f));
                var key=grade==1?Sky:(n==0||n==1?Sun:Mint);
                Diamond(p.x,p.y,size*1.56f,Alpha(key,.17f*a));
                Diamond(p.x,p.y,size*.79f,Alpha(key,.97f*a));
                Stroke(p-Vector2.up*size*1.7f,p+Vector2.up*size*1.7f,Alpha(Ivory,a),1.65f*unit);
                Stroke(p-Vector2.right*size,p+Vector2.right*size,Alpha(Ivory,a),1.4f*unit);
                Diamond(p.x,p.y,size*.39f,Alpha(Color.white,a));
                if(grade==2){
                    float dust=unit*(20+45*u);
                    Diamond(p.x+sx*dust*.46f,p.y-sy*dust,size*.42f,Alpha(key,a));
                    Diamond(p.x-sx*dust*.95f,p.y+sy*dust*.64f,size*.25f,Alpha(Ivory,a));
                }
            }
        }
        void Prism(Vector2 pos,float radius,Color key,float alpha,float rotation)
        {
            if(radius<.01f||alpha<.005f)return;
            var m=GUI.matrix;
            G.Rotate(rotation,pos);
            Diamond(pos.x,pos.y,radius*1.42f,Alpha(key,.14f*alpha));
            Diamond(pos.x,pos.y,radius,Alpha(key,.92f*alpha));
            Diamond(pos.x,pos.y,radius*.61f,Alpha(Ink,alpha));
            Diamond(pos.x,pos.y,radius*.34f,Alpha(Ivory,alpha));
            GUI.matrix=m;
        }
        void Traces(float t,float alpha)
        {
            if(alpha<=0)return;
            var route=Channel;
            float k=Ease(.06f,.40f,t);
            float collapse=Ease(.71f,1.21f,t);
            float a=alpha*k*(1-collapse);
            if(a<=0)return;
            Color ink=summonColors[route],other=signalColors[route];
            float span=1-.6f*collapse;
            if(route==1){
                int stars=Mathf.Clamp(db.cards[Shot.id].level,1,12);
                for(int j=0;j<stars;j++){
                    var u=Rot2(j*(Tau/stars)+t*.8f);
                    var pos=origin+u*318*span;
                    float v=Ease(.20f+.038f*j,.41f+.038f*j,t); // Lit on the pings of the sound.
                    Prism(pos,28,ink,a*v,20*t);
                    if(v>.56f)Diamond(pos.x,pos.y,9,Alpha(Ivory,v*a));
                }
            }else if(route==4){
                var arrows=db.cards[Shot.id].original.arrows;
                for(int j=0;j<8;j++){
                    float theta=j*(Tau/8);
                    var dir=Rot2(theta);
                    var n=new Vector2(-dir.y,dir.x);
                    bool on=arrows!=null&&Array.IndexOf(arrows,compass[j])>=0;
                    var pos=origin+dir*(345+18*(1-k)+9*Sin(t*6+j))*span;
                    for(int s=0;s<2;s++){
                        var p=pos-dir*(19*s);
                        var col=on?Alpha(s==0?Ivory:other,a):Alpha(ink,a*.57f);
                        float w=on?10:4;
                        Stroke(p-dir*20+n*25,p,col,w);Stroke(p,p-dir*20-n*25,col,w);
                    }
                    if(on)Stroke(pos+dir*22,pos+dir*119,Alpha(other,a*(.36f+.32f*k)),3);
                }
            }else if(route==5){
                // The swinging marker follows a planar arc between the two visible scales.
                for(int j=8;j>=0;j--){
                    float theta=.92f*Sin(t*4.4f-1.56f-.039f*j);
                    var top=new Vector2(800,0);
                    var p=top+new Vector2(Sin(theta)*612,Cos(theta)*612);
                    var color=Color.Lerp(ink,other,.5f+.5f*Sin(theta));
                    Stroke(top,p,Alpha(Ivory,a*(j==0?.91f:.13f)),j==0?4:1.5f);
                    Prism(p,j==0?52:29,color,a*(j==0?1:.21f),-theta*57);
                }
            }else{
                // A stack already has a moving edge for each of its materials.
                if(route==2||route==6)return;
                int count=route==0?2:4;
                for(int n=0;n<count;n++){
                    float angle=n*Tau/count+t*1.4f;
                    var dir=Rot2(angle);
                    var p=origin+new Vector2(dir.x*486,dir.y*246)*span;
                    var c=n%2==0?ink:other;
                    Prism(p,27+Sin(t*5+n)*5,c,a,t*54);
                    if(route==3){
                        Stroke(p-Vector2.up*83,p,Alpha(other,a*.34f),6);
                        Stroke(p-Vector2.up*94,p,Alpha(Ivory,a),2);
                    }
                }
            }
        }
        // Public payment order runs left to right. Keep one focus card or a
        // pair at full size and tuck the two wings in on different levels.
        static Pose MaterialLane(int index,int count,float pitch)
        {
            float middle=(count-1)*.5f;
            float offset=index-middle;
            float inner=(count&1)==0?.5f:0;
            float wing=count<=2?0:(Mathf.Abs(offset)-inner)/(middle-inner);
            float direction=offset==0?0:Mathf.Sign(offset);
            // Leave outer lanes straight across when a late card must cross
            // the whole table to reach the last seat of a crowded group.
            float tuck=Mathf.Clamp((pitch-190)*.12f,0,18);
            float x=offset*pitch-direction*tuck*wing*wing;
            float y=16+direction*(12-52*wing);
            float width=pitch*.81f*(1-.20f*wing);
            var size=new Vector2(width,width*Prints.FaceH/Prints.FaceW);
            return new Pose(origin+new Vector2(x,y),size,direction*(5.2f+3*wing),false);
        }
        static float MaterialIn(float t,int j)=>EaseOut((t-SummonTiming.Offset*j)/SummonTiming.Rise);
        void PresentMaterials(float t,float alpha)
        {
            int count=Math.Min(gifts.Count,8);
            if(t>1.23f||count==0)return;
            float pitch=Mathf.Min(340,1480f/count);
            bool labels=t<=.9f&&(Channel==1||Channel==2||Channel==4||Channel==5);
            float bottom=0;
            for(int j=0;j<count;j++){
                float side=j-(count-1)*.5f;
                float pos=count==1?0:side*2/(count-1);
                float appear=MaterialIn(t,j);
                // Overlays used to start sliding together before the last
                // card could be read. Hold the complete row before stacking.
                float fold=Ease(SummonTiming.Fold(Channel==2)+.009f*j,1.15f+.009f*j,t);
                var lane=MaterialLane(j,count,pitch);
                float h=lane.size.y;
                Vector2 p=lane.at;
                if(j<giftsAt.Count)p=Vector2.Lerp(giftsAt[j].at,p,appear);
                float yaw=lane.angle;
                float swirl=Sin(fold*Mathf.PI);
                switch(Channel){
                    case 0:
                        float s=pos<0?-1:1;
                        p=Vector2.Lerp(p,origin,fold)+Rot2(fold*5.31f+.38f)*swirl*s*221;
                        yaw+=fold*158*s;break;
                    case 1:
                        // A larger print needs less travel to keep its lower
                        // edge above the level row throughout the beat.
                        float lift=Mathf.Min(171,240-pitch*.3f);
                        p=Vector2.Lerp(p,origin,fold)+new Vector2(-19*pos,-lift*pos)*swirl;
                        yaw-=pos*fold*36;break;
                    case 2:
                        // Overlay the materials like a stack, from the outside
                        // in. The last gesture settles rather than spinning.
                        float join=Ease(.70f+.011f*j,1.05f+.012f*j,t);
                        p=Vector2.Lerp(p,origin+new Vector2(12,-20)*side,join);
                        p.y-=35*Sin(join*Mathf.PI);
                        yaw*=1-join;break;
                    case 3:
                        p=Vector2.Lerp(p,origin,fold)+Vector2.down*swirl*(155-31*j);
                        yaw-=pos*fold*10;break;
                    case 4:
                        p=Vector2.Lerp(p,origin,fold)+Vector2.up*swirl*(j%2==0?119:-119);
                        yaw*=1-fold;break;
                    case 5:
                        p=Vector2.Lerp(p,origin+new Vector2(pos*555,0),appear)-Vector2.up*fold*64;
                        yaw=-pos*5;break;
                    default:p=Vector2.Lerp(p,origin,fold)-Vector2.up*swirl*127;break;
                }
                // A partner leaves its slot at the size and angle it had there. A set one turns over on its way.
                var lay=j<giftsAt.Count?giftsAt[j]:new Pose(p,FaceRect(default,151).size,yaw,false);
                yaw=Mathf.LerpAngle(lay.angle,yaw,appear);
                float size=Mathf.Max(.01f,Mathf.Lerp(lay.size.y/h,1,appear)*(Channel==5?1-.17f*fold:1-fold*.99f))*h;
                var card=FaceRect(p,size);
                int id=lay.back&&appear<.5f?-1:gifts[j];
                if(lay.back)card=Central(p,card.width*Mathf.Max(.014f,Mathf.Abs(Cos(appear*Mathf.PI))),card.height);
                Color glow=Channel==0||Channel==5?pos<0?summonColors[Channel]:signalColors[Channel]:hue;
                float grown=Mathf.Clamp01(appear*4),fade=alpha*grown*(1-Ease(.88f,1,fold));
                // A partner that lay on the table is solid from the first frame.
                FlatPrint(id,card,yaw,j<giftsAt.Count?1-Ease(.88f,1,fold):fade,glow,.96f*grown);
                if(labels){
                    // Include the lower shadow and both possible corners of a tilted print.
                    float theta=yaw*Mathf.Deg2Rad;
                    float edge=p.y+card.height*.535f*Mathf.Abs(Cos(theta))+card.width*.53f*Mathf.Abs(Sin(theta));
                    bottom=Mathf.Max(bottom,edge);
                }
            }
            if(!labels||bottom>=688)return;
            // Keep each level under its own lane as the prints converge. A card
            // leaving the hand can still cross this row, so let it clear first.
            float y=Mathf.Clamp(bottom+32,origin.y+100+pitch*.59f,716);
            float opacity=alpha*(1-Ease(674,688,bottom));
            float width=Mathf.Min(208,(Channel==5&&count>1?1110f/(count-1):pitch)-22);
            for(int j=0;j<count;j++){
                float appear=MaterialIn(t,j);
                int id=gifts[j];
                if(id<0||j<giftsAt.Count&&giftsAt[j].back&&appear<.5f)continue;
                var c=db.cards[id];
                string tag=Channel==5&&c.scale>0?"THANG   "+c.scale:Channel==1?
                    (c.tuner?"TUNER  •  CẤP ":"CẤP   ")+c.level:Channel==2?"CẤP   "+c.level:
                    Channel==4&&c.style=="link"?"LINK   "+c.level:null;
                if(tag!=null){
                    float x=Channel==5&&count>1?origin.x+555*(2f*j/(count-1)-1):MaterialLane(j,count,pitch).at.x;
                    Color key=Channel==5?(x<origin.x?summonColors[5]:signalColors[5]):hue;
                    float fade=opacity*Mathf.Clamp01(appear*4);
                    var label=Central(new Vector2(x,y),width,40);
                    Box(label,Alpha(Ink,fade),7);
                    Mid(Inset(label,3),tag,19,Alpha(key,fade),Face.Bold,14);
                }
            }
        }
        // Confetti is reserved for the winning screen.
        void VictoryConfetti(Vector2 center,float t,float amount,float size)
        {
            if(t<=0||t>=1||amount<=0)return;
            for(int j=0;j<32;j++){
                float u=Mathf.Clamp01((t-(j%4)*.025f)*(1.05f+.054f*(j%4)));
                float a=2.399963f*j;
                var d=Rot2(a);
                float amp=Sin(u*Mathf.PI);
                float reach=(.57f+Mathf.Repeat(.42421f*j,.55f))*size;
                var target=center+new Vector2(d.x,d.y*.89f)*reach*(.16f+.91f*EaseOut(u));
                target.y+=155*u*u;
                var col=j%3==0?Sun:j%3==1?hue:Ivory;
                float w=(j%5+4)*amp;
                var matrix=GUI.matrix;
                G.Rotate(j*32+u*205,target);
                Box(Central(target,w*1.42f,w*.91f),Alpha(col,Mathf.Clamp01(amount*amp*1.65f)));
                GUI.matrix=matrix;
            }
        }

        // At table scale the print gets a single short mark, drawn in its
        // own margin. Match the material movement, never touch a hidden card.
        void ContactInk(float age)
        {
            float p=Mathf.InverseLerp(0,.19f+.105f*force,age);
            if(p>=1||force<=0||destination.concealed)return;
            var face=PrintBounds(destination,destination.guard);
            float gap=4+EaseOut(p)*(3+force*5),line=1.5f+force*1.8f;
            float strength=(.38f+.49f*force)*(1-p*p),shrink=1-p;
            var ink=Alpha(Color.Lerp(hue,Ivory,.32f),strength);
            float leg=Mathf.Min(23,face.width*.22f)*shrink;
            int voice=ImpactVoice;
            if(voice==5){
                // Only arrows printed on the Link card. Compass uses the same
                // screen convention as the signal at the top of the flight.
                var arrows=db.cards[Shot.id].original.arrows;
                for(int i=0;arrows!=null&&i<8;i++){
                    if(Array.IndexOf(arrows,compass[i])<0)continue;
                    Vector2 d=Rot2(i*Tau/8),n=new Vector2(-d.y,d.x);
                    float edge=.5f/Mathf.Max(Mathf.Abs(d.x)/face.width,Mathf.Abs(d.y)/face.height);
                    var tip=face.center+d*(edge+gap+8);
                    var root=tip-d*8*shrink;
                    Stroke(root+n*leg*.45f,tip,ink,line);
                    Stroke(root-n*leg*.45f,tip,ink,line);
                }
                return;
            }
            for(int side=-1;side<=1;side+=2){
                var outwards=Vector2.right*side;
                var pos=face.center+outwards*(face.width*.5f+gap);
                var up=Vector2.up*leg;
                switch(voice){
                    case 1: // The two halves of the swirl meet on opposite flanks.
                        var dye=Alpha(side<0?summonColors[0]:signalColors[0],strength);
                        var last=pos-up*1.5f;
                        for(int j=1;j<=6;j++){
                            var next=pos+up*(.5f*j-1.5f)+outwards*(9*shrink*Sin(j*Mathf.PI/6));
                            Stroke(last,next,dye,line);last=next;
                        }
                        break;
                    case 2: // One short beat per star, split between the two edges.
                        int stars=Mathf.Clamp(db.cards[Shot.id].level,1,12);
                        for(int j=side<0?0:1;j<stars;j+=2){
                            var point=pos+up*(3*(j+.5f)/stars-1.5f);
                            Stroke(point,point+outwards*10*shrink,ink,line);
                        }
                        break;
                    case 3: // The stack settles in the order it was paid.
                        int cards=Mathf.Clamp(gifts.Count,1,8);
                        for(int j=0;j<cards;j++){
                            var point=pos+Vector2.up*(j-.5f*(cards-1))*8;
                            Stroke(point,point+outwards*(10*shrink)-Vector2.up*3,ink,line);
                        }
                        break;
                    case 4:
                        Stroke(pos-up*1.4f,pos+up*1.4f,ink,line);
                        var gem=pos+up*(1.4f-2.8f*p)*side;
                        Diamond(gem.x,gem.y,6*shrink,Alpha(Ivory,strength));
                        break;
                    case 6:
                        Stroke(pos-up,pos+up,ink,line);
                        Stroke(pos-up,pos-up-outwards*gap,ink,line);
                        Stroke(pos+up,pos+up-outwards*gap,ink,line);
                        break;
                    case 7:
                        var tip=pos+outwards*(8*shrink);
                        Stroke(pos-up,tip,ink,line);Stroke(pos+up,tip,ink,line);
                        break;
                    default:
                        for(int j=-1;j<=1;j+=2){
                            var at=pos+Vector2.up*((face.height*.5f+gap*.64f)*j);
                            Stroke(at,at-outwards*leg,ink,voice==8?line*1.7f:line);
                            Stroke(at,at-up*j,ink,line);
                        }
                        break;
                }
            }
        }
        void Arrival(Station zone,float p,int order,bool big)
        {
            if(zone==null||!zone.occupied)return;
            if(!big&&Shot.kind!="turncard"&&Shot.kind!="flip"){Fly(zone,p,order);return;}
            var place=PrintBounds(zone,zone.guard);
            var target=place.center;
            float finalH=zone.guard?place.width:place.height,finalW=zone.guard?place.height:place.width;
            float f=Ease(0,big?.97f:.86f,p);
            if(big&&force>=.46f){
                // Wind up in the last portrait, accelerate through contact. Never
                // ease to a stop above the slot. The stage absorbs the momentum.
                // Match the source gesture without re-scaling the print in
                // two passes. A short link travels straight down its axis.
                float liftOff=Channel switch{4=>.14f,2=>.41f,3=>.35f,0=>.24f,_=>Shot.way=="special"?.20f:.32f};
                float dive=Mathf.InverseLerp(liftOff,1,p);
                f=.19f*Ease(0,.65f,p)+.81f*dive*dive;
            }
            float tail=1-f;
            bool turn=Shot.kind=="turncard",flip=Shot.kind=="flip";
            var pos=target;
            if(big){
                pos=Vector2.Lerp(origin-Vector2.up*15,target,f);
                pos.y-=Mathf.Sin(f*Mathf.PI)*(Channel==4?8:Channel==3?58:36);
            }
            float heavy=big?force:0;
            float initial=big?597:finalH;
            // Interpolate the two sizes together. A second interpolation on the already
            // shrunken height pinched the print halfway through its flight.
            float squeeze=Mathf.Lerp(initial,finalH,f);
            float width=Mathf.Lerp(big?initial*Prints.FaceW/Prints.FaceH:finalW,finalW,f);
            float lift=Ease(0,.195f,p);
            float scale=1+heavy*(Channel==4?.03f:.088f)*lift*(1-Ease(.77f,1,p));
            if(flip)width*=Mathf.Max(.014f,Mathf.Abs(Cos(f*Mathf.PI)));
            var rotation=Mathf.DeltaAngle(0,zone.yaw);
            if(turn||flip){
                // Turn from the actual previous pose in both directions, including a hidden defender.
                bool guard=previousView!=null?previousView.sides[zone.side].units[zone.index].guard:!zone.guard;
                if(guard!=zone.guard){
                    rotation+=(guard?90:-90)*tail;
                    var before=PrintBounds(zone,guard);
                    squeeze=Mathf.Lerp(guard?before.width:before.height,finalH,f);
                    width=Mathf.Lerp(guard?before.height:before.width,finalW,f);
                    if(flip)width*=Mathf.Max(.014f,Mathf.Abs(Cos(f*Mathf.PI)));
                }
            }else rotation*=Ease(.15f,1,f);
            if(big)rotation+=(zone.side==0?-1:1)*(Channel==4||Channel==2?0:6)*Sin(Mathf.PI*f)-(playsClip?tail:0);
            pos.y-=heavy*(Channel==4?5:27)*Ease(.14f,.82f,p)*(1-Mathf.Pow(Mathf.InverseLerp(.75f,1,p),2));
            if(big){
                // The whole card stays on the screen, also at the top of its arc.
                float r=rotation*Mathf.Deg2Rad;
                pos.y=Mathf.Max(pos.y,16+.5f*scale*(width*Mathf.Abs(Sin(r))+squeeze*Mathf.Abs(Cos(r))));
            }
            if(big&&force>=.46f){
                float dive=Ease(.61f,.88f,p)*(1-Ease(.93f,1,p));
                var direction=target-pos;
                if(direction.sqrMagnitude<225)direction=Vector2.up;
                direction.Normalize();
                var flank=new Vector2(-direction.y,direction.x);
                // Two short traces leave the trailing corners at the moment
                // the face starts to travel. The centre and the target stay clear.
                if(dive>0)for(int side=-1;side<=1;side+=2){
                    var at=pos+flank*(side*width*.39f)-direction*squeeze*.40f;
                    Stroke(at,at-direction*(dive*(34+42*force)),Alpha(hue,dive*.52f),2.4f);
                }
            }
            var card=Central(pos,width*scale,squeeze*scale);
            int face=zone.concealed||flip&&f<.5f?-1:zone.id;
            if(order==0)ShownId=face;
            FlatPrint(face,card,rotation,1,hue,tail*(big?1:.51f),big?-1:p);
        }
        public bool Drawing {get;private set;}
        public void DrawPrints()
        {
            if(!Busy||Event.current.type!=EventType.Repaint)return;
            Drawing=true;
            DrawFlights();
            Drawing=false;
        }
        float SummonOpacity=>Ease(0,.32f,ArtClock)*(1-Ease(staging.Descent-.13f,touchAt-.10f,Elapsed));
        // Cancelling a cut-in can skip its last repaint. Clear both the
        // picture and the state that could still cover a player control.
        void ClearFlightState()
        {
            ClipOnScreen=Leaping=false;FigureAt=default;nameBand=0;
            ClipRect=ClipArt=default;
        }
        void DrawFlights()
        {
            ClearFlightState();
            if(Responding||Finale){DrawBeat();return;}
            if(!reduced&&!dramatic){DrawBeat();DrawSpent();Fragments();DrawLifeFeedback();DrawToll();}
            if(contact){
                if(destination==null)return;
                ContactInk(SinceContact);
                if(!destination.concealed)JewelBeat(destination.id,PrintBounds(destination,destination.guard),SinceContact/.47f,1);
                return;
            }
            float t=Elapsed;
            float exit=staging.Descent;
            if(dramatic){
                float show=ArtClock;
                var alpha=SummonOpacity;
                Signal(show,origin,alpha);
                Traces(show,alpha);
                var look=new Style(db.cards[Shot.id]);
                Gather(look,t,alpha);
                PresentMaterials(show,alpha);
                // Everything after the blow shakes with it. Only the backdrop stays.
                float age=BlowAge;
                var matrix=GUI.matrix;
                GUI.matrix=matrix*Matrix4x4.Translate(Jolt(age));
                Blow(look,age);
                if(playsClip){if(t>=BigOpen&&t<exit){if(leaps)DrawBigLeap(t,exit);else DrawBigClip(t,exit);}}
                else if(age>=0&&t<exit){
                    float way=Shot.side==0?1:-1;
                    var level=GUI.matrix;
                    G.Rotate(-5*way,origin);
                    Strip(look,age,1-Ease(exit-.34f,exit-.04f,t),way,origin.y,330,hue);
                    GUI.matrix=level;
                    // The picture is a still. It is stamped down with the blow, then the
                    // whole face stands large enough to read.
                    float enter=LeapPath.Out(age*1.5f,0),settle=LeapPath.Arc(age,0,.42f);
                    float h=597*(1+.42f*(1-enter));
                    float angle=-(1-enter)*(Channel switch{0=>24,2=>0,4=>0,_=>10});
                    FlatPrint(Shot.id,FaceRect(origin-Vector2.up*15,h),angle,Mathf.Clamp01(age/.05f),hue,.44f+.38f*settle,Mathf.InverseLerp(.05f,.6f,age));
                    ShownId=Shot.id;
                }
                Flash(age);
                GUI.matrix=matrix;
            }
            bool cut=playsClip&&!dramatic;
            if(cut){if(leaps)DrawLeapIn(t);else DrawCutIn(t);}
            float start=dramatic?exit:cut?touchAt-.62f-.07f*secondary.Count:0;
            bool flying=(dramatic||simpleFly)&&t>=start;
            if(flying){
                float p=Mathf.InverseLerp(start,touchAt,t);
                if(!cut)Arrival(destination,p,0,dramatic);
                for(int j=0;j<secondary.Count;j++)
                    Arrival(secondary[j],Mathf.InverseLerp(.04f*(j+1),1,p),j+1,false);
            }
        }
    }
}
