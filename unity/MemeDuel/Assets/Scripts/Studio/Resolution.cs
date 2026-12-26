using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.StudioModel;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // The end of every match. The half that lost breaks, its cards and hand fall apart, the table
    // stays still for a moment, then one word. The reason waits for the result panel.
    internal sealed partial class DuelStage
    {
        const float EndLength=3.4f,WordAt=1.25f,Ruin=1.1f;
        internal const float EndShade=.71f;
        bool closing,worded;
        // While this board stays on the table, the side that lost has nothing left on it.
        Board ended,announced;
        readonly List<(Transform part,Vector3 at,Quaternion rot,float side)> sunk=new List<(Transform,Vector3,Quaternion,float)>();
        static bool Closes(Board b)=>b.Over&&!Sealed(b)&&b.reason!="Ván bị dừng";
        bool Gone(int side)=>ended!=null&&ended.winner!=side;
        // The word, its sound and the companions belong to the scene. After a skip the result brings them.
        public bool Announced(Board b)=>announced==b;
        public bool Closing=>closing;

        // The table stopped between two moves, as after giving up in a room.
        public void PlayEnding(Board b)
        {
            if(reduced||!Closes(b))return;
            StartOutro(b,EndLength);closing=true;
            EnterEnding();
        }
        void BreakHalf(int alreadyHit)
        {
            ended=goalView;
            for(int side=0;side<2;side++)if(Gone(side)&&side!=alreadyHit)pets[side].React("lose");
            hue=Rose;
            int lost=goalView.winner<0?-1:1-goalView.winner;
            var heart=new Vector3(0,0,lost<0?0:lost==0?-2.4f:2.4f);
            CrackAt(heart,Ruin,Rose,lost);
            MakeWave(heart,Shake*Ruin,null);
            sound?.Cue("quake");
        }
        void EndingBeat()
        {
            float t=OutroTime;
            Shock(t,Ruin*Shake,Vector3.forward);
            // The cracks stay until the dark has covered them.
            Widen(t,Ruin,EndLength);
            Sink(Ease(.06f,.8f,t));
            foreach(var s in slots){
                // The cat in the pit keeps its cards in its mouth.
                if(!s.occupied||!Gone(s.side)||s.zone==Zone.Grave&&Swallows(s.side))continue;
                float u=Mathf.InverseLerp(FallAt(s),FallAt(s)+.52f,t);
                if(u<=0)continue;
                float lean=s.index%2==0?1:-1;
                PlaceActing(s,s.concealed?-1:s.id,s.at+Vector3.up*(s.lift+.9f*u),Quaternion.Euler(-11*u,s.yaw+16*lean*u,13*u),1-Ease(.12f,1,u));
                foreach(var under in s.stack)under.enabled=false;
            }
            if(worded||t<WordAt)return;
            worded=true;announced=goalView;
            for(int side=0;side<2;side++)if(!Gone(side))pets[side].React("win");
            sound?.Cue(DuelAudio.ResultCue(goalView.winner));
        }
        // Spreads from the middle of the row.
        static float FallAt(Station s)=>.10f+(s.zone==Zone.Unit||s.zone==Zone.Back?.05f*Mathf.Abs(s.index%5-2):.18f);
        // The half table with everything that stands on it tips away from the middle and goes dark.
        void Sink(float k)
        {
            if(sunk.Count==0)for(int seat=0;seat<2;seat++){
                if(!Gone(seat))continue;
                void Add(Transform part)=>sunk.Add((part,part.localPosition,part.localRotation,seat==0?-1:1));
                Add(Stone?table[seat].transform:halfFields[seat].transform);
                Add(scars[seat].transform);Add(podiums[seat]);
                if(mouths[seat]!=null)foreach(var face in mouths[seat].face)if(face)Add(face.transform);
            }
            foreach(var (part,at,rot,side) in sunk){
                var tip=Quaternion.Euler(side*7*k,0,2.4f*k);
                part.SetLocalPositionAndRotation(tip*at+new Vector3(0,-.5f*k,side*.3f*k),tip*rot);
            }
            Shade(k);
        }
        void Shade(float k)
        {
            if(!Stone)return;
            for(int seat=0;seat<2;seat++){
                var half=halves[seat];
                if(half==null)continue;
                var tone=Color.Lerp(Color.white,C(0x6a6072),Gone(seat)?k:0);
                Tint(table[seat],tone,half.print);
                if(half.faces!=null)for(int i=0;i<Faces;i++)Tint(mouths[seat].face[i],tone,half.faces[i].print);
            }
        }
        void Rebuild()
        {
            if(sunk.Count==0)return;
            foreach(var (part,at,rot,_) in sunk)part.SetLocalPositionAndRotation(at,rot);
            sunk.Clear();
            Shade(0);
        }
        void ClearLoser()
        {
            foreach(var s in slots){
                if(!Gone(s.side))continue;
                s.occupied=s.face.enabled=s.shadow.enabled=false;
                foreach(var under in s.stack)under.enabled=false;
            }
        }
        void ShatterHand(int seat,float t)
        {
            var hand=goalView.sides[seat].hand;
            float mid=.5f*(hand.Length-1),down=seat==0?-1:1;
            for(int i=0;i<hand.Length;i++){
                float u=Mathf.InverseLerp(.06f+.04f*Mathf.Abs(i-mid),.62f+.04f*Mathf.Abs(i-mid),t);
                if(u>=1)continue;
                var r=HandLayout.Bounds(seat,hand.Length,i,reviewHand);
                var at=r.center+new Vector2((i-mid)*34*u,down*(70*u-150*u*u));
                FlatPrint(hand[i],Central(at,r.width*(1-.35f*u),r.height*(1-.35f*u)),HandLayout.Angle(seat,hand.Length,i)+(i-mid)*9*u+14*u,1-u*u,Team(seat));
                if(u>0)Shards(at,u,Team(seat));
            }
        }
        void DrawEnding()
        {
            float t=OutroTime;
            if(sealVictory){
                DrawSeal(t,Ease(0,.21f,t)*(1-Ease(endingLength-.31f,endingLength,t)),goalView.winner==0?Mint:Rose);
                return;
            }
            for(int seat=0;seat<2;seat++)if(Gone(seat))ShatterHand(seat,t);
            foreach(var s in slots){
                if(!s.occupied||!Gone(s.side)||s.zone!=Zone.Unit&&s.zone!=Zone.Back)continue;
                float u=Mathf.InverseLerp(FallAt(s),FallAt(s)+.62f,t);
                if(u>0&&u<1)Shards(ToUI(arena.TransformPoint(Over(s))),u,Team(s.side));
            }
            // The result takes over on the same dark layer. A replay goes back to its table.
            float leave=1-Ease(EndLength-.25f,EndLength,t);
            Box(R(0,0,1600,900),C(0x020617,EndShade*Ease(.95f,1.4f,t)*(reviewHand?leave:1)));
            float a=Ease(WordAt,WordAt+.12f,t)*leave;
            if(a<=0)return;
            Color key=goalView.winner==0?Mint:goalView.winner==1?Rose:Sun;
            var centre=new Vector2(800,420);
            Box(R(0,300,1600,240),Alpha(Ink,.62f*a));
            Box(R(0,300,1600,5),Alpha(key,a));Box(R(0,535,1600,5),Alpha(key,a));
            if(goalView.winner==0){hue=key;Stardust(centre,Mathf.InverseLerp(WordAt,WordAt+1.5f,t),a,720,false);}
            var saved=GUI.matrix;
            // It lands from close up and keeps drifting a little.
            float size=1+.7f*(1-Ease(WordAt,WordAt+.17f,t))+.04f*Mathf.InverseLerp(WordAt,EndLength,t);
            GUI.matrix=saved*Matrix4x4.TRS(centre,Quaternion.identity,new Vector3(size,size,1))*Matrix4x4.Translate(-centre);
            var word=goalView.winner==0?"BẠN THẮNG!":goalView.winner==1?"THUA RỒI":"HÒA";
            var area=Central(centre,1380,220);
            Mid(new Rect(area.x+8,area.y+10,area.width,area.height),word,168,Alpha(Ink,a),Face.Smash,64);
            Mid(area,word,168,Alpha(key,a),Face.Smash,64);
            GUI.matrix=saved;
        }
    }
}
