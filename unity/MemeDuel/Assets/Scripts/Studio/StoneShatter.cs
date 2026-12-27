using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    // Each half of the table is cut once, together with its picture: uneven pieces with their own middle, the
    // distance to the nearest crack and the moment they let go. In a match nobody can tell; at the end
    // Shatter.shader lets them fall one after another.
    internal static partial class StoneArt
    {
        const int Across=9,Down=4;
        internal const int Pieces=Across*Down;
        // The picture reaches past the screen on every side. The halves meet a little on the near side of the middle.
        const float Wide=26,Broad=7.9f,Seam=-.39f;
        // Made on first use: by then the places of the pits, which another class holds, exist.
        static class Cut
        {
            public static readonly Vector2[][] seeds={Seeds(0),Seeds(1)};
            public static readonly float[][] waits={Waits(0),Waits(1)};
        }
        // From the first piece to the last one.
        internal const float FallSpread=1.15f;
        internal static readonly Vector2[] Hearts={new Vector2(0,-2.4f),new Vector2(0,2.4f)};
        static float Chance(int n){float v=Mathf.Sin(n*12.9898f+4.1f)*4375.8545f;return v-Mathf.Floor(v);}
        static Vector2[] Seeds(int seat)
        {
            float side=seat==0?-1:1;
            var p=new Vector2[Pieces];
            for(int i=0;i<Pieces;i++)
                p[i]=new Vector2(((i%Across+.16f+.68f*Chance(i*2+seat*97))/Across-.5f)*Wide,side*(i/Across+.14f+.72f*Chance(i*2+1+seat*97))/Down*Broad);
            // A graveyard and a companion's stand break off whole.
            foreach(var whole in new[]{DuelStage.Pit*-side,new Vector2(DuelStage.MateX,DuelStage.MateZ)*-side}){
                int near=0;
                for(int i=1;i<Pieces;i++)if((p[i]-whole).sqrMagnitude<(p[near]-whole).sqrMagnitude)near=i;
                p[near]=whole;
            }
            return p;
        }
        // Outwards from the middle of the half, but never in a neat ring.
        static float[] Waits(int seat)
        {
            var w=new float[Pieces];
            float first=99,last=0;
            for(int i=0;i<Pieces;i++){
                w[i]=Vector2.Distance(Seeds(seat)[i],new Vector2(0,seat==0?-2.4f:2.4f))/9+.55f*Chance(i*7+31+seat);
                first=Mathf.Min(first,w[i]);last=Mathf.Max(last,w[i]);
            }
            for(int i=0;i<Pieces;i++)w[i]=(w[i]-first)/(last-first)*FallSpread;
            return w;
        }
        internal static float WaitOf(int seat,int piece)=>Cut.waits[seat][piece];
        internal static float WaitAt(int seat,Vector2 at)=>Cut.waits[seat][Nearest(Cut.seeds[seat],Warp(at))];
        static int Nearest(Vector2[] p,Vector2 at)
        {
            int best=0;float d=float.MaxValue;
            for(int i=0;i<p.Length;i++){float e=(p[i]-at).sqrMagnitude;if(e<d){d=e;best=i;}}
            return best;
        }
        // Cracks in stone are not ruled lines.
        static Vector2 Bend(Vector2 p)=>new Vector2(.09f*Mathf.Sin(p.y*2.1f+1.3f)+.045f*Mathf.Sin(p.y*5.3f),.09f*Mathf.Sin(p.x*1.9f+.7f)+.045f*Mathf.Sin(p.x*4.7f));
        static Vector2 Warp(Vector2 p)=>p+Bend(p);
        static Vector2 Straight(Vector2 q){var p=q;for(int n=0;n<6;n++)p=q-Bend(p);return p;}
        static float Rim(Vector2[] all,int own,Vector2 q)
        {
            float d=float.MaxValue;var a=all[own];float at=(q-a).sqrMagnitude;
            for(int j=0;j<all.Length;j++)if(j!=own)d=Mathf.Min(d,((q-all[j]).sqrMagnitude-at)/(2*Vector2.Distance(a,all[j])));
            return d;
        }
        static void Crack(Sheet s,int seat,bool sides)
        {
            var cells=Cut.seeds[seat];
            int n=s.at.Length;
            var at=new List<Vector3>(n+n/6);var uv=new List<Vector2>(n+n/6);var part=new List<Vector4>(n+n/6);var rim=new List<Vector3>(n+n/6);
            var ix=new List<int>(s.faces.Length+s.faces.Length/6);
            var home=new int[n];var spot=new Vector2[n];
            void Put(Vector3 v,Vector2 t,int piece,float edge,float raw)
            {
                at.Add(v);uv.Add(t);part.Add(new Vector4(cells[piece].x,0,cells[piece].y,piece+seat*Pieces));rim.Add(new Vector3(edge,Cut.waits[seat][piece],raw));
            }
            for(int i=0;i<n;i++){
                spot[i]=Warp(new Vector2(s.at[i].x,s.at[i].z));
                home[i]=Nearest(cells,spot[i]);
                Put(s.at[i],s.uv[i],home[i],Rim(cells,home[i],spot[i]),0);
            }
            // A triangle on a crack belongs to both sides. Each keeps its own copy and the shader cuts it on the line.
            var copy=new Dictionary<(int,int),int>();
            int Of(int i,int piece)
            {
                if(home[i]==piece)return i;
                if(copy.TryGetValue((i,piece),out int k))return k;
                copy[(i,piece)]=k=at.Count;
                Put(s.at[i],s.uv[i],piece,Rim(cells,piece,spot[i]),0);
                return k;
            }
            for(int t=0;t<s.faces.Length;t+=3){
                int a=s.faces[t],b=s.faces[t+1],c=s.faces[t+2];
                void Add(int piece){ix.Add(Of(a,piece));ix.Add(Of(b,piece));ix.Add(Of(c,piece));}
                Add(home[a]);
                if(home[b]!=home[a])Add(home[b]);
                if(home[c]!=home[a]&&home[c]!=home[b])Add(home[c]);
            }
            s.faces=ix.ToArray();
            if(sides)s.walls=Walls(s,seat,cells,home,Put,()=>at.Count).ToArray();
            s.at=at.ToArray();s.uv=uv.ToArray();s.part=part.ToArray();s.rim=rim.ToArray();
        }
        // The broken faces of every piece, and the cut between the halves, which shows once the near one is gone.
        static List<int> Walls(Sheet s,int seat,Vector2[] cells,int[] home,System.Action<Vector3,Vector2,int,float,float> put,System.Func<int> count)
        {
            var ix=new List<int>();var cell=new List<Vector2>();
            var print=new Vector2[Pieces];var seen=new bool[Pieces];
            for(int i=0;i<home.Length;i++)if(!seen[home[i]]){seen[home[i]]=true;print[home[i]]=s.uv[i];}
            var frame=seat==0?Rect.MinMaxRect(-Wide*.5f,-Broad,Wide*.5f,Seam):Rect.MinMaxRect(-Wide*.5f,Seam,Wide*.5f,Broad);
            for(int i=0;i<Pieces;i++){
                DuelStage.CellOf(cells,i,frame,cell);
                for(int k=0;k<cell.Count;k++){
                    Vector2 a=cell[k],b=cell[(k+1)%cell.Count];
                    int n=Mathf.Max(1,Mathf.CeilToInt(Vector2.Distance(a,b)/.35f));
                    for(int j=0;j<=n;j++){
                        var p=Straight(Vector2.Lerp(a,b,j/(float)n));
                        p.y=seat==0?Mathf.Min(p.y,Seam):Mathf.Max(p.y,Seam);
                        bool outside=Mathf.Abs(p.x)>DuelStage.WallX||Mathf.Abs(p.y)>DuelStage.WallZ;
                        var low=Vector2.Lerp(p,cells[i],.10f+.10f*Chance(i*31+k*7+j));
                        put(new Vector3(p.x,outside?.19f:-.015f,p.y),print[i],i,9,1);
                        put(new Vector3(low.x,-.62f-.35f*Chance(i*13+k*5+j),low.y),print[i],i,9,1.75f);
                        if(j==0)continue;
                        int v=count();
                        ix.AddRange(new[]{v-4,v-2,v-3,v-2,v-1,v-3});
                    }
                }
            }
            return ix;
        }
    }
}
