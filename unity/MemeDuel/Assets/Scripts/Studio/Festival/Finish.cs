using System.IO;
using System.Threading.Tasks;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        const float SealLength=9.65f;
        static readonly string[] marks={"X1","X2","X3","X4","X5"};
        static readonly int[] gems={0xffec54,0x39ffb7,0x42caff,0xff8753,0xff548d};
        readonly int[] sealIds=new int[5];
        const int Pieces=5;
        // The beat of the club, 128.6 a minute. Festival.shader and the score count from the same drop.
        const float Bar=.4666667f,DropAt=2.4f,LastTurn=8;
        const int DanceFrames=36,Grin=26; // The dancer looks at the camera from picture 26 to the end.
        Material festival;
        Texture2D dancer;
        Task<(byte[] px,int w,int h)> dancing;
        SealSource selection;
        public SealSource Selection
        {
            get=>selection;
            set{selection=value;ClipUnavailable=false;}
        }
        public bool ClipUnavailable{get;private set;}
        // A rejected draft or an old decoder must not invalidate a later choice.
        internal void CheckSelectedClip(SealSource checkedClip,bool available)
        {
            if(checkedClip!=null&&checkedClip==selection)ClipUnavailable=!available;
        }
        public bool PrintsOnly{get;set;}
        SealVideo footage;
        internal AudioSource ClipOutput=>footage?.Output;
        public void MixClip(float gain)=>footage?.SetGain(OutroTime,gain);
        bool clinched;
        float screen; // How much of the stage the player's own clip covers, from the frame before.
        public bool SealHasFilm=>footage!=null&&footage.Ready;
        long previousFrame;
        public int SealFilmFrames{get;private set;}
        public int SealFilmChanges{get;private set;}
        public int VisibleSeals{get;private set;}
        public double SealSourceHit{get;private set;}
        public long SealSourceFrame{get;private set;}
        public float SealFirstFilm{get;private set;}
        public float SealClosestHit{get;private set;}
        internal Rect SealFilmArea{get;private set;}
        void OpenSeal()
        {
            CloseSeal();
            festival=new Material(Resources.Load<Shader>("Studio/Festival"));
            for(int i=0;i<marks.Length;i++)sealIds[i]=db.Id(marks[i]);
            string sheet=Path.Combine(Application.streamingAssetsPath,"Motion","vu-cong.jpg");
            if(File.Exists(sheet))dancing=Task.Run(()=>{var px=StoneArt.Decode(sheet,out int w,out int h);return (px,w,h);});
            if(!PrintsOnly){
                footage=new SealVideo(root,CheckSelectedClip);
                footage.Prepare(Selection);
            }
            sound?.BeginSealScore();
            SealSourceFrame=-1;SealSourceHit=-1;SealFirstFilm=-1;SealClosestHit=-1;
            clinched=false;previousFrame=-1;SealFilmChanges=SealFilmFrames=VisibleSeals=0;screen=0;
        }
        void CloseSeal()
        {
            sealContactFrame=false;SealFilmArea=default;
            sound?.EndSealScore();
            footage?.Dispose();footage=null;
            if(festival)Object.Destroy(festival);
            festival=null;
            if(dancer)Object.Destroy(dancer);
            dancer=null;dancing=null;
        }
        // Decoded beside the falling cards, uploaded once before he steps into the light.
        // Without the file the print of X1 takes his place.
        void MeetDancer()
        {
            if(dancing==null||dancer)return;
            try{
                var (px,w,h)=dancing.GetAwaiter().GetResult();
                dancer=new Texture2D(w,h,TextureFormat.RGBA32,false,true){name="Dancer",wrapMode=TextureWrapMode.Clamp};
                dancer.SetPixelData(px,0);dancer.Apply(false,true);
                festival.SetTexture("_Dancer",dancer);
            }catch(System.Exception e){Debug.LogWarning("Không đọc được hình vũ công. "+e.Message);}
            dancing=null;
        }
        void SealBeat()
        {
            float t=OutroTime;
            if(!clinched&&t>=8-DuelAudio.HitLead){
                clinched=true;sound?.Cue("finishHit");
            }
            if(t<8)return;
            Shock(t-8,Shake*1.26f,Vector3.forward);
        }
        // The reveal is a property of the adjudicated win. Draw the same
        // public designs as the album. Never disclose hand order, hidden slots
        // or any of the winner's other cards, even during remote replays.
        void SealCards(float t,float fade,Color theme)
        {
            float heading=Ease(.30f,.52f,t)*(1-Ease(1.66f,1.9f,t))*fade;
            Mid(R(276,52,1048,50),"PHONG ẤN     /     "+(goalView.winner==0?"BÊN BẠN":"ĐỐI THỦ"),21,Alpha(theme,heading));
            Mid(R(190,96,1220,89),"NĂM MẢNH HỢP NHẤT",62,Alpha(Ivory,heading),Face.Smash);
            VisibleSeals=0;
            // Each card drops into its own lamp, twice as fast as the beat, then all five go into the dark shape.
            for(int i=0;i<Pieces;i++){
                float hit=.533333f+.5f*Bar*i,age=t-hit;
                if(age<-.2f)break;
                float x=i-.5f*(Pieces-1),fall=Mathf.Clamp01(1+age/.2f);
                float leave=Mathf.Pow(Mathf.InverseLerp(1.72f+.05f*i,2.08f+.05f*i,t),2);
                float land=age<0?0:Mathf.Exp(-age*9);
                var at=new Vector2(800+x*229,Mathf.Lerp(-260,430,fall*fall)+34*land*Mathf.Cos(age*26));
                at=Vector2.Lerp(at,new Vector2(800,470),leave);
                float size=(312+34*land)*(1-.93f*leave);
                if(leave<1)FlatPrint(sealIds[i],FaceRect(at,size),x*2.2f*land+(i%2==0?-70:70)*leave,fade,C(gems[i]),.2f+.8f*land+.7f*leave);
                VisibleSeals|=1<<i;
                float tag=heading*Ease(0,.16f,age);
                if(tag<=0)continue;
                var label=Central(new Vector2(800+x*229,640),92,41);
                Border(label,Alpha(Ink,tag),Alpha(C(gems[i]),tag),7);
                Mid(label,marks[i],23,Alpha(C(gems[i]),tag),Face.Bold);
            }
            Mid(R(326,712,948,51),"Đủ 5 mảnh khác nhau trên tay",21,Alpha(Paper,heading));
        }
        // One half of the name lands on each of the first two beats after the drop, both leave before the side stages open.
        void SealName(float t,float fade)
        {
            float beat=(t-DropAt)/Bar,leave=Ease(3.45f,3.9f,beat);
            for(int n=0;n<2;n++){
                float age=beat-1-n;
                if(age<0||leave>=1)continue;
                float a=Mathf.Clamp01(age*9)*(1-leave)*fade,size=1+.5f*Mathf.Exp(-age*9),side=n==0?-1:1;
                var at=new Vector2(800+side*(535+leave*420),n==0?330:560);
                string word=n==0?"VŨ CÔNG":"NGƯỜI BRAZIL";
                var m=GUI.matrix;
                G.Rotate(-6,at);
                GUIUtility.ScaleAroundPivot(new Vector2(size,size),at);
                Mid(Central(at+new Vector2(6,9),640,150),word,n==0?96:60,Alpha(Ink,a),Face.Smash);
                Mid(Central(at,640,150),word,n==0?96:60,Alpha(n==0?Ivory:Sun,a),Face.Smash);
                GUI.matrix=m;
            }
        }
        // The front row holds up the other four pieces like signs. If a local clip exists it takes the
        // dancer's place on stage: the native frame, with neither a crop nor a substitute illustration.
        float SealReveal(float t,float fade)
        {
            float beat=(t-DropAt)/Bar,pulse=Mathf.Exp(-Mathf.Repeat(beat,1)*4.2f);
            float clipStart=footage?.SceneStart??SealVideo.Earliest;
            float clipEnd=clipStart+(footage?.Length??0);
            float outAt=clipEnd>8.05f?8.01f:clipEnd-.24f;
            float incoming=Mathf.Min(.25f,Mathf.Max(.05f,(clipEnd-clipStart)*.3f));
            float insert=Ease(clipStart+.06f,clipStart+.06f+incoming,t)*(1-Ease(outAt,clipEnd-.01f,t));
            var film=footage?.Frame(t-clipStart,sound?.ReplaySpeed??1);
            if(!film||film.width<1||film.height<1)insert=0;
            for(int i=1;i<Pieces;i++){
                float age=beat-4-i,leave=Mathf.Pow(Mathf.InverseLerp(10.85f+.12f*(i%2),11.7f,beat),2);
                if(age<0||leave>=1)continue;
                float side=i<3?i-3.45f:i-1.55f;
                var at=new Vector2(800+side*262,660+260*Mathf.Exp(-age*7)-26*pulse);
                at=Vector2.Lerp(at,new Vector2(800,430),leave);
                float lean=(Mathf.FloorToInt(beat)+i)%2==0?-6:6;
                FlatPrint(sealIds[i],FaceRect(at,(214+16*pulse)*(1-.9f*leave)),lean*(1-pulse*.5f),fade,C(gems[i]),.3f+.6f*pulse);
            }
            if(insert>0){
                var rotation=footage.Rotation;
                var rect=rotation.Fit(Central(new Vector2(800,430),794,660),film);
                SealFilmArea=rect;
                Border(Inset(rect,-7),Alpha(Ink,insert),Alpha(Sun,insert),8,3);
                rotation.Draw(rect,film,Alpha(Color.white,insert),4);
                long current=footage.FrameIndex;
                if(SealFirstFilm<0)SealFirstFilm=t;
                if(Mathf.Abs(8-t)<Mathf.Abs(8-SealClosestHit)){
                    SealClosestHit=t;
                    SealSourceHit=footage.SourceTime;
                    SealSourceFrame=footage.FrameIndex;
                }
                if(current>previousFrame)SealFilmChanges++;
                previousFrame=current;
                SealFilmFrames++;
            }
            SealName(t,fade);
            return insert;
        }
        // Three rounds of the GIF in twelve beats, so he looks up on every fourth beat and on the last hit.
        static float DanceFrame(float t)
        {
            if(t<DropAt)return 14; // With his back to the hall.
            if(t>=LastTurn)return Mathf.Min(DanceFrames-1,Grin+Mathf.Floor((t-LastTurn)*9));
            return Mathf.Floor(Mathf.Repeat(Grin+(t-DropAt)/Bar*DanceFrames*.25f,DanceFrames));
        }
        void DrawSeal(float t,float fade,Color theme)
        {
            if(!festival)return;
            if(t>=1.8f)MeetDancer();
            float beat=(t-DropAt)/Bar,since=t-LastTurn;
            float pulse=beat>=0&&since<0?Mathf.Exp(-Mathf.Repeat(beat,1)*4.2f):0;
            float slam=since>=0?.16f+.34f*Mathf.Exp(-since*10):0,sway=.018f*Mathf.Sin(beat*Mathf.PI)*(beat>=0&&since<0?1:0);
            if(!reduced&&since>=0)sway+=.03f*Shake*Mathf.Exp(-since*9)*Mathf.Sin(since*60);
            float shown=screen<1?Ease(1.86f,2.12f,t)*(1-screen):0;
            festival.SetVector("_Trim",theme);
            festival.SetFloat("_Clock",t);
            festival.SetVector("_Dance",new Vector4(DanceFrame(t),dancer?shown:0,1+.03f*pulse+slam,sway));
            Composite(festival,fade);
            if(!dancer&&shown>0)FlatPrint(sealIds[0],FaceRect(new Vector2(800+sway*900,400),560*(1+.03f*pulse+slam*.3f)),6*Mathf.Sin(beat*Mathf.PI)*(since<0?1:0),fade*shown,Sun,.5f+.5f*pulse);
            if(t<DropAt)SealCards(t,fade,theme);
            screen=t<DropAt?0:t<8.18f?SealReveal(t,fade):0;
            if(since>0)VictoryConfetti(new Vector2(800,330),Mathf.Clamp01(since/1.4f),fade,760);
            float finish=Ease(8.19f,8.46f,t)*fade;
            if(finish<.01f)return;
            var at=new Vector2(800,692+60*(1-finish));
            Mid(Central(at-Vector2.up*98,884,55),"VŨ CÔNG NGƯỜI BRAZIL",30,Alpha(Sun,finish),Face.Smash);
            string verdict=goalView.winner==0?"BẠN THẮNG":"ĐỐI THỦ THẮNG";
            Mid(Central(at+Vector2.up*7,1238,164),verdict,109,Alpha(Ink,finish),Face.Smash,67);
            Mid(Central(at,1238,164),verdict,109,Alpha(Ivory,finish),Face.Smash,67);
            Mid(Central(at+Vector2.up*100,973,61),"ĐỦ 5 MẢNH PHONG ẤN",29,Alpha(theme,finish),Face.Bold);
        }
    }
}
