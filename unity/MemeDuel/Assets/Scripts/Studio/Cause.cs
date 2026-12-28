using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.StudioModel;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // What an effect does is told on the table itself: its card lights up where it lies, a line runs to
    // everything it changes, and nothing changes before that line arrives. A longer chain tells its links in turn.
    internal sealed partial class DuelStage
    {
        sealed class Tale
        {
            public Cue cue;
            // Where the card lies. Without it the print itself steps forward from one place and goes home to another.
            public Station at;
            public Pose from,home;
            // The place on the table that it leaves.
            public Station spot;
            // It goes down into the graveyard when it is done.
            public bool buried;
            public readonly List<Vector2> reached=new List<Vector2>(10);
            // Shares of the scene: it begins, its line arrives, it ends.
            public float start,hit,end=1;
        }
        readonly List<Tale> tales=new List<Tale>(4);
        // The link that calls the monsters of this scene, told before they come.
        Tale pointer;
        // Monsters that lie as before until the line arrives, and the link behind each change of a monster.
        readonly List<(Station zone,int by)> held=new List<(Station,int)>(4);
        readonly Dictionary<Station,int> changes=new Dictionary<Station,int>();
        // The first share in which anything changes, and the one in which the points do.
        float resultAt,lifeAt,taleLength;
        // What each line still has to do to the points, in order.
        readonly List<(float at,int side,int n)> lifeSteps=new List<(float,int,int)>(4);
        // The two sides of the coin that an effect tosses. Whoever tells of a toss sets them.
        internal Texture2D[] coin;
        // The share of the scene in which the last coin landed.
        float rang=-1,struck=-1;
        // The cue of a card that is its own price, and the place in the hand that a telling card goes back to.
        int ownPrice=-1;
        (int seat,int index)? carried;
        bool causes;
        // Behind the film of a chain it only takes its turn after the links.
        bool Lone=>Shot.way=="alone"&&!wasReply;
        bool Telling=>Lone&&Shot.kind=="effect";
        // A covered card on the table is held open long enough to be read.
        float Reading=>Array.Exists(goalView.cues,e=>e.kind=="shown"&&e.slot>=0&&e.id>=0)?.9f:0;
        // An effect with nothing to point at still says what it does.
        bool Worded=>Lone&&!causes&&goalView.chain.Length==0&&!string.IsNullOrEmpty(Shot.said);
        internal bool BeforeResult=>Busy&&!reduced&&(Responding||causes&&ActionTime<resultAt);
        // Below zero: the rules did it, before the effect began.
        float HitAt(int by)
        {
            if(by<0)return 0;
            foreach(var t in tales)if(t.cue.by==by)return t.hit;
            return resultAt;
        }
        void ClearCause()
        {
            tales.Clear();held.Clear();changes.Clear();lifeSteps.Clear();pointer=null;carried=null;ownPrice=-1;
            resultAt=lifeAt=taleLength=0;causes=false;rang=struck=-1;
        }
        static int Lies(Side p,Station s)=>s.zone==Zone.Unit?p.units[s.index].id:s.zone==Zone.Back?p.supports[s.index].id:p.ground;
        // Where a card in this place is drawn, for a card that comes from there or goes there.
        Pose PilePose(Zone zone,int seat)
        {
            if(zone==Zone.Hand)return new Pose(HandLayout.Center(seat,1,0,reviewHand),FaceRect(default,HandLayout.Height(seat)).size,seat*180,false);
            if(zone==Zone.Out&&Stone)return new Pose(VoidBounds(seat).center,FaceRect(default,70).size,seat*180,false);
            return OnTable(Find(zone is Zone.Deck or Zone.Extra or Zone.Ground?zone:Zone.Grave,seat),false,zone is Zone.Deck or Zone.Extra);
        }
        Tale Begin(Cue c)=>new Tale{cue=c,at=c.zone is Zone.Unit or Zone.Back or Zone.Ground?Find(c.zone,c.side,Math.Max(0,c.slot)):null};
        // A card that is no longer where it was used, or never lay on the table, steps forward as a print.
        void Source(Tale t)
        {
            var c=t.cue;int seat=c.side;
            var old=previousView.sides[seat];var now=goalView.sides[seat];
            Pose? home=null;
            int was=t.at==null?-2:Lies(old,t.at);
            if(t.at!=null&&Lies(now,t.at)==c.id){
                // The table of before is still showing when the link is pointed out, so a card that has just been laid comes with it.
                if(t!=pointer||was==c.id)return;
                home=OnTable(t.at,false,false);
            }
            // The card can be its own price. Then it is seen leaving once, as the one that tells.
            int gone=exits.FindIndex(e=>e.side==seat&&e.id==c.id&&(e.by==0||e.zone==t.at)),
                own=Array.FindIndex(goalView.cues,e=>e.kind=="sent"&&e.side==seat&&e.id==c.id&&e.by==0&&e.zone==Zone.Hand);
            if(gone>=0){
                var exit=exits[gone];exits.RemoveAt(gone);
                t.spot=exit.zone;t.from=OnTable(exit.zone,exit.guard,false);
                home=PilePose(exit.to,exit.owner);
                foreach(var (side,index) in homing)if(exit.to==Zone.Hand&&side==exit.owner)home=InHand(goalView,side,index);
            }else if(t.at!=null){
                t.spot=t.at;
                t.from=t==pointer&&was==-2&&Origin(seat,c.id,800) is Pose hand?hand:
                    OnTable(t.at,t.at.zone==Zone.Unit&&old.units[t.at.index].guard,false);
            }else if(own>=0&&Origin(seat,c.id,800) is Pose paid){ownPrice=own;t.from=paid;}
            else if(c.zone==Zone.Hand&&now.hand.Length>0){
                int k=Array.IndexOf(now.hand,c.id);
                t.from=InHand(goalView,seat,k<0?now.hand.Length/2:k);
            }else t.from=PilePose(c.zone,seat);
            t.at=null;
            t.buried=Fewer(now.grave,old.grave,c.id);
            int back=gains[seat].FindLastIndex(g=>g.id==c.id&&g.by==c.by&&g.zone!=Zone.Deck);
            if(back>=0){
                carried=(seat,back);
                home=InHand(goalView,seat,now.hand.Length-later[seat]-gaining[seat]+back);
            }
            t.home=home??(t.buried?PilePose(Zone.Grave,seat):t.from);
        }
        void PlanCause()
        {
            if(reduced||previousView==null)return;
            if(Lone)tales.Add(Begin(Shot));
            else if(!dramatic&&pointer==null&&Shot.kind!="attack"){
                // A chain that stops to ask something first tells what it has done so far.
                var links=wasReply?Array.ConvertAll(goalView.resolution,l=>l.link):goalView.chain;
                for(int i=links.Length-1;i>=0;i--){
                    var link=links[i];
                    // Told once: here, or by the panel.
                    if(link.acts>0&&link.id>=0&&!chainBeats.Exists(b=>b.phase==LinkPhase.Resolve&&b.index==i))tales.Add(Begin(new Cue{kind="effect",side=link.side,id=link.id,
                        slot=link.from,zone=link.zone,by=link.n,aims=link.Points}));
                }
                int next=wasReply?Array.FindIndex(goalView.cues,e=>e.way=="alone"):-1;
                if(next>=0)tales.Add(Begin(goalView.cues[next]));
            }
            if(tales.Count==0)return;
            Tale Of(int by)=>by>0?tales.Find(t=>t.cue.by==by):null;
            foreach(var e in exits)if(Of(e.by) is Tale t)Touch(t,e.zone);
            foreach(var t in tales)if(t.cue.aims!=null)foreach(var a in t.cue.aims)
                if(a.Where==Zone.Grave)Touch(t,Find(Zone.Grave,a.side));
                else if(a.OnTable&&Find(a.Where,a.side,Math.Max(0,a.slot)) is Station s&&Lies(previousView.sides[a.side],s)!=-2&&
                    // A later link has a lower number. What only that one takes away is still there for this one.
                    !exits.Exists(e=>e.zone==s&&(e.by==0||e.by>t.cue.by)))Touch(t,s);
            foreach(var e in goalView.cues)if(Of(e.by) is Tale t){
                if(e.kind is "draw" or "sent")Touch(t,PilePose(e.zone,e.side).at);
                else if(e.kind is "damage" or "heal"&&e.way!="cost")Touch(t,DefendedUI(e.side));
                else if(e.kind is "stopped" or "spared")Touch(t,Find(e.zone,e.side,e.slot));
                else if(e.kind=="shown"&&e.slot>=0)Touch(t,Find(e.zone,e.side,e.slot));
                else if(e.kind is "summon" or "extra"&&e.slot>=0){
                    // A card that calls itself tells the rest from its new place.
                    if(e.id==t.cue.id)t.at=Find(Zone.Unit,e.side,e.slot);else Touch(t,Find(Zone.Unit,e.side,e.slot));
                }
            }
            for(int side=0;side<2;side++)for(int n=0;n<goalView.sides[side].units.Length;n++){
                var was=previousView.sides[side].units[n];var now=goalView.sides[side].units[n];
                if(was.id==-2||now.id==-2||was.id!=now.id&&was.id>=0&&now.id>=0)continue;
                bool turns=was.guard!=now.guard||was.hidden!=now.hidden;
                if(!turns&&was.muted==now.muted&&!Changed(was,now))continue;
                var s=Find(Zone.Unit,side,n);
                if(exits.Exists(e=>e.zone==s))continue;
                int k=Array.FindIndex(goalView.cues,e=>e.kind is "flip" or "turncard" or "setunit"&&e.side==side&&e.slot==n);
                // Turned up by its own player, it lies open before its effect speaks.
                bool ruled=turns&&k>=0&&goalView.cues[k].by==0;
                if(!ruled||was.muted!=now.muted||Changed(was,now)){
                    void By(Tale t){if(t!=null){Touch(t,s);changes[s]=t.cue.by;}}
                    if(k>=0)By(Of(goalView.cues[k].by));
                    // The last link that changed it is the one that made it what it is now.
                    foreach(var e in goalView.cues)if(e.kind=="changed"&&e.side==side&&e.slot==n)By(Of(e.by));
                    // A link that stopped halfway to ask is behind its changes, too.
                    if(Lone&&goalView.chain.Length>0&&!changes.ContainsKey(s))By(tales[0]);
                }
                if(!turns)continue;
                // It turns where it lies, not as a print of its own.
                if(s==destination){Reveal(s,true);destination=null;simpleFly=false;}
                held.Add((s,ruled?-1:changes.TryGetValue(s,out int by)?by:0));
            }
            // A card that an effect puts face down is not there before.
            foreach(var e in goalView.cues)if(e.kind is "set" or "setunit"&&e.slot>=0&&Of(e.by) is Tale t){
                var s=Find(e.kind=="set"?Zone.Back:Zone.Unit,e.side,e.slot);
                if(Lies(previousView.sides[e.side],s)!=-2)continue;
                Touch(t,s);
                if(s!=destination)held.Add((s,e.by));
            }
            // A card that only calls itself is told by its arrival.
            if(!Lone)tales.RemoveAll(t=>t.reached.Count==0&&!changes.ContainsValue(t.cue.by)&&Tosses(t).Length==0&&
                Array.Exists(goalView.cues,e=>e.kind is "summon" or "extra"&&e.by==t.cue.by&&e.id==t.cue.id));
            causes=changes.Count>0||tales.Exists(t=>t.reached.Count>0||!Lone);
            if(Lone)tales[0].hit=Telling?Arrives(tales[0]):.54f;
            else for(int i=0;i<tales.Count;i++){
                // Each has its own moment, and a long chain does not hold up the match.
                float one=1.25f+Reading,step=tales.Count<2?0:Mathf.Min(.75f,2f/(tales.Count-1));
                taleLength=one+step*(tales.Count-1);
                var t=tales[i];
                t.start=i*step/taleLength;t.end=(i*step+one)/taleLength;t.hit=Mathf.Lerp(t.start,t.end,Arrives(t));
            }
            if(tales.Count==0)return;
            resultAt=lifeAt=tales[0].hit;
            foreach(var t in tales)if(!Lone||Telling){
                Source(t);
                if(t.buried)HoldPile(t.cue.side);
            }
            foreach(var e in goalView.cues){
                if(e.kind is not ("damage" or "heal"))continue;
                // The price is paid before the line leaves.
                if(e.way!="cost")lifeSteps.Add((HitAt(e.by),e.side,e.kind=="heal"?e.n:-e.n));
                else if(causes)lifeFrom[e.side]=Mathf.Max(0,lifeFrom[e.side]-e.n);
            }
            if(lifeSteps.Count==0)return;
            lifeSteps.Sort((a,b)=>a.at.CompareTo(b.at));
            for(int i=0;i<2;i++)lifeTo[i]=lifeFrom[i];
            NextLife();
        }
        // The next moment in which the points change. Those that change together count as one.
        void NextLife()
        {
            lifeAt=lifeSteps[0].at;
            for(;lifeSteps.Count>0&&lifeSteps[0].at<=lifeAt;lifeSteps.RemoveAt(0))
                lifeTo[lifeSteps[0].side]=Mathf.Max(0,lifeTo[lifeSteps[0].side]+lifeSteps[0].n);
            // The last one ends on what the rules say.
            if(lifeSteps.Count==0)for(int i=0;i<2;i++)lifeTo[i]=goalView.sides[i].lp;
        }
        // An effect that calls monsters first shows its card and the places they are going to.
        void PlanPointer(bool full)
        {
            if(wasReply||Shot.by==0||Shot.kind is not ("summon" or "extra"))return;
            int k=Array.FindIndex(goalView.cues,c=>c.way=="alone"&&c.by==Shot.by);
            // A card that calls itself needs no line.
            if(k<0||goalView.cues[k].id==Shot.id)return;
            pointer=Begin(goalView.cues[k]);
            foreach(var e in entries)if(e.by==Shot.by&&e.kind!="flip")Touch(pointer,Find(Zone.Unit,e.side,e.slot));
            Source(pointer);
            QueueLink(LinkPhase.Point,0,full?1.1f:.5f);
        }
        static void Touch(Tale t,Vector2 at){if(!t.reached.Exists(p=>(p-at).sqrMagnitude<900))t.reached.Add(at);}
        void Touch(Tale t,Station s){if(s!=null&&s!=t.at)Touch(t,Bounds(s).center);}
        // A Link monster has no defence, so a change of it is not one.
        bool Changed(in Fighter a,in Fighter b)=>a.id>=0&&a.id==b.id&&!a.hidden&&!b.hidden&&
            (a.atk!=b.atk||a.def!=b.def&&db.cards[a.id].style!="link");
        bool AnyChanged()
        {
            for(int side=0;side<2;side++)for(int n=0;n<goalView.sides[side].units.Length;n++)
                if(Changed(previousView.sides[side].units[n],goalView.sides[side].units[n]))return true;
            return false;
        }
        // The seconds of the scene in which this monster changes.
        float ChangeAt(Station s)=>changes.TryGetValue(s,out int by)?touchAt*HitAt(by):
            // What one card gave the others ends when that card breaks, not when it is struck.
            Fighting&&strike.SplitCard&&s!=attacker&&s!=defender?StrikePoint+StrikeTiming.Split:Lands?LandTime:
            // The moment of the points moves on with every line. A number that has changed stays changed.
            causes?touchAt*resultAt:ImpactTime;
        // The monster this scene ends with. The match itself can already be a turn further.
        internal Fighter Goal(Station s,Fighter now)=>
            Busy&&!reduced&&goalView!=null&&s.zone==Zone.Unit?goalView.sides[s.side].units[s.index]:now;
        // The numbers under a monster follow the scene too. Age: seconds since they began to change, or below zero.
        internal Fighter Stats(Station s,Fighter now,out Fighter old,out float age)
        {
            now=old=Goal(s,now);age=-1;
            if(!Busy||reduced||Finale||previousView==null||goalView==null||s.zone!=Zone.Unit)return now;
            var was=previousView.sides[s.side].units[s.index];
            if(Responding)return old=was.id==-2?now:was;
            // The table still shows the monster that is about to leave or to turn over.
            if(was.id!=-2&&was.id!=now.id&&s.id==was.id)return old=was;
            float t=Elapsed-ChangeAt(s);
            bool counts=Changed(was,now);
            if(t<0&&(counts||changes.ContainsKey(s)))return old=was;
            if(!counts)return now;
            old=was;age=t;
            float f=EaseOut(t/.32f);
            now.atk=Mathf.RoundToInt(Mathf.Lerp(was.atk,now.atk,f));
            now.def=Mathf.RoundToInt(Mathf.Lerp(was.def,now.def,f));
            return now;
        }
        // Places that show the table from before until what changes them arrives.
        void HoldSlots()
        {
            if(dramatic||reduced||previousView==null)return;
            foreach(var e in exits)if(e.zone!=attacker&&e.zone!=defender&&e.zone!=destination&&!secondary.Contains(e.zone))ShowSlot(e.zone,previousView);
            foreach(var h in held)ShowSlot(h.zone,previousView);
        }
        void TurnHeld(float p)
        {
            for(int i=held.Count-1;i>=0;i--){
                var (s,by)=held[i];
                float t=(p-HitAt(by))*touchAt/.24f;
                if(t<=0)continue;
                if(t>=1||!s.occupied){held.RemoveAt(i);ShowSlot(s,goalView);continue;}
                var a=previousView.sides[s.side].units[s.index];var b=goalView.sides[s.side].units[s.index];
                float f=Ease(0,1,t),roll=a.hidden==b.hidden?1:f;
                var pose=Quaternion.Euler(0,s.yaw+(a.guard==b.guard?0:b.guard?90:-90)*f,0);
                if(roll<1)pose*=Quaternion.Euler(0,0,roll<.5f?180*roll:-180*(1-roll));
                var side=roll<.5f?a:b;
                PlaceActing(s,side.hidden?-1:side.id,s.at+Vector3.up*(s.lift+(a.hidden==b.hidden?.12f:.6f)*Sin(f*Mathf.PI)),pose);
            }
        }
        // An attack that an effect stopped: the monster starts forward and is thrown back when the line reaches it.
        void Rebound(float p)
        {
            foreach(var e in goalView.cues){
                if(e.kind!="stopped")continue;
                var s=Find(Zone.Unit,e.side,e.slot);
                if(s==null||!s.occupied||held.Exists(h=>h.zone==s)||exits.Exists(x=>x.zone==s))continue;
                // Without a line to wait for, the chain is still open and tells itself later.
                float hit=causes?HitAt(e.by):.36f,t=(p-hit)*touchAt;
                float off=t<0?.55f*Ease(hit*.4f,hit,p):t<.12f?Mathf.Lerp(.55f,-.25f,EaseOut(t/.12f)):-.25f*(1-Ease(.12f,.5f,t));
                PlaceActing(s,s.concealed?-1:s.id,s.at+Vector3.up*(s.lift+.3f*Mathf.Abs(off))+Vector3.forward*(e.side==0?off:-off),Quaternion.Euler(0,s.yaw,0));
            }
        }
        Cue[] Tosses(Tale t)=>Array.FindAll(goalView.cues,e=>e.kind=="roll"&&e.by==t.cue.by);
        // A coin has fallen before anything that depends on it happens, and the line only leaves then.
        const float CoinDown=.84f;
        float Arrives(Tale t)=>Tosses(t).Length>0?.5f:.36f;
        void SoundTales(float p)
        {
            foreach(var t in tales){
                float at=Mathf.Lerp(t.start,t.hit,CoinDown);
                if(p<at||at<=rang||Tosses(t).Length==0)continue;
                rang=at;sound?.Cue("coinland");
            }
            // The table tells what a link did, so the table sounds it, once for each line that lands.
            foreach(var t in tales){
                if(p<t.hit||t.hit<=struck||t.reached.Count==0)continue;
                struck=t.hit;sound?.Cue("succeed");
            }
        }
        void DrawCoins(Tale t,Vector2 at,float p,float r)
        {
            if(coin==null)return;
            var tossed=Tosses(t);
            for(int n=0;n<tossed.Length;n++){
                float fall=Mathf.InverseLerp(r*(r>.5f?.6f:.12f),r*CoinDown,p),seen=Ease(0,.2f,fall)*(1-Ease(.84f,.94f,p));
                if(seen<=0)continue;
                int side=tossed[n].n>0?0:1;
                float x=at.x+(n-.5f*(tossed.Length-1))*112,up=Sin(fall*Mathf.PI),turn=(1-fall)*Mathf.PI*5;
                // It ends its turns with the side up that it fell on.
                Picture(Central(new Vector2(x,at.y-96*up),96*Mathf.Max(.05f,Mathf.Abs(Cos(turn))),96),coin[Cos(turn)<0?1-side:side],Alpha(Color.white,seen));
                if(fall<1)continue;
                // On the side away from the name of the card, which is also clear of the phase disc.
                var tag=R(x-56,t.cue.side==0?at.y+52:at.y-82,112,30);
                Box(tag,Alpha(Ink,.93f*seen),5);
                Mid(tag,tossed[n].text,17,Alpha(side==0?Sun:Ivory,seen),Face.Bold,11);
            }
        }
        // Something kept a card from being destroyed: its shield shows itself. One that is used up breaks, any other fades whole.
        void DrawShields()
        {
            foreach(var e in goalView.cues){
                if(e.kind!="spared"||Find(e.zone,e.side,e.slot) is not Station s||!s.occupied)continue;
                float age=Elapsed-(Striking&&e.by==0?StrikePoint:touchAt*HitAt(e.by));
                if(age<=0||age>=.95f)continue;
                bool breaks=e.n>0;
                var middle=PrintBounds(s,s.guard).center;
                float size=46*(1+.5f*(1-EaseOut(age/.12f))),apart=breaks?Ease(.3f,.95f,age):0,seen=1-Ease(.5f,.95f,age);
                for(int half=-1;half<=1;half+=2){
                    Vector2 At(float x,float y)=>middle+new Vector2(half*(x+.8f*apart),y+.5f*apart*apart)*size;
                    var edge=new[]{At(0,-1),At(.9f,-.82f),At(.86f,.2f),At(0,1.1f)};
                    // The crack is the same line on both halves.
                    var crack=new[]{edge[3],At(half*.16f,.5f),At(-half*.16f,0),At(half*.12f,-.45f),edge[0]};
                    for(int k=0;k<3;k++){Stroke(edge[k],edge[k+1],Alpha(Ink,.8f*seen),11);Stroke(edge[k],edge[k+1],Alpha(Sky,seen),6);}
                    if(breaks&&age>.26f)for(int k=0;k<4;k++)Stroke(crack[k],crack[k+1],Alpha(Ivory,seen),3);
                }
            }
        }
        void DrawCause()
        {
            foreach(var t in tales)if(t.spot!=null||ActionTime>=t.start){
                float span=t.end-t.start;
                DrawTale(t,(ActionTime-t.start)/span,(t.hit-t.start)/span);
            }
            if(Worded)DrawWords(Shot.said,Shot.side,Ease(0,.1f,ActionTime)*(1-Ease(.9f,1,ActionTime)));
        }
        void DrawTale(Tale t,float p,float r)
        {
            int seat=t.cue.side;
            var tone=Color.Lerp(DuelClient.Charge(seat),Ivory,.25f);
            // A card that has just been played crosses the table and lies down by itself.
            bool played=Lone&&!Telling;
            Vector2 source;
            void Glow(Rect card,float seen,float beat)
            {
                for(int n=0;n<3;n++)Border(Inset(card,-4-n*6*beat),Color.clear,Alpha(n==0?Ivory:tone,seen*(1-n*.3f)),7,4);
            }
            if(played){
                source=t.at!=null?Bounds(t.at).center:new Vector2(800,401);
                // It lights up once it lies in its place, just before its line leaves.
                if(t.at!=null&&t.reached.Count>0)Glow(PrintBounds(t.at,false),Ease(.40f,.44f,p)*(1-Ease(.84f,1,p)),Ease(.40f,.46f,p)*(1-Ease(r,r+.25f,p)));
            }else{
                float seen=Ease(0,.09f,p)*(1-Ease(.84f,1,p)),named=seen;
                Rect frame;
                if(t.at==null){
                    var step=new Vector2(800,450)-t.from.at;
                    var raised=new Pose(t.from.at+step.normalized*Mathf.Min(150,step.magnitude),FaceRect(default,214).size,0,false);
                    bool cat=t.buried&&Swallows(seat);
                    float back=Travel(Mathf.InverseLerp(.70f,cat?.86f:.90f,p)),alpha=1-Mathf.InverseLerp(.90f,.97f,p);
                    // It waits over its pile until that opens.
                    if(t.buried&&t!=pointer)alpha=(heldPiles&(1<<seat))!=0?1:cat?0:1-Mathf.InverseLerp(.89f,.97f,ActionTime);
                    if(back<=0)DrawPose(t.cue.id,t.from,raised,Travel(p/.20f),1,1,tone,.9f*Mathf.Clamp01(p/.1f),-1);
                    else DrawPose(t.cue.id,raised,t.home,back,1,alpha,tone,.9f*(1-back),-1);
                    // The name does not stay behind when the card goes home.
                    named*=1-Ease(0,.2f,back);
                    frame=Central(raised.at,raised.size.x,raised.size.y);
                }else{
                    frame=PrintBounds(t.at,t.at.guard);
                    Glow(frame,seen,Ease(0,.12f,p)*(1-Ease(r,r+.25f,p)));
                }
                source=frame.center;
                DrawCoins(t,source,p,r);
                // Its name lies over the name line of the card, half outside, clear of the picture and of the numbers.
                // On the table the rival's cards stand on their heads, a print that steps forward does not.
                string name=db.Name(t.cue.id);
                float w=Mathf.Clamp(Width(name,17,Face.Bold)+24,110,330);
                var tag=R(Mathf.Clamp(source.x-w*.5f,12,1588-w),seat==0||t.at==null?frame.y-16:frame.yMax-16,w,30);
                Box(tag,Alpha(Ink,.93f*named),5);
                Mid(tag,name,17,Alpha(Color.white,named),Face.Bold,12);
            }
            if(played)DrawCoins(t,source,p,r);
            float start=Mathf.Max(played?.40f:.13f,Tosses(t).Length>0?r*CoinDown:0),run=Ease(start,r,p),line=Ease(start,start+.05f,p)*(1-Ease(r+.08f,r+.22f,p));
            float hitAge=Mathf.InverseLerp(r,r+.24f,p);
            foreach(var at in t.reached){
                var u=(at-source).normalized;
                // Between two cards side by side only a short arrow has room.
                float far=(at-source).magnitude,lead=Mathf.Min(62,far*.3f),tip=Mathf.Min(34,far*.2f);
                if(far>40)StrikePath(source+u*lead,Vector2.Lerp(source+u*(lead+18),at-u*tip,run),DuelClient.Charge(seat),line);
                if(hitAge>0&&hitAge<1)Ring(at,70+130*EaseOut(hitAge),14*(1-hitAge)+1,Alpha(tone,1-hitAge*hitAge));
            }
            // A covered card that an effect looks at shows its face in its own place.
            foreach(var e in goalView.cues)if(e.kind=="shown"&&e.slot>=0&&e.id>=0&&e.by==t.cue.by&&p>r&&Find(e.zone,e.side,e.slot) is Station s){
                var pose=OnTable(s,s.guard,false);
                FlatPrint(e.id,Central(pose.at,pose.size.x,pose.size.y),pose.angle,Ease(r,r+.08f,p)*(1-Ease(.88f,1,p)),tone,.5f);
            }
        }
        // A card that breaks does not vanish: what is left of it goes to its graveyard.
        void DrawRemains()
        {
            foreach(var e in exits){
                if(e.kind!="break")continue;
                float from=LeaveAt(e),until=GoneAt(from);
                float t=strike.SplitCard&&Fighting?Mathf.InverseLerp(StrikeTiming.Split+.22f,StrikeTiming.Split+ShardLife,StrikeAge):
                    Mathf.InverseLerp(from+(until-from)*.42f,Mathf.Min(.89f,until),ActionTime);
                if(t<=0||t>=1)continue;
                Vector2 a=Bounds(e.zone).center,b=OnTable(Find(Zone.Grave,e.owner),false,false).at;
                var bend=(a+b)*.5f+Vector2.up*(e.side==0?-70:70);
                Vector2 At(float k)=>Vector2.Lerp(Vector2.Lerp(a,bend,k),Vector2.Lerp(bend,b,k),k);
                // Many short pieces over one another, thin and faint at the tail, look like one ribbon.
                float head=Mathf.SmoothStep(0,1,t),fade=1-Ease(.86f,1,t);
                for(int n=23;n>=0;n--){
                    float k=Mathf.Max(0,head-n*.0105f),before=Mathf.Max(0,k-.0165f),f=1-n/24f;
                    if(k>before)Stroke(At(before),At(k),Alpha(Color.Lerp(Sun,Ivory,f*f),f*fade),2+11*f);
                }
            }
        }
    }
}
