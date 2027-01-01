using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using UnityEngine;
using UnityEngine.Rendering;

namespace MemeDuel
{
    // The stone table is modelled in Blender and rendered once from the camera of a match
    // (arena/blender/field). Each seat's half is a picture laid over a grid of the real depths, so
    // cards, companions and effects stand in it, and a small move of the camera stays believable.
    // The frame of the pits and the companion's stand are cut-outs, put into the picture here.
    internal static partial class StoneArt
    {
        // Only StoneInlay.cs reads it, and nothing draws those patterns since the field became a picture.
        static readonly Color Deep=Swatch.C(0x8f7852);
        internal sealed class Half
        {
            public Texture2D print;
            public Mesh mesh;
            // The states of a graveyard that moves: each covers the hole left for it in the mesh.
            public Half[] faces;
            public void Drop(){UnityEngine.Object.Destroy(print);UnityEngine.Object.Destroy(mesh);if(faces!=null)foreach(var f in faces)f.Drop();}
        }
        sealed class Sheet
        {
            public byte[] px;
            public int w,h;
            public Vector3[] at;
            public Vector2[] uv;
            public int[] faces,walls;
            public Vector4[] part;
            public Vector3[] rim;
            public Sheet[] states;
        }
        // The colour of each field's light on a neutral grey, for the cut-outs.
        static readonly Vector3[] tones={
            new Vector3(.86f,.93f,1),new Vector3(1.04f,.99f,.9f),new Vector3(.6f,.76f,.92f),
            new Vector3(1.15f,1.16f,1.15f),new Vector3(1.03f,1.005f,1.07f)
        };
        static readonly Vector3[] draftTones={tones[0],new Vector3(1,.90f,.78f),new Vector3(.92f,.85f,1)};
        // Stand 0 and the old colourful field share the same even lighting.
        const float PitShade=.87f,StandShade=.79f;
        static readonly string[] files={null,"sandstone","slate","jade","meme"};
        static readonly string[] deskFiles={"keystroke","roast","mixtape"};
        static readonly string folder=Path.Combine(Application.streamingAssetsPath,"Field");
        static readonly Dictionary<(int skin,int ring,int stand,int seat,int gate),Task<Sheet>> jobs=new Dictionary<(int,int,int,int,int),Task<Sheet>>();

        // Safe to call again for a half that is already on its way.
        public static void Prepare(int skin,int ring,int stand,int seat,int gate)
        {
            var key=(skin,ring,stand,seat,gate);
            if(!jobs.ContainsKey(key))jobs[key]=Task.Run(()=>Lay(skin,ring,stand,seat,gate));
        }
        public static bool Ready(int skin,int ring,int stand,int seat,int gate)=>jobs.TryGetValue((skin,ring,stand,seat,gate),out var job)&&job.IsCompleted;
        // A choice that was skipped before it could be shown would stay in memory, 20 MB each.
        public static void Forget(int skin,int ring,int stand,int seat,int gate)=>jobs.Remove((skin,ring,stand,seat,gate));
        // How often a table on show made the game wait for its next picture.
        public static int Stops;
        // Waits for the picture if it is not ready yet, about a quarter of a second.
        public static Half Take(int skin,int ring,int stand,int seat,int gate)
        {
            Prepare(skin,ring,stand,seat,gate);
            var key=(skin,ring,stand,seat,gate);
            var sheet=jobs[key].GetAwaiter().GetResult();
            jobs.Remove(key);
            var half=Upload(sheet,"Stone "+Name(skin)+" "+seat);
            if(sheet.states!=null)half.faces=Array.ConvertAll(sheet.states,s=>Upload(s,"Cat "+seat));
            return half;
        }
        static Half Upload(Sheet sheet,string name)
        {
            var print=new Texture2D(sheet.w,sheet.h,TextureFormat.RGBA32,true){name=name,
                wrapMode=TextureWrapMode.Clamp,filterMode=FilterMode.Trilinear};
            print.SetPixelData(sheet.px,0);print.Apply(true,true);
            var mesh=new Mesh{name=name,indexFormat=IndexFormat.UInt32,vertices=sheet.at,uv=sheet.uv};
            mesh.SetUVs(1,sheet.part);mesh.SetUVs(2,sheet.rim);
            // A match draws the first set only. The broken sides need a second material.
            mesh.subMeshCount=sheet.walls==null?1:2;
            mesh.SetTriangles(sheet.faces,0);
            if(sheet.walls!=null)mesh.SetTriangles(sheet.walls,1);
            // The pieces fall far below the table.
            mesh.bounds=new Bounds(Vector3.down*4,new Vector3(30,24,30));mesh.UploadMeshData(true);
            return new Half{print=print,mesh=mesh};
        }

