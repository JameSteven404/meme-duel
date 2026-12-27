using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using UnityEngine;
using Object=UnityEngine.Object;

namespace MemeDuel
{
    internal sealed partial class Prints
    {
        // A meme with a real clip plays it wherever its face is shown, all copies together. Every other
        // card is still. StreamingAssets/Motion/<code>.mjpg holds JPEG pictures one after another, made by
        // scripts/arena/motion.mjs, the last ones already fading into the first.
        // A worker reads and decodes one picture ahead. The main thread only uploads what is ready, and a
        // late picture is skipped, so a slow disk or a full table costs pictures and never a frame.
        // shortcut: 16 clips at once, one more keeps its print. Raise Most if a screen can show more.
        internal const int ClipRate=25;
        const int Most=16,UploadsPerFrame=6;
        const float Linger=4,Smallest=72;
        internal static string MotionFolder=Path.Combine(Application.streamingAssetsPath,"Motion");
        struct Sheet { public RenderTexture face; public Texture print; public int code,step; }
        sealed class Clip
        {
            public int id,seen,next,shown=-1;
            // A figure without its background: every picture is followed by its outline, see Breakout.cs.
            public bool cut;
            public float from,used;
            public bool again,broken;
            public string path;
            public Texture2D picture;
            // The table keeps the Vietnamese print, the hand and the reader show the translated one.
            public readonly Sheet[] sheets=new Sheet[2];
            // The worker owns the rest until its job is done.
            public Task<bool> job;
            public byte[] file,one,pixels,alpha;
            public List<int> cuts;
            public int width,height;
        }
        readonly Dictionary<int,string> clipFiles=new Dictionary<int,string>();
        readonly List<Clip> clips=new List<Clip>();
        bool clipsOn=true;
        float clipClock;
        int firstTurn;

        internal int ClipCount=>clipFiles.Count;
        internal int ClipsHeld=>clips.Count;
        public bool ClipInstalled(int id)=>clipFiles.ContainsKey(id);
        // A player's own photo and a waiting print stay exactly as they are.
        public bool Plays(int id)=>clipsOn&&clipFiles.ContainsKey(id)&&!Pending(id)&&!Customized(id);

        internal void FindClips()
        {
            ReleaseClips();clipFiles.Clear();
            try{
                if(!Directory.Exists(MotionFolder))return;
                foreach(string path in Directory.GetFiles(MotionFolder,"*.mjpg")){
                    string code=Path.GetFileNameWithoutExtension(path);
                    int id=library.Id(code);
                    if(id>=0&&Clans.Moves(library.cards[id]))clipFiles[id]=path;
                    else Debug.LogWarning("Bỏ qua ảnh động "+code+". Chỉ quái Meme GIF mới có ảnh động.");
                }
            }catch(Exception e) when(e is IOException||e is UnauthorizedAccessException){
                Debug.LogWarning("Không đọc được thư mục ảnh động. "+e.Message);
            }
        }
        Clip Held(int id,bool cut=false)
        {
            foreach(var c in clips)if(c.id==id&&c.cut==cut)return c;
            return null;
        }
        // Call it as soon as a card is on its way, before its face is drawn. It never waits.
        public void Prepare(int id){Hold(id);if(Leaps(id))Hold(id,true);}
        Clip Hold(int id,bool cut=false)
        {
            if(!Plays(id)||cut&&!figures.ContainsKey(id))return null;
            var c=Held(id,cut);
            if(c==null){
                if(clips.Count>=Most&&!MakeRoom())return null;
                clips.Add(c=new Clip{id=id,cut=cut,path=cut?FigureFile(id):clipFiles[id]});
                Decode(c,0);
            }
            c.seen=Time.frameCount;c.used=clipClock;
            return c.broken?null:c;
        }
        bool MakeRoom()
        {
            int oldest=-1;
            for(int n=0;n<clips.Count;n++)
                if(clips[n].seen<Time.frameCount-2&&(oldest<0||clips[n].seen<clips[oldest].seen))oldest=n;
            if(oldest>=0)Drop(oldest);
            return oldest>=0;
        }
        // Start again from the first picture. The one on screen stays until that one is ready.
        public void Rewind(int id,bool cut=false){var c=Hold(id,cut);if(c!=null&&c.shown>=0)c.again=true;}

