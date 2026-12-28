using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // One effect that nobody answered is told on the table itself: the card lights up where it lies,
    // a line runs to everything it changes, and nothing changes before that line arrives.
    internal sealed partial class DuelStage
    {
        readonly List<Vector2> reached=new List<Vector2>(10);
        Station causeAt;
        Pose? causeFrom,causeHome;
        bool causes;
        bool Lone=>Shot.way=="alone";
        bool Telling=>Lone&&Shot.kind=="effect";
        // As a share of the scene. A spell first has to cross the table and lie down in its slot.
        float ResultPart=>Shot.kind=="effect"?.36f:.54f;
        internal bool BeforeResult=>Busy&&!reduced&&(Responding||causes&&ActionTime<ResultPart);
        void ClearCause(){reached.Clear();causeAt=null;causeFrom=causeHome=null;causes=false;}
        void PlanCause()
        {
            if(reduced||previousView==null||!Lone)return;
            int seat=Shot.side;
            var old=previousView.sides[seat];var now=goalView.sides[seat];
            if(Telling){
                bool stays=false;
                if((uint)Shot.slot<(uint)old.units.Length&&old.units[Shot.slot].id==Shot.id){
                    causeAt=Find(Zone.Unit,seat,Shot.slot);
                    stays=now.units[Shot.slot].id==Shot.id;
                }else if((uint)Shot.slot<(uint)old.supports.Length&&old.supports[Shot.slot].id==Shot.id){
                    causeAt=Find(Zone.Back,seat,Shot.slot);
                    stays=now.supports[Shot.slot].id==Shot.id;
                }else if(old.ground==Shot.id){causeAt=Find(Zone.Ground,seat);stays=now.ground==Shot.id;}
                if(!stays){
                    // It is no longer there, or never lay on the table: the print itself steps forward.
                    causeFrom=causeAt!=null?OnTable(causeAt,causeAt.zone==Zone.Unit&&old.units[Shot.slot].guard,false):
                        Array.IndexOf(now.grave,Shot.id)>=0&&Array.IndexOf(old.grave,Shot.id)>=0?OnTable(Find(Zone.Grave,seat),false,false):
                        Origin(seat,Shot.id,800)??OnTable(Find(Zone.Grave,seat),false,false);
                    causeHome=Fewer(now.grave,old.grave,Shot.id)?OnTable(Find(Zone.Grave,seat),false,false):causeFrom;
                    causeAt=null;
                }
            }else causeAt=Shot.slot>=0?Find(Zone.Back,seat,Shot.slot):now.ground==Shot.id?Find(Zone.Ground,seat):null;
            foreach(var e in exits)Touch(e.zone);
            if(Shot.aims!=null)foreach(var a in Shot.aims)
                if(a.OnTable||a.Where==Zone.Grave)Touch(Find(a.Where,a.side,a.OnTable?Math.Max(0,a.slot):0));
            for(int side=0;side<2;side++)for(int n=0;n<goalView.sides[side].units.Length;n++)
                if(Changed(previousView.sides[side].units[n],goalView.sides[side].units[n]))Touch(Find(Zone.Unit,side,n));
            foreach(var e in goalView.cues)
                if(e.kind is "flip" or "turncard"||e.kind=="setunit"&&previousView.sides[e.side].units[e.slot].id==e.id)Touch(Find(Zone.Unit,e.side,e.slot));
                else if(e.kind=="draw")Touch(Find(Zone.Deck,e.side));
                else if(e.kind is "damage" or "heal"&&e.way!="cost")Touch(DefendedUI(e.side));
            causes=reached.Count>0;
        }
        void Touch(Station s){if(s!=null&&s!=causeAt)Touch(Bounds(s).center);}
        void Touch(Vector2 at){if(!reached.Exists(p=>(p-at).sqrMagnitude<900))reached.Add(at);}
        static bool Changed(in Fighter a,in Fighter b)=>a.id>=0&&a.id==b.id&&!a.hidden&&!b.hidden&&(a.atk!=b.atk||a.def!=b.def);
        bool AnyChanged()
        {
            for(int side=0;side<2;side++)for(int n=0;n<goalView.sides[side].units.Length;n++)
                if(Changed(previousView.sides[side].units[n],goalView.sides[side].units[n]))return true;
            return false;
        }
        // The numbers under a monster follow the scene too. Age: seconds since they began to change, or below zero.
        internal Fighter Stats(Station s,Fighter now,out Fighter old,out float age)
        {
            old=now;age=-1;
            if(!Busy||reduced||Finale||previousView==null||goalView==null||s.zone!=Zone.Unit)return now;
            var was=previousView.sides[s.side].units[s.index];
            if(Responding)return old=was.id==-2?now:was;
            if(!Changed(was,now))return now;
            old=was;
            float t=Elapsed-ImpactTime;
            if(t<0)return was;
            age=t;
            float f=EaseOut(t/.32f);
            now.atk=Mathf.RoundToInt(Mathf.Lerp(was.atk,now.atk,f));
            now.def=Mathf.RoundToInt(Mathf.Lerp(was.def,now.def,f));
            return now;
        }
        void DrawCause()
        {
            if(!Lone||replies.Count>0)return;
            float p=ActionTime,r=ResultPart;
            var tone=Color.Lerp(DuelClient.Charge(Shot.side),Ivory,.25f);
            float seen=Ease(0,.09f,p)*(1-Ease(.84f,1,p));
            Vector2 source;
            if(Telling){
                Rect frame;
                if(causeFrom.HasValue){
                    var from=causeFrom.Value;
                    var step=new Vector2(800,450)-from.at;
                    var raised=new Pose(from.at+step.normalized*Mathf.Min(150,step.magnitude),FaceRect(default,214).size,0,false);
                    float back=Travel(Mathf.InverseLerp(.70f,.90f,p));
                    if(back<=0)DrawPose(Shot.id,from,raised,Travel(p/.20f),1,1,tone,.9f,-1);
                    else DrawPose(Shot.id,raised,causeHome.Value,back,1,1-Mathf.InverseLerp(.90f,.97f,p),tone,.9f*(1-back),-1);
                    frame=Central(raised.at,raised.size.x,raised.size.y);
                }else{
                    frame=PrintBounds(causeAt,causeAt.guard);
                    float beat=Ease(0,.12f,p)*(1-Ease(r,r+.25f,p));
                    for(int n=0;n<3;n++)Border(Inset(frame,-4-n*6*beat),Color.clear,Alpha(n==0?Ivory:tone,seen*(1-n*.3f)),7,4);
                }
                source=frame.center;
                // Its name stays with it, on the side of the table that is free.
                float w=Mathf.Clamp(Width(db.Name(Shot.id),19,Face.Bold)+36,150,340);
                var tag=R(Mathf.Clamp(source.x-w*.5f,12,1588-w),Shot.side==0?frame.yMax+14:frame.y-48,w,34);
                Box(tag,Alpha(Ink,.93f*seen),5);
                Mid(tag,db.Name(Shot.id),19,Alpha(Color.white,seen),Face.Bold,12);
            }else source=causeAt!=null?Bounds(causeAt).center:new Vector2(800,401);
            if(!causes)return;
            float start=Telling?.13f:.40f,run=Ease(start,r,p),line=Ease(start,start+.05f,p)*(1-Ease(r+.08f,r+.22f,p));
            float hitAge=Mathf.InverseLerp(r,r+.24f,p);
            foreach(var at in reached){
                var u=(at-source).normalized;
                float far=(at-source).magnitude;
                if(far>150)StrikePath(source+u*62,Vector2.Lerp(source+u*80,at-u*34,run),DuelClient.Charge(Shot.side),line);
                if(hitAge>0&&hitAge<1)Ring(at,70+130*EaseOut(hitAge),14*(1-hitAge)+1,Alpha(tone,1-hitAge*hitAge));
            }
        }
        // A card that breaks does not vanish: what is left of it goes to its graveyard.
        void DrawRemains()
        {
            foreach(var e in exits){
                if(e.kind!="break")continue;
                float t=strike.SplitCard&&Fighting?Mathf.InverseLerp(StrikeTiming.Split+.22f,StrikeTiming.Split+ShardLife,StrikeAge):
                    Mathf.InverseLerp(ExitAt+(.89f-ExitAt)*.42f,.89f,ActionTime);
                if(t<=0||t>=1)continue;
                Vector2 a=Bounds(e.zone).center,b=OnTable(Find(Zone.Grave,e.owner),false,false).at;
                var bend=(a+b)*.5f+Vector2.up*(e.side==0?-70:70);
                Vector2 At(float k)=>Vector2.Lerp(Vector2.Lerp(a,bend,k),Vector2.Lerp(bend,b,k),k);
                float head=Mathf.SmoothStep(0,1,t);
                for(int n=0;n<7;n++){
                    float k=Mathf.Max(0,head-n*.035f),before=Mathf.Max(0,k-.035f);
                    Stroke(At(before),At(k),Alpha(n<2?Ivory:Sun,(1-n/7f)*(1-Ease(.86f,1,t))),13-1.6f*n);
                }
            }
        }
    }
}
