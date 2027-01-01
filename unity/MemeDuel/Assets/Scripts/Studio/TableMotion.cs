using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.StudioModel;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        // These offsets are purely visual. No card coordinates cross the rules boundary.
        readonly struct RestPose
        {
            public readonly Transform tr;
            public readonly Vector3 at;
            public readonly Quaternion rot;
            public readonly Vector3 away;
            public readonly float delay, strength;
            public readonly bool center;
            public RestPose(Transform part, Vector3 origin, float weight, bool source)
            {
                tr=part;at=part.localPosition;rot=part.localRotation;
                var vector=at-origin;vector.y=0;
                float d=vector.magnitude;
                center=source;
                away=d>.0001f?vector/d:Vector3.forward;
                delay=source?0:Mathf.Min(.19f,d/36);
                strength=weight/(1+.19f*d+.024f*d*d);
            }
            public void Rest()=>tr.SetLocalPositionAndRotation(at,rot);
            public float Move(float t)
            {
                t-=delay;
                if(t<=0||t>=.51f){Rest();return 0;}
                float drop=Mathf.Exp(-7.35f*t)*(1-Ease(.30f,.51f,t));
                float front=Mathf.Sin(t*27.5f);
                float rise=Mathf.Abs(front)*drop;
                if(center){
                    tr.localPosition=at+Vector3.up*(rise*strength*.092f);
                    return 0;
                }
                float slide=front*strength*drop;
                var position=at+strength*.386f*rise*Vector3.up+.281f*slide*away;
                // Tip around the edge furthest from the landing. Enough lift keeps the underside
                // clear of the play surface, even for a face-down defender or a short stack.
                float tip=16f*slide;
                var axis=Vector3.Cross(Vector3.up,away);
                var turn=Quaternion.AngleAxis(tip,axis)*Quaternion.AngleAxis(slide*4.1f,Vector3.up);
                tr.SetLocalPositionAndRotation(position,turn*rot);
                return Vector3.Distance(at,position);
            }
        }
        readonly List<RestPose> poses=new List<RestPose>(90);
        float force, touchAt;
        bool contact;
        public bool Impacting => Busy && contact;
        public float SinceContact=>contact?Elapsed-touchAt:-1;
        public float Weight=>force;
        internal void PacePets(float pace){foreach(var pet in pets)if(pet)pet.Pace=pace;}
        public float Shake {get;set;}=1;
        public float PeakBoard { get; private set; }
        public float PeakNeighbor { get; private set; }
        public int NeighborCount {get;private set;}
        public float ContactAt=>touchAt;
        // The player has to answer something once this scene is over.
        internal bool AskComes;
        internal float TailLength=>bodyLength-touchAt;
        public bool AtRest=>!HasChips&&!HasCrater&&poses.Count==0 && arena.localPosition.sqrMagnitude<.000001f &&
            Quaternion.Angle(arena.localRotation,Quaternion.identity)<.001f;

        void PlanLanding(bool enter,bool full)
        {
            touchAt=Duration;
            force=PeakBoard=PeakNeighbor=0;
            NeighborCount=0;
            // What a set card changes moves once it lies on the table, and stays long enough to be read.
            if(full&&!reduced&&!causes&&exits.Count==0&&!drawPhase&&!turnBanner&&!phaseBanner&&destination!=null&&Shot.kind is "set" or "setunit"&&
                previousView!=null&&AnyChanged()){touchAt=.43f;Duration=touchAt+.79f;}
            if(reduced||!enter||destination==null||destination.concealed||Shot.id<0)return;
            var c=db.cards[Shot.id];
            var power=c.atk>=3000||c.level>=8?1f:c.level>=7||c.atk>=2500?.84f:
                c.level>=5||c.atk>=2100?.56f:.22f;
            if(c.extra||c.style=="ritual")power=Mathf.Max(power,c.style=="link"&&c.level<3?.55f:.78f);
            if(c.style=="link"&&c.level>=4)power=1f;
            if(!full)power*=.64f;
            force=power;
            // A small Pendulum portrait still gets a flat ripple, without a heavy board kick.
            if(power<.32f&&!dramatic){
                force=0;
                if(full&&previousView!=null&&(AnyChanged()||lifeOld[0]!=lifeTo[0]||lifeOld[1]!=lifeTo[1]))Duration=touchAt+.45f;
                return;
            }
            // The table is at rest after .56 s. Without a question the card stays a little longer on its own.
            Duration=touchAt+(AskComes&&!reviewHand?.56f:full&&power>=.76f?.79f:.60f);
        }
        float Impulse=>force<.32f?0:force*Shake;
        void BeginLanding()
        {
            ResetObjects();
            LookBase();
            contact=true;
            if(heldPiles!=0&&!dramatic)UpdateGraves();
            Reveal(destination,true);
            foreach(var slot in secondary)Reveal(slot,slot.occupied);
            if(dramatic)sound?.Cue("slam",staging.Voice); // The sound of an ordinary summon already holds its landing.
            // Only a crushing tribute or a top-weight plain arrival cracks
            // stone. Other channels carry their own mark at the card edge.
            if(force>=.99f&&(ImpactVoice==0||ImpactVoice==8))
                CrackAt(destination.at,force,hue,arrival:true);
            MakeWave(destination.at,Impulse,destination);
        }
        void MakeWave(Vector3 origin,float power,Station heart,Station except=null)
        {
            if(power<=0)return;
            if(power>=.70f&&!reduced)WakePerimeter(origin);
            foreach(var s in slots){
                if(!s.occupied||s==except||s==defender||s.zone==Zone.Grave&&Swallows(s.side))continue;
                var scale=s.zone==Zone.Deck||s.zone==Zone.Extra||s.zone==Zone.Grave?.53f:1;
                s.face.transform.SetLocalPositionAndRotation(s.at+Vector3.up*s.lift,Quaternion.Euler(0,s.yaw,0));
                poses.Add(new RestPose(s.face.transform,origin,power*scale,s==heart));
                if(s!=heart)NeighborCount++;
                for(int k=0;k<s.stack.Length;k++)if(s.stack[k].enabled)
                    poses.Add(new RestPose(s.stack[k].transform,origin,power*scale*(.64f+.06f*k),s==heart));
            }
        }
        void Landing(float age)
        {
            if(!contact)BeginLanding();
            Widen(age,force,Mathf.Min(.44f,bodyLength-touchAt));
            Shock(age,Impulse,Vector3.forward);
        }
        // Hold the initial compression briefly. At 30 fps this leaves at least
        // one strong frame, even if contact lands just after the last refresh.
        void Shock(float age,float amplitude,Vector3 push)
        {
            float t=Mathf.Max(0,age-.033f);
            float major=Mathf.Exp(-7.85f*t)*(1-Ease(.29f,.52f,t))*amplitude;
            float primary=Cos(t*41.1f)*major;
            float second=Sin(t*66.1f-.79f)*major;
            float echo=Throb(t,.069f,.124f,.36f)*.23f*amplitude;
            var cross=Vector3.Cross(Vector3.up,push);
            arena.localPosition=(.31f*primary-.07f*second)*push+.17f*second*cross
                -(.41f*primary+.21f*echo)*Vector3.up;
            arena.localRotation=Quaternion.Euler(1.13f*primary+.39f*second,.35f*second,
                -.95f*primary+.46f*second);
            bool braced=Striking&&Connected;
            float pull=braced?BraceLens(StrikeAge):0;
            float zoom=braced?(Stone?.036f:0):.0402f;
            cam.fieldOfView=Lens*(1+pull-zoom*major-.0161f*echo);
            PeakBoard=Mathf.Max(PeakBoard,arena.localPosition.magnitude);
            foreach(var pose in poses)PeakNeighbor=Mathf.Max(PeakNeighbor,pose.Move(age));
        }
        // A finishing hit leaves a low tremor under the moving cards. Shock
        // resets the pose every tick, so no offset accumulates on replay.
        void CarryBlow(float age,Vector3 push)
        {
            if(!strike.Last||age<=0||age>=3.55f||Shake<=0)return;
            float strength=Ease(.05f,.19f,age)*(1-Ease(2.52f,3.55f,age))*Shake;
            float a=Sin(31.7f*age+.54f*Sin(5*age)),b=Cos(48.4f*age);
            var offset=(.061f*a+.026f*b)*push+Vector3.up*(.052f*b-.017f*a);
            arena.localPosition+=strength*offset;
            arena.localRotation*=Quaternion.Euler(.19f*b*strength,0,.23f*a*strength);
        }
        void RestoreTable()
        {
            StopCracking();
            contact=false;
            cam.fieldOfView=Lens;
            foreach(var p in poses)p.Rest();
            poses.Clear();
            arena.SetLocalPositionAndRotation(Vector3.zero,Quaternion.identity);
        }
    }
}
