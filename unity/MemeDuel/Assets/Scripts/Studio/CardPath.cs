using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // A card that changes place stays one object. It leaves from the rectangle where it was
    // last drawn, arrives on the one where it will be drawn next, and has one size in between.
    internal sealed partial class DuelStage
    {
        internal readonly struct Pose
        {
            public readonly Vector2 at,size;
            public readonly float angle;
            public readonly bool back;
            public Pose(Vector2 at,Vector2 size,float angle,bool back){this.at=at;this.size=size;this.angle=angle;this.back=back;}
            public static Pose Mix(in Pose a,in Pose b,float f)=>new Pose(Vector2.Lerp(a.at,b.at,f),
                Vector2.Lerp(a.size,b.size,f),Mathf.LerpAngle(a.angle,b.angle,f),f<.5f?a.back:b.back);
        }
        // The hand as it was last drawn, a raised card included. Whoever draws the hand sets it.
        internal Func<Board,int,int,Pose?> HandPrint;
        // One start for the destination, then one for each partner. Null when nobody saw it leave.
        readonly List<Pose?> starts=new List<Pose?>(7);
        readonly HashSet<int> left=new HashSet<int>();
        Station letGo,activated;
        bool settling;
        Pose? activeFrom,activeTo;
        readonly List<Pose?> linkFrom=new List<Pose?>(6);
        // Cards that go from place to place: replies that leave a slot once the chain has closed, prices and what an
        // effect sends away. At: the share in which they leave. Pile: they go to the graveyard.
        readonly List<(int id,int side,int slot,Pose from,Pose to,float at,bool pile)> spent=new List<(int,int,int,Pose,Pose,float,bool)>(8);
        // The share of a summon that its price takes before the new card leaves.
        float payLead;
        // The player dropped a card here. It only has to settle.
        internal void LetGo(Station s)=>letGo=s;

        Pose InHand(Board b,int seat,int index)
        {
            var hand=b.sides[seat].hand;
            var drawn=HandPrint?.Invoke(b,seat,index);
            if(drawn.HasValue)return drawn.Value;
            var r=HandLayout.Bounds(seat,hand.Length,index,reviewHand);
            return new Pose(r.center,r.size,HandLayout.Angle(seat,hand.Length,index),hand[index]<0);
        }
        Pose OnTable(Station s,bool guard,bool back)
        {
            if(s.zone==Zone.Grave&&Swallows(s.side))return OverMouth(s.side);
            var r=PrintBounds(s,guard);
            return new Pose(r.center,guard?new Vector2(r.height,r.width):r.size,s.side*180+(guard?90:0)+Lean(s),back);
        }
        static bool Fewer(int[] old,int[] now,int id)
        {
            int n=0;
            foreach(int k in old)if(k==id)n++;
            foreach(int k in now)if(k==id)n--;
            return n>0;
        }
        // Where the card lay in the previous snapshot. The rival's hand only tells its size.
        Pose? Origin(int seat,int id,float towards,int slot=-1)
        {
            if(previousView==null)return null;
            var old=previousView.sides[seat];var now=goalView.sides[seat];
            if(id>=0&&old.hand.Length>0&&old.hand[0]>=0&&Fewer(old.hand,now.hand,id)){
                for(int i=old.hand.Length-1;i>=0;i--)if(old.hand[i]==id&&left.Add(i))return InHand(previousView,seat,i);
            }
            // The slot that the link names comes first. Two set cards can leave together.
            if(id>=0)for(int k=-1;k<old.supports.Length;k++){
                int n=k<0?slot:k;
                if((uint)n>=(uint)old.supports.Length)continue;
                var a=old.supports[n];var b=now.supports[n];
                if(a.id!=-2&&(a.id==id||a.hidden&&(b.id==id||a.id<0&&b.id==-2))&&(b.id==-2||a.hidden&&!b.hidden))
                    return OnTable(Find(Zone.Back,seat,n),false,a.hidden);
            }
            if(id>=0&&Fewer(old.grave,now.grave,id))return OnTable(Find(Zone.Grave,seat),false,false);
            if(id>=0&&db.cards[id].extra&&old.extra.Length>now.extra.Length)
                return OnTable(Find(Zone.Extra,seat),false,true);
            if(old.hand.Length>0&&old.hand[0]<0&&old.hand.Length>now.hand.Length-gaining[seat]&&left.Count<old.hand.Length){
                // Any back may leave. The nearest one crosses the fewest cards.
                int pick=-1;float best=float.PositiveInfinity;
                for(int i=0;i<old.hand.Length;i++){
                    float d=Mathf.Abs(HandLayout.Center(seat,old.hand.Length,i,reviewHand).x-towards);
                    if(d<best&&!left.Contains(i)){best=d;pick=i;}
                }
                left.Add(pick);
                return InHand(previousView,seat,pick);
            }
            if(old.deck>now.deck+gaining[seat])return OnTable(Find(Zone.Deck,seat),false,true);
            return null;
        }
        void ClearPaths()
        {
            starts.Clear();left.Clear();linkFrom.Clear();spent.Clear();
            if(activated!=null)activated.face.enabled=activated.shadow.enabled=activated.occupied;
            activated=null;activeFrom=activeTo=null;settling=false;payLead=0;
        }
        void PlanPaths()
        {
            var dropped=letGo;letGo=null;
            if(reduced||previousView==null)return;
            for(int i=0;i<replies.Count;i++){
                // Links already shown by an earlier revision stay where they are.
                bool fresh=false;
                foreach(var beat in chainBeats)fresh|=beat.phase==LinkPhase.Attach&&beat.index==i;
                bool put=dropped!=null&&replies[i].side==0&&replies[i].zone==dropped.zone&&replies[i].from==dropped.index;
                linkFrom.Add(!fresh?null:put?OnTable(dropped,false,false):Origin(replies[i].side,replies[i].id,800,replies[i].from));
            }
            if(!dramatic)PlanPrices();
            // A link with something to tell takes its card along itself.
            if(wasReply&&!dramatic)foreach(var link in replies)if(!tales.Exists(t=>t.cue.by==link.n))Spend(link.side,link.id,link.from);
            if(simpleFly){
                settling=dropped==destination&&Shot.side==0;
                starts.Add(settling?(Pose?)null:Origin(Shot.side,destination.id,Bounds(destination).center.x));
                foreach(var s in secondary)starts.Add(Origin(s.side,s.id,Bounds(s).center.x));
                return;
            }
            if(replies.Count>0&&!Lone||Shot.id<0||Shot.kind!="spell"&&Shot.kind!="trap"&&Shot.kind!="cancel")return;
            int seat=Shot.side;
            // A trap that an effect allows from the hand never lay in that slot.
            activeFrom=dropped!=null&&dropped.zone!=Zone.Unit&&seat==0?OnTable(dropped,false,false):
                Shot.kind=="trap"&&Shot.slot>=0&&previousView.sides[seat].supports[Shot.slot].id!=-2?OnTable(Find(Zone.Back,seat,Shot.slot),false,
                previousView.sides[seat].supports[Shot.slot].hidden):Origin(seat,Shot.id,800);
            var now=goalView.sides[seat];
            for(int n=0;n<now.supports.Length&&activated==null;n++)
                if(now.supports[n].id==Shot.id&&!now.supports[n].hidden)activated=Find(Zone.Back,seat,n);
            if(activated==null&&now.ground==Shot.id)activated=Find(Zone.Ground,seat);
            if(activated!=null){
                activeTo=OnTable(activated,false,false);
                activated.face.enabled=activated.shadow.enabled=false;
            }else if(Fewer(now.grave,previousView.sides[seat].grave,Shot.id)){
                activeTo=OnTable(Find(Zone.Grave,seat),false,false);
                HoldPile(seat);
            }
        }
        void Spend(int side,int id,int slot)
        {
            var old=previousView.sides[side];var now=goalView.sides[side];
            if(!Fewer(now.grave,old.grave,id))return;
            for(int k=-1;k<old.supports.Length;k++){
                int n=k<0?slot:k;
                if((uint)n>=(uint)old.supports.Length)continue;
                var s=old.supports[n];
                if(s.id==-2||now.supports[n].id!=-2||s.id!=id&&!(s.hidden&&s.id<0)||spent.Exists(c=>c.side==side&&c.slot==n))continue;
                spent.Add((id,side,n,OnTable(Find(Zone.Back,side,n),false,false),OnTable(Find(Zone.Grave,side),false,false),0,true));
                return;
            }
        }
        // Tributes and cards that go straight from one pile to another are seen on their way.
        void PlanPrices()
        {
            void Send(int id,int side,int slot,Pose from,Zone to,float at)
            {
                bool pile=to==Zone.Grave;
                if(spent.Count>=8||pile&&!Fewer(goalView.sides[side].grave,previousView.sides[side].grave,id))return;
                spent.Add((id,side,slot,from,PilePose(to,side),at,pile));
                if(pile)HoldPile(side);
            }
            foreach(var e in goalView.cues)if(e.zone==Zone.Grave&&e.kind is "sent" or "draw")
                ThinPile(e.side,e.by==0||!causes?0:HitAt(e.by));
            if(simpleFly&&Shot.paid!=null)foreach(var cost in Shot.paid){
                if(cost.id<0||(uint)cost.slot>=7)continue;
                var old=previousView.sides[Shot.side].units[cost.slot];
                if(old.id!=-2)Send(cost.id,Shot.side,-1-cost.slot,OnTable(Find(Zone.Unit,Shot.side,cost.slot),old.guard,old.hidden),Zone.Grave,0);
            }
            for(int k=0;k<goalView.cues.Length;k++){
                var e=goalView.cues[k];
                if(e.kind!="sent"||k==ownPrice)continue;
                var from=e.zone==Zone.Hand?Origin(e.side,e.id,800):PilePose(e.zone,e.side);
                // What the effect itself sends away waits for the effect. A price does not.
                if(from.HasValue)Send(e.id,e.side,-20,from.Value,e.to,e.by==0||!causes?0:HitAt(e.by));
            }
            // A short summon still keeps the larger part of its time for the monster.
            // A figure that leaps out takes most of the time, and its price is down before it stands in the air.
            if(simpleFly&&(!playsClip||leaps)&&spent.Exists(c=>c.at<=0))payLead=leaps?.23f:Mathf.Min(.3f/touchAt,.4f);
            // What an effect puts down comes when its line arrives.
            if(simpleFly&&causes)payLead=HitAt(Shot.by);
        }
        // The pile opens at .89 of the scene. The print fades over it.
        void DrawSpent()
        {
            foreach(var c in spent){
                if(ActionTime<c.at)continue;
                // The cat takes the card over in the very frame its pile opens, so it arrives just before that.
                bool cat=c.pile&&Swallows(c.side);
                // A price has arrived before the effect it paid for reaches anything.
                float until=payLead>0&&c.at<=0?payLead*1.25f:causes&&c.at<=0?resultAt*.9f:cat?.85f:Mathf.Min(.87f,.6f+.25f*c.at);
                float f=Travel(Mathf.InverseLerp(c.at,until,ActionTime));
                float alpha=cat?(heldPiles&(1<<c.side))!=0?1:0:c.pile?1-Mathf.InverseLerp(.89f,1,ActionTime):1-Mathf.InverseLerp(until-.04f,until+.06f,ActionTime);
                DrawPose(c.id,c.from,c.to,f,1,alpha,Team(c.side),.5f*(1-f),-1);
            }
        }
        // The card turns over on its way when the two ends show different sides of it.
        void DrawPose(int id,in Pose a,in Pose b,float f,float scale,float alpha,Color edge,float aura,float reveal,float rise=0)
        {
            var p=Pose.Mix(a,b,f);
            float width=p.size.x*(a.back!=b.back?Mathf.Max(.014f,Mathf.Abs(Cos(f*Mathf.PI))):1);
            FlatPrint(p.back?-1:id,Central(p.at-Vector2.up*rise,width*scale,p.size.y*scale),p.angle,alpha,edge,aura,reveal,Mathf.InverseLerp(.9f,1,alpha));
        }
        // Quick to leave, slow to arrive.
        static float Travel(float t){t=Mathf.Clamp01(t);return Mathf.SmoothStep(0,1,1-(1-t)*Mathf.Sqrt(1-t));}
        const float Touchdown=.963f;
        void Fly(Station zone,float p,int order)
        {
            var goal=OnTable(zone,zone.guard,zone.concealed);
            // Partners follow one after another, so two cards never cross on their way.
            if(order>0)p=Mathf.InverseLerp(Mathf.Min(.4f,.2f*order),1,p);
            float lead=payLead;
            // Each waits for the line of the link that calls it.
            if(causes)foreach(var e in entries)if(Find(Zone.Unit,e.side,e.slot)==zone)lead=HitAt(e.by);
            if(lead>0)p=Mathf.InverseLerp(lead,1,p);
            // Light cards are down a little before the end, and the real card fades in under the print.
            float landed=force>0?1:Touchdown;
            float f=Travel(p/landed);
            var start=order<starts.Count?starts[order]:null;
            // The rise carries the weight: a heavy card drops through the last quarter.
            float up=Ease(0,.38f,p/landed)*(1-Mathf.Pow(Mathf.InverseLerp(force>=.46f?.75f:.45f,1,p/landed),2));
            float lift=(settling&&order==0?.09f:.06f)+.17f*force;
            float alpha=1;
            if(start==null){
                if(!(settling&&order==0))alpha=Ease(0,.22f,p);
                start=goal;
            }
            if(p>=landed&&force<=0){
                Reveal(zone,true);
                alpha=1-Mathf.InverseLerp(landed,1,p);
            }
            if(!zone.concealed&&Shot.kind is "summon" or "extra"){
                var look=new Style(db.cards[zone.id]);
                bool called=Shot.kind=="extra"||Shot.way=="special";
                // The light opens where the card comes from. Out of a hand it needs none.
                var home=start.Value.at;
                if(called&&order<starts.Count&&starts[order].HasValue&&home.y>150&&home.y<750)Door(look,home,start.Value.size.x,p);
                if(!start.Value.back)Trail(look,start.Value,goal,f,p);
                float land=Mathf.InverseLerp(called?.62f:.74f,1,p);
                if(called&&land>0)Ring(goal.at,goal.size.y*(1+2.1f*EaseOut(land)),26*(1-land)+1,Alpha(look.glow,1-land*land));
                if(called)Throw(look,goal.at,goal.size.x*.5f,170,land,14,44);
            }
            if(order==0)ShownId=goal.back||Pose.Mix(start.Value,goal,f).back?-1:zone.id;
            DrawPose(zone.id,start.Value,goal,f,1+lift*up,alpha,hue,.51f*(1-f)*Ease(0,.15f,p),p,57*force*up);
        }
    }
}
