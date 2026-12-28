using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.StudioModel;

namespace MemeDuel
{
    // The graveyard of the meme set is the head of a cat. It pops its mouth open for every card that
    // comes, swallows it and shuts it again. The face is a picture with real depths in four states
    // (arena/blender/field/popcat.py), flipped like the two pictures of the meme: never blended.
    internal sealed partial class DuelStage
    {
        internal const int Cat=0,Faces=4;
        // Opening leads the card, then each card takes this long, one after the other: a shorter gap hides the one that still falls.
        const float Lead=.10f,Fall=.32f,Grow=.07f,Jaw=11;
        // Middle of the lips over the pit's place, and the way out of the throat. Both cats face this side.
        static readonly Vector3 Lips=new Vector3(0,.72f,-.33f),Out=new Vector3(0,.956f,-.292f);
        sealed class Mouth
        {
            public readonly Renderer[] face=new Renderer[Faces];
            public readonly Renderer[] card=new Renderer[5];
            public readonly List<(int id,float at,bool flown)> bites=new List<(int,float,bool)>();
            public int[] pile,known;
            public float gape,peek,until;
            public int shown=-1;
            public bool fed,quiet;
        }
        readonly Mouth[] mouths=new Mouth[2];
        // Set while a step of the match plays. After a jump the pile is simply there.
        bool feeding;
        public bool Swallows(int seat)=>Stone&&laid[seat].ring==Cat;
        // 0 shut, 1 wide open.
        public float Gape(int seat)=>mouths[seat]?.gape??0;
        public int Swallowing(int seat)=>mouths[seat]?.bites.Count??0;
        // The card of this scene that has already flown to the mouth and waits over it, on top of any other.
        int? Waiting(int seat)
        {
            for(int i=spent.Count-1;i>=0;i--)if(spent[i].side==seat&&spent[i].pile)return spent[i].id;
            foreach(var t in tales)if(t.buried&&t.cue.side==seat)return t.cue.id;
            return activated==null&&activeTo.HasValue&&Shot.side==seat?Shot.id:(int?)null;
        }
        // Cards to be seen between the eyes and the throat. Two at once hide each other.
        public int Falling(int seat)=>mouths[seat]==null?0:Array.FindAll(mouths[seat].card,c=>c&&c.enabled).Length;
        // The waiting card goes first and at once: another one in its place, or none, would look like a swap.
        public bool Handed(int seat)=>!Waiting(seat).HasValue||Falling(seat)==1&&mouths[seat].bites[0].id==Waiting(seat).Value;
        // Exactly one of the four, and the right one. More at once look like rings around the mouth.
        public bool FaceShown(int seat)=>mouths[seat]!=null&&mouths[seat].shown>=0&&mouths[seat].face[mouths[seat].shown].enabled&&
            Array.FindAll(mouths[seat].face,f=>f&&f.enabled).Length==1;
        // How many cards at the start of the pile lay there before. One may leave from the middle while another comes.
        internal static int Kept(int[] was,int[] now)
        {
            int n=0;
            if(was!=null)foreach(int id in was)if(n<now.Length&&now[n]==id)n++;
            return n;
        }
        // Only the seat's own picture of the table knows where its cat is.
        void SetFace(int seat,StoneArt.Half now)
        {
            var m=mouths[seat]??=new Mouth();
            for(int k=0;k<Faces;k++){
                if(!m.face[k]&&now.faces!=null)m.face[k]=Bind(Node("Cat "+seat+" "+k,dressing),null,table[seat].sharedMaterial);
                if(m.face[k])m.face[k].enabled=false;
                if(now.faces==null)continue;
                m.face[k].GetComponent<MeshFilter>().sharedMesh=now.faces[k].mesh;
                Tint(m.face[k],Color.white,now.faces[k].print);
            }
            // Whole at once: behind an open menu nothing else moves.
            m.shown=now.faces==null?-1:0;m.gape=m.peek=0;m.bites.Clear();m.fed=m.quiet=false;
            foreach(var c in m.card)if(c)c.enabled=false;
            // A cat that has just been chosen says hello.
            m.until=live&&now.faces!=null?clock+.45f:0;
            var pit=Find(Zone.Grave,seat);
            pit.look=-9;
            if(pit.halo)pit.halo.GetComponent<MeshFilter>().sharedMesh=PitHalo(now.faces!=null);
            if(now.faces!=null){m.face[0].enabled=true;pit.face.enabled=pit.shadow.enabled=false;return;}
            // The top card may still look out of the mouth. Lay it back into the pit.
            float size=CardSize(pit);
            pit.face.transform.SetLocalPositionAndRotation(pit.at+Vector3.up*pit.lift,Quaternion.Euler(0,pit.yaw,0));
            pit.face.transform.localScale=new Vector3(W*size,1,D*size);
            pit.face.enabled=pit.shadow.enabled=pit.occupied;
        }
        Vector3 MouthAt(int seat)=>(seat==0?new Vector3(Pit.x,0,Pit.y):new Vector3(-Pit.x,0,-Pit.y))+Lips;
        // Above the mouth as the camera sees it, not straight up: from the side of the table that would be over a cheek.
        Vector3 Poise(Vector3 mouth)=>mouth+(cam.transform.position-mouth).normalized*1.15f+new Vector3(0,0,.20f);
        const float PoiseSize=.50f;
        // Where a card in flight has to arrive so that it is the same card that falls in.
        Pose OverMouth(int seat)
        {
            var at=Poise(MouthAt(seat));
            var x=Vector3.right*(W*PoiseSize*.5f);var z=Vector3.forward*(D*PoiseSize*.5f);
            var r=Projected(ToUI(at-x+z),ToUI(at+x+z),ToUI(at+x-z),ToUI(at-x-z));
            return new Pose(r.center,r.size,seat*180,false);
        }
        // A seek or a new table can interrupt the last bite of the old
        // board. Discard that bite and its pending close together. Adjacent
        // moves in a continuous match still finish their own animation.
        void ResetFeeding()
        {
            feeding=false;
            foreach(var m in mouths){
                if(m==null)continue;
                m.bites.Clear();m.known=null;
                m.gape=m.peek=m.until=0;
                m.fed=m.quiet=false;
                foreach(var card in m.card)if(card)card.enabled=false;
                if(m.shown<=0)continue;
                for(int i=0;i<Faces;i++)if(m.face[i])m.face[i].enabled=i==0;
                m.shown=0;
            }
        }
        void Swallow(float dt)
        {
            // Both mouths may take a card on the very same update. Keep
            // two animations but only one copy of each identical waveform.
            bool opened=false,closed=false;
            for(int seat=0;seat<2;seat++){
                var m=mouths[seat];
                // A half that has fallen takes its cat along, also when a skip left the mouth half open.
                if(m==null||Gone(seat)&&!table[seat].enabled)continue;
                var pit=Find(Zone.Grave,seat);
                if(!Swallows(seat)){m.known=m.pile;continue;}
                if(m.known!=m.pile){
                    int now=m.pile.Length,kept=Kept(m.known,m.pile),flown=-1;
                    // The last blow leaves the loser's cat no time to eat: its table falls first.
                    if(!feeding||reduced||m.known==null||strike.Last&&goalView.winner!=seat)m.bites.Clear();
                    else{
                        // It opens for a card that leaves, too.
                        if(kept<m.known.Length)m.until=clock+.42f;
                        kept=Math.Max(kept,now-m.card.Length);
                        if(Waiting(seat) is int id&&m.bites.Count==0)flown=Array.IndexOf(m.pile,id,kept);
                        if(flown>=0)m.bites.Add((m.pile[flown],clock-Lead,true));
                        for(int i=kept;i<now;i++)if(i!=flown)
                            m.bites.Add((m.pile[i],Math.Max(clock,m.bites.Count==0?0:m.bites[m.bites.Count-1].at+Fall),false));
                    }
                    m.known=m.pile;
                }
                // Nobody would see it behind a summon: the cat waits for its card.
                bool hidden=FullOverlay||Spotlight;
                if(hidden)for(int i=0;i<m.bites.Count;i++)m.bites[i]=(m.bites[i].id,m.bites[i].at+dt,m.bites[i].flown);
                bool coming=!hidden&&Busy&&!dramatic&&!reduced&&(ActionTime>.62f&&activated==null&&activeTo.HasValue&&Shot.side==seat||
                    ActionTime>(leaps?.12f:.35f)&&(heldPiles&(1<<seat))!=0&&spent.Exists(c=>c.pile&&c.side==seat)||ActionTime>.62f&&tales.Exists(t=>t.buried&&t.cue.side==seat));
                if(reduced)m.bites.Clear();
                bool eating=m.bites.Count>0&&!hidden;
                bool look=pit.occupied&&(pit.pointed||pit.glowing)&&!eating;
                float want=eating||coming||look||clock<m.until?1:0,was=m.gape;
                m.gape=reduced?want:Mathf.MoveTowards(was,want,dt*Jaw);
                if(eating||coming){
                    if(was<=0&&m.gape>0){
                        m.quiet=dramatic&&contact;
                        if(!opened){opened=true;sound?.Cue("pop",m.quiet?2:0);}
                    }
                }else if(was>0&&m.gape<=0&&m.fed){
                    m.fed=false;
                    if(!closed){closed=true;sound?.Cue("pop",m.quiet?3:1);}
                    m.quiet=false;
                }
                m.fed|=eating;
                int k=Mathf.RoundToInt(m.gape*(Faces-1));
                if(m.shown!=k){
                    m.shown=k;
                    for(int i=0;i<Faces;i++)m.face[i].enabled=i==k;
                }
                for(int i=0;i<m.card.Length;i++)if(m.card[i])m.card[i].enabled=false;
                var lips=MouthAt(seat);
                if(eating)for(int i=m.bites.Count-1;i>=0;i--){
                    float t=clock-m.bites[i].at-Lead;
                    if(t>=Fall){m.bites.RemoveAt(i);continue;}
                    // A card taken over from its flight starts at 0, which the clock may round to just below.
                    if(t<0&&!m.bites[i].flown||i>=m.card.Length)continue;
                    var c=m.card[i]?m.card[i]:m.card[i]=Plane("Bite",dressing,Vector3.zero,W,D);
                    float f=t/Fall,size=Mathf.Lerp(PoiseSize,.35f,f)*(m.bites[i].flown?1:EaseOut(Mathf.Clamp01(t/Grow)));
                    // Flat above the mouth, then nose down, faster and faster, and a little smaller to fit.
                    Hold(c,m.bites[i].id,Vector3.LerpUnclamped(Poise(lips),lips-Out*.58f,f*f),-78*Ease(0,.62f,f),seat,size);
                }
                // The card on top looks out while the player points at the cat or has to choose it.
                m.peek=reduced?(look?1:0):Mathf.MoveTowards(m.peek,look&&m.gape>=1?1:0,dt*7);
                pit.shadow.enabled=false;
                pit.face.enabled=m.peek>0&&pit.occupied;
                if(pit.face.enabled)Hold(pit.face,pit.id,Vector3.Lerp(lips-Out*.50f,lips+Out*.17f,EaseOut(m.peek)),-60,seat,.42f);
            }
        }
        void Hold(Renderer card,int id,Vector3 at,float nose,int seat,float size)
        {
            card.enabled=true;
            card.transform.SetLocalPositionAndRotation(at,Quaternion.Euler(nose,0,0)*Quaternion.Euler(0,seat*180,0));
            card.transform.localScale=new Vector3(W*size,1,D*size);
            prints.TintFace(card,id);
        }
    }
}
