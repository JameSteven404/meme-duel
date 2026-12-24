using UnityEngine;
using UnityEngine.Rendering;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        // Skin IDs are stable save/network values. Wardrobe pack IDs follow
        // the four originals. Mounts belong to seats, never to a pet model.
        static readonly string[] dockMeshes={"ArcadeDock","SilkDock","CoralDock","OrbitDock"};
        static readonly string[] dockNames={"Phím F","Bệ máy thùng","Trống hội","Bệ vỏ sò","Bệ quỹ đạo"};
        public static int PackPet(int style)=>DuelFamiliar.Originals+style;
        // The stand that belongs to a printed field. The first stand is the meme table's.
        public static int DockOf(int field)=>field+1;
        public static string StandName(int style)=>dockNames[style];
        public int PodiumStyle(int seat)=>platforms[seat].Style;
        public float PodiumLight(int seat)=>platforms[seat].Light;
        public float PodiumAngle(int seat)=>platforms[seat].Angle;
        public Vector2 PodiumPoint(int seat,float x=.92f,float z=-.21f)=>
            ToUI(podiums[seat].TransformPoint(new Vector3(x,.25f,z)));

        public static int SeatKey(int seat,bool stand)=>ObjectCount+2*seat+(stand?1:0);
        public bool OnSampleStand(int pet,Vector2 cursor)
        {
            var ray=cam.ViewportPointToRay(new Vector3(cursor.x/1600f,1-cursor.y/900f,0));
            return samples[pet].Distance(ray)<studio[pet].SurfaceHit(ray);
        }
        public void TapSeat(int seat,bool stand)
        {
            if(!stand)pets[seat].React("tap");
            platforms[seat].Tap();
        }

        // Only the three joints change. Each mesh and its palette are shared
        // across the two seats and the wardrobe, even for matching skins.
        sealed class Pedestal
        {
            sealed class Shell
            {
                public readonly Transform root,meter,pulse;
                public readonly Renderer[] parts;
                public readonly Vector3 home;
                public Shell(int style,Transform mount,Color accent)
                {
                    // shortcut: the giant key exists only in the picture of the meme table, a printed field shows the arcade dock for it.
                    root=StudioModel.Ornament(dockMeshes[Mathf.Max(0,style-1)],mount,accent);
                    meter=root.Find("Meter");pulse=root.Find("Pulse");
                    home=pulse.localPosition;
                    parts=root.GetComponentsInChildren<Renderer>(true);
                }
            }
            readonly Transform parent;
            readonly Shell[] variants=new Shell[StoneArt.Count];
            readonly MaterialPropertyBlock light=new MaterialPropertyBlock();
            static readonly int tint=Shader.PropertyToID("_Color"),effect=Shader.PropertyToID("_Response");
            Shell current;
            Color accent;
            int direction=1;
            float time,focus,lastFocus;
            public float Light { get;private set; }
            public float Angle { get;private set; }
            public int Style { get;private set; }=-1;
            readonly bool drawn;
            // On the stone table the stand is part of the picture. Only its answer to a tap is left here.
            readonly Renderer glow,foot;
            public Pedestal(Transform mount,bool inPicture=false)
            {
                parent=mount;drawn=!inPicture;
                if(drawn)return;
                glow=StudioModel.Bind(StudioModel.Node("Stand glow",mount,Vector3.up*.29f),
                    StudioModel.Shape("Stone.stand",()=>Band(1.12f,1.12f,1.12f,-.03f,.30f,1)),StudioModel.Paint("Atmosphere","0",Color.white));
                // The companion is not in the picture, so its shadow on the stand is drawn here.
                foot=StudioModel.Bind(StudioModel.Node("Stand shadow",mount,new Vector3(.07f,.32f,-.07f)),
                    StudioModel.Shape("Stone.foot",SoftFoot),StudioModel.Paint("Atmosphere","0",Color.white));
                StudioModel.Tint(foot,SoftShade);
            }
            public void Shade(bool on){if(foot)foot.enabled=on;}
            public bool Shaded=>foot&&foot.enabled;
            public void Dress(int style,Color color,int sign=1)
            {
                if(Style==style&&accent==color&&direction==sign)return;
                if(current!=null)current.root.gameObject.SetActive(false);
                current=variants[style]??=new Shell(style,parent,color);
                Style=style;direction=sign;accent=color;
                current.root.gameObject.SetActive(drawn);
                time=Angle=Light=focus=lastFocus=0;
                current.pulse.localPosition=current.home;
                current.meter.localRotation=Quaternion.identity;
                Paint();
            }
            public void Cast(CommandBuffer buffer,Material depth)
            {
                if(current==null||!drawn||!parent.gameObject.activeInHierarchy)return;
                foreach(var part in current.parts)buffer.DrawRenderer(part,depth,0,0);
            }
            // The mounts are circular. Intersect the upper face, then
            // the front rim below it. Exclude empty corners of the AABB.
            public float Distance(Ray ray)
            {
                if(current==null||!parent.gameObject.activeInHierarchy)return float.PositiveInfinity;
                var m=parent.worldToLocalMatrix;
                Vector3 p=m.MultiplyPoint3x4(ray.origin),v=m.MultiplyVector(ray.direction);
                if(v.y<-.0001f){
                    float top=(.281f-p.y)/v.y;
                    if(top>0){
                        var spot=p+v*top;
                        if(spot.x*spot.x+spot.z*spot.z<=1.15f*1.15f)return top;
                    }
                }
                float a=v.x*v.x+v.z*v.z,b=p.x*v.x+p.z*v.z,c=p.x*p.x+p.z*p.z-1.14f*1.14f;
                float d=b*b-a*c;
                if(d<0||a<1e-6f)return float.PositiveInfinity;
                float side=(-b-Mathf.Sqrt(d))/a,h=p.y+v.y*side;
                return side>0&&h>-.02f&&h<.34f?side:float.PositiveInfinity;
            }
            public void Hover(bool hot){focus=hot?1:0;}
            public void Tap(){time=1;}
            void Paint()
            {
                light.SetColor(tint,accent);
                light.SetVector(effect,new Vector4(focus,Light,-1,0));
                foreach(var part in current.parts)part.SetPropertyBlock(light);
                lastFocus=focus;
                if(!glow)return;
                glow.enabled=focus>0||Light>0;
                StudioModel.Tint(glow,Swatch.Alpha(Color.Lerp(accent,Color.white,.35f),Mathf.Clamp01(.35f*focus+.8f*Light)));
            }
            public void Tick(float delta,bool still)
            {
                if(current==null)return;
                float pulse=0;
                if(time>0){
                    time=Mathf.Max(0,time-delta/(Style==1?.61f:.83f));
                    float u=1-time;
                    pulse=Style switch {
                        1=>Mathf.Abs(Mathf.Sin(u*10.9f))*time, // double drum beat
                        2=>Mathf.Sin(u*Mathf.PI)*(.8f+.2f*Mathf.Cos(13*u)),
                        _=>Mathf.Sin(Mathf.Min(1,u*1.12f)*Mathf.PI)*time*1.26f
                    };
                    if(time==0)pulse=0;
                }
                if(!still&&delta>0){
                    float speed=Style switch {0=>19f,1=>6f,2=>-10f,_=>14f};
                    Angle=Mathf.Repeat(Angle+direction*speed*delta*(1+8*pulse),360);
                    current.meter.localRotation=Quaternion.Euler(0,Angle,0);
                }
                if(pulse!=Light||lastFocus!=focus||still&&Light>0){
                    current.pulse.localPosition=current.home+Vector3.up*(still?0:.04f*pulse);
                    Light=pulse;
                    Paint();
                }
            }
        }
    }
}
