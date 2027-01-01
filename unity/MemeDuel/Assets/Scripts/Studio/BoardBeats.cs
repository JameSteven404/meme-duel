using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.StudioModel;

namespace MemeDuel
{
    // One command is still one authoritative Rust revision. These short visual beats use
    // only successive public projections. A skip, seek or reload discards all transient state.
    internal sealed partial class DuelStage
    {
        // Old: before the price. From: when the effect or the blow lands.
        readonly int[] lifeOld=new int[2],lifeFrom=new int[2],lifeTo=new int[2];
        readonly List<ChainLink> replies=new List<ChainLink>(6);
        readonly List<Removal> exits=new List<Removal>(10);
        Board goalView,previousView;
        float replyTime,replyLength,bodyLength,endingLength;
        StrikeTiming strike;
        int currentLink;
        string deferredSound;
        bool broke,drew,drawPhase,turnBanner,phaseBanner,sealVictory,deadly,beganOutro,wasReply;
        readonly int[] gaining=new int[2];
        // The cues of those cards, and how many more are drawn in the turn that waits for this scene to end.
        readonly List<Cue>[] gains={new List<Cue>(5),new List<Cue>(5)};
        readonly int[] later=new int[2];
        // Places in a hand whose card is still on its way back from the field.
        readonly HashSet<(int side,int index)> homing=new HashSet<(int,int)>();
        public bool Responding => Busy && replyTime<replyLength;
        public float BeatProgress=>Responding?replyTime/replyLength:Finale?OutroTime/endingLength:Mathf.Clamp01(Elapsed/Mathf.Max(.01f,touchAt));
        public int LinkNow=>Responding?currentLink+1:0;
        public int ReplyCount=>replies.Count;
        // The table from which the running scene starts.
        internal Board Before=>previousView;
        internal bool InPanel(int id)=>Responding&&replies.Exists(r=>r.id==id);
        public bool Resolving=>Responding && linkPhase==LinkPhase.Resolve;
        public bool Finale=>Busy&&!Responding&&beganOutro;
        public bool SealShown=>Finale&&sealVictory;
        // Show the selected frame once even if a slow update crosses the
        // whole contact window. The scene clock and the score keep running.
        bool sealContactFrame;
        public float OutroTime=>!Finale?0:sealVictory&&sealContactFrame?(float)SealSource.Hit:Elapsed-bodyLength;
        public float ActionTime=>!Busy||Responding||touchAt<=0?0:
            Direct&&strike.Full?strike.DirectPose(Elapsed,ArrivalAt):Mathf.Clamp01(Elapsed/touchAt);
        public bool Striking=>Busy&&!Responding&&!Finale&&Shot.kind=="attack";
        public bool PhaseStroke=>Busy&&!Responding&&!Finale&&(phaseBanner||turnBanner);
        public bool CoversPlayArea(Vector2 point)
        {
            if(!Busy||reduced)return false;
            if(Responding||FullOverlay||Spotlight||Striking||ClipOnScreen&&(ClipRect.Contains(point)||Leaping&&(FigureAt.Contains(point)||OnLeapBand(point))))return true;
            if(PhaseStroke&&R(240,ToUI(Vector3.zero).y-97,1120,194).Contains(point))return true;
            return Shot.id>=0&&replies.Count==0&&(Shot.kind=="spell"||Shot.kind=="trap"||Shot.kind=="cancel")&&
                R(509,196,582,552).Contains(point);
        }
        public bool FullOverlay=>Responding&&!ShowingTurn&&!Pointing||Finale;
        public int LifeChange(int side)=>!Busy||Responding?0:lifeTo[side]-lifeFrom[side];
        public bool HideDraw(int side,int index)
        {
            if(Gone(side))return true;
            if(!Busy||reduced||Finale)return false;
            int rank=goalView.sides[side].hand.Length-later[side]-index;
            if(rank<=0)return true;
            if(homing.Contains((side,index)))return Responding||!dramatic&&!Spotlight&&ActionTime<.93f;
            if(rank>gaining[side])return false;
            if(Responding)return true;
            if(Spotlight||dramatic)return false;
            return DrawProgress(side,gaining[side]-rank)<1;
        }
        // Cards that the count of a deck has already lost, but that nobody has seen leaving it yet.
        internal int Undrawn(int side)
        {
            int n=0;
            // A table that is held as it was still has them.
            if(Busy&&!reduced&&!Finale&&!dramatic&&!chainTableHeld)for(int i=0;i<gains[side].Count;i++)
                if(gains[side][i].zone==Zone.Deck&&(Responding||DrawProgress(side,i)<=0))n++;
            return n;
        }
        // Those outside the match count once they have arrived there.
        internal int Banished(int side,int now)
        {
            if(!Busy||reduced||Finale||dramatic||previousView==null)return now;
            now=goalView.sides[side].@out.Length;
            bool coming=Responding||exits.Exists(e=>e.to==Zone.Out&&e.owner==side&&ActionTime<GoneAt(LeaveAt(e)))||
                ActionTime<.87f&&spent.Exists(c=>!c.pile&&c.side==side);
            return coming?Math.Min(now,previousView.sides[side].@out.Length):now;
        }
        void ClearBeats()
        {
            EndContact();
            CloseSeal();
            ShowWear(goalView);
            ClearPaths();
            // The last table of a replay stays open to look at.
            if(reviewHand)ended=null;
            if(goalView!=null&&(closing&&beganOutro||chainTableHeld||attacker!=null||causes||exits.Count!=0||held.Count!=0||heldPiles!=0))State(goalView);
            previousView=goalView=null;
            attacker=defender=null;
            heldPiles=0;thinAt[0]=thinAt[1]=-1;
            exits.Clear();broke=drew=false;shattered=-1;ClearCause();
            replies.Clear();
            ClearChainPlayback();
            replyTime=replyLength=bodyLength=endingLength=0;
            strike=default;
            if(sound!=null)sound.ResultBreath=0;
            deferredSound=null;beganOutro=sealVictory=closing=worded=quaked=deadly=turnBanner=phaseBanner=false;
            for(int i=0;i<2;i++){gaining[i]=later[i]=0;gains[i].Clear();}
            homing.Clear();
        }
        // The final response can resolve in the same revision that announces it.
        // Include that public card. Never infer an unpublished response from an AI move.
        void PrepareBeats(Board before,Board next,bool full)
        {
            PrepareCounters();
            // A replay may start the very same Board instance a second time.
            // Keep the verdict through a skip, only reset it on a fresh take.
            announced=null;
            previousView=before;goalView=next;
            for(int side=0;side<2;side++){
                lifeTo[side]=next.sides[side].lp;
                lifeOld[side]=lifeFrom[side]=before==null?lifeTo[side]:before.sides[side].lp;
                later[side]=queued==null?0:Array.FindAll(queued.cues,c=>c.kind=="draw"&&c.side==side).Length;
            }
            if(reduced||before==null)return;
            ShowWear(before);
            drawPhase=false;
            foreach(var e in next.cues){
                if(e.kind=="draw"){gaining[e.side]++;gains[e.side].Add(e);drawPhase=true;}
                if(e.kind=="break"||e.kind=="exile"||e.kind=="return")QueueRemoval(e);
            }
            for(int i=0;i<2;i++){
                gaining[i]=Math.Min(gaining[i],Math.Min(5,next.sides[i].hand.Length-later[i]));
            }
            // Search effects can draw and immediately use the card. Never assign
            // a flight to a card that was already on the player's hand.
            int fresh=0;
            var oldHand=before.sides[0].hand;
            var newHand=next.sides[0].hand;
            for(int i=newHand.Length-1-later[0];i>=0&&fresh<gaining[0];i--){
                int known=0,seen=0;
                for(int j=0;j<oldHand.Length;j++)if(oldHand[j]==newHand[i])known++;
                for(int j=0;j<=i;j++)if(newHand[j]==newHand[i])seen++;
                if(seen<=known)break;
                fresh++;
            }
            gaining[0]=fresh;
            for(int i=0;i<2;i++)gains[i].RemoveRange(0,gains[i].Count-gaining[i]);
            foreach(var e in next.cues)if(e.kind=="return"&&e.n==1&&exits.Exists(x=>x.kind=="return"&&x.side==e.side&&x.id==e.id)){
                int[] was=before.sides[e.side].hand,now=next.sides[e.side].hand;
                // A back tells nothing, so the last ones that were not drawn stand for the returned cards.
                for(int i=now.Length-1-gaining[e.side]-later[e.side];i>=0;i--){
                    if(now[i]>=0&&(now[i]!=e.id||!Fewer(now,was,e.id)))continue;
                    if(homing.Add((e.side,i)))break;
                }
            }
            turnBanner=before.turn!=next.turn;
            // The disc names a phase too, so its band gives way to an effect.
            phaseBanner=!turnBanner&&before.phase!=next.phase&&!Lone&&!(next.resolution?.Length>0);
            BeginChainPresentation(before,next,full);
            sealVictory=full&&Sealed(next);
            deadly=full&&next.Over&&!sealVictory&&next.winner>=0&&next.sides[1-next.winner].lp==0;
            closing=full&&!before.Over&&Closes(next);
            endingLength=sealVictory?SealLength:closing?EndLength:0;
        }
        void ScheduleSound(string kind)
        {
            if(turnFirst&&kind=="turn")return;
            if(replyLength>0)deferredSound=kind;
            else sound?.Cue(kind);
        }
        float BannerSeconds(bool full)=>turnBanner?(full?1.34f:.49f):full?.78f:.28f;
        void TimeBeats(bool full)
        {
            if(!reduced){
                PlanCause();
                if(Shot.kind=="attack"){
                    if(full){
                        bool points=lifeFrom[0]!=lifeTo[0]||lifeFrom[1]!=lifeTo[1];
                        bool last=deadly&&closing&&(uint)goalView.winner<2&&lifeFrom[1-goalView.winner]>0;
                        strike=new StrikeTiming(Direct,last,exits.Exists(e=>e.kind=="break"),points);
                        Duration=strike.Duration;
                        if(last)endingLength=StrikeTiming.VerdictAt+WordLength;
                    }else Duration=Direct?.79f:.66f;
                }else if(Telling||Worded)Duration=causes||Worded||Tosses(tales[0]).Length>0?(full?1.6f+Reading:.62f):full?.95f:.4f;
                else if(Lone&&causes)Duration=full?2.4f+Reading:.7f;
                else if(causes)Duration=full?taleLength:taleLength*.45f;
                else if((turnBanner||phaseBanner)&&!dramatic)Duration=Mathf.Max(Duration,BannerSeconds(full));
                else if(replies.Count>0&&!wasReply&&Shot.kind is not ("summon" or "extra"))Duration=exits.Count>0||drawPhase||Shot.kind is "stopped" or "spared"?(full?.78f:.4f):.10f;
                else if(Shot.kind=="spell"||Shot.kind=="trap"||Shot.kind=="cancel")Duration=full?.92f:.43f;
                else if(exits.Count>0)Duration=Mathf.Max(Duration,full?.78f:.4f);
                else if(drawPhase&&!dramatic)Duration=Mathf.Max(Duration,full?.71f:.34f);
                // What the arrival of a monster changes has its own time after the landing.
                bool arrives=Shot.kind is "summon" or "extra";
                if((lifeOld[0]!=lifeTo[0]||lifeOld[1]!=lifeTo[1])&&full&&!arrives)
                    Duration=Mathf.Max(Duration,.86f);
                if(full&&!dramatic&&!arrives&&previousView!=null&&(Array.Exists(goalView.cues,e=>e.kind=="sent")||AnyChanged()))Duration=Mathf.Max(Duration,.8f);
                if(Shot.kind=="attack")StartStrike();
                if(exits.Count>0||dramatic)HoldGraves();
                // The same public update may take a card by battle, advance
                // the turn and end on an empty draw pile. Let that last card
                // reach its mouth before the losing board covers the pit.
                if(closing&&strike.SplitCard&&!strike.Last&&Fighting){
                    for(int side=0;side<2;side++){
                        if((heldPiles&(1<<side))==0||!Swallows(side))continue;
                        var pile=goalView.sides[side].grave;
                        int count=System.Math.Min(5,pile.Length-Kept(previousView.sides[side].grave,pile));
                        if(count>0)Duration=Mathf.Max(Duration,
                            strike.WindUp+StrikeTiming.Split+ShardLife+Lead+Fall*count+1/Jaw+.05f);
                    }
                }
            }
        }
        void FinishTiming()
        {
            // Only if the table has nothing of its own to tell after the panel.
            stays=replies.Count>0&&!wasReply&&queued==null&&Duration<=.12f&&lifeFrom[0]==lifeTo[0]&&lifeFrom[1]==lifeTo[1];
            bodyLength=Duration;Duration+=endingLength;
            if((wasReply||turnFirst||pointer!=null||exits.Count>0||held.Count>0||simpleFly&&destination!=null)&&replyLength>0){
                // Play() has planned landing positions from the final snapshot.
                // Hold the public board at the decision until the last verdict.
                chainTableHeld=true;
                State(previousView);
                if(pointer?.spot!=null)pointer.spot.face.enabled=pointer.spot.shadow.enabled=false;
            }
        }
        void ScheduleAfterReply()
        {
            if(replies.Count==0||deferredSound!="trap" && deferredSound!="chain")
                sound?.Cue(deferredSound);
            deferredSound=null;
        }
        // Winning on the initial draw has no preceding command, including in LAN.
        // Use the adjudicated finish reason, never the number of cards in a hand.
        public static bool Sealed(Board b)=>b!=null&&b.Over&&(uint)b.winner<2&&b.reason=="Đủ 5 mảnh Phong Ấn";
        public static string VictoryLabel(Board b)=>Sealed(b)?"Vũ Công Người Brazil   /   "+b.reason:b.reason;
        public void PlaySeal(Board b)
        {
            if(reduced||!Sealed(b))return;
            StartOutro(b,SealLength);sealVictory=true;
            EnterEnding();
        }
        void StartOutro(Board b,float length)
        {
            CancelScene();
            State(b);
            Shot=default;Damage=0;hit=dramatic=simpleFly=false;
            announced=null;
            previousView=null;goalView=b;
            for(int i=0;i<2;i++)lifeOld[i]=lifeFrom[i]=lifeTo[i]=b.sides[i].lp;
            bodyLength=Elapsed=touchAt=0;
            endingLength=Duration=length;
        }
        void EnterEnding()
        {
            if(beganOutro)return;
            beganOutro=true;
            int struck=deadly?defendingSeat:-1;
            EndContact(deadly);
            RestoreTable();
            ResetObjects();
            if(goalView!=null)State(goalView);
            if(sealVictory)OpenSeal();else BreakHalf(struck);
        }

