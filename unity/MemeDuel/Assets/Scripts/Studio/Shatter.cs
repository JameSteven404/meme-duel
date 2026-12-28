using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.StudioModel;

namespace MemeDuel
{
    // A card that breaks is the same card, cut along cracks that were always there. The scene says how old the
    // break is, so a pause, a skip or another speed needs nothing of its own.
    internal sealed partial class DuelStage
    {
        // How long the pieces of a card live, and the names of the numbers they are drawn with.
        const float ShardLife=.66f;
        static readonly int Age=Shader.PropertyToID("_Age"),Push=Shader.PropertyToID("_Push"),Manner=Shader.PropertyToID("_Look"),
            Front=Shader.PropertyToID("_Front"),Surface=Shader.PropertyToID("_MainTex");
        readonly List<Renderer> broken=new List<Renderer>();
        int pieces;
        internal int Broken{get{int n=0;foreach(var r in broken)if(r.enabled)n++;return n;}}
        void SweepShards()
        {
            for(int i=pieces;i<broken.Count;i++)broken[i].enabled=false;
            pieces=0;
        }
        // crack 1 with age 0 is a card that has just been hit and still holds together.
        void BreakCard(int id,Vector3 at,Quaternion rotation,float size,float age,Vector3 push,float burst,Color glow,float cracked=1)
        {
            if(age>=ShardLife)return;
            if(pieces==broken.Count)broken.Add(Bind(Node("Broken card",arena),Shape("Card.shards",CutCard),Paint("Shatter","pieces",Color.white)));
            var r=broken[pieces++];
            r.enabled=true;
            r.transform.SetLocalPositionAndRotation(at,rotation);
            r.transform.localScale=new Vector3(W*size,1,D*size);
            fractureBlock.Clear();
            fractureBlock.SetTexture(Surface,prints.Get(id));
            fractureBlock.SetColor(Energy,glow);
            fractureBlock.SetFloat(Age,Mathf.Max(0,age));
            fractureBlock.SetVector(Push,new Vector4(push.x,push.y,push.z,burst));
            fractureBlock.SetVector(Manner,new Vector4(1-Ease(.05f,.3f,age),3.4f,ShardLife,0));
            // Cracked: how far the cracks have run from the middle of the card.
            fractureBlock.SetVector(Front,new Vector4(at.x,at.z,cracked<1?1.5f*cracked:999,0));
            r.SetPropertyBlock(fractureBlock);
        }
        // Cells around uneven points, each a fan from its own middle. The middle knows how far the crack is.
        static Mesh CutCard()
        {
            const int across=4,down=6;
            var seed=new Vector2[across*down];
            for(int i=0;i<seed.Length;i++){
                int x=i%across,y=i/across;
                float a=Mathf.Repeat(Mathf.Sin(i*12.9898f+4.1f)*43758.5453f,1),b=Mathf.Repeat(Mathf.Sin(i*78.233f+1.7f)*12543.123f,1);
                seed[i]=new Vector2((x+.12f+.76f*a)/across-.5f,(y+.12f+.76f*b)/down-.5f);
            }
            var v=new List<Vector3>();var uv=new List<Vector2>();var part=new List<Vector4>();var rim=new List<Vector3>();var ix=new List<int>();
            var cell=new List<Vector2>();
            // Cells are cut in the card's real proportions, or they would all be stretched the same way.
            var real=new Vector2(W,D);
            for(int i=0;i<seed.Length;i++)seed[i]*=real;
            for(int i=0;i<seed.Length;i++){
                CellOf(seed,i,new Rect(-real/2,real),cell);
                if(cell.Count<3)continue;
                var centre=Vector2.zero;
                foreach(var p in cell)centre+=p;
                centre/=cell.Count;
                float inner=9;
                for(int k=0;k<cell.Count;k++){
                    var along=(cell[(k+1)%cell.Count]-cell[k]).normalized;var to=centre-cell[k];
                    inner=Mathf.Min(inner,Mathf.Abs(along.x*to.y-along.y*to.x));
                }
                int first=v.Count;
                var own=new Vector4(centre.x/W,0,centre.y/D,i);
                void Put(Vector2 p,float edge){var u=p/real;v.Add(new Vector3(u.x,0,u.y));uv.Add(u+Vector2.one*.5f);part.Add(own);rim.Add(new Vector3(edge,0,0));}
                Put(centre,inner);
                foreach(var p in cell)Put(p,0);
                for(int k=0;k<cell.Count;k++){ix.Add(first);ix.Add(first+1+k);ix.Add(first+1+(k+1)%cell.Count);}
            }
            var m=new Mesh{name="Card shards"};
            m.SetVertices(v);m.SetUVs(0,uv);m.SetUVs(1,part);m.SetUVs(2,rim);m.SetTriangles(ix,0);
            // The pieces leave the card: never let them be culled with it.
            m.bounds=new Bounds(Vector3.zero,Vector3.one*20);
            m.UploadMeshData(true);
            return m;
        }
        // Everything in the frame that is nearer to this point than to any other.
        internal static void CellOf(Vector2[] seed,int i,Rect frame,List<Vector2> cell)
        {
            var next=new List<Vector2>();
            cell.Clear();
            cell.Add(new Vector2(frame.xMin,frame.yMin));cell.Add(new Vector2(frame.xMin,frame.yMax));cell.Add(new Vector2(frame.xMax,frame.yMax));cell.Add(new Vector2(frame.xMax,frame.yMin));
            for(int j=0;j<seed.Length;j++)if(j!=i){
                Vector2 normal=seed[j]-seed[i],middle=(seed[i]+seed[j])*.5f;
                next.Clear();
                for(int k=0;k<cell.Count;k++){
                    var p=cell[k];var q=cell[(k+1)%cell.Count];
                    float d=Vector2.Dot(p-middle,normal),e=Vector2.Dot(q-middle,normal);
                    if(d<=0)next.Add(p);
                    if(d<0&&e>0||d>0&&e<0)next.Add(Vector2.Lerp(p,q,d/(d-e)));
                }
                cell.Clear();cell.AddRange(next);
            }
        }
    }
}
