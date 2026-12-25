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
            if(source=="flight"&&id>=0&&leaving!=null&&!leaving.ContainsKey(id))leaving[id]=angle;
            foreach(float v in new[]{at.x,at.y,w,h,angle,alpha})motionLog.Append(v.ToString("0.###",CultureInfo.InvariantCulture)).Append(',');
            motionLog.Length--;motionLog.Append('\n');
            Follow(source,id,at,h,alpha);
        }
        // The same card in two frames in a row must be nearly where it was, and nearly as large.
        readonly Dictionary<(string,int),(int frame,Vector2 at,float h)> lastFace=new Dictionary<(string,int),(int,Vector2,float)>();
        int motionBreaks;
        void Follow(string source,int id,Vector2 at,float h,float alpha)
        {
            bool hand=source=="hand";
            // The reader beside the table shows a print of its own. A large summon keeps its cuts.
            if(id<0||alpha<.35f||hand&&at.y<600||!hand&&(source!="flight"||motionTake.Contains("-big-")))return;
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
                stage.FaceCorners(s,out var tl,out var tr,out var br,out var bl);
                LogPrint("table "+s.zone+s.side+s.index,s.concealed?-1:s.id,(tl+tr+br+bl)*.25f,
                    ((tr-tl).magnitude+(br-bl).magnitude)*.5f,((bl-tl).magnitude+(br-tr).magnitude)*.5f,
                    Mathf.Atan2(tr.y-tl.y,tr.x-tl.x)*Mathf.Rad2Deg,1);
            }
            if(picture)Snap(motionTake+"-"+motionFrame.ToString("D3"),true);
            motionFrame++;
        }
        void BeginTake(string name){motionTake=name;motionFrame=0;}
        IEnumerator RollTake(string name,int tail=12)
        {
            // A drop starts at the preview. Continue the same timeline across the click,
            // otherwise the launch overwrites drop-000 and appears to start four frames early.
            if(motionTake!=name)BeginTake(name);
            for(int k=0;k<420&&stage.Busy;k++)yield return MotionFrame(k%2==0);
            for(int k=0;k<tail;k++)yield return MotionFrame(k%4==0);
            motionTake=null;
        }
        // The rival opens. The recording starts at the player's first decision.
        int FirstChoice(string home,string away,uint seed)
        {
            var g=Engine.Start(db,db.Preset(home),db.Preset(away),seed,1,null,false);
            int n=0;
            while(n==0||g.state.actor!=0){g=g.state.actor==0?Engine.Play(n,g.hint):Engine.Bot(n,1);n++;}
            return n;
        }
        // Partners of a large summon that lay turned on the table: sideways, or facing the rival's seat.
        Dictionary<int,float> leaving;
        bool TurnedPartner(Board b,Board next,int side)=>b.chain.Length==0&&next.chain.Length==0&&!(next.resolution?.Length>0)&&
            Array.Exists(next.cues,c=>c.side==side&&c.paid!=null&&(c.entry=="fuse"||c.entry=="merge"||c.entry=="ritual")&&
                c.slot>=0&&next.sides[side].units[c.slot].id==c.id&&
                Array.Exists(c.paid,o=>o.id>=0&&o.slot>=0&&!b.sides[side].units[o.slot].hidden&&(side==1||b.sides[0].units[o.slot].guard)));
        IEnumerator PartnerTake(int side)
        {
            string home=null,away=null;uint seed=0;int from=-1,at=-1;
            for(uint game=0;game<400&&at<0;game++){
                home=db.decks[(int)(game%db.decks.Length)].name;away=db.decks[(int)((game*7+3)%db.decks.Length)].name;seed=9100+game;from=-1;
                var p=Engine.Start(db,db.Preset(home),db.Preset(away),seed,1,null,false);
                for(int n=0;n<160&&!p.state.Over;n++){
                    var b=p.state;
                    if(b.actor==0)from=n;
                    p=b.actor==0?Engine.Play(n,p.hint):Engine.Bot(n,1);
                    if(from>=0&&TurnedPartner(b,p.state,side)){at=n;break;}
                }
            }
            Verify(at>=0,"a large summon with a turned partner for side "+side);
            Debug.Log("Turned partner • "+home+" "+away+" "+seed+" "+from+" "+at);
            yield return Scenario(home,away,seed,1,from);
            while(Board.rev<=at){
                for(int k=0;k<240&&!canPlay&&Board.actor==0;k++)yield return Drawn;
                stage.CancelScene();wait=0;yield return Drawn;
                int rev=Board.rev;
                var before=Board;
                var lay=new Dictionary<int,float>();
                for(int j=0;j<before.sides[side].units.Length;j++){
                    var u=before.sides[side].units[j];var s=stage.Find(Zone.Unit,side,j);
                    if(u.id<0||s==null||s.concealed)continue;
                    stage.FaceCorners(s,out var tl,out var tr,out _,out _);
                    lay[u.id]=Mathf.Atan2(tr.y-tl.y,tr.x-tl.x)*Mathf.Rad2Deg;
                }
                lastShotTurn=-1;
                if(canPlay){Hint();yield return Drawn;Do(picked);}else Advance(1);
                for(int k=0;k<30&&Board.rev==rev;k++)yield return Drawn;
                Verify(Board.rev>rev,"the scenario moves on");
                if(rev<at)continue;
                Verify(stage.PlannedSpotlight,"a large summon of side "+side);
                leaving=new Dictionary<int,float>();
                yield return RollTake("partner-big-"+side);
                int turned=0;
                foreach(var cost in stage.Shot.paid)
                    if(cost.slot>=0&&lay.TryGetValue(cost.id,out float was)&&Mathf.Abs(Mathf.DeltaAngle(was,0))>60){
                        turned++;
                        Verify(leaving.TryGetValue(cost.id,out float now)&&Mathf.Abs(Mathf.DeltaAngle(was,now))<60,
                            "a partner leaves the table as it lay "+db.Name(cost.id)+": "+was+" > "+now);
                    }
                Verify(turned>0,"a partner lay turned for side "+side);
                leaving=null;
            }
        }
        IEnumerator MotionTest()
        {
            profile.reduced=false;profile.shortEffects=false;profile.coach=true;Shader.WarmupAllShaders();
            Prints.Watch=LogFace;
            yield return Scenario("cs","one-piece",11170,1,4);
            // The pointer runs across the hand, then leaves it.
            BeginTake("hover");
            int n=Board.sides[0].hand.Length;
            for(int k=0;k<72;k++){
                G.Probe=k<56?Vector2.Lerp(CardPoint(0),CardPoint(n-1),k/55f):noPointer;
                yield return MotionFrame(k%2==0);
            }
            motionTake=null;
            var seen=new HashSet<string>();
            foreach(var (home,away,seed) in new[]{("cs","one-piece",11170u),("ai-hoi","toang",183u),("hoyo","doraemon",568u),("brainrot","meo",77u)}){
                yield return Scenario(home,away,seed,1,FirstChoice(home,away,seed));
                for(int step=0;step<44&&!Board.Over;step++){
                    for(int k=0;k<240&&!canPlay&&Board.actor==0;k++)yield return Drawn;
                    stage.CancelScene();wait=0;yield return Drawn;
                    int rev=Board.rev;
                    if(canPlay){Hint();yield return Drawn;Do(picked);}else Advance(1);
                    for(int k=0;k<30&&Board.rev==rev;k++)yield return Drawn;
                    if(Board.rev==rev)break;
                    var c=stage.Shot;
                    string key=string.Join("-",c.kind,c.entry??"",stage.PlannedSpotlight?"big":"small",c.side).Replace("--","-");
                    if(!stage.Busy||!seen.Add(key))continue;
                    yield return RollTake(home+rev+"-"+key);
                }
            }
            // The same card dropped by hand lands where it was let go.
            yield return Scenario("cs","one-piece",11170,1,4);
            yield return DragEvent(CardPointer.Press,CardPoint(0));
            var goal=stage.Bounds(stage.Find(Zone.Unit,0,3)).center;
            yield return DragEvent(CardPointer.Move,goal);
            yield return DragEvent(CardPointer.Release,goal);
            if(pendingDrop!=null){
                BeginTake("drop");
                for(int k=0;k<4;k++)yield return MotionFrame(k==0);
                CommitChoice(pendingDrop.options.IndexOf(pendingDrop.action));
                yield return RollTake("drop");
            }
            yield return PartnerTake(0);
            yield return PartnerTake(1);
            Prints.Watch=null;
            File.WriteAllText(Path.Combine(audit,"motion.csv"),motionLog.ToString());
            Verify(seen.Count>8,"enough kinds of motion "+seen.Count);
            Verify(motionBreaks==0,"cards move without a jump, breaks "+motionBreaks);
        }
    }
}