        [DllImport("meme_duel_image",CallingConvention=CallingConvention.Cdecl)]
        static extern int md_decode([In]byte[] data,UIntPtr size,out uint w,out uint h,out IntPtr pixels);
        [DllImport("meme_duel_image",CallingConvention=CallingConvention.Cdecl)]
        static extern void md_pixels_release(IntPtr pixels,uint w,uint h);
        // Rows from the bottom up.
        internal static byte[] Decode(string file,out int w,out int h)
        {
            var data=File.ReadAllBytes(file);
            int status=md_decode(data,(UIntPtr)data.Length,out uint x,out uint y,out IntPtr pixels);
            if(status!=0||pixels==IntPtr.Zero)throw new IOException("Không đọc được ảnh sân: "+Path.GetFileName(file));
            try{
                w=(int)x;h=(int)y;
                var px=new byte[w*h*4];
                Marshal.Copy(pixels,px,0,px.Length);
                return px;
            }finally{md_pixels_release(pixels,x,y);}
        }
        static Sheet Lay(int skin,int ring,int stand,int seat,int gate)
        {
            // The user can choose a different sample while a task is reading its two files.
            // Resolve both using the key captured on enqueue, never the live menu option.
            int draft=skin-Count;
            string field=draft>=0?deskFiles[draft]:files[skin];
            var light=draft>=0?draftTones[draft]:tones[skin];
            string side=seat==0?"near":"far";
            var sheet=new Sheet();
            sheet.px=Decode(Path.Combine(folder,field+"-"+side+".jpg"),out sheet.w,out sheet.h);
            int nx,ny,high;
            Vector3[] relief;
            using(var r=new BinaryReader(File.OpenRead(Path.Combine(folder,field+".rel")))){
                nx=r.ReadInt32();ny=r.ReadInt32();int wide=r.ReadInt32();high=r.ReadInt32();
                // The decoder shrinks anything wider than 4096, and then the pieces would land in the wrong place.
                if(wide!=sheet.w)throw new IOException("Sai cỡ ảnh sân: "+field);
                var raw=r.ReadBytes(nx*ny*6);
                relief=new Vector3[nx*ny];
                for(int i=0,k=0;i<relief.Length;i++,k+=6)
                    relief[i]=new Vector3(Half16(raw,k),Half16(raw,k+2),Half16(raw,k+4));
            }
            // The far half is the top of the picture.
            int top=seat==0?high-sheet.h:0;
            var rim=new Slip("ring"+ring+"-"+side);
            if(gate!=ring)rim.UseGate(new Slip("ring"+gate+"-"+side),seat);
            var tone=skin==Meme?light/PitShade:light;
            Slip[] states=null;
            var hole=new RectInt();
            byte[] under=null;
            if(ring==DuelStage.Cat){
                states=new Slip[DuelStage.Faces];
                for(int k=0;k<states.Length;k++)states[k]=new Slip("ring"+ring+"-"+side+"-"+k);
                float cx=(nx-1f)/sheet.w,cy=(ny-1f)/high;
                var p=states[0];
                hole.SetMinMax(new Vector2Int(Mathf.FloorToInt(p.x*cx),Mathf.FloorToInt(p.y*cy)),
                    new Vector2Int(Mathf.CeilToInt((p.x+p.w)*cx),Mathf.CeilToInt((p.y+p.h)*cy)));
                under=(byte[])sheet.px.Clone();
            }
            rim.Rise(relief,nx);rim.Paint(sheet.px,sheet.w,sheet.h,0,top,tone);
            var foot=new Slip("stand"+stand+"-"+side);
            foot.Rise(relief,nx);foot.Paint(sheet.px,sheet.w,sheet.h,0,top,light*(skin==Meme?stand==0?1:1/StandShade:stand==0?StandShade:1));
            Weave(sheet,relief,nx,ny,(seat==0?top:sheet.h)/(float)high,seat,hole);
            if(states!=null)sheet.states=Array.ConvertAll(states,p=>State(sheet,under,relief,nx,ny,high,top,hole,p,tone,gate==ring?default:rim.GateRows(seat)));
            Crack(sheet,seat,true);
            if(sheet.states!=null)foreach(var state in sheet.states)Crack(state,seat,false);
            return sheet;
        }
        // The small picture of one choice, made next to the real thing.
        internal static Texture2D Photo(string kind,int i)
        {
            var print=new Texture2D(2,2,TextureFormat.RGBA32,true){name=kind+i,wrapMode=TextureWrapMode.Clamp};
            string key=kind+i;
            if(kind=="table"){
                if(i==0)key=deskFiles[BoardOption];
                else if(i==Meme)key="table0";
            }
            print.LoadImage(File.ReadAllBytes(Path.Combine(folder,"photo-"+key+".jpg")),true);
            return print;
        }
        static float Half16(byte[] raw,int at)=>Mathf.HalfToFloat((ushort)(raw[at]|raw[at+1]<<8));

