using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.StudioModel;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        // The table normally renders the new snapshot. During contact we temporarily retain
        // the old physical print at the struck zone until its removal becomes visible.
        readonly struct Removal
        {
            public readonly Station zone;
            public readonly int id,side,by;
            public readonly string kind;
            public readonly bool wasHidden,guard;
            public readonly Zone to;
            public readonly int owner;
            public Removal(Station s,Cue cue,Fighter before)
            {zone=s;id=cue.id;side=cue.side;by=cue.by;kind=cue.kind;wasHidden=before.hidden;guard=before.guard;to=cue.to;owner=cue.dest;}
        }
        // A shared zone may have changed ownership in the new snapshot.
        // Show the grave's new top card when the old face has finished breaking up.
        int heldPiles;
        // The share in which cards leave a pile while others are still on their way to it.
        readonly float[] thinAt={-1,-1};
        public bool PileMoving(Station z)=>z.zone==Zone.Grave&&(heldPiles&(1<<z.side))!=0;
        void HoldPile(int side)
        {
            if((heldPiles&(1<<side))!=0)return;
            heldPiles|=1<<side;
            ShowZone(Find(Zone.Grave,side),previousView.sides[side]);
        }
        void ThinPile(int side,float at)
        {
            HoldPile(side);
            thinAt[side]=thinAt[side]<0?at:Mathf.Min(thinAt[side],at);
        }
        void ThinPiles(float p)
        {
            for(int side=0;side<2;side++){
                if(thinAt[side]<0||p<thinAt[side])continue;
                thinAt[side]=-1;
                if((heldPiles&(1<<side))==0)continue;
                var now=goalView.sides[side].grave;
                int kept=Kept(previousView.sides[side].grave,now);
                if(kept==now.Length)heldPiles&=~(1<<side);
                var left=now;
                if(kept<now.Length)System.Array.Copy(now,left=new int[kept],kept);
                ShowZone(Find(Zone.Grave,side),new Side{grave=left});
            }
        }
        void HoldGraves()
        {
            if(dramatic){
                // A paid card still rises from its slot. Its pile takes it once the scene covers the table.
                int seat=Shot.side;
                var before=previousView.sides[seat].grave;
                if(Shot.paid==null||!System.Array.Exists(Shot.paid,c=>c.id>=0&&Fewer(goalView.sides[seat].grave,before,c.id)))return;
                HoldPile(seat);
                return;
            }
            foreach(var e in exits){
                // A card goes to the graveyard of its owner, whoever controlled it.
                if(e.kind!="break"&&e.to!=Zone.Grave)continue;
                var old=previousView.sides[e.owner];
                var pile=goalView.sides[e.owner].grave;
                if(pile.Length==0||pile.Length==old.grave.Length&&old.grave[pile.Length-1]==pile[pile.Length-1])continue;
                HoldPile(e.owner);
            }
        }
        void UpdateGraves()
        {
            for(int side=0;side<2;side++)
                if((heldPiles&(1<<side))!=0)ShowZone(Find(Zone.Grave,side),goalView.sides[side]);
            heldPiles=0;
        }
        Station attacker,defender;
        int faceDefender;
        Vector3 strikeUnit,strikeSide;
        // The points that the blow takes, as they are written, and the seat that pays them.
        string toll;
        int owed,payer;
        public bool Acting(Station z)
        {
            if(!Busy||Finale||reduced)return false;
            if(attacker==z||defender==z)return true;
            foreach(var e in exits)if(e.zone==z&&(dramatic||z==destination||secondary.Contains(z)||!Responding&&ActionTime>=LeaveAt(e)))return true;
            return !Responding&&held.Exists(h=>h.zone==z&&ActionTime>=HitAt(h.by));
        }
        void QueueRemoval(Cue cue)
        {
            if(cue.slot<0||cue.slot>=7||cue.id<0)return;
            var old=previousView.sides[cue.side];
            // An answer of the chain leaves with the chain, not on its own.
            if(cue.zone==Zone.Back&&goalView.resolution!=null&&System.Array.Exists(goalView.resolution,l=>l.link.side==cue.side&&l.link.id==cue.id&&l.link.from==cue.slot))return;
            if(cue.zone==Zone.Back&&cue.slot>=old.supports.Length)return;
            var before=cue.zone==Zone.Back?new Fighter{id=old.supports[cue.slot].id,hidden=old.supports[cue.slot].hidden}:
                cue.zone==Zone.Ground?new Fighter{id=old.ground,hidden=old.groundHidden}:old.units[cue.slot];
            if(before.id==-2||!before.hidden&&before.id!=cue.id)return;
            var slot=Find(cue.zone==Zone.None?Zone.Unit:cue.zone,cue.side,cue.slot);
            if(slot==null)return;
            foreach(var exit in exits)if(exit.zone==slot)return;
            exits.Add(new Removal(slot,cue,before));
        }
        // Over a card in defence, from the last of the run until the blow is spent.
        internal float Shield=>Striking&&Fighting&&previousView.sides[Shot.dest].units[Shot.target].guard?
            Ease(-.30f,-.16f,StrikeAge)*(1-Ease(.20f,.38f,StrikeAge)):0;
        static Vector3 Over(Station zone)=>zone.at+Vector3.up*(.080f+zone.lift*.41f);
        void StartStrike()
        {
            var c=Shot;
            attacker=Find(Zone.Unit,c.side,c.slot);
            defender=c.target<0?null:Find(Zone.Unit,c.dest,c.target);
            src=attacker==null?Vector3.up*.2f:Over(attacker);
            dst=defender!=null?Over(defender):DefendedPoint(c.dest);
            strikeUnit=dst-src;strikeUnit.y=0;strikeUnit.Normalize();
            strikeSide=Vector3.Cross(strikeUnit,Vector3.up);
            faceDefender=-1;toll=null;
            foreach(var e in goalView.cues)if(e.kind=="damage"&&e.way=="by_battle"&&e.n>0){owed=e.n;payer=e.side;toll="−"+owed;}
            if(defender!=null){
                var f=previousView.sides[c.dest].units[c.target];
                if(!f.hidden)faceDefender=f.id;
                foreach(var e in goalView.cues){
                    if(e.kind=="flip"&&e.side==c.dest&&e.slot==c.target)faceDefender=e.id;
                }
                WeighBlow();
            }
        }
        static float Throb(float p,float on,float top,float off)=>Ease(on,top,p)*(1-Ease(top,off,p));
        void PlaceActing(Station s,int id,Vector3 point,Quaternion rotation,float size=1)
        {
            // Fade out the rectangular contact shadow as the card leaves
            // the table. A full black rectangle at the source reads as a hole.
            s.shadow.enabled=size>.26f&&Mathf.Abs(point.y-s.lift)<.21f&&
                (new Vector2(point.x-s.at.x,point.z-s.at.z)).sqrMagnitude<.085f;
            var tr=s.face.transform;
            tr.SetLocalPositionAndRotation(point,rotation);
            size*=CardSize(s);
            tr.localScale=new Vector3(W*size,1,D*size);
            s.face.enabled=size>.01f;
            if(s.face.enabled)prints.TintFace(s.face,id);
        }
        // Two monsters. The attacker swings back, flies the whole way, and everything stops on the blow. The card
        // that lost shows its cracks while it stands still and is thrown apart, away from the hit.
        const float Contact=1.04f;
        float FightAt=>strike.Full?strike.WindUp/strike.Duration:.36f;
        float blow;
        bool Fighting=>Shot.kind=="attack"&&defender!=null;
        internal bool SplitHeard=>Fighting&&broke&&strike.SplitCard;
        float AfterHit=>bodyLength-StrikePoint;
        // Everything after the blow is written for a full scene and squeezed into a short one.
        float FightPace=>Mathf.Max(1,.90f/AfterHit);
        float Freeze=>.055f+.05f*blow;
        // Cards leave the table from here, as a part of the scene.
        float ExitAt=>!Fighting?causes?resultAt:.515f:strike.SplitCard?(StrikePoint+StrikeTiming.Split)/touchAt:FightAt+Freeze/FightPace/touchAt;
        // Each link takes its own cards away. What was the price goes before the first line leaves.
        float LeaveAt(in Removal e)=>Fighting||!causes?ExitAt:e.by==0?.02f:HitAt(e.by);
        float GoneAt(float from)=>causes&&tales.Count>1?Mathf.Min(.951f,from+.85f/touchAt):causes&&from<resultAt?resultAt:.951f;
        float shattered=-1;
        float BreakAge(float after)=>strike.Full?StrikeAge-StrikeTiming.Split:after;
        float Recovery=>strike.Last?.72f:1;
        bool Falls(Station s)=>exits.Exists(e=>e.zone==s&&e.kind=="break");
        bool Leaves(Station s)=>exits.Exists(e=>e.zone==s&&e.kind!="break");
        void WeighBlow()
        {
            var u=previousView.sides[Shot.side].units[Shot.slot];
            int atk=u.id>=0?u.atk:db.cards[Shot.id].atk;
            blow=deadly?1.18f:Mathf.Lerp(.68f,1.06f,Mathf.InverseLerp(500,3200,atk));
        }
        void StrikeMotion(float p)
        {
            if(attacker==null)return;
            if(Direct){DirectMotion(p);return;}
            if(!swung&&StrikeAge>=-.235f){swung=true;sound?.Cue("attack");} // The whoosh is loudest .235 s in.
            if(!launched&&FinishingStrike&&StrikeAge>=-DuelAudio.HitLead){
                launched=true;sound?.Cue("finishHit",StrikeSound.Final);
            }
            float age=StrikeAge*FightPace,after=age-Freeze;
            // Preserve the instant of the blow. Only the follow-through slows.
            if(after>0)after*=Recovery;
            var home=Quaternion.Euler(0,Shot.side==0?0:180,0);
            float aim=.8f*Vector3.SignedAngle(home*Vector3.forward,strikeUnit,Vector3.up);
            var hit=dst-strikeUnit*Contact+Vector3.up*.36f;
            var drawn=src-strikeUnit*.80f+Vector3.up*.78f;
            Vector3 here;float nose,size,turn=aim,speed=0;
            if(age<0){
                float k=p/FightAt;
                float take=Ease(0,.50f,k),flight=Mathf.InverseLerp(.60f,1,k);
                drive=flight*flight*(.35f+.65f*flight);
                float shiver=take*(flight>0?0:1);
                here=Vector3.LerpUnclamped(Vector3.Lerp(src,drawn,take),hit,drive)+Vector3.up*.34f*Sin(flight*Mathf.PI)+strikeSide*.016f*shiver*Sin(Elapsed*95);
                nose=26*take*(1-drive)-20*drive;size=1+.17f*take*(1-drive)+.09f*drive;
                turn*=take;speed=Ease(0,.35f,flight);
                float heat=take*(1-Ease(.72f,1,k));
                Panel(land,src,Quaternion.identity,.8f+2.1f*heat,.8f+2.1f*heat);
                Tint(land,Alpha(hue,.8f*heat));
            }else{
                if(!collided){
                    collided=true;
                    if(!launched)sound?.Cue("slam",StrikeSound.Card);
                    CrackAt(dst,.92f*blow,hue);
                    MakeWave(dst,Shake*blow*1.15f,null,attacker);
                }
                bool open=after<0,alone=!Falls(defender)&&!Leaves(defender);
                float through=open||alone?0:.42f*EaseOut(after/.09f);
                float back=open?0:alone?Ease(0,.40f,after):Ease(.15f,.56f,after);
                here=Vector3.Lerp(hit+strikeUnit*through,src,back)+Vector3.up*((alone?.75f:.5f)*Sin(back*Mathf.PI));
                if(open)here+=strikeSide*.02f*Sin(age*210);
                nose=-20*(1-back)+(alone?30:12)*Sin(back*Mathf.PI);size=1.09f-.09f*back;turn*=1-back;
                speed=1-Ease(0,.10f,after);
                float ring=(.8f+2.35f*EaseOut(after/.30f))*(.68f+.4f*blow);
                Panel(land,dst+Vector3.up*.05f,Quaternion.identity,ring,ring);
                Tint(land,Alpha(hue,.64f*(1-Ease(.035f,.26f,after))));
                float light=(1.2f+1.65f*blow)*(1+.14f*EaseOut(after/.15f));
                Panel(flash,Vector3.Lerp(hit,dst,.45f)+Vector3.up*.2f,Quaternion.identity,light,light);
                Tint(flash,Alpha(Color.Lerp(Ivory,hue,Ease(0,.16f,after)),1-Ease(.0f,.20f,after)));
                Shock(open?0:after+.033f,blow*Shake*(FinishingStrike?1:.80f),strikeUnit);
                CarryBlow(StrikeAge,strikeUnit);
                Widen(StrikeAge,blow,Mathf.Min(.95f*AfterHit,strike.Last?1.24f:.82f));
                Spark(dst,Mathf.Clamp01(after/.37f),hue,FinishingStrike?12:5);
            }
            var pose=Quaternion.AngleAxis(nose,strikeSide)*Quaternion.Euler(0,turn,0)*home;
            if(age<0||!Leaves(attacker)||p<ExitAt){
                PlaceActing(attacker,Shot.id,here,pose,size);
                if(age>=0&&Falls(attacker)){
                    // Follow a rebounding attacker back to its own spot. Breaking
                    // at the target after the return would teleport it across the field.
                    var point=strike.Full?here:hit;
                    if(!strike.Full||StrikeAge>=CracksFrom)
                        Smash(attacker,Shot.id,point,pose,size,BreakAge(after),-strikeUnit);
                }
            }
            Defend(age,after);
            Streak(here,drawn,speed);
        }
        void Defend(float age,float after)
        {
            var u=previousView.sides[Shot.dest].units[Shot.target];
            // A hidden card is turned up while the other one swings.
            float roll=u.hidden?Ease(.14f,.62f,ActionTime/FightAt):1;
            var rot=Quaternion.Euler(0,(Shot.dest==1?180:0)+(u.guard?90:0),0);
            if(roll<1)rot*=Quaternion.Euler(0,0,roll<.5f?180*roll:-180*(1-roll));
            var at=dst+Vector3.up*.65f*Sin(roll*Mathf.PI);
            int id=roll<.5f?-1:faceDefender;
            if(age>=0){
                if(ActionTime>=ExitAt&&Leaves(defender))return;
                // Dented towards the far side while everything stands still, then thrown.
                float dent=1-Ease(.10f,.46f,after),kick=after<0?0:Throb(after,0,.05f,.42f);
                at+=strikeUnit*(.15f*dent+.62f*blow*kick)+Vector3.up*.16f*kick;
                rot=Quaternion.AngleAxis(9*dent+16*Sin(after*24)*Mathf.Exp(-7*Mathf.Max(0,after))*(after>0?1:0),strikeSide)*rot;
                if(Falls(defender)){
                    if(!strike.Full)at=dst+strikeUnit*.15f;
                    PlaceActing(defender,id,at,rot);
                    if(!strike.Full||StrikeAge>=CracksFrom)
                        Smash(defender,id,at,rot,1,BreakAge(after),strikeUnit);
                    return;
                }
            }
            PlaceActing(defender,id,at,rot);
        }
        // The cracks run through the card from the blow on, long before it falls apart.
        const float CracksFrom=.24f,CracksDone=.85f;
        void Smash(Station s,int id,Vector3 at,Quaternion pose,float size,float after,Vector3 way)
        {
            s.face.enabled=false;
            if(after>=0){
                s.shadow.enabled=false;
                foreach(var under in s.stack)under.enabled=false;
            }
            BreakCard(id,at,pose,size*CardSize(s),after,way*(5.2f*blow)+Vector3.up*.9f,1.7f+1.2f*blow,Alpha(Color.Lerp(Sun,hue,.35f),.15f),
                strike.Full?Ease(CracksFrom,CracksDone,StrikeAge):1);
        }
        // The path of the card burns for as long as it is fast.
        void Streak(Vector3 head,Vector3 tail,float amount)
        {
            if(amount<.01f){foreach(var line in trails)line.enabled=false;return;}
            tail=Vector3.Lerp(tail,head,Ease(0,.10f,StrikeAge));
            for(int k=0;k<strip.Length;k++)strip[k]=Vector3.Lerp(tail,head,k/(strip.Length-1f));
            Stripe(0,Alpha(hue,0),Alpha(hue,.85f*amount),.10f,1.25f);
            Stripe(1,Alpha(Ivory,0),Alpha(Ivory,.8f*amount),.02f,.46f);
        }
        void RemoveMotion(float p)
        {
            foreach(var e in exits){
                float from=LeaveAt(e);
                if(e.kind=="break"&&p>=from&&from>shattered){shattered=from;broke=true;sound?.Cue("shatter");}
                // A card that leaves in one piece slides away, unless that is what the scene opened with.
                else if(!broke&&p>=from&&Shot.kind is not ("exile" or "return")&&!exits.Exists(x=>x.kind=="break")){broke=true;sound?.Cue("move");}
                if(e.zone==destination||secondary.Contains(e.zone))continue;
                bool fighter=Fighting&&(e.zone==attacker||e.zone==defender);
                if(fighter&&e.kind=="break")continue;
                float t=Mathf.InverseLerp(from,GoneAt(from),p);
                // Until then the place still shows it as it lay.
                if(t<=0)continue;
                float collapse=Ease(.03f,.94f,t);
                bool faceDown=e.wasHidden&&e.zone!=defender;
                int id=faceDown?-1:e.id;
                var pos=Over(e.zone);
                float yaw=(e.side==1?180:0)+(e.guard?90:0);
                float height=t*.91f;
                foreach(var piece in e.zone.stack)piece.enabled=false;
                if(e.kind=="break"){
                    var flat=Quaternion.Euler(0,yaw,0);
                    PlaceActing(e.zone,id,pos,flat);
                    e.zone.face.enabled=e.zone.shadow.enabled=false;
                    // The cracks show for a moment before the card goes.
                    BreakCard(id,pos,flat,CardSize(e.zone),(t-.16f)*ShardLife/.84f,Vector3.up*2.2f,2.4f,Sun);
                    continue;
                }
                if(e.kind=="return"){
                    var home=e.to is Zone.Deck or Zone.Grave or Zone.Extra?Find(e.to,e.owner):null;
                    pos=Vector3.Lerp(pos,home!=null?Over(home):new Vector3(0,.64f,e.side==0?-5.35f:4.4f),collapse);
                    height=0;
                }else if(e.kind=="exile"){
                    height=2.45f*t;
                    yaw+=177*t*t;
                }
                var rot=Quaternion.Euler(-11*t,yaw,13*t);
                PlaceActing(e.zone,id,pos+Vector3.up*height,rot,1-collapse);
            }
        }
        void MoveFighters(float p)
        {
            if(reduced||dramatic)return;
            if(Shot.kind=="attack")StrikeMotion(p);
            else Rebound(p);
            if(exits.Count>0)RemoveMotion(p);
            if(held.Count>0)TurnHeld(p);
            SoundTales(p);
            ThinPiles(p);
            SweepShards();
            if(heldPiles!=0&&(strike.SplitCard&&Fighting?StrikeAge>=StrikeTiming.Split+ShardLife:p>=(leaps&&exits.Count==0?.29f:.89f)))UpdateGraves();
        }
        void Fragments()
        {
            if(exits.Count==0)return;
            DrawRemains();
            foreach(var e in exits){
                float from=LeaveAt(e),p=Mathf.InverseLerp(from,Mathf.Min(1,GoneAt(from)+.049f),ActionTime);
                // A broken card already goes to pieces by itself.
                if(e.kind=="exile"&&p>0)Shards(ToUI(arena.TransformPoint(Over(e.zone))),p,C(0xd494ff));
            }
        }
        void Shards(Vector2 center,float p,Color col)
        {
            for(int i=0;i<7;i++){
                float t=Mathf.Clamp01((p-(i%5)*.028f)*1.18f);
                if(t>=.995f)continue;
                float d=EaseOut(t);
                var u=Rot2(i*2.399963f);
                var loc=center+u*(14+(54+i%4*21)*d)+Vector2.up*(-61*t+131*t*t);
                var n=new Vector2(-u.y,u.x);
                float s=(1-t)*(11+i%4*4);
                Stroke(loc-u*s*.7f,loc+u*s*.7f,Alpha(i%3==1?Ivory:col,1-t*t),s*.42f);
                Stroke(loc,loc+n*s*.56f,Alpha(i%2==0?col:Ivory,1-t),s*.15f);
            }
        }
        // A single line and a travelling arrow describe who hits whom.
        // The neutral dark edge keeps both teams legible over light cards.
        static void StrikePath(Vector2 start,Vector2 end,Color ink,float visibility)
        {
            if(visibility<=.01f||(end-start).sqrMagnitude<324)return;
            var u=(end-start).normalized;
            var n=new Vector2(-u.y,u.x);
            var rim=Alpha(C(0x060b18),visibility*.88f);
            var key=Alpha(Color.Lerp(ink,Ivory,.25f),visibility);
            Stroke(start,end,rim,8);
            Stroke(start,end,key,4);
            for(int i=-1;i<=1;i+=2){
                var far=end-u*19+n*(11*i);
                Stroke(far,end,rim,10);Stroke(far,end,key,5);
            }
        }
        void DrawStrike()
        {
            var a=ToUI(arena.TransformPoint(src));
            var b=ToUI(arena.TransformPoint(dst));
            float k=ActionTime/FightAt;
            var u=(b-a).normalized;
            float weight=Ease(0,.30f,k)*(1-Ease(.62f,.80f,k));
            if(weight>0)StrikePath(a+u*52,Vector2.Lerp(a+u*92,b-u*52,Ease(0,.46f,k)),DuelClient.Charge(Shot.side),weight);
            float guard=Shield;
            if(guard>0){
                float size=52*(1+.2f*Throb(StrikeAge,-.02f,.04f,.24f));
                DuelClient.StanceIcon(b,true,size*1.12f,Alpha(C(0x060b18),.85f*guard));
                DuelClient.StanceIcon(b,true,size,Alpha(Ivory,guard));
            }
            float after=StrikeAge*FightPace-Freeze;
            if(StrikeAge<0)return;
            // Printed at full size while everything stands still, then it flies off along the blow.
            float t=Mathf.Clamp01(after/.30f),f=1-Ease(.05f,1,t);
            if(f<=.002f)return;
            var c=Color.Lerp(hue,Sun,.4f);
            var spot=b-u*30;
            // A yielding defender carries the motion through. A stopped
            // attack sends the marks back towards its origin. Leave the
            // centre clear for both cards and do not imply a second hit.
            var axis=Falls(defender)?u:-u;
            var normal=new Vector2(-axis.y,axis.x);
            float reach=(66+67*blow)*(.8f+.32f*EaseOut(t));
            for(int side=-1;side<=1;side+=2){
                for(int j=0;j<3;j++){
                    float spread=(.39f+j*.47f)*side;
                    var dir=(axis+normal*spread).normalized;
                    float len=reach*(j==1?1:.72f);
                    var head=spot+dir*len;
                    var foot=spot+dir*Mathf.Lerp(24,len,.22f+.71f*t);
                    Stroke(foot,head,Alpha(c,.66f*f),j==1?7:4);
                    Stroke(foot,head,Alpha(Ivory,f),j==1?3:1.6f);
                }
            }
        }
    }
}