        // Once per frame, before anything is drawn, so all copies show the same picture.
        void TickClips(float clock)
        {
            clipClock=clock;
            for(int n=clips.Count-1;n>=0;n--)if(!clipsOn||clock-clips[n].used>Linger)Drop(n);
            int left=UploadsPerFrame,count=clips.Count,waiting=-1;
            for(int n=0;n<count;n++){
                int at=(firstTurn+n)%count;var c=clips[at];
                if(HoldSceneFrame(c))continue;
                if(c.job!=null){
                    if(!c.job.IsCompleted)continue;
                    if(!c.job.Result){
                        c.broken=true;c.job=null;c.shown=-1;c.file=c.one=c.pixels=c.alpha=null;
                        Debug.LogWarning("Không đọc được ảnh động "+c.path);
                        continue;
                    }
                    if(!c.again||c.next==0){
                        if(c.shown>=0&&!c.again&&clock<c.from+c.next/(float)ClipRate)continue;
                        if(left==0){if(waiting<0)waiting=at;continue;}
                        left--;Upload(c);
                        if(c.shown<0||c.again)c.from=clock;
                        c.shown=c.next;c.again=false;
                    }
                    c.job=null;
                }
                // Nothing is decoded for a card that nobody draws.
                if(c.broken||Time.frameCount-c.seen>2)continue;
                Decode(c,c.again||c.shown<0?0:Mathf.Max(c.shown+1,(int)((clock-c.from)*ClipRate)));
            }
            // Whoever had to wait goes first next time.
            firstTurn=Mathf.Max(0,waiting);
        }
        static void Decode(Clip c,int step){c.next=step;c.job=Task.Run(()=>ReadPicture(c));}
        static bool ReadPicture(Clip c)
        {
            try{
                if(c.file==null){
                    // FF D9 ends each JPEG: inside the packed data a real FF is followed by 00.
                    c.file=File.ReadAllBytes(c.path);c.cuts=new List<int>{0};
                    int longest=0;
                    for(int i=1;i<c.file.Length;i++)if(c.file[i]==0xD9&&c.file[i-1]==0xFF){
                        longest=Math.Max(longest,i+1-c.cuts[c.cuts.Count-1]);c.cuts.Add(i+1);
                    }
                    c.one=new byte[longest];
                }
                int parts=c.cut?2:1,count=(c.cuts.Count-1)/parts;
                if(count<1)return false;
                int n=c.next%count*parts;
                return ReadPart(c,n,false)&&(!c.cut||ReadPart(c,n+1,true));
            }catch(Exception){
                // The print stands in for a file that cannot be read.
                return false;
            }
        }
        static bool ReadPart(Clip c,int n,bool outline)
        {
            int size=c.cuts[n+1]-c.cuts[n];
            Buffer.BlockCopy(c.file,c.cuts[n],c.one,0,size);
            if(md_decode(c.one,(UIntPtr)size,out uint w,out uint h,out IntPtr pixels)!=0||pixels==IntPtr.Zero)return false;
            try{
                if(c.pixels==null){c.width=(int)w;c.height=(int)h;c.pixels=new byte[w*h*4];}
                if(w!=c.width||h!=c.height)return false;
                if(!outline){Marshal.Copy(pixels,c.pixels,0,c.pixels.Length);return true;}
                c.alpha??=new byte[c.pixels.Length];
                Marshal.Copy(pixels,c.alpha,0,c.alpha.Length);
                for(int i=0;i<c.alpha.Length;i+=4)c.pixels[i+3]=c.alpha[i];
                return true;
            }finally{md_pixels_release(pixels,w,h);}
        }
        static void Upload(Clip c)
        {
            if(!c.picture)c.picture=new Texture2D(c.width,c.height,TextureFormat.RGBA32,false){name="Meme Duel • clip",wrapMode=TextureWrapMode.Clamp};
            c.picture.SetPixelData(c.pixels,0);c.picture.Apply(false);
        }
        internal int ClipStep(int id){var c=Held(id);return c==null||c.broken?-1:c.shown;}
        internal int ClipLength(int id){var c=Held(id);return c==null||c.broken||c.shown<0?0:c.cuts.Count-1;}

        // The whole face with this moment's picture, or null when the print itself is right.
        internal Texture MovingFace(int id,bool translated=true)
        {
            var c=Hold(id);
            if(c==null||c.shown<0)return null;
            ref var s=ref c.sheets[translated&&!DuelLanguage.Native?1:0];
            var print=Get(id);
            bool fresh=!s.face||!s.face.IsCreated()||s.print!=print||s.code!=DuelLanguage.Current;
            if(!fresh&&s.step==c.shown)return s.face;
            var under=fresh&&translated?PrintInLanguage(id):print;
            if(!s.face)s.face=new RenderTexture(FaceW,FaceH,0,RenderTextureFormat.ARGB32,RenderTextureReadWrite.sRGB){
                name="Meme Duel • moving face",wrapMode=TextureWrapMode.Clamp,useMipMap=true,autoGenerateMips=true,
                filterMode=FilterMode.Trilinear,anisoLevel=4
            };
            s.face.mipMapBias=print.mipMapBias;
            var target=RenderTexture.active;var srgb=GL.sRGBWrite;
            GL.PushMatrix();
            try{
                GL.sRGBWrite=QualitySettings.activeColorSpace==ColorSpace.Linear;
                if(fresh)Graphics.Blit(under,s.face);
                RenderTexture.active=s.face;
                GL.LoadPixelMatrix(0,FaceW,FaceH,0);
                Graphics.DrawTexture(new Rect(OffsetX,FaceH-OffsetY-Edge,Edge,Edge),c.picture,new Rect(0,0,1,1),0,0,0,0,new Color(.5f,.5f,.5f,.5f));
            }finally{
                GL.PopMatrix();
                GL.sRGBWrite=srgb;RenderTexture.active=target;
            }
            s.print=print;s.code=DuelLanguage.Current;s.step=c.shown;
            return s.face;
        }
        // Only the picture of a card. slit is the part of its height that shows, cropped around the middle.
        internal void DrawArt(Rect r,int id,float slit=1)
        {
            if(Event.current.type!=EventType.Repaint)return;
            var part=ArtWindow;
            part.y+=part.height*(1-slit)*.5f;part.height*=slit;
            GUI.DrawTextureWithTexCoords(new Rect(r.x,r.y+r.height*(1-slit)*.5f,r.width,r.height*slit),MovingFace(id)??Get(id),part,true);
        }
        void Drop(int n)
        {
            // A job that still runs keeps its own buffers alive and touches nothing else.
            var c=clips[n];clips.RemoveAt(n);
            if(c.picture)Object.Destroy(c.picture);
            foreach(var s in c.sheets)if(s.face){s.face.Release();Object.Destroy(s.face);}
        }
        void ReleaseClips(){while(clips.Count>0)Drop(clips.Count-1);}
    }
}
