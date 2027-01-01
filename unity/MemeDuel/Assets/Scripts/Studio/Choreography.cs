using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.StudioModel;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelStage
    {
        SummonTiming staging;
        internal float ArtClock=>dramatic?staging.ArtTime(Elapsed):Elapsed;
        internal float LandingIn=>touchAt-Elapsed;
        internal int ImpactVoice=>dramatic?staging.Voice:0;
        Transform rig;
        readonly List<Station> secondary=new List<Station>();
        readonly List<Cue> entries=new List<Cue>();
        public int ShownId {get;private set;}=-1;
        public string SummonedCode=>Shot.id>=0?db.cards[Shot.id].original.code:null;
        public bool ShowsCard(int id)=>ShownId>=0 && ShownId==id;
        public IReadOnlyList<int> Materials=>gifts;
        internal int MaterialVersion {get;private set;}
        public int ArrivalCount=>entries.Count;
        public bool PublicArrival=>entries.Count>0;
        public int LiveAttack { get; private set; }
        public int LiveGuard { get; private set; }
        Renderer land,flash;
        readonly Renderer[] sparks=new Renderer[32];
        readonly LineRenderer[] trails=new LineRenderer[2];
        readonly Vector3[] strip=new Vector3[67];
        readonly List<int> gifts=new List<int>();
        public DuelAudio sound;
        public float Elapsed {get;private set;}
        public float Duration {get;private set;}
        public bool Busy => Duration>0 && Elapsed<Duration;
        internal float LandsIn=>(dramatic?staging.Open:touchAt)-Elapsed;
        public bool PlannedSpotlight=>Busy&&dramatic;
        // While a card still points at the place, the table keeps its numbers.
        public bool Spotlight => PlannedSpotlight&&!contact&&!FullOverlay&&!Pointing;
        public int Channel {get;private set;}
        public Cue Shot {get;private set;}
        public int Damage {get;private set;}
        public int Hurt {get;private set;}
        public float Fraction=>Duration>0?Mathf.Clamp01(Elapsed/Duration):1;
        // The companion starts its jump this long before the card lands, and is at the top of it when it does.
        const float CheerLead=.32f;
        bool dramatic,hit,shown,simpleFly,reviewHand,cheers;
        // The cards that open with a boom, once each in a match.
        readonly System.Collections.Generic.HashSet<int> metBosses=new System.Collections.Generic.HashSet<int>();
        // A moving card shows itself on the whole screen once in a match. After that it only moves on its card.
        readonly System.Collections.Generic.HashSet<int> metClips=new System.Collections.Generic.HashSet<int>();
        bool Boss(int id)=>id>=0&&(db.cards[id].atk>=3000||db.cards[id].level>=8);
        Station destination;
        Vector3 src,dst;
        Color hue;
        readonly List<Pose> giftsAt=new List<Pose>();
        static float Ease(float a,float b,float t)=>Mathf.SmoothStep(0,1,Mathf.InverseLerp(a,b,t));
        static float EaseOut(float f) => 1-Mathf.Pow(1-Mathf.Clamp01(f),3);
        static float Sin(float x) => Mathf.Sin(x);
        static float Cos(float x) => Mathf.Cos(x);
        static Vector3 Orbit(float r,float a,float y=0)=>new Vector3(r*Cos(a),y,r*Sin(a));

        void BuildRig()
        {
            rig=Node("Broadcast",arena).transform;
            land=Aura(rig,Vector3.zero,7,7,Mint,2);
            flash=Aura(rig,Vector3.zero,5,5,Mint,3);
            for(int i=0;i<sparks.Length;i++)
                sparks[i]=Aura(rig,Vector3.zero,1,1,Ivory,i%4==0?5:0);
            var beamPaint=new Material(Resources.Load<Shader>("Studio/BeamPath"));
            for(int j=0;j<trails.Length;j++){
                var r=trails[j]=Node("Beam",rig).AddComponent<LineRenderer>();
                r.sharedMaterial=beamPaint;
                r.useWorldSpace=false;r.numCornerVertices=2;r.numCapVertices=2;
                r.textureMode=LineTextureMode.Stretch;r.positionCount=strip.Length;
                r.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;
                r.receiveShadows=false;
            }
            ResetObjects();
        }
        void ResetObjects()
        {
            foreach(var t in trails)t.enabled=false;
            foreach(var q in sparks)q.enabled=false;
            ShownId=-1;ClearFlightState();
            land.enabled=flash.enabled=false;
            SweepShards();
        }
        // What the next turn has already brought, when an effect or a blow is still to be seen in the old one.
        // It plays right after. Skipping leaves its table.
        Board queued;
        bool queuedFull;
        // The table of the running scene. The match itself can already be a turn further.
        internal Board Current(Board match)=>queued!=null?goalView:match;
        static int Rank(in Cue e)=>e.kind=="extra"?19:e.kind=="summon"?16:e.kind=="attack"?13:e.kind=="trap"?11:
            e.kind=="cancel"?10:e.kind=="spell"||e.kind=="effect"&&e.way=="alone"?9:e.kind=="setunit"||e.kind=="set"?8:
            e.kind=="flip"||e.kind=="turncard"?7:e.kind=="turn"?5:e.kind=="draw"?3:
            e.kind=="changed"?0:1;
        // The table at the end of the old turn. Null: the packet is one scene.
        // shortcut: only draws and changed monsters of the new turn are taken back. Add its other moves once a card acts by itself as a turn begins.
        Board TurnEnd(Board was,Board now)
        {
            if(reduced||was==null||now.Over||was.turn==now.turn)return null;
            int began=Array.FindIndex(now.cues,e=>e.kind=="turn");
            if(began<=0)return null;
            var early=new Cue[began];Array.Copy(now.cues,early,began);
            bool film=now.resolution?.Length>0&&Array.FindIndex(now.cues,e=>e.by==now.resolution[0].link.n)<began;
            if(!film&&!Array.Exists(early,e=>Rank(e)>5||e.kind is "break" or "exile" or "return" or "damage" or "heal"))return null;
            queued=now.Copy();
            queued.cues=new Cue[now.cues.Length-began];Array.Copy(now.cues,began,queued.cues,0,queued.cues.Length);
            if(film)queued.resolution=Array.Empty<ResolvedLink>();
            var end=now.Copy();
            end.turn=was.turn;end.active=was.active;end.phase=was.phase;end.cues=early;end.chain=Array.Empty<ChainLink>();
            if(!film)end.resolution=Array.Empty<ResolvedLink>();
            // A change that no link made belongs to the card that broke in the fight, or else to the new turn.
            bool wide=Array.Exists(early,e=>e.kind=="attack")&&Array.Exists(early,e=>e.kind=="break");
            end.sides=Array.ConvertAll(now.sides,s=>s.Copy());
            for(int side=0;side<2;side++){
                var p=end.sides[side];int row=side;
                p.deck+=Array.FindAll(queued.cues,e=>e.kind=="draw"&&e.zone==Zone.Deck&&e.side==row).Length;
                p.units=(Fighter[])p.units.Clone();
                for(int n=0;n<p.units.Length;n++){
                    var old=was.sides[side].units[n];int at=n;
                    ref var u=ref p.units[n];
                    if(u.id<0||u.id!=old.id)continue;
                    u.used=old.used;
                    if(wide||Array.Exists(early,e=>e.kind=="changed"&&e.side==row&&e.slot==at))continue;
                    u.atk=old.atk;u.def=old.def;u.muted=old.muted;
                }
            }
            return end;
        }
        // The table between a chain and the blow that waited for it. Null: the packet is one scene.
        // shortcut: only a plain fight is taken back. Add its other moves once more of them share a packet with a chain.
        Board ChainEnd(Board was,Board now)
        {
            if(reduced||was==null||now.Over||!(now.resolution?.Length>0))return null;
            int cut=Array.FindIndex(now.cues,e=>e.kind=="attack");
            if(cut<0)return null;
            var blow=now.cues[cut];
            // A covered defender is turned up on the way to the blow.
            while(cut>0&&now.cues[cut-1].by==0&&now.cues[cut-1].kind=="flip")cut--;
            var early=new Cue[cut];Array.Copy(now.cues,early,cut);
            var late=new Cue[now.cues.Length-cut];Array.Copy(now.cues,cut,late,0,late.Length);
            if(!Array.TrueForAll(late,e=>e.kind=="attack"||e.by==0&&(e.kind is "flip" or "spared" or "changed"||e.kind=="damage"&&e.way=="by_battle"||
                e.kind is "break" or "exile"&&e.zone==Zone.None&&e.to is Zone.Grave or Zone.Out or Zone.None)))return null;
            var mid=now.Copy();
            mid.cues=early;mid.chain=Array.Empty<ChainLink>();
            mid.sides=Array.ConvertAll(now.sides,s=>s.Copy());
            // What one card gave the others ends when it breaks.
            bool wide=Array.Exists(late,e=>e.kind is "break" or "exile")&&!Array.Exists(early,e=>e.kind is "break" or "exile" or "return");
            for(int side=0;side<2;side++){
                var p=mid.sides[side];int row=side;
                p.lp=was.sides[side].lp;
                foreach(var e in early)if(e.side==side&&e.kind is "damage" or "heal")p.lp=Math.Max(0,p.lp+(e.kind=="heal"?e.n:-e.n));
                p.units=(Fighter[])p.units.Clone();
                for(int n=0;n<p.units.Length;n++){
                    var old=was.sides[side].units[n];int at=n;
                    ref var u=ref p.units[n];
                    if(u.id<0||u.id!=old.id)continue;
                    u.used=old.used;
                    if(!wide||Array.Exists(early,e=>e.kind=="changed"&&e.side==row&&e.slot==at))continue;
                    u.atk=old.atk;u.def=old.def;u.muted=old.muted;
                }
            }
            foreach(var e in late){
                if(e.kind is not ("flip" or "break" or "exile"))continue;
                var old=was.sides[e.side].units[e.slot];
                if(old.id==-2||!old.hidden&&old.id!=e.id||Array.Exists(early,c=>c.kind is "flip" or "turncard"&&c.side==e.side&&c.slot==e.slot))return null;
                mid.sides[e.side].units[e.slot]=old;
                if(e.kind=="flip")continue;
                var home=mid.sides[e.dest];
                foreach(int under in old.overlay)home.grave=Without(home.grave,under);
                if(e.to==Zone.Grave)home.grave=Without(home.grave,e.id);
                if(e.to==Zone.Out)home.@out=Without(home.@out,e.id);
            }
            return mid.sides[blow.side].units[blow.slot].id==-2||blow.target>=0&&mid.sides[blow.dest].units[blow.target].id==-2?null:mid;
        }
        // The pile before this card came to it.
        internal static int[] Without(int[] pile,int id)
        {
            int at=Array.LastIndexOf(pile,id);
            if(at<0)return pile;
            var left=new List<int>(pile);left.RemoveAt(at);
            return left.ToArray();
        }
        void NextTurn()
        {
            var end=goalView;var turn=queued;
            // Its own copy: the cards of the new turn are not in the hand yet.
            for(int side=0;side<2;side++){
                var hand=end.sides[side].hand;
                if(later[side]>0)Array.Resize(ref hand,Math.Max(0,hand.Length-later[side]));
                end.sides[side].hand=hand;
            }
            queued=null;
            Play(end,turn,queuedFull,reviewHand);
        }
        // A spell or a trap that already lay open tells its effect where it lies, like a monster.
        static bool Open(Board b,in Cue e)
        {
            if(b==null)return false;
            var p=b.sides[e.side];
            return e.slot>=0?p.supports[e.slot].id==e.id&&!p.supports[e.slot].hidden:e.zone==Zone.Ground&&p.ground==e.id&&!p.groundHidden;
        }
        public void CancelScene()
        {
            var last=queued;queued=null;
            if(Busy)sound?.DropAction();
            if(Spotlight)sound?.Cue("skip");
            if(destination!=null)Reveal(destination,destination.occupied);
            foreach(var slot in secondary)Reveal(slot,slot.occupied);
            secondary.Clear();
            entries.Clear();
            RestoreTable();
            // Over before the table is drawn again: a broken half must fall to where a finished ending leaves it.
            Duration=0;
            ClearBeats();
            Elapsed=force=PeakBoard=PeakNeighbor=0;
            NeighborCount=0;
            gifts.Clear();giftsAt.Clear();
            ResetObjects();
            destination=null;playsClip=clipOpen=leaps=cheers=false;
            LookBase();
            if(last!=null)State(last);
        }
        // A card that has not arrived has nothing under it yet either. One that only turns keeps what it stands on.
        void Reveal(Station s,bool on)
        {
            s.face.enabled=s.shadow.enabled=on;
            if(s.zone==Zone.Unit&&(on||Shot.kind!="turncard"))for(int n=0;n<s.stack.Length;n++)s.stack[n].enabled=on&&!s.concealed&&n<s.count;
        }
        // The camera has drawn this frame already. A print fades only from the next frame on, or for one frame neither is there.
        float Uncover(Station s,float fade)
        {
            if(!s.face.enabled){Reveal(s,true);s.uncovered=Time.frameCount;}
            return s.uncovered==Time.frameCount?1:fade;
        }
        internal bool EarlyStack=>destination!=null&&Shot.kind!="turncard"&&destination.zone==Zone.Unit&&!destination.face.enabled&&Array.Exists(destination.stack,r=>r.enabled);
        // A successful arrival carries the public cost from Rust. A rewind or a
        // reconnect in the middle of a chain needs no private move history.
        void Collect(Board from,Cue cue)
        {
            if(cue.paid==null)return;
            foreach(var cost in cue.paid){
                if(cost.id<0)continue;
                gifts.Add(cost.id);
                if(cost.slot>=0){
                    var station=Find(Zone.Unit,cue.side,cost.slot);
                    var old=from!=null?from.sides[cue.side].units[cost.slot]:default;
                    giftsAt.Add(station!=null?OnTable(station,old.guard,old.hidden):new Pose(origin,FaceRect(default,151).size,0,false));
                    continue;
                }
                var at=HandLayout.Center(cue.side,1,0,reviewHand);
                giftsAt.Add(new Pose(at,FaceRect(default,151).size,0,false));
            }
        }
        public void Play(Board previous,Board goal,bool full,bool review=false)
        {
            // Asked by its own clock: whoever calls has already said whether yet another answer comes after this one.
            bool up=Responding&&stayed>0&&stayed<LongestStay;float column=chainMid;
            CancelScene();
            if(up){steady=true;chainMid=column;}
            reviewHand=review;
            var whole=goal;queuedFull=full;
            if(TurnEnd(previous,goal) is Board end)goal=end;
            if(ChainEnd(previous,goal) is Board mid){
                // The blow and what comes after it play from this table on.
                goal=mid;queued=whole.Copy();queued.resolution=Array.Empty<ResolvedLink>();
                queued.cues=new Cue[whole.cues.Length-mid.cues.Length];Array.Copy(whole.cues,mid.cues.Length,queued.cues,0,queued.cues.Length);
            }
            State(goal);
            feeding=previous!=null;
            Shot=default;Damage=0;hit=shown=false;dramatic=false;simpleFly=false;
            Hurt=0;int priority=0;
            bool delayActors=!reduced&&previous!=null&&goal.resolution?.Length>0;
            foreach(var cue in goal.cues){
                var e=cue;
                if(e.way=="alone"&&e.kind is "spell" or "trap"&&Open(previous,e))e.kind="effect";
                if((e.kind=="extra"||e.kind=="summon"||e.kind=="flip") && e.id>=0 && e.slot>=0)
                    entries.Add(e);
                if(e.kind=="damage"||e.kind=="heal"){
                    Damage=e.kind=="heal"?e.n:-e.n;Hurt=e.side;
                }
                if(!delayActors&&(e.kind=="trap"||e.kind=="cancel"))pets[e.side].React("trap");
                int rank=Rank(e);
                if(rank>priority){Shot=e;priority=rank;}
            }
            PrepareBeats(previous,goal,full);
            if(priority==0){
                // A phase change can be the entire public change, with no card cue.
                PlanCause();
                Duration=touchAt=causes?full?taleLength:taleLength*.45f:
                    !reduced&&(phaseBanner||turnBanner)?BannerSeconds(full):full&&!reduced&&previous!=null&&AnyChanged()?.7f:.12f;
                HoldSlots();FinishTiming();Swallow(0);return;
            }
            var c=Shot;
            bool enter=(c.kind=="extra"||c.kind=="summon") && c.id>=0;
            var style=c.id>=0?db.cards[c.id].style:"";
            Channel=c.entry=="ritual"?3:
                c.entry=="merge"?0:c.entry!="fuse"?-1:
                style=="fusion"?0:style=="synchro"?1:style=="xyz"?2:style=="link"?4:-1;
            if(c.id>=0){LiveAttack=db.cards[c.id].atk;LiveGuard=db.cards[c.id].def;}
            if(enter&&Channel<0&&db.cards[c.id].level>=7)Channel=6;
            dramatic=full && !reduced && enter && Channel>=0;
            bool unit=enter||c.kind=="flip"||c.kind=="turncard"||c.kind=="setunit";
            if(unit||c.kind=="set")destination=unit||c.slot>=0?Find(unit?Zone.Unit:Zone.Back,c.side,c.slot):Find(Zone.Ground,c.side);
            dst=destination==null?Vector3.zero:destination.at+Vector3.up*destination.lift;
            if(enter){
                cheers=true;
                if(destination!=null && destination.id==c.id && !destination.concealed){
                    var unitState=goal.sides[c.side].units[c.slot];
                    LiveAttack=unitState.atk;LiveGuard=unitState.def;
                }else{
                    // A later effect has already moved this monster. Never cover a replacement.
                    destination=null;
                    dramatic=false;
                }
            }
            // Tributes leave before the covered card comes.
            Duration=reduced?.14f:full&&c.kind=="setunit"&&c.paid.Length>0?.73f:.43f;
            hue=enter?new Style(db.cards[c.id]).glow:Team(c.side);
            if(!reduced && enter && destination!=null){
                // Effects may resolve more than one summon at once. Animate each surviving card
                // into its own public slot and restore them all on skip, replay seek or exit.
                foreach(var next in entries){
                    var place=Find(Zone.Unit,next.side,next.slot);
                    if(place==null || place==destination || place.concealed || place.id!=next.id ||
                       secondary.Contains(place) || secondary.Count>=6)continue;
                    secondary.Add(place);
                    Reveal(place,false);
                }
                if(full) Duration=(letGo!=null&&letGo==destination&&secondary.Count==0?.36f:.56f)+.07f*secondary.Count;
                // Ordinary summons keep the table in view. Only the first public arrival
                // plays its clip as a scene, never an incidental partner.
                playsClip=full&&prints.Plays(c.id)&&(!metClips.Contains(c.id)||dramatic);
                leaps=playsClip&&prints.Leaps(c.id);
                if(playsClip&&!dramatic)Duration=(leaps?Leap:CutIn)+.07f*secondary.Count;
                else if(full&&(c.paid!=null&&Array.Exists(c.paid,o=>o.id>=0&&o.slot>=0)||Array.Exists(goal.cues,e=>e.kind=="sent"&&e.by==0)))Duration+=.3f;
            }
            if(dramatic){
                MaterialVersion++;
                hue=StylesColor[Channel];
                Collect(previous,c);
                staging=SummonTiming.For(Channel,c.way=="special",playsClip,gifts.Count);
                Duration=staging.Contact;
                if(destination!=null)Reveal(destination,false);
            }else{
                if(destination!=null && destination.occupied && !reduced){
                    simpleFly=true;
                    Reveal(destination,false);
                    // A flat print travels through the 2D overlay to the projected zone.
                }
                if(c.kind=="attack"){
                    if(!delayActors)pets[c.side].React("attack");
                    Duration=reduced?.22f:.70f;
                }
                switch(c.kind){
                    case "trap":case "cancel": ScheduleSound("trap");break;
                    case "summon":case "extra":case "set":case "setunit":break; // Timed to the landing in Motion.
                    case "turn":ScheduleSound("turn");break;
                    case "attack":break; // A travelling card swishes. A reduced strike goes straight to contact.
                    case "spell":ScheduleSound("chain");break;
                    case "flip" when c.way=="flip":ScheduleSound(DuelAudio.Arrival(c.way,false));break;
                    case "flip":case "turncard":ScheduleSound("flip");break;
                    case "draw":ScheduleSound("draw");break;
                    // The coin of an effect is heard when it lands on the card.
                    case "roll":if(reduced||!wasReply)ScheduleSound("coinland");break;
                    // The chain, the counter and the breaking card sound by themselves.
                    case "effect" when c.way=="alone":ScheduleSound("chain");break;
                    case "effect":case "damage":case "heal":case "break":case "spared":break;
                    default:ScheduleSound("move");break;
                }
            }
            if(reduced&&previous!=null){
                bool Told(string kind)=>Array.Exists(goal.cues,e=>e.kind==kind);
                // With motion off, the compact attack fires its own break at contact.
                if(c.kind!="attack"&&Told("break"))sound?.Cue("shatter");
                // A card that changes place has no flight to wait for. Some scenes already opened with this sound.
                if(c.kind is not ("draw" or "exile" or "return" or "sent" or "shown")&&(Told("draw")||Told("exile")||Told("return")))
                    sound?.Cue(Told("draw")?"draw":"move");
            }
            TimeBeats(full);
            // A chain that answers at once leaves no room for the cut-in.
            leaps&=dramatic||!causes&&Duration>=Leap;
            playsClip&=dramatic||!causes&&Duration>=CutIn;
            // Only a clip that has really been shown counts as seen.
            if(playsClip)metClips.Add(c.id);
            PlanLanding(enter,full);
            PlanPaths();
            HoldSlots();
            FinishTiming();
            Motion(0);
            // This step can still be drawn in this frame: its cards must already be on their way.
            Swallow(0);
        }
        void Stripe(int n,Color a,Color b,float start,float end)
        {
            var r=trails[n];r.enabled=true;
            r.startColor=a;r.endColor=b;r.startWidth=start;r.endWidth=end;
            r.SetPositions(strip);
        }
        static void Size(Transform t,float w,float d)=>t.localScale=new Vector3(w,1,d);
        static void Panel(Renderer r,Vector3 p,Quaternion q,float w,float d)
        {
            r.enabled=true;
            var t=r.transform;t.localPosition=p;t.localRotation=q;Size(t,w,d);
        }
        void Motion(float dt)
        {
            if(!Busy)return;
            WarmClip();
            if(PlayReply(ref dt))return;
            // Keep one full contact frame, even when a hitch or 2× replay
            // advances past the entire impulse. No time change to the rules.
            float before=Elapsed;
            Elapsed+=dt;
            if(!reduced&&before<touchAt){
                bool strikes=Shot.kind=="attack";
                float moment=strikes?StrikePoint:touchAt;
                if((strikes||force>=.46f)&&before<moment&&Elapsed>moment+.026f)
                    Elapsed=moment+.012f;
            }
            if(cheers&&Elapsed>=touchAt-CheerLead){cheers=false;pets[Shot.side].React(Shot.kind);}
            if(sealVictory){
                float contact=bodyLength+(float)SealSource.Hit;
                sealContactFrame=before<contact&&Elapsed>=contact-.00005f;
                if(sealContactFrame)Elapsed=Mathf.Max(Elapsed,contact);
            }
            // Asked before the end of the scene: a late frame can cross both the landing and the end.
            if(!hit&&Shot.kind is "set" or "setunit"&&(reduced||Elapsed>=touchAt*Touchdown-DuelAudio.SetLead)){hit=true;
                sound?.Cue("flip",from:reduced?DuelAudio.SetLead:0);
            }
            if(Elapsed>=Duration){
                // A fast review or one late frame can cross both impact and end.
                if(reduced&&!lifeHit&&Shot.kind=="attack")Counters();
                if(Connected&&lifeTo[Shot.dest]<=0)EndContact(true);
                Duration=0;
                if(queued!=null)NextTurn();else CancelScene();
                return;
            }
            if(endingLength>0&&Elapsed>=bodyLength){EnterEnding();if(sealVictory)SealBeat();else EndingBeat();return;}
            Counters();
            // Another cue may lead the scene, the turn itself above all. The card that leaves the deck still sounds.
            if(!drew&&!dramatic&&Shot.kind!="draw"&&(gaining[0]>0&&DrawProgress(0,0)>0||gaining[1]>0&&DrawProgress(1,0)>0)){drew=true;sound?.Cue("draw");}
            if(force>0 && Elapsed>=touchAt){Landing(Elapsed-touchAt);return;}
            if(dramatic){
                if(heldPiles!=0&&ArtClock>=.45f)UpdateGraves();
                if(!hit&&Elapsed>=staging.Open-DuelAudio.BossLead){hit=true;sound?.Cue(DuelAudio.Arrival(Shot.way,true));}
                if(!shown&&Elapsed>=staging.Accent){shown=true;if(Boss(Shot.id)&&metBosses.Add(Shot.id))sound?.Cue("boom");}
            }else{
                if(!hit&&Shot.kind is "summon" or "extra"&&Elapsed>=touchAt-DuelAudio.SummonLead){hit=true;
                    // With less motion the card is there at once, so its sound starts at the blow.
                    sound?.Cue(DuelAudio.Arrival(Shot.way,false),from:reduced?DuelAudio.SummonLead:0);
                }
                Normal(ActionTime);
            }
        }
        void Normal(float p)
        {
            MoveFighters(p);
        }
        void Spark(Vector3 focus,float p,Color tint,int count)
        {
            var billboard=cam.transform.rotation*Quaternion.Euler(-90,0,0);
            for(int i=0;i<count;i++){
                float t=Mathf.Clamp01((p-(i%6)*.021f)*1.18f);
                float a=i*2.399963f, energy=.75f+Mathf.Repeat(i*11.449f,1.9f);
                float r=energy*(1-(1-t)*(1-t));
                float y=t*energy*(2.3f-1.78f*t);
                float size=Sin(t*Mathf.PI)*(.046f+.015f*(i%5));
                var q=sparks[i];
                var pos=focus+Orbit(r,a,y*.62f);
                var angle=billboard*Quaternion.Euler(0,143.27f*i+p*(384+i),0);
                Panel(q,pos,angle,size*(i%2==0?.56f:1),size*(i%3==0?1:1.67f));
                Tint(q,Alpha(i%4==0?Sun:i%4==1?Ivory:i%4==2?tint:Rose,1-Ease(.7f,1,t)));
            }
        }
    }
}
