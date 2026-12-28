using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.StudioModel;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // The end of every match, one thing after another: the cards and the hand of the side that lost break and
    // burn away, cracks run through its half of the table, the pieces fall into the dark, then one word.
    // The reason waits for the result panel.
    internal sealed partial class DuelStage
    {
        // CracksAt: the ground starts to give. FallsAt: the first piece goes, the last one StoneArt.FallSpread later.
        const float CracksAt=.80f,FallsAt=1.42f,WordAt=2.62f,EndLength=4.9f,Ruin=1.1f,Drop=12,Sinking=1.25f;
        const float WordLength=EndLength-WordAt;
        internal float ResultWordAt=>strike.Last?StrikeTiming.VerdictAt:WordAt;
        float RuinTime=>strike.Last?StrikeTiming.RuinTime(OutroTime,FallsAt,FallsAt+StoneArt.FallSpread+Sinking):OutroTime;
        // The sound of the collapse has its big fall this far in.
        const float QuakeLead=.60f;
        internal const float EndShade=.40f;
        // Every blow of the collapse and how hard the table takes it.
        static readonly (float at,float power)[] tremors={(0,.42f),(CracksAt,.26f),(CracksAt+.17f,.34f),(CracksAt+.34f,.45f),(FallsAt,Ruin),(FallsAt+.42f,.62f),(FallsAt+.80f,.48f)};
        bool closing,worded,quaked;
        // While this board stays on the table, the side that lost has nothing left on it.
        Board ended,announced;
        // What stood before the fall: the companion's dock of each half, or nothing.
        readonly List<(int seat,Vector3 at,Vector3 size)> sunk=new List<(int,Vector3,Vector3)>();
        static bool Closes(Board b)=>b.Over&&!Sealed(b)&&b.reason!="Ván bị dừng";
        bool Gone(int side)=>ended!=null&&ended.winner!=side;
        // The word, its sound and the companions belong to the scene. After a skip the result brings them.
        public bool Announced(Board b)=>announced==b;
        public bool Closing=>closing;

        // The table stopped between two moves, as after giving up in a room.
        public void PlayEnding(Board b)
        {
            if(reduced||!Closes(b))return;
            // A match that ends before its first scene still has the hand of the replay before it.
            reviewHand=false;
            StartOutro(b,EndLength);closing=true;
            EnterEnding();
        }
        void BreakHalf(int alreadyHit)
        {
            ended=goalView;
            for(int side=0;side<2;side++)if(Gone(side)&&side!=alreadyHit)pets[side].React("lose");
            hue=Rose;
            MakeWave(new Vector3(0,0,goalView.winner<0?0:goalView.winner==1?-2.4f:2.4f),Shake*Ruin,null);
            sound?.Cue("shatter");
        }
        // The cards of the losing side go first, from the middle of the row outwards.
        void EndingBeat()
        {
            float t=RuinTime;
            var blow=tremors[0];
            foreach(var next in tremors)if(t>=next.at)blow=next;
            Shock(t-blow.at,blow.power*Shake,Vector3.forward);
            CarryBlow(StrikeAge,strikeUnit);
            foreach(var s in slots){
                // The cat in the pit keeps its cards in its mouth.
                if(!s.occupied||!Gone(s.side)||s.zone==Zone.Grave&&Swallows(s.side))continue;
                float u=t-BreaksAt(s);
                if(u<0)continue;
                s.face.enabled=s.shadow.enabled=false;
                foreach(var under in s.stack)under.enabled=false;
                var flat=Quaternion.Euler(0,s.yaw,0);
                int id=s.concealed?-1:s.id;
                var glow=Color.Lerp(Sun,Team(s.side),.45f);
                BreakCard(id,s.at+Vector3.up*s.lift,flat,CardSize(s),u-Strain,Vector3.up*3.1f,2.3f,glow);
                // A deck is more than its top card.
                if(s.count>1&&s.zone!=Zone.Unit)BreakCard(id,s.at+Vector3.up*(s.lift*.5f),flat*Quaternion.Euler(0,7,0),CardSize(s),u-Strain-.05f,Vector3.up*1.6f,3.2f,glow);
            }
            for(int seat=0;seat<2;seat++)if(Gone(seat))BreakHand(seat,t);
            SweepShards();
            float quake=(strike.Last?StrikeTiming.CollapseAt:FallsAt)-QuakeLead;
            if(!quaked&&OutroTime>=quake){quaked=true;sound?.Cue("quake");}
            Collapse(t);
            if(strike.Last&&sound!=null)
                sound.ResultBreath=OutroTime<ResultWordAt?
                    Ease(StrikeTiming.StillAt-.72f,StrikeTiming.StillAt,OutroTime):0;
            if(worded||OutroTime<ResultWordAt)return;
            worded=true;announced=goalView;
            for(int side=0;side<2;side++)if(!Gone(side))pets[side].React("win");
            sound?.Cue(DuelAudio.ResultCue(goalView.winner));
        }
        // A card stands still with its cracks for this long before it flies apart.
        const float Strain=.09f;
        static float BreaksAt(Station s)=>.03f+(s.zone==Zone.Unit?.05f*Mathf.Abs(s.index%5-2):s.zone==Zone.Back?.07f+.05f*Mathf.Abs(s.index%5-2):.20f);
        static float BreaksAt(int cards,int i)=>.03f+.035f*Mathf.Abs(i-.5f*(cards-1));
        // The hand lies in front of the camera: the same cards, held up to it at the same size.
        void BreakHand(int seat,float t)
        {
            var hand=goalView.sides[seat].hand;
            var face=Quaternion.Inverse(arena.rotation)*Quaternion.LookRotation(cam.transform.up,-cam.transform.forward);
            for(int i=0;i<hand.Length;i++){
                float u=t-BreaksAt(hand.Length,i);
                if(u<0)continue;
                var r=HandLayout.Bounds(seat,hand.Length,i,reviewHand);
                var ray=cam.ViewportPointToRay(new Vector3(r.center.x/1600,1-r.center.y/900,0));
                const float away=17;
                var at=ray.origin+ray.direction*(away/Vector3.Dot(ray.direction,cam.transform.forward));
                float metre=900/(2*away*Mathf.Tan(cam.fieldOfView*.5f*Mathf.Deg2Rad));
                BreakCard(hand[i],arena.InverseTransformPoint(at),face*Quaternion.Euler(0,HandLayout.Angle(seat,hand.Length,i),0),r.height/metre/D,u-Strain,
                    cam.transform.up*(seat==0?1.6f:-1.2f),1.8f,Color.Lerp(Sun,Team(seat),.45f));
            }
        }
        // How much of a half still stands, and whether anything of it is still drawn.
        internal int PiecesOf(int seat)=>StoneArt.Pieces;
        internal int PiecesLeft(int seat)
        {
            if(!Gone(seat))return StoneArt.Pieces;
            int n=0;
            for(int i=0;i<StoneArt.Pieces;i++)if(closing&&Finale&&RuinTime<FallsAt+StoneArt.WaitOf(seat,i))n++;
            return n;
        }
        internal bool TableGone(int seat)=>(Stone?!table[seat].enabled:!halfFields[seat].enabled)&&
            podiums[seat].localScale.x<.001f&&!scars[seat].enabled&&
            (!Stone||mouths[seat]==null||System.Array.TrueForAll(mouths[seat].face,f=>!f||!f.enabled));
        // shortcut: a printed field has no pieces and is gone at once, cut its mesh too if printed fields come back.
        void Collapse(float t)
        {
            for(int seat=0;seat<2;seat++){
                if(!Gone(seat))continue;
                if(!sunk.Exists(p=>p.seat==seat)){
                    sunk.Add((seat,podiums[seat].localPosition,podiums[seat].localScale));
                    if(Stone)Dress(seat,true);
                    mouths[seat]?.bites.Clear();
                }
                if(t>=CracksAt)scars[seat].enabled=false;
                bool over=t>=FallsAt+StoneArt.FallSpread+Sinking;
                if(!Stone)halfFields[seat].enabled=t<FallsAt;
                else{
                    table[seat].enabled=!over;
                    if(over&&mouths[seat]!=null)foreach(var f in mouths[seat].face)if(f)f.enabled=false;
                    if(!over)Strike(seat,t);
                }
                // The companion goes down with the piece it stands on.
                var (_,at,size)=sunk.Find(p=>p.seat==seat);
                float fall=t-FallsAt-StoneArt.WaitAt(seat,new Vector2(at.x,at.z)),down=Mathf.Max(0,fall);
                podiums[seat].SetLocalPositionAndRotation(at+Vector3.down*(.5f*Drop*down*down),Quaternion.Euler(-14*down,0,(seat==0?22:-22)*down));
                podiums[seat].localScale=size*(1-Ease(.45f,Sinking*.8f,fall));
            }
        }
        void Strike(int seat,float t)
        {
            var heart=StoneArt.Hearts[seat];
            void Draw(Renderer r,Texture print)
            {
                fractureBlock.Clear();
                fractureBlock.SetTexture(Surface,print);
                fractureBlock.SetColor(Energy,Alpha(C(0xff7a3c),.35f+.65f*Ease(CracksAt,FallsAt,t)));
                fractureBlock.SetFloat(Age,t-FallsAt);
                fractureBlock.SetVector(Push,new Vector4(0,0,0,.16f));
                fractureBlock.SetVector(Manner,new Vector4(Ease(CracksAt,CracksAt+.05f,t),Drop,1,1));
                fractureBlock.SetVector(Front,new Vector4(heart.x,heart.y,15*Ease(CracksAt-.02f,FallsAt+.12f,t),0));
                r.SetPropertyBlock(fractureBlock);
            }
            Draw(table[seat],halves[seat].print);
            if(halves[seat].faces!=null)for(int i=0;i<Faces;i++)Draw(mouths[seat].face[i],halves[seat].faces[i].print);
        }
        // Into the material that can break, or back into the one of a match.
        void Dress(int seat,bool breaking)
        {
            var paint=breaking?Paint("Shatter","pieces",Color.white):Paint("Print","stone",Color.white,2);
            table[seat].sharedMaterials=breaking?new[]{paint,paint}:new[]{paint};
            table[seat].enabled=true;
            if(!breaking)Tint(table[seat],Color.white,halves[seat].print);
            if(halves[seat].faces!=null)for(int i=0;i<Faces;i++){
                var f=mouths[seat].face[i];
                f.sharedMaterial=paint;f.enabled=i==mouths[seat].shown;
                if(!breaking)Tint(f,Color.white,halves[seat].faces[i].print);
            }
        }
        void Rebuild()
        {
            if(sunk.Count==0)return;
            foreach(var (seat,at,size) in sunk){
                podiums[seat].SetLocalPositionAndRotation(at,Quaternion.identity);
                podiums[seat].localScale=size;
                if(Stone)Dress(seat,false);else halfFields[seat].enabled=true;
                wearLP[seat]=-1;
            }
            sunk.Clear();
        }
        void ClearLoser()
        {
            foreach(var s in slots){
                if(!Gone(s.side))continue;
                s.occupied=s.face.enabled=s.shadow.enabled=false;
                foreach(var under in s.stack)under.enabled=false;
            }
        }
        void DrawEnding()
        {
            float t=OutroTime;
            if(sealVictory){
                DrawSeal(t,Ease(0,.21f,t)*(1-Ease(endingLength-.31f,endingLength,t)),goalView.winner==0?Mint:Rose);
                return;
            }
            // Until its turn comes a card stays in the hand. From then on BreakHand has it.
            for(int seat=0;seat<2;seat++)if(Gone(seat)){
                var hand=goalView.sides[seat].hand;
                for(int i=0;i<hand.Length;i++)if(RuinTime<BreaksAt(hand.Length,i))
                    FlatPrint(hand[i],HandLayout.Bounds(seat,hand.Length,i,reviewHand),HandLayout.Angle(seat,hand.Length,i),1,Team(seat));
            }
            // Nothing covers the table while it falls. The light shade of the result comes in at the very end,
            // and a replay goes back to its table.
            float last=Ease(endingLength-.45f,endingLength,t),leave=1-Ease(endingLength-.25f,endingLength,t);
            if(!reviewHand)Box(R(0,0,1600,900),C(0x020617,EndShade*last));
            float wordTime=ResultWordAt;
            float a=Ease(wordTime,wordTime+.12f,t)*leave;
            if(a<=0)return;
            Color key=goalView.winner==0?Mint:goalView.winner==1?Rose:Sun;
            var centre=new Vector2(800,420);
            Box(R(0,300,1600,240),Alpha(Ink,.62f*a));
            Box(R(0,300,1600,5),Alpha(key,a));Box(R(0,535,1600,5),Alpha(key,a));
            if(goalView.winner==0){hue=key;VictoryConfetti(centre,Mathf.InverseLerp(wordTime,wordTime+1.5f,t),a,720);}
            var saved=GUI.matrix;
            // It lands from close up and keeps drifting a little.
            float size=1+.7f*(1-Ease(wordTime,wordTime+.17f,t))+.04f*Mathf.InverseLerp(wordTime,endingLength,t);
            GUI.matrix=saved*Matrix4x4.TRS(centre,Quaternion.identity,new Vector3(size,size,1))*Matrix4x4.Translate(-centre);
            var word=goalView.winner==0?"BẠN THẮNG!":goalView.winner==1?"THUA RỒI":"HÒA";
            var area=Central(centre,1380,220);
            Mid(new Rect(area.x+8,area.y+10,area.width,area.height),word,168,Alpha(Ink,a),Face.Smash,64);
            Mid(area,word,168,Alpha(key,a),Face.Smash,64);
            GUI.matrix=saved;
        }
    }
}
