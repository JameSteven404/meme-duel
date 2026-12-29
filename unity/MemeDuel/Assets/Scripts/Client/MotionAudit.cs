using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using UnityEngine;

namespace MemeDuel
{
    // Follows every card face on screen frame by frame, in the hand, in flight and on the table,
    // so a jump in size or place shows up as a number and not only as a feeling.
    internal sealed partial class DuelClient
    {
        readonly StringBuilder motionLog=new StringBuilder("take,frame,source,id,x,y,w,h,angle,alpha\n");
        string motionTake;
        int motionFrame;
        void LogPrint(string source,int id,Vector2 at,float w,float h,float angle,float alpha)
        {
            if(motionTake==null)return;
            motionLog.Append(string.Join(",",motionTake,motionFrame,source,id<0?"back":db.cards[id].original.code)).Append(',');
            if(source=="flight"&&id>=0){
                if(alpha<.999f&&flown.TryGetValue(id,out var last)&&last==(motionFrame-1,true))paling[id]=motionFrame;
                flown[id]=(motionFrame,alpha>=.999f);
            }
            if(source=="flight"&&id>=0&&leaving!=null&&!leaving.ContainsKey(id))leaving[id]=angle;
            if(source=="flight"&&motionTake=="own-draw"){drawnTall=Mathf.Max(drawnTall,h);drawnTop=Mathf.Min(drawnTop,at.y-h*.5f);}
            foreach(float v in new[]{at.x,at.y,w,h,angle,alpha})motionLog.Append(v.ToString("0.###",CultureInfo.InvariantCulture)).Append(',');
            motionLog.Length--;motionLog.Append('\n');
            Follow(source,id,at,h,alpha);
        }
        // The same card in two frames in a row must be nearly where it was, and nearly as large.
        readonly Dictionary<(string,int),(int frame,Vector2 at,float h)> lastFace=new Dictionary<(string,int),(int,Vector2,float)>();
        int motionBreaks;
        // A print in flight, the frame in which it starts to fade, and the last frame of the same card on the table.
        readonly Dictionary<int,(int frame,bool whole)> flown=new Dictionary<int,(int,bool)>();
        readonly Dictionary<int,int> paling=new Dictionary<int,int>(),lain=new Dictionary<int,int>();
        void Follow(string source,int id,Vector2 at,float h,float alpha)
        {
            bool hand=source=="hand";
            // The reader and the chain list beside the table show prints of their own. A large summon keeps its cuts.
            if(id<0||alpha<.35f||hand&&(at.y<600||at.x>1400)||!hand&&(source!="flight"||motionTake.Contains("-big-")))return;
            var key=(motionTake+source,id);
            bool known=lastFace.TryGetValue(key,out var was);
            if(known&&was.frame==motionFrame){lastFace[key]=(int.MaxValue,at,h);return;}
            if(known&&was.frame==motionFrame-1&&((at-was.at).magnitude>(hand?70:190)||Mathf.Max(h/was.h,was.h/h)>1.35f)){
                motionBreaks++;
                Debug.LogWarning("Motion break "+motionTake+" "+motionFrame+" "+source+" "+db.cards[id].original.code+" "+was+" > "+at+" "+h);
            }
            if(!known||was.frame!=int.MaxValue)lastFace[key]=(motionFrame,at,h);
        }
        void LogFace(int id,Rect r,float alpha)
        {
            if(motionTake==null)return;
            // Undo the letterbox, then read the turn of the print from the matrix.
            var m=GUI.matrix;var at=m.MultiplyPoint3x4(r.center)/G.Scale;
            LogPrint(stage.Drawing?"flight":"hand",id,at,r.width,r.height,Mathf.Atan2(m.m10,m.m00)*Mathf.Rad2Deg,alpha);
        }
        IEnumerator MotionFrame(bool picture)
        {
            yield return Drawn;
            foreach(var s in stage.slots){
                if(!s.face.enabled||s.zone==Zone.Deck||s.zone==Zone.Extra||s.zone==Zone.Grave)continue;
                // The camera draws the table before the prints, so a card uncovered under a fading print is missing for a frame.
                if(s.id>=0&&!s.concealed){
                    if(paling.TryGetValue(s.id,out int pale)&&pale==motionFrame&&!(lain.TryGetValue(s.id,out int seen)&&seen==motionFrame-1)){
                        motionBreaks++;
                        Debug.LogWarning("Motion blink "+motionTake+" "+motionFrame+" "+db.cards[s.id].original.code);
                    }
                    lain[s.id]=motionFrame;
                }
                stage.FaceCorners(s,out var tl,out var tr,out var br,out var bl);
                LogPrint("table "+s.zone+s.side+s.index,s.concealed?-1:s.id,(tl+tr+br+bl)*.25f,
                    ((tr-tl).magnitude+(br-bl).magnitude)*.5f,((bl-tl).magnitude+(br-tr).magnitude)*.5f,
                    Mathf.Atan2(tr.y-tl.y,tr.x-tl.x)*Mathf.Rad2Deg,1);
            }
            if(picture)Snap(motionTake+"-"+motionFrame.ToString("D3"),true);
            motionFrame++;
        }
        void BeginTake(string name){motionTake=name;motionFrame=0;flown.Clear();paling.Clear();lain.Clear();}
        IEnumerator RollTake(string name,int tail=12)
        {
            // A drop starts at the preview. Continue the same timeline across the click,
            // otherwise the launch overwrites drop-000 and appears to start four frames early.
            if(motionTake!=name)BeginTake(name);
            for(int k=0;k<420&&stage.Busy;k++)yield return MotionFrame(k%2==0);
            for(int k=0;k<tail;k++)yield return MotionFrame(k%4==0);
            motionTake=null;
        }
        // Partners of a large summon that lay turned on the table: sideways, or facing the rival's seat.
        Dictionary<int,float> leaving;
        IEnumerator PartnerTake(int side)
        {
            bool Turned(Board b,Happening e)=>e.kind=="moved"&&e.why=="material"&&e.from.side==side&&e.from.Where==Zone.Unit&&
                !b.sides[side].units[e.from.slot].hidden&&(side==1||b.sides[0].units[e.from.slot].guard);
            var clip=Film("a large summon with a turned partner for side "+side,(b,p)=>b.state.chain.Length==0&&p.state.chain.Length==0&&
                Array.Exists(p.view.events,e=>Turned(b.state,e))&&Told() is var told&&Array.Exists(told,e=>Turned(b.state,e))&&
                Array.Exists(told,e=>e.kind=="summoned"&&e.side==side)&&!Array.Exists(told,e=>e.kind=="activated"),null,null,400);
            OpenProbe(clip);
            if(stage.Cutting)yield return NewTable();
            yield return Drawn;yield return Drawn;
            var before=Board;
            var lay=new Dictionary<int,float>();
            for(int j=0;j<before.sides[side].units.Length;j++){
                var u=before.sides[side].units[j];var s=stage.Find(Zone.Unit,side,j);
                if(u.id<0||s==null||s.concealed)continue;
                stage.FaceCorners(s,out var tl,out var tr,out _,out _);
                lay[u.id]=Mathf.Atan2(tr.y-tl.y,tr.x-tl.x)*Mathf.Rad2Deg;
            }
            leaving=new Dictionary<int,float>();
            for(int k=0;k<120&&!stage.Busy;k++)yield return Drawn;
            Verify(stage.PlannedSpotlight,"a large summon of side "+side);
            yield return RollTake("partner-big-"+side);
            int turned=0;
            foreach(var cost in stage.Shot.paid)
                if(cost.slot>=0&&lay.TryGetValue(cost.id,out float was)&&Mathf.Abs(Mathf.DeltaAngle(was,0))>60){
                    turned++;
                    Verify(leaving.TryGetValue(cost.id,out float now)&&Mathf.Abs(Mathf.DeltaAngle(was,now))<60,
                        "a partner leaves the table as it lay "+db.Name(cost.id)+": "+was+" > "+now);
                }
            Verify(turned>0,"a partner lay turned for side "+side);
            leaving=null;ExitReview();
        }
        // The card of a new turn is held up on its way to the hand, and stays under the band.
        float drawnTall,drawnTop;
        IEnumerator DrawTake()
        {
            OpenProbe(Film("a card drawn for the own turn",(b,p)=>{
                int[] was=b.state.sides[0].hand,now=p.state.sides[0].hand;
                return !p.state.Over&&b.state.turn!=p.state.turn&&p.state.active==0&&b.state.chain.Length+p.state.chain.Length==0&&
                    now.Length==was.Length+1&&Array.IndexOf(was,now[^1])<0&&!Array.Exists(p.view.events,e=>e.kind is "activated" or "summoned");
            }));
            if(stage.Cutting)yield return NewTable();
            for(int k=0;k<120&&!stage.Busy;k++)yield return Drawn;
            drawnTall=0;drawnTop=900;
            yield return RollTake("own-draw");
            Verify(drawnTall>HandLayout.Height(0)+60&&drawnTop>444,"the drawn card is shown under the band "+drawnTall+" "+drawnTop);
            ExitReview();
        }
        // The number of a waiting link lies on the card that it comes from.
        readonly List<(string text,Vector2 at)> tagged=new List<(string,Vector2)>();
        void NoteTag(string source,string rendered,Rect area,GUIStyle style){if(source.StartsWith("#"))tagged.Add((source,area.center));}
        // Its card may have left the table as a cost.
        static bool FromTable(Board b,Link l)=>l.state=="waiting"&&
            (l.Where==Zone.Unit?b.sides[l.side].units[l.slot].id==l.id:l.Where==Zone.Back&&b.sides[l.side].supports[l.slot].id==l.id);
        IEnumerator LinkTake()
        {
            OpenProbe(Film("a link that waits on the table",(_,p)=>!p.state.Over&&Array.Exists(p.view.chain,l=>FromTable(p.state,l))));
            for(int k=0;k<900&&(playingReplay||stage.Busy);k++)yield return Drawn;
            tagged.Clear();G.Drawn+=NoteTag;
            yield return Drawn;yield return Drawn;
            G.Drawn-=NoteTag;
            int at=Array.FindIndex(packet.view.chain,l=>FromTable(Board,l));
            var link=packet.view.chain[at];
            var place=stage.Bounds(stage.Find(link.Where,link.side,link.slot));
            Verify(tagged.Exists(t=>t.text==LinkTag(at+1)&&place.Contains(t.at)),"the number of link "+(at+1)+" on "+db.Name(link.id)+" "+place);
            Snap("link-number");
            ExitReview();
        }
        IEnumerator MotionTest()
        {
            profile.reduced=false;profile.shortEffects=false;profile.coach=true;Shader.WarmupAllShaders();
            Prints.Watch=LogFace;
            yield return OpeningHand();
            // The pointer runs across the hand, then leaves it.
            BeginTake("hover");
            int n=Board.sides[0].hand.Length;
            for(int k=0;k<72;k++){
                G.Probe=k<56?Vector2.Lerp(CardPoint(0),CardPoint(n-1),k/55f):noPointer;
                yield return MotionFrame(k%2==0);
            }
            motionTake=null;
            var seen=new HashSet<string>();
            for(int game=0;game<4;game++){
                yield return Opening(game);
                int still=0;
                for(int step=0;step<320&&!Board.Over;step++){
                    for(int k=0;k<240&&!canPlay&&Board.actor==0;k++)yield return Drawn;
                    stage.CancelScene();wait=0;yield return Drawn;
                    int rev=Board.rev;
                    if(canPlay){Hint();yield return Drawn;Answer(picked);}else Advance(1);
                    for(int k=0;k<30&&Board.rev==rev;k++)yield return Drawn;
                    // The game may move on by itself in the frame before, and then its scene has to end first.
                    if(Board.rev==rev){Verify(++still<8,"game "+game+" stops at "+rev+" • actor "+Board.actor+" busy "+stage.Busy+" wait "+wait);continue;}
                    still=0;
                    var c=stage.Shot;
                    string key=string.Join("-",c.kind,c.entry??"",stage.PlannedSpotlight?"big":"small",c.side).Replace("--","-");
                    if(stage.Busy&&stage.AskComes&&c.kind is "summon" or "extra")Verify(stage.TailLength<.57f,"a question does not wait after the landing "+key+" "+stage.TailLength);
                    if(!stage.Busy||!seen.Add(key))continue;
                    yield return RollTake(game+"-"+rev+"-"+key);
                }
            }
            // The same card dropped by hand lands where it was let go.
            yield return OpeningHand();
            yield return DragEvent(CardPointer.Press,CardPoint(0));
            var goal=stage.Bounds(stage.Find(Zone.Unit,0,3)).center;
            yield return DragEvent(CardPointer.Move,goal);
            yield return DragEvent(CardPointer.Release,goal);
            Verify(pendingDrop!=null,"a dropped card asks how it is played");
            BeginTake("drop");
            for(int k=0;k<4;k++)yield return MotionFrame(k==0);
            CommitChoice(pendingDrop.options.IndexOf(pendingDrop.action));
            // The place is answered a moment after the card itself.
            for(int k=0;k<60&&!stage.Busy;k++)yield return MotionFrame(false);
            yield return RollTake("drop");
            yield return PartnerTake(0);
            yield return PartnerTake(1);
            yield return DrawTake();
            yield return LinkTake();
            Prints.Watch=null;
            File.WriteAllText(Path.Combine(audit,"motion.csv"),motionLog.ToString());
            Verify(seen.Count>8,"enough kinds of motion "+seen.Count);
            Verify(motionBreaks==0,"cards move without a jump, breaks "+motionBreaks);
        }
    }
}
