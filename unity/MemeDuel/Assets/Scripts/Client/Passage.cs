using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // The way from a menu to the table. Cards rush at the player until they cover the page, the table is set
    // behind them, and a hole opens on it. It lasts as long as the faces need, and is short when they are ready.
    internal sealed partial class DuelClient
    {
        const float PassageCover=.5f,PassageLeast=.75f,PassageMost=2.6f,PassageOpen=1f;
        const float FlyEvery=.06f,FlyTime=1.2f;
        sealed class Passage
        {
            // Opens the match once the page is covered. The coin toss opens its own.
            public Action enter;
            public float age,sinceLanded=-1,sinceOpen=-1;
            public bool Flies;
            // The print each flying card shows, fixed when it sets off.
            public int[] faces;
            // The match that is ready but not on the table yet.
            public Packet dealt;
            // The companions of that match, made behind the cover.
            public int mine,rival;
            public readonly Dictionary<int,int> shown=new Dictionary<int,int>();
            float Rush=>Flies?1:.5f;
            public float CoverTime=>PassageCover*Rush;
            public float Cover=>Mathf.Clamp01(age/CoverTime);
            public bool Landed=>sinceLanded>=0;
            public bool Opening=>sinceOpen>=0;
            public float Open=>Opening?Mathf.Clamp01(sinceOpen/(PassageOpen*Rush)):0;
        }
        Passage passage;
        Texture2D hole,mist;
        // The other tests ask for a match and use it at once.
        bool Passes=>!isAudit||scenario is "toss" or "entry"||filmingMatch||scenario=="lan"&&toss?.Online==true;

        // True when the page now has to be covered first. The same call comes again behind the cover.
        bool Enter(Action go,int mine=0,int rival=1)
        {
            if(ViewingOnly())return true;
            if(!Passes||passage!=null)return false;
            passage=new Passage{enter=go,mine=mine,rival=rival,Flies=!profile.reduced};
            audioBus.Cue("passage");
            return true;
        }
        void LandPassage()
        {
            if(passage==null)return;
            passage.sinceLanded=0;
            passage.age=Mathf.Max(passage.age,passage.CoverTime);
            stage.Approach(passage.Flies?1:0);
        }
        void ClosePassage(){passage=null;stage.Approach(0);}
        // One press leaves the tunnel and the deal.
        void SkipDeal()
        {
            flying=false;dealClock=0;
            if(passage!=null&&!passage.Opening)OpenPassage();
        }
        void OpenPassage(){passage.sinceOpen=0;audioBus.Cue("table");}
        bool HandReady()
        {
            foreach(int id in Board.sides[0].hand)if(id>=0&&!prints.Loaded(id))return false;
            return true;
        }
        void TickPassage(float dt)
        {
            var p=passage;
            if(p==null)return;
            p.age+=dt;
            if(!p.Landed){
                if(p.enter!=null&&p.Cover>=1&&stage.SetOut(profile.skin,p.mine,p.rival)){var go=p.enter;p.enter=null;go();}
                // The match did not open: a question or an error waits on the page.
                if(passage==p&&!p.Landed&&p.enter==null&&page!=Place.Toss)ClosePassage();
                return;
            }
            p.sinceLanded+=dt;
            bool warm=p.Opening||stage.WarmScenes();
            // Only the player's own list may fly past, without the hand that is about to be dealt.
            if(p.faces==null&&match.tape?.decks?[0]?.main is string[] mine)
                p.faces=Array.FindAll(Array.ConvertAll(mine,code=>db.Id(code)),id=>Array.IndexOf(Board.sides[0].hand,id)<0);
            if(!p.Opening){
                float least=!p.Flies?0:profile.shortEffects?.25f:PassageLeast;
                if(p.sinceLanded>=least&&warm&&(HandReady()||!prints.ReadingFaces||p.sinceLanded>=PassageMost))OpenPassage();
                return;
            }
            p.sinceOpen+=dt;
            if(p.Flies)stage.Approach(1-Mathf.SmoothStep(0,1,p.Open));
            if(p.Open<1)return;
            ClosePassage();
            if(flying)audioBus.Cue("start");
        }
        // Clear in the middle and solid outside, or a round glow.
        static Texture2D Round(ref Texture2D kept,Func<float,float> alpha)
        {
            if(kept)return kept;
            const int n=256;
            var px=new Color32[n*n];
            // The four quarters are the same picture, mirrored.
            for(int y=0;y<n/2;y++)for(int x=0;x<n/2;x++){
                float d=new Vector2(x+.5f-n/2,y+.5f-n/2).magnitude/(n/2);
                int right=n-1-x,top=(n-1-y)*n;
                px[y*n+x]=px[y*n+right]=px[top+x]=px[top+right]=new Color(1,1,1,alpha(d));
            }
            kept=new Texture2D(n,n,TextureFormat.RGBA32,false){wrapMode=TextureWrapMode.Clamp,hideFlags=HideFlags.HideAndDontSave};
            kept.SetPixels32(px);kept.Apply(false,true);
            return kept;
        }
        Texture2D Hole()=>Round(ref hole,d=>Mathf.SmoothStep(0,1,Mathf.InverseLerp(.74f,.9f,d)));
        Texture2D Mist()=>Round(ref mist,d=>Mathf.Pow(Mathf.Clamp01(1-d),1.7f));
        static float Scatter(int n,float k)=>Mathf.Repeat(Mathf.Sin(n*k)*43758.55f,1);
        void DrawPassage()
        {
            var p=passage;
            if(p==null)return;
            if(Event.current.type==EventType.Repaint){
                var dark=C(0x070a24);
                if(!p.Flies)Box(R(0,0,1600,900),Alpha(dark,p.Opening?1-p.Open:p.Cover));
                else{
                    float open=p.Open/.8f,r=p.Opening?1060*Mathf.Pow(open,2.1f):0;
                    var c=new Vector2(800,430);
                    if(!p.Opening)Box(R(0,0,1600,900),Alpha(dark,Mathf.SmoothStep(0,1,p.Cover)));
                    else if(open<1){
                        // The picture is clear out to .82 of its half width.
                        float half=Mathf.Max(6,r/.82f);
                        var at=R(c.x-half,c.y-half,2*half,2*half);
                        Picture(at,Hole(),dark);
                        // One unit of overlap hides the seams.
                        Box(R(0,0,1600,at.y+1),dark);Box(R(0,at.yMax-1,1600,901-at.yMax),dark);
                        Box(R(0,at.y,at.x+1,at.height),dark);Box(R(at.xMax-1,at.y,1601-at.xMax,at.height),dark);
                    }
                    float deep=Mathf.SmoothStep(0,1,p.Cover)*(1-Mathf.InverseLerp(0,.22f,open));
                    if(deep>0){
                        float breath=1+.06f*Mathf.Sin(p.age*5);
                        Picture(Around(c,1900*breath,1250*breath),Mist(),C(0x3a2c9c,.62f*deep));
                        Picture(Around(c,560*breath,420*breath),Mist(),C(0x9fb4ff,.75f*deep));
                    }
                    Streaks(p,c,r);
                    FlyingCards(p,c,r);
                    if(p.Opening&&open<1){
                        // The first light is a point, then the rim of the hole.
                        float glint=1-Mathf.InverseLerp(0,.45f,open);
                        float flare=140+260*Mathf.Sin(Mathf.PI*Mathf.Min(1,open*2.4f));
                        Picture(Around(c,flare,flare),Mist(),Alpha(Color.white,.95f*glint));
                        Ring(c,2*r,2+3*open,Alpha(Ivory,.45f*(1-open)));
                    }
                }
            }
            if(!p.Landed||p.Opening||!p.Flies)return;
            Block=false;
            if(NetworkMatch&&p.sinceLanded>1.5f)Mid(R(400,824,800,32),RoomWait,18,Pale,Face.Bold);
            if(Button(R(1384,812,200,48),"Bỏ qua   [Space]",null,true,14))SkipDeal();
        }
        static Rect Around(Vector2 at,float w,float h)=>R(at.x-w/2,at.y-h/2,w,h);
        static void Ring(Vector2 at,float size,float width,Color c)
        {
            GUI.DrawTexture(Around(at,size,size),Texture2D.whiteTexture,ScaleMode.StretchToFill,true,0,Shown(c),width,size/2);
        }
        // Light in the two players' colours, each from its own side of the table.
        void Streaks(Passage p,Vector2 c,float hollow)
        {
            float show=Mathf.InverseLerp(.1f,1,p.Cover)*(1-Mathf.InverseLerp(.25f,.8f,p.Open));
            if(show<=0)return;
            for(int i=0;i<44;i++){
                float u=Mathf.Repeat(p.age*(.75f+.5f*Scatter(i,7.13f))+Scatter(i,3.71f),1),a=(i+.6f*Scatter(i,5.37f))*Mathf.PI*2/44;
                float near=46/(1.03f-u),far=46/(1.03f-Mathf.Max(0,u-.2f));
                if(near<=hollow)continue;
                far=Mathf.Max(far,hollow);
                var d=new Vector2(Mathf.Cos(a),Mathf.Sin(a));
                var tone=i%5==0?Ivory:Team(d.y>0?0:1);
                // A soft spindle of light, thin at both ends.
                var old=GUI.matrix;
                var mid=c+d*(near+far)*.5f;
                G.Rotate(a*Mathf.Rad2Deg,mid);
                Picture(Around(mid,near-far,6+26*u*u),Mist(),Alpha(tone,show*Mathf.InverseLerp(0,.3f,u)));
                GUI.matrix=old;
            }
        }
        // A face still on the disk is not shown: reading it here would stop the flight.
        int FlyingFace(Passage p,int card)
        {
            if(p.shown.TryGetValue(card,out int id))return id;
            id=-1;
            if(p.faces==null)return id;
            for(int k=0;k<p.faces.Length&&id<0;k++){
                int next=p.faces[(card*7+k)%p.faces.Length];
                if(prints.Loaded(next))id=next;
            }
            if(id>=0)p.shown[card]=id;
            return id;
        }
        void FlyingCards(Passage p,Vector2 c,float hollow)
        {
            // No card starts after the hole does. Those on their way still pass.
            float last=p.Opening?p.age-p.sinceOpen:p.age;
            for(int i=Mathf.Max(0,Mathf.FloorToInt((p.age-FlyTime)/FlyEvery));i*FlyEvery<=last;i++){
                float u=(p.age-i*FlyEvery)/FlyTime;
                if(u<=0||u>=1)continue;
                // Nearer means larger and farther from the centre, as through a lens.
                float size=1/(1.06f-u),angle=i*2.39996f,out_=(62+128*Scatter(i,9.17f))*size;
                if(out_<hollow)continue;
                var at=c+new Vector2(Mathf.Cos(angle)*1.25f,Mathf.Sin(angle))*out_;
                float h=62*size,w=h*Prints.FaceW/Prints.FaceH;
                if(at.x+h<0||at.x-h>1600||at.y+h<0||at.y-h>900)continue;
                float flip=Mathf.Cos(i*1.9f+p.age*(2+2.5f*Scatter(i,2.31f)));
                int id=flip>0?FlyingFace(p,i):-1;
                var old=GUI.matrix;
                G.Rotate((Scatter(i,4.43f)-.5f)*70+p.age*(Scatter(i,6.29f)-.5f)*150,at);
                w*=Mathf.Max(.06f,Mathf.Abs(flip));
                var r=R(at.x-w/2,at.y-h/2,w,h);
                float show=Mathf.InverseLerp(0,.18f,u);
                Box(Inset(r,-h*.012f),Alpha(Team(i%2),.8f*show),h*.03f);
                Picture(r,prints.Get(id),Color.Lerp(C(0x6a74b8),Color.white,Mathf.InverseLerp(.1f,.7f,u))*new Color(1,1,1,show),h*.02f);
                GUI.matrix=old;
            }
        }
    }
}
