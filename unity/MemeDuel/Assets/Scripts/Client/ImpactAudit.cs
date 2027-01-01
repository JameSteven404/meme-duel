using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    // Every scene here is found in a match that the machine plays by the rules.
    internal sealed partial class DuelClient
    {
        string probeName;
        readonly Dictionary<string,Moment> probes=new Dictionary<string,Moment>();
        Moment ProbeMoment(string key)
        {
            if(probes.TryGetValue(key,out var known))return known;
            var seal=Array.Find(reel.clips,c=>c.key=="seal").tape;
            // Nothing else may happen in the same breath, or the stage would show that.
            bool Alone(Predicate<Happening> want){var told=Told();return Array.Exists(told,want)&&!Array.Exists(told,e=>e.kind is "summoned" or "activated" or "flipped");}
            bool Hit(Packet p,int least,int most,bool last)=>p.state.Over==last&&Array.Exists(p.view.events,e=>e.kind=="lp"&&e.side==0&&e.n<=-least&&e.n>=-most)&&
                Alone(e=>e.kind=="lp"&&e.why=="by_battle"&&e.side==0&&e.n<=-least)&&Array.Exists(Told(),e=>e.kind=="fight"&&e.why=="calc"&&e.side==1&&!e.to.Card);
            var film=key switch{
                "seal-0"=>new Moment{key=key,label=key,step=seal.Length-1,tape=seal,codes=Array.Empty<string>(),shown=Array.Empty<string>()},
                "seal-1"=>Film(key,(_,p)=>p.state.winner==1&&DuelStage.Sealed(p.state),"phong-an","phong-an"),
                "hit-heavy"=>Film(key,(_,p)=>Hit(p,2800,9999,false)),
                "hit-final"=>Film(key,(_,p)=>Hit(p,1500,9999,true)),
                "heal"=>Film(key,(_,p)=>!p.state.Over&&p.state.sides[0].lp<8000&&Array.Exists(p.view.events,e=>e.kind=="lp"&&e.side==0&&e.n>=500)&&
                    Array.Exists(Told(),e=>e.kind=="lp"&&e.side==0&&e.n>=500)&&!Array.Exists(Told(),e=>e.kind=="lp"&&e.n<0)),
                _=>throw new InvalidDataException("Missing probe "+key)};
            return probes[key]=film;
        }
        void OpenProbe(string key)=>OpenProbe(ProbeMoment(key));
        void OpenProbe(Moment clip)
        {
            var initial=Engine.Review(clip.tape,clip.step);
            probeName=clip.label;
            archivePick=reel.clips.Length;runAt=exampleId=-1;
            match=new MatchFile{tape=clip.tape,first=clip.tape.first,mine=profile.familiar,rival=RivalPet(profile.familiar),
                home=clip.tape.decks[0].name,away=clip.tape.decks[1].name};
            clipStart=clip.step;endStep=clip.tape.Length;episode=-1;playingReplay=true;
            OpenMatch(initial,true);wait=.47f;
        }
        IEnumerator RecordProbe(string key,string title)=>RecordProbe(ProbeMoment(key),title);
        IEnumerator RecordProbe(Moment clip,string title,int hold=11)
        {
            int first=frame,openAt=-1,hitAt=-1;
            int touch=-1,split=-1,tally=-1,digit=-1,still=-1,word=-1;
            Mark(title);
            OpenProbe(clip);
            int left=Board.sides[0].lp,right=Board.sides[1].lp;
            yield return Drawn;
            for(int n=0;n<1800&&(playingReplay||stage.Busy||waitingForSeal);n++){
                yield return Drawn;
                // The player audit increments frame immediately after writing
                // the JPEG and the corresponding PCM block.
                if(!recording)continue;
                if(stage.Striking&&stage.StrikeAge>=0){
                    if(touch<0)touch=frame-1;
                    if(split<0&&stage.SplitHeard)split=frame-1;
                    if(digit<0&&(left!=stage.Points(0,Board.sides[0].lp)||right!=stage.Points(1,Board.sides[1].lp)))digit=frame-1;
                    if(tally<0&&stage.CounterTime>0&&(stage.LifeChange(0)!=0||stage.LifeChange(1)!=0))tally=frame-1;
                }
                if(stage.Finale&&touch>=0){
                    if(still<0&&Board.winner>=0&&stage.TableGone(1-Board.winner))still=frame-1;
                    if(word<0&&stage.Announced(Board))word=frame-1;
                }
                if(stage.ImpactVoice==0)continue;
                if(openAt<0&&stage.LandsIn<=0)openAt=frame-1;
                if(hitAt<0&&stage.SinceContact>=0){
                    hitAt=frame-1;
                    Verify(!stage.HasChips&&(stage.ImpactVoice==8||!stage.HasCrater),
                        "only top-weight tributes may fracture the board on a full arrival "+title);
                    Verify(openAt>=first&&openAt<hitAt,"visible reveal before contact "+title);
                    Debug.Log("ARRIVAL "+stage.Shot.way+" "+stage.SummonedCode+
                        " start="+first+" open="+openAt+" contact="+hitAt+" voice="+stage.ImpactVoice);
                }
            }
            Verify(!stage.Busy&&!waitingForSeal&&Board.rev==endStep&&stage.AtRest,"record "+title);
            if(touch>=0)Debug.Log("STRIKE start="+first+" contact="+touch+
                " split="+split+" count="+tally+" digit="+digit+" still="+still+" word="+word);
            yield return Frames(Board.Over?Math.Max(24,hold):hold);
            probeName=null;
        }
        IEnumerator ImpactMovie(bool festival)
        {
            if(festival){
                yield return RecordProbe("seal-0","Vũ Công Người Brazil · đủ năm mảnh trên tay");
                yield break;
            }
            profile.neon=true;profile.skin=0;profile.familiar=3;
            foreach(var (code,home) in movers)
                if(prints.Leaps(db.Id(code)))yield return RecordProbe(Mover(code,home),"GIF · "+db.Name(db.Id(code)));
            foreach(var (way,big,title) in callings)yield return RecordProbe(Arriving(way,big,title),title);
            // The recoil now lets the comic tail finish. Leave a few frames
            // before the next edit even if the last card entered a quick zone.
            foreach(var (what,mine,theirs,title) in fights)yield return RecordProbe(Fight(title,mine,theirs),title,what=="fight-lost"?17:11);
            yield return ShootClip(Array.FindIndex(reel.clips,k=>k.key=="direct"));
            profile.familiar=0;
            yield return RecordProbe("hit-heavy","Mướp đỡ đòn nặng");
            profile.familiar=2;
            yield return RecordProbe("hit-final","Yuzu trúng đòn quyết định");
            profile.neon=true;profile.skin=1;profile.familiar=3;
            yield return RecordProbe("heal","Hồi phục điểm gốc");
            profile.neon=true;profile.skin=0;profile.familiar=0;
            yield return RecordProbe("seal-0","Năm mảnh Phong Ấn · Vũ Công Người Brazil");
        }
        static readonly float[] sealMarks={.34f,.83f,1.57f,2.13f,2.51f,2.81f,3.13f,3.68f,
            4.17f,4.63f,5.35f,5.74f,6.12f,6.82f,7.38f,7.76f,7.94f,8.01f,8.22f,8.64f,9.16f};
        IEnumerator SealProbe(string key,bool through)
        {
            Color32[] danced=null;
            OpenProbe(key);
            bool started=false,ended=false;
            int image=0;
            bool pausing=false,printsSeen=false;
            for(int n=0;n<1100;n++){
                yield return Drawn;
                if(stage.SealShown){
                    Verify(audioBus.Performing,"seal has a dedicated score");
                    if(!started){
                        Verify(Board.Over&&DuelStage.Sealed(Board)&&Board.winner==(key=="seal-0"?0:1),"confirmed cause "+key);
                        Verify(Array.TrueForAll(Board.sides[1].hand,id=>id<0),"no opponent hands "+key);
                        started=true;
                    }
                    float t=stage.OutroTime;
                    if(t>1.54f&&t<1.72f&&stage.VisibleSeals==31)printsSeen=true;
                    if(!through&&t>.38f) {
                        stage.CancelScene();
                        Verify(stage.AtRest&&!stage.Busy,"skipped cleanly "+key);
                        continue;
                    }
                    if(key=="seal-0"&&through&&!pausing&&t>=3.70f){
                        pausing=true;ToggleReview();
                        for(int i=0;i<5;i++)yield return Drawn;
                        Verify(replayFrozen&&stage.OutroTime==t&&audioBus.Paused,"pause at the reveal");
                        ToggleReview();
                    }
                    if(image<sealMarks.Length&&t>=sealMarks[image]){
                        Snap(key+"-"+image.ToString("00"));image++;
                        // Somebody dances in the light: never a blank sheet, and never the same picture twice.
                        if(!stage.SealHasFilm&&t>2.6f&&t<7.4f){
                            var middle=PartOf(new Rect(520,150,560,480));
                            int blank=Array.FindAll(middle,c=>c.r>235&&c.g>235&&c.b>235).Length;
                            Verify(blank<middle.Length*.3f&&(danced==null||Apart(middle,danced)>3),"the dancer is on stage at "+t+", blank "+blank);
                            danced=middle;
                        }
                    }
                }
                if(!playingReplay&&!stage.Busy&&!waitingForSeal){ended=true;break;}
            }
            Verify(started&&ended&&Board.rev==endStep&&stage.AtRest&&!audioBus.Performing,"seal ending "+key);
            if(through){
                Verify(image==sealMarks.Length&&printsSeen,"all five prints "+key);
                Debug.Log("SEAL "+key+" • 5 cards • film frames "+stage.SealFilmFrames+" • advances "+stage.SealFilmChanges);
                // Only the dedicated 30 fps calibration clip has this duration.
                // A generic replay can legitimately have no file or a shorter one.
                string check=Option("-duelFilm");
                if(check=="play"||check=="late"||check=="early"||check=="edge"){
                    bool early=check=="early";
                    double expected=early?1.2:check=="late"?8.2:check=="edge"?9.999:5.2;
                    Debug.Log("Seal timing • first scene frame "+stage.SealFirstFilm+" • actual scene "+stage.SealClosestHit+" • source beat "+stage.SealSourceHit);
                    Verify(stage.SealFilmFrames>=(early?33:151)&&stage.SealFilmChanges>=(early?30:145),"local 30 fps clip under-ran");
                    Verify(Math.Abs(stage.SealFirstFilm-(early?6.86:2.86))<.14,"wrong source reveal "+check);
                    Verify(Math.Abs(stage.SealClosestHit-8)<.05&&Math.Abs(stage.SealSourceHit-expected)<.045,"wrong source beat "+check);
                }else if(check=="absent"){
                    Verify(stage.SealFilmFrames==0,"unexpected local media");
                }
            }
            if(key=="seal-0"){
                ToggleReview();
                for(int k=0;k<600&&!stage.SealShown;k++)yield return Drawn;
                Verify(stage.SealShown&&audioBus.Performing,"replay the win");
                NextRate();NextRate();
                float from=stage.OutroTime;
                yield return Frames(movieRate);
                Verify(rate==2&&audioBus.ReplaySpeed==1&&stage.OutroTime-from<1.05f,
                    "a fast review keeps the win at its own speed "+(stage.OutroTime-from));
                stage.CancelScene();yield return Drawn;
                Verify(!audioBus.Performing,"cancel score");
            }
        }
        // A missed refresh must not erase the impact. Step the same command
        // on both seats without waiting for (or changing) the monitor refresh.
        void CoarseContact(Moment clip,int seat,bool last=false)
        {
            int step=clip.step;
            packet=Engine.Review(clip.tape,step);ForgetScenes();
            var a=Board;
            packet=Engine.Review(clip.tape,step,1);eventsSeen=packet.told;TellEvents(a);
            // The rival may answer an attack first. The blow is the packet that takes the points.
            for(int more=0;more<4&&Board.sides[seat].lp==a.sides[seat].lp;more++){
                a=Board;ForgetScenes();
                packet=Engine.Review(clip.tape,a.rev,1);eventsSeen=packet.told;TellEvents(a);
            }
            var b=Board;
            Verify(b.sides[seat].lp<a.sides[seat].lp,"a blow to sample in "+clip.key+" from step "+step);
            foreach(float dt in new[]{.01667f,.03333f,.057f,.085f,.124f,.17f}){
                stage.Play(a,b,true,true);
                Verify(!stage.Announced(b),"old verdict at the start of a new take "+dt);
                float peak=0;
                int crosses=0;
                bool impact=false,warned=false;
                int warnings=0;
                bool counted=false,quiet=false;
                for(int i=0;i<720&&stage.Busy;i++){
                    stage.Tick(dt);
                    bool warning=stage.FinishWarning>.01f;
                    if(warning){
                        Verify(last&&stage.Striking&&stage.StrikeAge<0&&!impact,"early final warning "+dt);
                        if(!warned)warnings++;
                    }
                    warned=warning;
                    if(last&&stage.Finale&&stage.OutroTime>2.65f&&stage.OutroTime<3.85f){
                        Verify(!stage.Announced(b),"verdict too soon "+dt);
                        Verify(audioBus.ResultBreath>.99f,"music not yet lowered "+dt);
                        Verify(stage.TableGone(seat),"half of the field still visible "+dt+" seat "+seat);
                        quiet=true;
                    }
                    if(last&&stage.Finale&&stage.StrikeAge is <2.9f or >=2.95f)
                        Verify(stage.Points(seat,0)>0==stage.StrikeAge<2.9f,"the points run out before the table does "+dt+" "+stage.StrikeAge);
                    if(!stage.DirectContact)continue;
                    if(stage.CounterTime>0&&!counted){
                        float begins=last?1.10f:1.20f;
                        Verify(stage.StrikeAge>=begins&&stage.StrikeAge<begins+dt+.005f,"count follows the hit "+dt);
                        counted=true;
                    }
                    Verify(stage.FinishingStrike==last&&!warning,"final contact "+dt);
                    if(!impact){
                        Verify(stage.StrikeAge<=.027f&&stage.DefendingSeat==seat,"sampled impact "+dt);
                        Verify(stage.Points(seat,b.sides[seat].lp)==a.sides[seat].lp,"early count "+dt);
                        crosses++;
                    }
                    impact=true;
                    peak=Mathf.Max(stage.PeakBoard,peak);
                }
                Verify(counted&&quiet==last&&!stage.Busy&&audioBus.ResultBreath==0,"complete result and release music "+dt+" counted "+counted+" quiet "+quiet+" last "+last+" busy "+stage.Busy+" breath "+audioBus.ResultBreath+" seat "+seat);
                Verify(crosses==1&&peak>.31f&&stage.AtRest&&stage.DefendingSeat<0,"coarse step "+dt);
                Verify(warnings==(last?1:0)&&stage.FinishWarning==0,"finish only once "+dt);
            }
            Debug.Log("CONTACT "+clip.key+" • 6 rates • side "+seat);
        }
        // Two monsters: the card itself has to arrive, stop dead on the blow and throw what it hits.
        void FightContact(Moment clip,string what)
        {
            packet=Engine.Review(clip.tape,clip.step);ForgetScenes();
            var a=Board;
            packet=Engine.Review(clip.tape,clip.step,1);eventsSeen=packet.told;TellEvents(a);
            var b=Board;
            int slams=0,sounds=0;
            audioBus.Heard=kind=>{if(kind=="slam")slams++;if(kind=="shatter")sounds++;};
            try{
                foreach(float dt in new[]{.01667f,.03333f,.057f,.085f,.124f,.17f}){
                    slams=sounds=0;
                    stage.Play(a,b,true,true);
                    var hit=stage.Shot;
                    Verify(hit.kind=="attack"&&hit.target>=0,"a fight between two cards "+what);
                    var from=stage.Find(Zone.Unit,hit.side,hit.slot).face.transform;var to=stage.Find(Zone.Unit,hit.dest,hit.target).face.transform;
                    Vector3 start=from.localPosition,still=default,seat=to.localPosition;
                    float back=0,gap=99,peak=0,thrown=0;
                    int held=0;float split=-1;
                    var way=(seat-start);way.y=0;way.Normalize();
                    for(int i=0;i<240&&stage.Busy;i++){
                        stage.Tick(dt);
                        if(!stage.Striking)continue;
                        Verify(stage.FinishWarning==0&&!stage.FinishingStrike,"ordinary fight "+what);
                        if(sounds>0&&split<0){
                            split=stage.StrikeAge;
                            Verify(split>=1.099f&&split<1.105f+dt,"card breaks after the rebound "+what+" "+split);
                        }
                        var flat=to.localPosition-from.localPosition;flat.y=0;
                        if(slams==0)back=Mathf.Max(back,-Vector3.Dot(from.localPosition-start,way));
                        else if(gap>98){gap=flat.magnitude;still=from.localPosition;Verify(stage.StrikeAge<=.027f,"the sound on the blow "+what+" "+dt);}
                        else if((from.localPosition-still).magnitude<.05f)held++;
                        if(slams>0)thrown=Mathf.Max(thrown,Mathf.Max((to.localPosition-seat).magnitude,stage.Broken));
                        peak=Mathf.Max(peak,stage.PeakBoard);
                    }
                    Verify(slams==1&&gap<1.3f,"the card reaches the other one "+what+" "+dt+" gap "+gap);
                    if(dt<.02f)Verify(back>.4f&&held>=3,"a swing before and a stop on the blow "+what+" "+back+" "+held);
                    Verify(peak>.2f&&thrown>.3f,"the table and the other card feel it "+what+" "+dt+" "+peak+" "+thrown);
                    Verify(sounds==(Array.Exists(b.cues,c=>c.kind=="break")?1:0)&&stage.AtRest&&stage.Broken==0,"rest after the fight "+what+" "+dt);
                }
            }finally{audioBus.Heard=null;}
            Debug.Log("FIGHT "+what+" • 6 rates");
        }
        // Won, lost, both gone, and a wall that holds.
        static bool Fought(Packet p,bool mine,bool theirs)
        {
            static bool Calc(Happening e)=>e.kind=="fight"&&e.why=="calc"&&e.to.Card;
            if(p.state.Over||!Array.Exists(p.view.events,Calc))return false;
            var told=Told();
            int at=Array.FindIndex(told,Calc);
            if(at<0||Array.Exists(told,e=>e.kind is "summoned" or "activated")||Array.FindAll(told,Calc).Length!=2)return false; // Told once from each side.
            var hit=told[at];
            bool Lost(int side,int slot)=>Array.Exists(told,e=>e.kind=="moved"&&e.why=="by_battle"&&e.from.Where==Zone.Unit&&!e.OnTable&&e.from.side==side&&e.from.slot==slot);
            return Lost(hit.side,hit.slot)==mine&&Lost(1-hit.side,hit.to.slot)==theirs;
        }
        // The machine never runs into a card that stops it, so here the player does it whenever the table allows:
        // into a stronger one, or into one just as strong.
        static Packet Reckless(Packet p,bool even)
        {
            bool Suits(Fighter own,Fighter other)=>even?own.atk==other.atk:own.atk<other.atk;
            bool Stands(Fighter u)=>u.id>=0&&!u.hidden&&!u.guard;
            var own=p.state.sides[0].units;
            if(p.state.actor!=0||p.state.active!=0)return NextOf(p);
            int victim=Array.FindIndex(p.state.sides[1].units,u=>Stands(u)&&Array.Exists(own,o=>Stands(o)&&Suits(o,u)));
            if(victim<0)return NextOf(p);
            var goal=p.state.sides[1].units[victim];
            int pick=p.view.ask.kind=="victim"?Array.FindIndex(p.view.actions,a=>a.Card&&a.side==1&&a.slot==victim):
                Array.FindIndex(p.view.actions,a=>a.act=="attack"&&a.Card&&Suits(own[a.slot],goal));
            if(pick<0&&Turn(p))pick=Array.FindIndex(p.view.actions,a=>a.act=="go"&&a.stage=="battle_start");
            return pick<0?NextOf(p):Engine.Play(p.state.rev,pick);
        }
        static readonly (string what,bool mine,bool theirs,string title)[] fights={("fight-won",false,true,"Đánh thắng"),("fight-lost",true,false,"Đánh thua"),
            ("fight-both",true,true,"Cả hai cùng vỡ"),("fight-wall",false,false,"Đánh vào thế thủ")};
        Moment Fight(string name,bool mine,bool theirs)=>Film(name,(_,p)=>Fought(p,mine,theirs),play:mine?p=>Reckless(p,theirs):null);
        // One arrival of each kind, with and without the great scene.
        static readonly (string way,bool big,string title)[] callings={("normal",false,"Triệu hồi thường"),("special",false,"Triệu hồi đặc biệt"),("tribute",false,"Triệu hồi hiến tế"),
            ("flip",false,"Triệu hồi lật"),("tribute",true,"Triệu hồi hiến tế, cấp 7 trở lên"),("special",true,"Triệu hồi đặc biệt, cấp 7 trở lên"),
            ("fusion",true,"Dung hợp"),("ritual",true,"Nghi thức"),("synchro",true,"Đồng bộ"),("xyz",true,"Xyz"),("link",true,"Liên kết")};
        // A card with its picture if any match has one. Few decks tribute for a strong card, so those get a turn of their own.
        Moment Arriving(string way,bool big,string name)
        {
            foreach(string home in new[]{null,"f1","doraemon"})
                try{return Arriving(way,big,name,home,true);}catch(Exception e) when(e.Message.StartsWith("No match")){}
            return Arriving(way,big,name,null,false);
        }
        Moment Arriving(string way,bool big,string name,string home,bool pictured)=>Film(name,(_,p)=>{
            if(p.state.Over||!Array.Exists(p.view.events,e=>e.kind=="summoned"&&e.why==way))return false;
            var told=Array.FindAll(Told(),e=>e.kind=="summoned");
            return told.Length==1&&told[0].why==way&&!(pictured&&prints.Pending(told[0].id))&&
                (way is not ("normal" or "special" or "tribute")||db.cards[told[0].id].level>=7==big);
        },home);
        // The GIF cards and a deck that plays each one.
        static readonly (string code,string home)[] movers={("AE-E5","hoi-ae"),("MM-06","meo"),("BR-01","brainrot"),("AE-04","hoi-ae"),("MM-03","meo"),
            ("N15","khoi"),("HY2","hoyo"),("RL4","reels"),("MM-02","meo"),("MX2","mixi"),("MM-01","meo"),("RP9","ai-hoi")};
        // One of these cards comes to the table face up, alone or first.
        Moment Mover(string code,string home)
        {
            int id=db.Id(code);
            return Film(db.Name(id),(_,p)=>{
                if(p.state.Over||!Array.Exists(p.view.events,e=>e.kind=="summoned"&&e.id==id))return false;
                var told=Array.FindAll(Told(),e=>e.kind=="summoned");
                return told.Length==1&&told[0].id==id;
            },home,seeds:60);
        }
        // The middle of the picture of the large still card, as it is on the screen.
        Color32[] StillPicture()=>Screenshot(new Rect(690,250,220,200));
        // Only a GIF leaves its card. It fills the screen and is back in before the landing. A still picture stays still.
        IEnumerator BurstTest()
        {
            profile.shortEffects=profile.reduced=false;profile.shake=0;
            foreach(var clip in new[]{Arriving("fusion",true,"Triệu hồi Dung hợp"),Arriving("synchro",true,"Triệu hồi Đồng bộ")}){
                OpenProbe(clip);
                Color32[] first=null;float worst=0;int looks=0;
                for(int n=0;n<900&&(playingReplay||stage.Busy);n++){
                    yield return Drawn;
                    Verify(!stage.Leaping&&stage.FigureAt.width==0,"no figure leaves a still card "+clip.label);
                    if(!stage.Spotlight||stage.BlowAge<.55f||stage.BlowAge>1.15f)continue; // Once the card has been stamped down.
                    Verify(!prints.Plays(stage.Shot.id),"a still card "+clip.label);
                    var now=StillPicture();
                    if(first==null){first=now;Snap("still-"+stage.SummonedCode);continue;}
                    float far=0;
                    for(int i=0;i<now.Length;i++)far+=Mathf.Abs(now[i].r-first[i].r)+Mathf.Abs(now[i].g-first[i].g)+Mathf.Abs(now[i].b-first[i].b);
                    worst=Mathf.Max(worst,far/now.Length/3);looks++;
                }
                Debug.Log("Audit • still "+clip.label+" looks "+looks+" change "+worst);
                Verify(looks>=15&&worst<.05f,"a still picture stands still "+clip.label+" "+worst);
            }
            int leapt=0,installed=0;
            foreach(var (code,home) in movers){
                int id=db.Id(code);
                if(prints.ClipInstalled(id))installed++;
                if(!prints.Leaps(id)){Debug.Log("Audit • no figure for "+code);continue;}
                Moment clip;
                try{clip=Mover(code,home);}catch(Exception e) when(e.Message.StartsWith("No match")){Debug.Log("Audit • "+e.Message);continue;}
                OpenProbe(clip);
                int shot=0,steps=-1,shown=0;float tall=0,wide=0,next=0;Rect last=default;bool big=false;
                for(int n=0;n<900&&(playingReplay||stage.Busy);n++){
                    yield return Drawn;
                    if(stage.Shot.id!=id||!stage.ClipOnScreen)continue;
                    big=stage.Channel>=0;
                    if(stage.Elapsed>=next){Snap(code+"-"+(shot++).ToString("00"));next=stage.Elapsed+.09f;}
                    if(stage.FigureAt.width>0)last=stage.FigureAt;
                    if(!stage.Leaping)continue;
                    shown++;
                    if(shown>8)Verify(stage.BandOpacity>.99f,"the phase button makes way for the name "+code);
                    tall=Mathf.Max(tall,stage.FigureAt.height);wide=Mathf.Max(wide,stage.FigureAt.width);
                    if(prints.FigureStep(id)>steps)steps=prints.FigureStep(id);
                    Verify(stage.FigureAt.yMin>-50,"head on the screen "+code+" "+stage.FigureAt);
                }
                Debug.Log("Audit • leap "+code+" "+(big?"big":"small")+" frames "+shown+" steps "+steps+" size "+wide+"x"+tall+" ends "+last);
                Verify(shown>=20&&steps>=8,"the GIF runs outside its card "+code+" "+shown+" "+steps);
                Verify(tall>=640||wide>=800,"it fills the screen "+code+" "+wide+"x"+tall);
                Verify(last.width<(big?420:150),"it is back in its card "+code+" "+last);
                Verify(stage.AtRest&&Board.rev==endStep,"played "+code);
                leapt++;
            }
            // The game ships one of these clips. A local copy may hold more.
            Verify(leapt>0&&leapt>=Mathf.Min(5,installed),"GIF cards seen "+leapt+" of "+installed+" in this build");
            // With still cards or less motion even a GIF stays in its card.
            foreach(bool less in new[]{false,true}){
                profile.reduced=less;profile.stillCards=!less;Apply();yield return Drawn;yield return Drawn;
                OpenProbe(Mover("AE-04","hoi-ae"));
                for(int n=0;n<900&&(playingReplay||stage.Busy);n++){
                    yield return Drawn;
                    Verify(!stage.ClipOnScreen&&stage.FigureAt.width==0,"no leap when the clips are off "+(less?"less motion":"still cards")+" "+stage.Shot.kind+" "+stage.Elapsed+" "+stage.ClipOnScreen+" "+stage.FigureAt);
                }
            }
            profile.reduced=profile.stillCards=false;Apply();
        }
        // The big number of a blow: when it stands, and from where to where it goes.
        float tollFrom,tollTo;
        Vector2 tollStart,tollEnd;
        void WatchToll(string source,string rendered,Rect area,GUIStyle style)
        {
            if(area.width!=590||!stage.Striking)return;
            if(tollFrom<0){tollFrom=stage.StrikeAge;tollStart=area.center;}
            tollTo=stage.StrikeAge;tollEnd=area.center;
        }
        // There with the blow, and at the counter of the one who pays when that starts to run.
        void CheckToll(string name,float counts)
        {
            var paid=Array.Find(Board.cues,e=>e.kind=="damage"&&e.way=="by_battle");
            Debug.Log("TOLL "+name+" "+paid.n+" from "+tollFrom+" "+tollStart+" to "+tollTo+" "+tollEnd);
            Verify(paid.n>0==tollFrom>=0,"a number only when the blow takes points "+name);
            if(paid.n<=0)return;
            var goal=LifeFrame(paid.side).center;
            Verify(tollFrom<.12f&&tollTo<=counts&&tollTo>counts-.12f,"the number stays until the points run "+name+" "+tollFrom+" "+tollTo);
            Verify(Vector2.Distance(tollEnd,goal)<.6f*Vector2.Distance(tollStart,goal),"the number flies to the counter "+name+" "+tollStart+" "+tollEnd);
        }
        IEnumerator FightTest()
        {
            profile.shortEffects=profile.reduced=false;profile.shake=0;
            foreach(var (what,mine,theirs,_) in fights){
                var clip=Fight(what,mine,theirs);
                OpenProbe(clip);
                var marks=mine||theirs?
                    new[]{-.3f,-.12f,-.04f,0,.05f,.1f,.16f,.24f,.34f,.42f,.55f,.8f,.94f,1.066f,1.11f,1.25f,1.55f}:
                    new[]{-.3f,-.12f,-.04f,0,.05f,.1f,.16f,.24f,.34f,.42f,.55f};
                int shot=0,pops=0,peakLeft=0,peakRight=0;
                string beats="";
                Verify(stage.Swallowing(0)+stage.Swallowing(1)==0&&stage.Gape(0)==0&&stage.Gape(1)==0,
                    "fresh replay has no pending bite "+what);
                bool left=false,right=false;
                var before=Board;
                int shields=0;
                tollFrom=-1;G.Drawn+=WatchToll;
                var heard=audioBus.Heard;
                audioBus.Heard=kind=>{
                    heard?.Invoke(kind);
                    if(kind!="pop")return;
                    pops++;
                    beats+=" "+stage.StrikeAge.ToString("F2")+"/"+stage.Swallowing(0)+"+"+stage.Swallowing(1);
                };
                try{
                    for(int n=0;n<900&&(playingReplay||stage.Busy);n++){
                        yield return Drawn;
                        if(stage.Striking&&shot<marks.Length&&stage.StrikeAge>=marks[shot])Snap(what+"-"+(shot++).ToString("00"));
                        if(stage.Striking&&stage.StrikeAge is >=0 and <.15f){
                            Verify(stage.Shield==(before.sides[stage.Shot.dest].units[stage.Shot.target].guard?1:0),"a shield only over a card in defence "+what);
                            if(stage.Shield>0)shields++;
                        }
                        peakLeft=Math.Max(peakLeft,stage.Swallowing(0));
                        peakRight=Math.Max(peakRight,stage.Swallowing(1));
                        left|=stage.Swallowing(0)>0;right|=stage.Swallowing(1)>0;
                    }
                    if(mine&&theirs&&stage.Swallows(0)&&stage.Swallows(1)){
                        yield return Frames(24);
                        Verify(left&&right&&pops==2,"two mouths, one open and one close "+pops+
                            " at"+beats+" queued "+peakLeft+"/"+peakRight);
                    }
                }finally{audioBus.Heard=heard;G.Drawn-=WatchToll;}
                Verify(shot==marks.Length&&stage.AtRest,"filmed "+what);
                Verify(what!="fight-wall"||shields>0,"the wall shows its shield");
                CheckToll(what,1.20f);
                FightContact(clip,what);
            }
        }
        IEnumerator PetImpact(int pet,int seat)
        {
            profile.familiar=seat==0?pet:(pet+DuelFamiliar.Count-2)%DuelFamiliar.Count;
            profile.neon=true;profile.skin=(pet+seat)%DuelStage.FieldCount;
            if(seat==0)OpenProbe("hit-heavy");
            else PlayClip(Array.FindIndex(reel.clips,c=>c.key=="direct"));
            bool aimed=false,hit=false,hurt=false;
            string name="guard-"+seat+"-"+pet;
            for(int i=0;i<590&&(playingReplay||stage.Busy);i++){
                yield return Drawn;
                if(!stage.Striking||!stage.Direct)continue;
                Verify(stage.DefendingSeat==seat&&stage.pets[seat].Model==pet,"guard seat "+name);
                Verify(Vector2.Distance(stage.StrikeDestination,stage.DefendedUI(seat))<.06f,"guard anchor "+name);
                Verify(Mathf.Abs(stage.pets[seat].transform.localPosition.y-.285f)<.00001f,"grounded impact "+name);
                if(!aimed&&stage.ActionTime>=.31f){
                    aimed=true;Snap(name+"-aim");
                }
                if(!hit&&stage.DirectContact){
                    hit=true;Snap(name+"-contact");
                    Verify(stage.EdgeIntensity(seat)>.2f&&stage.EdgeIntensity(1-seat)==0,"damage only on defender "+name);
                }
                if(!hurt&&stage.DirectContact&&stage.StrikeAge>=.139f){
                    hurt=true;Snap(name+"-recoil");
                }
            }
            Verify(aimed&&hit&&hurt&&stage.AtRest&&stage.DefendingSeat<0,"rest after recoil "+name);
        }
        void CheckCombatFeedback()
        {
            string key=DuelAudio.ResultCue(-1);
            Verify(key=="tie"&&DuelAudio.ResultCue(0)=="win"&&DuelAudio.ResultCue(1)=="lose",
                "match result has a distinct cue from drawing a card");
            string path=Path.Combine(audit,"tie.wav");
            audioBus.SetVolume(0,.5f);
            try{
                // Compare the actual source clip to the movie mix with music off.
                audioBus.Cue(key);
                var voice=Array.Find(audioBus.GetComponentsInChildren<AudioSource>(),s=>s.clip&&s.clip.name=="hoa-1");
                Verify(voice!=null&&voice.clip.channels==2&&voice.pitch==1f&&voice.volume==.5f,"tie audio source");
                var pcm=new float[voice.clip.samples*2];
                Verify(voice.clip.GetData(pcm,0),"tie audio samples");
                audioBus.BeginCapture(movieRate);
                try{
                    audioBus.Cue(key);
                    for(int i=0;i<4*movieRate;i++)audioBus.CaptureFrame();
                }finally{audioBus.EndCapture(path);}
                var wav=File.ReadAllBytes(path);
                Verify(wav.Length==44+4*voice.clip.frequency*4&&wav.Length>44+2*pcm.Length,"movie audio length");
                double power=0;
                for(int i=0;i<pcm.Length;i++){
                    int actual=BitConverter.ToInt16(wav,44+2*i);
                    if(Math.Abs(actual-pcm[i]*.5f*32767)>2)throw new InvalidDataException("Tie audio mismatch at "+i);
                    power+=pcm[i]*pcm[i];
                }
                Verify(power/pcm.Length>.00025,"audible tie cue");
            }finally{ApplyAudioSettings();}
            Debug.Log("FEEDBACK • tie audio in player and movie");
        }
        IEnumerator ImpactTest()
        {
            if(scenario=="impact")CheckCombatFeedback();
            if(scenario!="festival")yield return FightTest();
            profile.shortEffects=profile.reduced=false;profile.shake=0;profile.neon=true;profile.skin=0;profile.familiar=2;
            yield return SealProbe("seal-0",true);
            if(scenario=="festival")yield break;
            yield return SealProbe("seal-1",false);
            // WIN-8: pause a real zero-move replay before the first frame of its finale.
            int sealDeck=db.PlayIndex("verified-phong-an");
            Engine.Start(db,sealDeck,sealDeck,670426,0,null);
            var opening=Engine.Recorded();
            LoadReplay(new MatchFile{tape=opening,home=opening.decks[0].name,away=opening.decks[1].name,rival=1});
            Verify(endStep==0&&Board.winner==0&&waitingForSeal&&!stage.Busy,"winning opening hand");
            ToggleReview();yield return Frames(2);
            Verify(!playingReplay&&replayFrozen&&waitingForSeal&&!stage.Busy&&audioBus.Paused&&!audioBus.Performing,
                "pause before the opening finale holds picture and score");
            ToggleReview();yield return Frames(2);
            Verify(playingReplay&&!replayFrozen&&!waitingForSeal&&stage.SealShown&&!audioBus.Paused&&audioBus.Performing,
                "resume the pending finale");
            stage.CancelScene();
            // Behind the great scene nobody sees the companion. It has to cheer when the card lands.
            foreach(var clip in new[]{Arriving("fusion",true,"Triệu hồi Dung hợp"),Arriving("synchro",true,"Triệu hồi Đồng bộ")}){
                OpenProbe(clip);
                float cheer=-1;
                for(int n=0;n<900&&(playingReplay||stage.Busy);n++){
                    yield return Drawn;
                    if(cheer<0&&stage.SinceContact>=0)cheer=stage.pets[stage.Shot.side].CueAge;
                }
                Verify(Mathf.Abs(cheer-.32f)<.1f,"the companion jumps as the card lands "+clip.label+" "+cheer);
            }
            int caseNumber=0;
            foreach(string key in new[]{"hit-heavy","hit-final","heal"}){
                profile.familiar=caseNumber;profile.neon=true;profile.skin=caseNumber++%2;
                OpenProbe(key);
                yield return Drawn;
                Snap(key+"-before");
                int old=Board.sides[0].lp,last=old,seen=-1;
                int hits=0,warnings=0;
                bool warning=false;
                bool released=false,impact=false,settled=false,emptied=false;
                int checkedFrames=0;
                var marks=new[]{-.325f,-.094f,.053f,.133f,.253f,.32f,.454f};
                tollFrom=-1;G.Drawn+=WatchToll;
                for(int n=0;n<1350&&(playingReplay||stage.Busy);n++){
                    yield return Drawn;
                    Verify(!stage.SealShown,"wrong win cause");
                    bool visible=stage.FinishWarning>.01f;
                    if(visible&&!warning){
                        Verify(key=="hit-final"&&stage.StrikeAge<0,"decisive strike only");
                        warnings++;
                    }
                    warning=visible;
                    if(visible)Verify(!stage.DirectContact,"label hides the collision");
                    int current=stage.Points(0,Board.sides[0].lp);
                    Verify(Mathf.Abs(stage.Wear(0)-Mathf.Clamp01(1-current/8000f))<.0001f,"near wear "+key);
                    Verify(Mathf.Abs(stage.Wear(1)-Mathf.Clamp01(1-stage.Points(1,Board.sides[1].lp)/8000f))<.0001f,"far wear "+key);
                    Verify(key=="heal"?current>=last:current<=last,"counter direction "+key);
                    last=current;
                    if(!stage.Direct||!stage.Striking&&!stage.Finale)continue;
                    if(Board.rev!=seen){
                        seen=Board.rev;released=impact=settled=false;checkedFrames=0;
                    }
                    if(!settled&&stage.CounterTime>.49f){
                        Verify(stage.PeakBoard>.21f&&current<old&&current>Board.sides[0].lp,"impulse before count "+key+" rev="+seen+" peak="+stage.PeakBoard+" "+old+"/"+current+"/"+Board.sides[0].lp);
                        // The last blow creeps first. Any other has lost most of its points by now.
                        Verify(current>.8f*old==stage.Finale||key!="hit-final","the last points creep first "+old+"/"+current);
                        Snap(key+"-count-"+seen);
                        settled=true;old=Board.sides[0].lp;
                    }
                    if(stage.Finale){
                        if(stage.StrikeAge is >=2.95f and <3.04f){Verify(current==0,"no points left when the table goes "+current);emptied=true;}
                        continue;
                    }
                    Verify(stage.DefendingSeat==0,"correct defending side");
                    Verify(Vector2.Distance(stage.StrikeDestination,stage.DefendedUI(0))<.06f,"target anchored under shake");
                    if(checkedFrames<marks.Length&&stage.StrikeAge>=marks[checkedFrames]){
                        Snap(key+"-recoil-"+seen+"-"+checkedFrames);
                        checkedFrames++;
                    }
                    if(!released&&stage.ActionTime>=.405f){
                        Verify(current==old&&stage.EdgeIntensity(0)==0,"no early LP loss "+key);
                        Snap(key+"-dash-"+seen);released=true;
                    }
                    if(!impact&&stage.DirectContact){
                        Verify(stage.EdgeIntensity(0)>.2f&&stage.HasCrater&&stage.HasChips,"contact "+key);
                        Snap(key+"-hit-"+seen);impact=true;hits++;
                    }
                }
                G.Drawn-=WatchToll;
                CheckToll(key,key=="hit-final"?1.10f:1.20f);
                Verify(Board.rev==endStep&&stage.AtRest&&!stage.Busy&&stage.DefendingSeat<0,"settled "+key);
                Verify(hits==(key=="heal"?0:1)&&warnings==(key=="hit-final"?1:0),"impact and warning count "+key);
                Verify(settled==(key!="heal")&&emptied==(key=="hit-final"),"the count was seen "+key+" "+settled+" "+emptied);
                Snap(key+"-after");
                Debug.Log("LIFE "+key+" • hits "+hits+" • LP "+last+" • wear "+stage.Wear(0));
            }
            for(int seat=0;seat<2;seat++)for(int pet=0;pet<DuelFamiliar.Count;pet++)
                yield return PetImpact(pet,seat);
            Debug.Log("CONTACT • "+DuelFamiliar.Count+" companions • both seats");
            CoarseContact(ProbeMoment("hit-heavy"),0);
            CoarseContact(ProbeMoment("hit-final"),0,true);
            CoarseContact(Array.Find(reel.clips,c=>c.key=="direct"),1);
            foreach(int option in new[]{0,1,2,3}){
                profile.reduced=option==3;profile.shake=Math.Min(2,option);
                OpenProbe("hit-heavy");
                float peak=0;
                for(int n=0;n<440&&(playingReplay||stage.Busy);n++){
                    yield return Drawn;peak=Mathf.Max(peak,stage.PeakBoard);
                    if(option==3)Verify(!stage.HasCrater&&!stage.HasChips&&stage.EdgeIntensity(0)==0&&stage.FinishWarning==0,"reduced");
                }
                Verify(stage.AtRest&&!stage.Busy&&Board.rev==endStep,"reset "+option);
                Verify(option==0?peak>.4f:option==1?peak>.12f&&peak<.32f:peak==0,"camera amount "+peak+" "+option);
            }
            OpenProbe("seal-1");Step(1);
            for(int k=0;k<120&&stage.Busy;k++){yield return Drawn;Verify(!stage.SealHasFilm,"no film in reduced motion");}
            Verify(!stage.Busy&&!waitingForSeal&&Board.winner==1,"static seal win");
            yield return FinishTest();
        }
    }
}