        // One cut-out file: where it lies in the whole picture, its own depths and its pixels from the top.
        sealed class Slip
        {
            readonly byte[] raw;
            public readonly int x,y,w,h;
            readonly int i0,j0,gx,gy;
            public Slip(string name)
            {
                using(var file=File.OpenRead(Path.Combine(folder,name+".piece")))
                using(var unpack=new DeflateStream(file,CompressionMode.Decompress))
                using(var all=new MemoryStream()){unpack.CopyTo(all);raw=all.ToArray();}
                int Int(int n)=>BitConverter.ToInt32(raw,n*4);
                x=Int(0);y=Int(1);w=Int(2);h=Int(3);i0=Int(4);j0=Int(5);gx=Int(6);gy=Int(7);
            }
            // Both openings share one atlas tile. Replace the banished part
            // up to the grout line in both layers. The opposite side is rotated.
            // These dimensions are local to the mesh baker, not screen pixels.
            static int Edge(int rows,int seat)=>Mathf.RoundToInt(rows*(seat==0?.474f:.563f));
            public (int from,int to) GateRows(int seat)=>seat==0?(y,y+Edge(h,seat)):(y+Edge(h,seat),y+h);
            public void UseGate(Slip tile,int seat)
            {
                if((x,y,w,h,i0,j0,gx,gy)!=(tile.x,tile.y,tile.w,tile.h,tile.i0,tile.j0,tile.gx,tile.gy))
                    throw new InvalidDataException("Hai khung mộ và khu loại không cùng kích thước.");
                void Transfer(int at,int stride,int rows)
                {
                    int edge=Edge(rows,seat);
                    int from=at+(seat==0?0:edge*stride);
                    Buffer.BlockCopy(tile.raw,from,raw,from,(seat==0?edge:rows-edge)*stride);
                }
                Transfer(32,gx*12,gy);
                Transfer(32+gx*gy*12,w*4,h);
            }
            // The height is 99 where the piece has nothing.
            Vector3 Point(int i,int j){int at=32+(j*gx+i)*12;return new Vector3(BitConverter.ToSingle(raw,at),BitConverter.ToSingle(raw,at+4),BitConverter.ToSingle(raw,at+8));}
            public void Rise(Vector3[] relief,int nx)
            {
                for(int j=0;j<gy;j++)for(int i=0;i<gx;i++){
                    var p=Point(i,j);
                    if(p.y<90)relief[(j0+j)*nx+i0+i]=p;
                }
            }
            // The depth at a point of the whole picture, for a piece with a finer grid of its own.
            public Vector3 At(float px,float py)
            {
                float a=(px-x)/w*(gx-1),b=(py-y)/h*(gy-1);
                if(a<0||b<0||a>gx-1||b>gy-1)return new Vector3(0,99,0);
                int i=Mathf.Min((int)a,gx-2),j=Mathf.Min((int)b,gy-2);
                Vector3 p=Point(i,j),q=Point(i+1,j),r=Point(i,j+1),s=Point(i+1,j+1);
                if(p.y<90&&q.y<90&&r.y<90&&s.y<90)return Vector3.Lerp(Vector3.Lerp(p,q,a-i),Vector3.Lerp(r,s,a-i),b-j);
                return Point(Mathf.RoundToInt(a),Mathf.RoundToInt(b));
            }
            // Onto rows from the bottom up whose top left corner is (left, top) in the whole picture.
            public void Paint(byte[] px,int wide,int high,int left,int top,Vector3 tone)
            {
                int at=32+gx*gy*12;
                for(int j=0;j<h;j++){
                    int row=y-top+j;
                    if(row<0||row>=high){at+=w*4;continue;}
                    int to=((high-1-row)*wide+x-left)*4;
                    for(int i=0;i<w;i++,at+=4,to+=4){
                        int a=raw[at+3];
                        if(a==0)continue;
                        for(int c=0;c<3;c++)px[to+c]=(byte)((Mathf.Min(255,raw[at+c]*tone[c])*a+px[to+c]*(255-a))/255);
                    }
                }
            }
        }
        // One state of a moving graveyard: a picture of its own over the hole, with depths twice as fine.
        static Sheet State(Sheet all,byte[] under,Vector3[] relief,int nx,int ny,int high,int top,RectInt hole,Slip p,Vector3 tone,(int from,int to) gate)
        {
            float cx=all.w/(nx-1f),cy=high/(ny-1f);
            int left=Mathf.FloorToInt(hole.xMin*cx),up=Mathf.Max(top,Mathf.FloorToInt(hole.yMin*cy));
            var s=new Sheet{w=Mathf.Min(all.w,Mathf.CeilToInt(hole.xMax*cx))-left,h=Mathf.Min(top+all.h,Mathf.CeilToInt(hole.yMax*cy))-up};
            s.px=new byte[s.w*s.h*4];
            // Around the piece the table as it is, under the piece the table without any frame.
            for(int j=0;j<s.h;j++){
                int row=up+s.h-1-j,from=((all.h-1-(row-top))*all.w+left)*4,to=j*s.w*4;
                Buffer.BlockCopy(all.px,from,s.px,to,s.w*4);
                if(row>=p.y&&row<p.y+p.h)Buffer.BlockCopy(under,from+(p.x-left)*4,s.px,to+(p.x-left)*4,p.w*4);
            }
            p.Paint(s.px,s.w,s.h,left,up,tone);
            // The part of the banished zone keeps the frame chosen for it. The table already has it.
            bool Gate(float row)=>row>=gate.from&&row<gate.to;
            for(int j=0;j<s.h;j++){
                int row=up+s.h-1-j;
                if(Gate(row))Buffer.BlockCopy(all.px,((all.h-1-(row-top))*all.w+left)*4,s.px,j*s.w*4,s.w*4);
            }
            int m=hole.width*2+1,n=hole.height*2+1;
            s.at=new Vector3[m*n];s.uv=new Vector2[m*n];
            for(int j=0;j<n;j++)for(int i=0;i<m;i++){
                float gx=hole.xMin+i*.5f,gy=hole.yMin+j*.5f;
                bool edge=i==0||j==0||i==m-1||j==n-1;
                var at=edge||Gate(gy*cy)?new Vector3(0,99,0):p.At(gx*cx,gy*cy);
                if(at.y>=90){
                    int a=Mathf.Min((int)gx,nx-2),b=Mathf.Min((int)gy,ny-2);
                    at=Vector3.Lerp(Vector3.Lerp(relief[b*nx+a],relief[b*nx+a+1],gx-a),Vector3.Lerp(relief[(b+1)*nx+a],relief[(b+1)*nx+a+1],gx-a),gy-b);
                }
                s.at[j*m+i]=at;
                s.uv[j*m+i]=new Vector2((gx*cx-left)/s.w,1-(gy*cy-up)/s.h);
            }
            s.faces=new int[(n-1)*(m-1)*6];
            for(int j=0,k=0;j+1<n;j++)for(int i=0;i+1<m;i++)Cell(s.faces,ref k,j*m+i,m);
            return s;
        }
        static void Cell(int[] faces,ref int k,int a,int row)
        {
            faces[k++]=a;faces[k++]=a+1;faces[k++]=a+row;
            faces[k++]=a+1;faces[k++]=a+row+1;faces[k++]=a+row;
        }
        // Two triangles per cell. An extra row lies exactly on the seam between the seats.
        static void Weave(Sheet sheet,Vector3[] relief,int nx,int ny,float seam,int seat,RectInt hole)
        {
            float cut=seam*(ny-1);
            int first=seat==0?Mathf.FloorToInt(cut)+1:0,last=seat==0?ny-1:Mathf.CeilToInt(cut)-1,rows=last-first+2;
            var at=sheet.at=new Vector3[rows*nx];
            var uv=sheet.uv=new Vector2[rows*nx];
            int above=Mathf.FloorToInt(cut);
            for(int n=0;n<rows;n++){
                bool edge=n==(seat==0?0:rows-1);
                int row=first+n-(seat==0?1:0);
                float f=edge?seam:row/(ny-1f),v=seat==0?(1-f)/(1-seam):1-f/seam;
                for(int i=0;i<nx;i++){
                    at[n*nx+i]=edge?Vector3.Lerp(relief[above*nx+i],relief[Mathf.Min(ny-1,above+1)*nx+i],cut-above):relief[row*nx+i];
                    uv[n*nx+i]=new Vector2(i/(nx-1f),v);
                }
            }
            var faces=sheet.faces=new int[((rows-1)*(nx-1)-hole.width*hole.height)*6];
            for(int n=0,k=0;n+1<rows;n++)for(int i=0;i+1<nx;i++)
                if(!hole.Contains(new Vector2Int(i,first+n-(seat==0?1:0))))Cell(faces,ref k,n*nx+i,nx);
        }
    }
}