        float DrawProgress(int seat,int i)
        {
            // The card that tells goes back to the hand itself.
            if(carried==(seat,i))return ActionTime<.9f?0:1;
            // The draw of a turn waits for no effect.
            if(!causes||gains[seat][i].by==0)return Ease(turnBanner?.25f+.046f*i:.14f+.063f*i,Mathf.Min(1,(Presents(seat)?.92f:.73f)+.056f*i),ActionTime);
            float from=HitAt(gains[seat][i].by),room=Mathf.Min(1,(.95f-from)/.42f);
            return Ease(from+(.02f+.03f*i)*room,from+(.30f+.03f*i)*room,ActionTime);
        }
        // The own card of a new turn grows under the band on its way, to be seen before it joins the hand.
        bool Presents(int seat)=>turnBanner&&seat==0;
        void DrawNewCards()
        {
            for(int seat=0;seat<2;seat++){
                int shown=gaining[seat];
                if(shown<1)continue;
                var hand=goalView.sides[seat].hand;
                for(int i=0;i<shown;i++){
                    float v=DrawProgress(seat,i);
                    if(v>=1||v<=0)continue;
                    var cue=gains[seat][i];
                    // A card from the graveyard or from outside the match is no secret.
                    bool known=cue.zone!=Zone.Deck&&cue.id>=0;
                    var deck=PilePose(cue.zone,seat);
                    int k=hand.Length-later[seat]-shown+i;
                    float arc=Sin(Mathf.PI*v);
                    var pos=HandLayout.Center(seat,hand.Length,k,reviewHand);
                    var point=Vector2.Lerp(deck.at,pos,v)+(Presents(seat)?new Vector2(-200,-170):new Vector2(seat==0?60:-60,seat==0?-62:32))*arc;
                    float angle=Mathf.Lerp(seat*180,HandLayout.Angle(seat,hand.Length,k),v);
                    var rect=FaceRect(point,Mathf.Lerp(deck.size.y,HandLayout.Height(seat),v)+(Presents(seat)?110:31)*arc);
                    bool open=known||seat==0&&v>=.5f;
                    if(seat==0&&!known)rect=Central(point,rect.width*Mathf.Max(.034f,Mathf.Abs(Cos(v*Mathf.PI))),rect.height);
                    FlatPrint(known?cue.id:open?hand[k]:-1,rect,angle+(seat==0?-13:14)*arc,1,Team(seat),.56f*arc);
                }
            }
        }
        void DrawBeat()
        {
            if(!Busy||Event.current.type!=EventType.Repaint||reduced)return;
            if(ShowingTurn){AnnouncePhase(LinkProgress);return;}
            if(Pointing){DrawTale(pointer,LinkProgress,.36f);return;}
            if(Responding){DrawResponse();return;}
            if(Finale){DrawEnding();return;}
            if(Spotlight)return;
            if(Striking){if(Direct)DirectGuide();else DrawStrike();WarnOfFinish();DrawShields();}
            if(drawPhase&&!dramatic)DrawNewCards();
            if(!dramatic && !Striking){
                if(Announcing)AnnouncePhase(ActionTime);
                if(Shot.kind=="spell"||Shot.kind=="trap"||Shot.kind=="cancel")ShowActivation();
                DrawCause();
                DrawShields();
            }
        }
        // The band crosses the whole centreline. The seal makes way for it.
        public bool Announcing=>Busy&&!reduced&&!Responding&&!Finale&&!Spotlight&&!Striking&&!dramatic&&!Lone&&(turnBanner||phaseBanner);
        static float BannerAt(float p)=>Ease(0,.17f,p)*(1-Ease(.72f,1,p));
        float Banner=>ShowingTurn?BannerAt(LinkProgress):Announcing?BannerAt(ActionTime):0;
        public float BandOpacity=>Mathf.Max(Banner,nameBand);
        void AnnouncePhase(float p)
        {
            var c=Team(goalView.active);
            bool turn=turnBanner||turnFirst;
            var title=turn?(goalView.active==0?"LƯỢT CỦA BẠN":"LƯỢT ĐỐI THỦ"):
                goalView.phase=="encore"?"CHÍNH 2":goalView.phase=="battle"?"GIAO TRANH":
                goalView.phase=="discard"?"DỌN TAY":goalView.phase=="draw"?"RÚT BÀI":
                goalView.phase=="standby"?"CHỜ":goalView.phase=="end"?"KẾT THÚC":"CHÍNH 1";
            float a=Banner;
            // A new turn crosses the whole screen. A phase takes the middle of it, with one line to read.
            var band=turn?R(0,340,1600,104):R(480,356,640,72);
            Box(band,C(0x101629,.95f*a));
            Box(R(band.x,band.y,band.width,5),Alpha(c,a));Box(R(band.x,band.yMax-5,band.width,5),Alpha(c,a));
            float x=800-(1-a)*60*(p<.4f?1:-1);
            if(!turn){Mid(R(x-300,band.y,600,band.height),title,36,Alpha(Color.white,a),Face.Bold,22);return;}
            Mid(R(x-400,350,800,28),"LƯỢT "+goalView.turn,19,Alpha(c,a),Face.Bold);
            Mid(R(x-560,378,1120,62),title,46,Alpha(Color.white,a),Face.Bold,26);
        }
        void ShowActivation()
        {
            if(Shot.id<0||replies.Count>0&&!Lone)return;
            float p=ActionTime;
            bool cat=activated==null&&activeTo.HasValue&&Swallows(Shot.side);
            var rests=causes?tales[0].at:null;
            // With something to show for it, the card lies down in its slot first and only leaves after its work.
            float rise=Travel(p/(causes?.12f:.27f)),lie=rests!=null?Travel(Mathf.InverseLerp(.34f,.42f,p)):0,
                leave=Travel(Mathf.InverseLerp(causes?.68f:.62f,cat?.87f:.94f,p));
            float a=Ease(0,causes?.10f:.16f,p)*(1-(causes?Ease(.34f,.42f,p):Ease(.72f,.94f,p)));
            float rest=1-Mathf.InverseLerp(.94f,1,p);
            if(p>=.93f&&activated!=null)rest=Uncover(activated,rest);
            string kind=Shot.kind=="trap"?"BẬT BẪY":Shot.kind=="cancel"?"BỊ CHẶN":"KÍCH HOẠT PHÉP";
            var c=Shot.kind=="spell"?Mint:Rose;
            Box(R(0,0,1600,900),C(0x040721,.53f*a));
            var shown=new Pose(new Vector2(800,401),FaceRect(default,386).size,0,false);
            // Without a public place it left from, it grows out of the centre instead.
            var from=activeFrom??new Pose(new Vector2(800,401),shown.size*.82f,0,false);
            var to=activeTo??new Pose(new Vector2(800,401),shown.size*.82f,0,false);
            // The card passes over its name on the way in and out.
            Box(R(528,616,544,56),C(0x101629,.97f*a),4);
            Mid(R(544,616,512,56),kind+"    /    "+db.Name(Shot.id),20,Alpha(c,a),Face.Bold,13);
            float alpha=(activeFrom.HasValue?1:rise)*(cat?p<.5f||(heldPiles&(1<<Shot.side))!=0?1:0:activeTo.HasValue?rest:1-leave);
            if(lie>0){
                var slot=OnTable(rests,false,false);
                if(leave<=0)DrawPose(Shot.id,shown,slot,lie,1,1,c,.9f,p);
                else DrawPose(Shot.id,slot,to,leave,1,alpha,c,.9f*(1-leave),p,0);
            }
            else if(leave<=0)DrawPose(Shot.id,from,shown,rise,1,alpha,c,.9f*a,p);
            // The way to the graveyard bends under the phase disc.
            else DrawPose(Shot.id,shown,to,leave,1,alpha,c,.9f*a,p,to.at.x>1100&&to.at.y>401?-150*Mathf.Sin(leave*Mathf.PI):0);
        }
    }
}
