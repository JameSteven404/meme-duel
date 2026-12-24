using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Recreate a response window from legal moves. Even the two stress cases
        // with custom decks are ordinary tapes that Rust validates on resume.
        IEnumerator Scenario(string home,string away,uint seed,int first,int turn,int level=1)
        {
            var initial=Engine.Start(db,db.Preset(home),db.Preset(away),seed,first,null);
            for(int i=0;i<turn;i++){
                Verify(initial.state.rev==i&&!initial.state.Over,"scenario prefix "+i);
                initial=initial.state.actor==0?Engine.Play(i,initial.hint):Engine.Bot(i,level);
            }
            yield return InPosition(JsonUtility.FromJson<Tape>(Engine.Save()),level);
        }
        IEnumerator Fixture(string name)
        {
            var file=Path.Combine(Option("-duelCases"),name+".json");
            yield return InPosition(JsonUtility.FromJson<Tape>(File.ReadAllText(file)),1);
        }
        IEnumerator InPosition(Tape tape,int level)
        {
            var initial=Engine.Resume(tape);
            episode=-1;
            match=new MatchFile { episode=-1,first=tape.first,mine=0,rival=1,level=level,
                home=tape.decks[0].name,away=tape.decks[1].name,tape=tape };
            OpenMatch(initial,false);
            toastEnd=wait=0;
            Verify(canPlay&&Board.rev==tape.moves.Length,"resume at a decision");
            if(stage.Cutting)yield return NewTable();
            yield return Drawn;yield return Drawn;
        }
        Vector2 CardPoint(int index)
        {
            int count=Board.sides[0].hand.Length;
            var at=HandLayout.Center(0,count,index,isReview);
            // The outer cards of a full hand lie lower.
            return new Vector2(at.x,Mathf.Max(828,at.y-HandLayout.Height(0)*.5f+20));
        }
        IEnumerator ClickHand(int position)
        {
            int index=position-1;
            yield return HitPoint(CardPoint(index),"hand "+position);
            Verify(selectedZone==Zone.Hand&&selectedIndex==index,"specific hand position "+position);
        }
        // Model the same selection transition as Left/Right on a focused card.
        // Committing a method, entering a target or paying still requires a GUI click.
        IEnumerator NextMethod(int delta=1){
            SetMethod((moveGroup+delta+methods.Count)%methods.Count);
            yield return Drawn;
        }
        IEnumerator NextPayment(){
            SetPayment((paymentIndex+1)%methods[moveGroup].payment.Count);
            yield return Drawn;
        }
        void VerifyUnpaid(int revision)
        {
            Verify(overlay==Overlay.Materials&&Board.rev==revision&&!PaymentComplete&&
                !controls.Exists(c=>c.label==PaymentLabel()),"incomplete cost cannot be confirmed at "+revision);
        }
        IEnumerator OpenTwoTributes()
        {
            yield return DragSetup("silverback",2);
            var pair=Array.Find(reel.clips,c=>c.key=="silverback").tape.moves[2];
            yield return ClickHand(pair.from+1);
            int action=Array.IndexOf(Board.actions,pair);
            Verify(action>=0&&pair.material==10,"two-tribute summon offered");
            yield return Press(CommandKey(action));
            VerifyUnpaid(2);
        }
        IEnumerator TributeTest()
        {
            // The Hoyo opener first banishes from the grave, then sacrifices
            // exactly one of three named monsters while keeping the other two.
            var opening=practice.clips[db.Preset("hoyo")].tape;
            var tape=JsonUtility.FromJson<Tape>(JsonUtility.ToJson(opening));
            Array.Resize(ref tape.moves,4);
            yield return InPosition(tape,1);
            var special=opening.moves[4];
            yield return ClickHand(special.from+1);
            int take=Array.IndexOf(Board.actions,special);
            Verify(take>=0&&special.verb=="special"&&special.a>=0,"grave cost offered");
            for(int i=0;i<methods.Count&&!controls.Exists(c=>c.label==CommandKey(take));i++)yield return NextMethod();
            yield return Press(CommandKey(take));
            VerifyUnpaid(4);
            int banished=Board.sides[0].grave[special.a];
            yield return Press("Mộ "+(special.a+1));
            Verify(PaymentComplete&&Board.rev==4,"grave selection is reversible until confirmed");
            Snap("grave-cost");
            yield return Press("Mộ "+(special.a+1));
            VerifyUnpaid(4);
            yield return PayByCard(take);
            Verify(Board.rev==5&&match.tape.moves[4].Equals(special)&&Array.IndexOf(Board.sides[0].@out,banished)>=0,
                "banish the selected card once");
            yield return WaitForHuman(false);
            var summon=opening.moves[5];
            int call=Array.IndexOf(Board.actions,summon);
            Verify(call>=0&&summon.verb=="summon"&&summon.material==2,"single tribute offered");
            // Dropping on an occupied slot constrains the cost. Cancelling
            // must remove that constraint as well as the selected sacrifice.
            var occupied=stage.Find(Zone.Unit,0,1);
            yield return ShowDrag(CardPoint(summon.from),stage.Bounds(occupied).center);
            Verify(Offered("summon")==call&&!stage.HasPreview(occupied),"keep the occupant visible until payment");
            yield return Press("drop/"+call);
            VerifyUnpaid(5);
            Verify(WaitingForPayment&&ingredients.Count==1&&ingredients[0]==1,"only the reserved slot can be freed");
            yield return Press(CostSite(1));
            Verify(PaymentComplete&&Board.rev==5,"clicking a tribute is not a confirmation");
            yield return Press("Quay lại");
            Verify(!WaitingForPayment&&overlay==Overlay.None&&Board.rev==5,"cancel the reserved position");
            yield return Press(CommandKey(call));
            VerifyUnpaid(5);
            Verify(requiredCards==0&&ingredients.Count==3,"show three alternatives without a default");
            Snap("tribute-start");
            int keep=ingredients.Find(bit=>bit!=1);
            int retained=IngredientId(keep),paid=IngredientId(1);
            yield return Press(CostSite(keep));
            Verify(PaymentComplete&&requiredCards==(1UL<<keep),"one click selects the actual tribute");
            yield return Press("Đọc "+CostSite(keep));
            Verify(overlay==Overlay.Inspect&&inspectId==retained,"inspect selected tribute");
            var back=Control("Quay lại");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.Materials&&requiredCards==(1UL<<keep)&&Board.rev==5,"inspect without losing selection");
            // The way back stands under the words of the card, so the second click can land on a tribute or on the payment.
            foreach(var second in new[]{back,Control(PaymentLabel())}){
                yield return RepeatedClick(second);
                Verify(overlay==Overlay.Materials&&PaymentComplete&&requiredCards==(1UL<<keep)&&Board.rev==5,
                    "closing the reader twice cannot pay the selected tribute at "+second);
            }
            var selectedTile=Control(CostSite(keep));
            yield return Press(CostSite(keep));
            VerifyUnpaid(5);
            yield return RepeatedClick(selectedTile);
            Verify(PaymentComplete&&requiredCards==(1UL<<keep)&&Board.rev==5,"rapid same-tile toggles still work");
            yield return Press(CostSite(1));
            Verify(PaymentComplete&&requiredCards==summon.material&&Board.rev==5,"one click replaces a single tribute without paying");
            Snap("tribute-ready");
            var expected=Board.actions[PaymentTarget(selectedPayment)];
            yield return Press(PaymentLabel());
            Verify(Board.rev==6&&match.tape.moves[5].Equals(expected)&&expected.material==summon.material&&
                Board.sides[0].units[keep].id==retained&&Array.IndexOf(Board.sides[0].grave,paid)>=0,
                "only the selected monster was sacrificed");

            // Even a single legal pair needs both explicit selections.
            yield return OpenTwoTributes();
            int pairAction=picked;
            var pair=Board.actions[pairAction];
            yield return Press(CostSite(3));
            VerifyUnpaid(2);
            Verify(requiredCards==8,"second tribute was not filled in");
            Snap("tribute-partial");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.None&&Board.rev==2,"cancel partial tribute");
            yield return Press(CommandKey(pairAction));
            VerifyUnpaid(2);
            Verify(requiredCards==0,"cancel clears pending sacrifices");
            yield return PayByCard(pairAction);
            Verify(Board.rev==3&&match.tape.moves[2].Equals(pair),"confirmed both chosen sacrifices exactly once");
        }
        // The lit reply, then its way when the card has several.
        IEnumerator Answer()
        {
            int action=activations[reply].action;
            yield return Press(VerbLabel(action));
            if(ChainOpen&&HasCommands)yield return Press(CommandKey(action));
        }
        // A target is pressed where it lies. Only materials under a card have a list.
        IEnumerator PressTarget(int action)
        {
            if(TargetList)yield return Press(TargetText(action));
            else yield return HitPoint(DropBounds(action).center,TargetText(action));
        }
        IEnumerator RepeatedClick(Vector2 at)
        {
            probeRepeat=true;
            try{yield return HitPoint(at,"double click");}
            finally{probeRepeat=false;}
        }
        IEnumerator PaidReplyTest()
        {
            var guide=JsonUtility.FromJson<ChainStudy>(Resources.Load<TextAsset>("GameArt/chain-study").text);
            var tape=guide.prefix;
            yield return InPosition(tape,1);
            var pass=controls.Find(c=>c.label=="Không đáp trả").rect;
            yield return Press("Xem chuỗi");
            var back=controls.Find(c=>c.label=="Về bàn đấu").rect;
            var shared=back.center;
            Verify(Board.chain.Length==3&&!back.Overlaps(pass),
                "closing a three-link chain cannot land on the pass button");
            yield return HitPoint(shared,"Về bàn đấu");
            yield return RepeatedClick(shared);
            Verify(overlay==Overlay.None&&Board.rev==tape.moves.Length&&Board.chain.Length==3&&
                Array.Exists(Board.actions,a=>a.Equals(guide.counter)),"closing the chain twice cannot decline a reply");
            int start=guide.start+1;
            var deny=tape.moves[start];
            Array.Resize(ref tape.moves,start);
            yield return InPosition(tape,1);
            int choice=activations.FindIndex(c=>Board.actions[c.action].Equals(deny));
            Verify(ChainOpen&&choice>=0&&Board.sides[0].lp==8000,"Y U NO is available before replying");
            string key="ready/"+choice;
            var position=Control(key);
            if(activations.Count>1)yield return Press(key);
            int action=activations[choice].action;
            Verify(reply==choice&&CommandPrice(action)=="Trả 600 LP"&&Board.sides[0].lp==8000,
                "the price is visible before confirming Y U NO");
            probeRepeat=true;
            yield return DragEvent(CardPointer.Press,position);
            probeRepeat=false;
            Verify(carry==null&&reply==choice&&Board.rev==start&&Board.sides[0].lp==8000,
                "the repeated click cannot spend LP");
            G.Probe=noPointer;
            yield return Drawn;
            Snap("reply-price");
            yield return Answer();
            Verify(Board.rev==start+1&&match.tape.moves[start].Equals(deny)&&Board.sides[0].lp==7400,
                "an explicit reply spends exactly 600 LP once");
        }
        bool PassInTray=>controls.Exists(c=>c.label=="Không đáp trả"&&
            Drawer.Contains(c.rect.min)&&Drawer.Contains(c.rect.max));
        IEnumerator PeekLink(int number)
        {
            yield return Press("Mắt xích "+number);
            Verify(overlay==Overlay.Inspect&&inspectId==Board.chain[number-1].id,"correct response");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.Chain&&chainPage==(Board.chain.Length-number)/LinksPerPage,"return to chain");
        }
        IEnumerator DirectTargetTest()
        {
            var demo=Array.Find(reel.clips,c=>c.key=="direct");
            var tape=JsonUtility.FromJson<Tape>(JsonUtility.ToJson(demo.tape));
            int n=demo.step;
            var hit=tape.moves[n];
            Verify(hit.verb=="attack"&&hit.to<0,"direct test action");
            Array.Resize(ref tape.moves,n);
            yield return InPosition(tape,1);
            var attacker=stage.Find(Zone.Unit,0,hit.from);
            yield return HitPoint(stage.Bounds(attacker).center,"select attacker");
            if(!DirectChoice(out _))yield return NextMethod();
            Verify(DirectChoice(out int index)&&Board.actions[index].Equals(hit),"only advertised action can target a companion");
            for(int seat=0;seat<2;seat++){
                var meter=LifeFrame(seat);
                var point=stage.DefendedUI(seat);
                float gap=seat==0?meter.y-point.y:point.y-meter.yMax;
                Debug.Log("Seat "+seat+" point "+point+" gauge "+meter+" gap "+gap);
                Verify(point.x>meter.xMin-40&&point.x<meter.xMax-40&&gap>68&&gap<(seat==0?330:330),"life gauge beside companion "+seat);
            }
            Snap("aim-companion");
            G.Probe=LifeFrame(1).center;G.ProbeClick=true;
            yield return Drawn;
            Verify(!G.Consumed&&Board.rev==n&&picked==index,"noninteractive LP");
            G.ProbeClick=false;G.Probe=noPointer;
            yield return HitPoint(stage.DefendedUI(1),"direct companion");
            Verify(Board.rev==n+1&&stage.Striking&&stage.Direct&&stage.DefendingSeat==1,"chosen direct attack");
            for(int i=0;i<180&&stage.Striking;i++){
                Verify(Vector2.Distance(stage.DefendedUI(1),stage.StrikeDestination)<.06f,"response and impact stay aligned");
                if(stage.StrikeAge>=.14f){Snap("companion-recoil");break;}
                yield return Drawn;
            }
            Verify(stage.DirectContact,"target connected");
            stage.CancelScene();
            Verify(stage.AtRest&&stage.DefendingSeat<0,"cancel releases brace");
            stage.podiums[1].gameObject.SetActive(false);
            try{
                var fallback=stage.DefendedUI(1);
                Verify(Mathf.Abs(fallback.x-800)<1&&fallback.y<48,"seat without companion");
            }finally{stage.podiums[1].gameObject.SetActive(true);}
        }
        // Commands, refusals and the phase seal now sit on or beside the field.
        // A press there must never reach the card or the next phase underneath.
        IEnumerator LayoutTest()
        {
            yield return Scenario("cs","one-piece",11170,1,4);
            for(int i=1;i<=Board.sides[0].hand.Length;i++){
                yield return ClickHand(i);
                if(!HasCommands)continue;
                var strip=CommandArea;
                Verify(strip.xMin>=311.5f&&strip.xMax<=1288.5f&&!strip.Overlaps(ChosenCard),"commands beside hand "+i);
            }
            yield return ClickHand(5);
            var command=Control(CommandKey(picked));
            yield return HitPoint(command,"command with a target");
            Verify(choosingTarget&&Board.rev==4,"command opens the target choice");
            toastEnd=0;
            yield return RepeatedClick(command);
            Verify(choosingTarget&&Board.rev==4&&!HasToast,"a double click on a command cannot choose its target");
            StopTargeting();GUIReset();yield return Drawn;
            yield return Press("Khu loại");
            Verify(overlay==Overlay.Pile&&pileZone==Zone.Out&&pileSide==0,"own banished pile");
            yield return Press("Quay lại");
            yield return Press("Gợi ý nước đi   [H]");
            Verify(isHint&&(CardHint||PhaseHint)&&Verb("end")>=0,"a hint while the turn can end");
            Back();yield return Drawn;
            Verify(!isHint&&!PhaseMenu&&Board.rev==4,"hint closed");
            Verify(Verb("battle")>=0,"battle can start");
            // The first press opens the choice, so a double click on the disc never leaves the phase.
            yield return HitPoint(Seal,"phase disc");
            Verify(PhaseMenu&&Board.phase=="main","the disc only opens the choice");
            yield return RepeatedClick(Seal);
            Verify(Board.phase=="main"&&Board.rev==4,"a double click on the disc cannot leave the phase");
            phaseMenu=null;yield return Drawn;
            yield return HitPoint(Seal,"phase disc");
            var way=Control("Vào giao tranh");
            yield return Press("Vào giao tranh");
            Verify(Board.phase=="battle","the choice starts the battle phase");
            stage.CancelScene();yield return Drawn;
            Verify(NextPhase()>=0&&canPlay,"the disc is ready again");
            G.Probe=way;G.ProbeClick=probeRepeat=true;yield return Drawn;
            probeRepeat=G.ProbeClick=false;G.Probe=noPointer;yield return Drawn;
            Verify(Board.phase=="battle"&&!PhaseMenu,"a double click on the choice cannot skip the battle phase");
            yield return ClickHand(1);
            Verify(!HasCommands,"hand is closed during battle");
            bool told=false;
            G.Drawn=(source,_,_,_)=>told|=source==Unavailable();
            yield return Drawn;yield return Drawn;
            G.Drawn=null;
            Verify(told,"say why the card stays closed");
            Snap("refusal");
            GUIReset();yield return Drawn;
        }
        // The pass button promises a loss. Let real attacks through and compare.
        void PassPromises()
        {
            int kept=0,fallen=0,hurt=0,silent=0,last=0,trade=0,doomed=0,shields=0;
            Board near=null;
            Packet LetThrough(Board b,int pass,string at)
            {
                bool told=Foresee(b,out int loss,out bool falls,out bool defeat);
                if(b.chain[0].to>=0)near??=b;
                int to=b.chain[0].to,from=b.chain[0].from,lp=b.sides[0].lp;
                var hit=b.sides[1].units[from];
                bool shield=to>=0&&b.sides[0].units[to].shield;
                var after=Engine.Play(b.rev,pass);
                int lost=0,gone=0,popped=0;bool died=false;
                foreach(var c in after.state.cues){
                    if(c.side!=0){died|=c.kind=="break"&&c.slot==from;continue;}
                    if(c.kind=="damage")lost+=c.n;
                    if(c.kind=="break")gone++;
                    if(c.kind=="shield"&&c.id>=0)popped++;
                }
                if(died&&!hit.muted&&db.cards[hit.id].skill=="Last")last++;
                if(died&&!hit.muted&&db.cards[hit.id].skill=="Trade")trade++;
                if(!told){silent++;return after;}
                // Every card and every point counts, wherever it was lost.
                Verify(lost==Math.Min(lp,loss)&&gone==(falls&&!shield?1:0)&&popped==(falls&&shield?1:0),
                    "pass promise "+at+": "+loss+" "+falls+", happened "+lost+" "+gone+" "+popped);
                Verify(defeat==(after.state.winner==1),"promised defeat "+at+": "+defeat+", winner "+after.state.winner);
                kept++;if(falls)fallen++;if(loss>0)hurt++;if(defeat)doomed++;shields+=popped;
                return after;
            }
            // Both sides close to nothing. No sampled duel gets there, so the numbers are set by hand.
            bool Doomed(string striker,int power,int value,int theirs,int ours)
            {
                var b=JsonUtility.FromJson<Board>(JsonUtility.ToJson(near));
                var blow=b.chain[0];
                b.sides[0].lp=ours;b.sides[1].lp=theirs;
                b.sides[1].units[blow.from]=new Fighter{id=db.Id(striker),atk=power};
                b.sides[0].units[blow.to]=new Fighter{id=db.Id("TG-01"),atk=value};
                Foresee(b,out _,out _,out bool defeat);
                return defeat;
            }
            // Decks whose monsters still strike when they fall.
            var strike=new List<int>();
            foreach(string skill in new[]{"Last","Trade"})for(int i=0;i<db.decks.Length;i++)
                if(Array.Exists(db.decks[i].main,code=>db.cards[db.Id(code)].skill==skill))strike.Add(i);
            for(int game=0;game<24+strike.Count*4;game++){
                int away=game<24?(game*7+3)%db.decks.Length:strike[game%strike.Count];
                var p=Engine.Start(db,game%db.decks.Length,away,(uint)(9100+game),game%2,null);
                for(int n=0;n<260&&!p.state.Over;n++){
                    var b=p.state;
                    if(b.actor==0){
                        int pass=Struck(b)?Array.FindIndex(b.actions,a=>a.verb=="pass"):-1;
                        p=pass<0?Engine.Play(b.rev,p.hint):LetThrough(b,pass,game+"/"+n);
                        continue;
                    }
                    // The computer never runs into a stronger monster. A person may.
                    if(b.phase=="battle"&&b.active==1&&b.chain.Length==0){
                        string saved=null;
                        for(int i=0;i<b.sides[1].units.Length;i++)for(int j=0;j<b.sides[0].units.Length;j++){
                            var hit=b.sides[1].units[i];var mine=b.sides[0].units[j];
                            if(hit.id<0||hit.hidden||hit.muted||hit.guard||hit.used||mine.id<0||mine.hidden||mine.guard||mine.atk<hit.atk||
                                db.cards[hit.id].skill!="Last"&&db.cards[hit.id].skill!="Trade")continue;
                            saved??=Engine.Save();
                            var tape=JsonUtility.FromJson<Tape>(saved);
                            Array.Resize(ref tape.moves,tape.moves.Length+1);
                            tape.moves[tape.moves.Length-1]=new Move{verb="attack",from=i,to=j,a=-1,b=-1,via=-1};
                            Packet rash;
                            try{rash=Engine.Resume(tape);}catch(Exception e){Debug.Log("Not legal • "+e.Message);continue;}
                            int pass=rash.state.actor==0&&Struck(rash.state)?Array.FindIndex(rash.state.actions,a=>a.verb=="pass"):-1;
                            if(pass>=0)LetThrough(rash.state,pass,game+"/"+n+" rash "+i+" "+j);
                        }
                        if(saved!=null)Engine.Resume(JsonUtility.FromJson<Tape>(saved));
                    }
                    p=Engine.Bot(b.rev,1);
                }
            }
            Debug.Log("Pass promises • "+kept+" kept, "+fallen+" cards, "+hurt+" losses, "+doomed+" defeats, "+shields+" shields, "+silent+" not promised, "+last+" and "+trade+" parting strikes");
            Verify(doomed>0,"at least one promised defeat came true");
            Verify(!Doomed("CK-02",1500,2000,500,700),"both sides fall when a losing attacker strikes back");
            Verify(Doomed("CE1-BR1",1600,800,600,800),"a rival healed by the blow outlives the parting strike");
            Verify(!Doomed("CE1-BR1",1600,800,100,800),"the parting strike still takes a rival with little left");
            Verify(kept>=30&&fallen>=10&&hurt>=10&&last>0&&trade>0,"enough attacks were let through "+kept+" "+fallen+" "+hurt+" "+last+" "+trade);
        }
        IEnumerator TacticsTest()
        {
            PassPromises();
            profile.reduced=false;profile.coach=true;
            yield return Scenario("meo","ai-hoi",105,0,0);
            Hint(true);yield return Drawn;
            Verify(isHint&&reasonHint!=null&&selectedId==db.Id("MM-01"),"coaching");
            yield return NextMethod();
            Verify(!isHint&&reasonHint==null&&Board.actions[picked].guard,"stale advice removed");

            yield return Scenario("cs","one-piece",11170,1,4);
            yield return ClickHand(5);
            int ground=AimAt(Zone.Ground,1,0);
            Verify(ground>=0&&Aim(ground)==Target.Ground&&Board.actions[ground].to==5,"target field spell");
            Verify(selectedId==db.Id("CS17")&&TargetText(ground).Contains("Phép sân"),"target label");
            var cast=Board.actions[ground];
            yield return Press(CommandKey(picked));
            Verify(choosingTarget&&Board.rev==4,"choose a field target first");
            yield return Drawn;
            Snap("ground");
            yield return HitPoint(stage.Bounds(stage.Find(Zone.Ground,1,0)).center,"enemy field spell");
            Verify(Board.rev==5&&match.tape.moves[4].Equals(cast),"field click commits field target");

            yield return Scenario("doraemon","dau-do",10252,0,4);
            yield return ClickHand(1);
            int grave=AimAt(Zone.Grave,0,-1);
            Verify(grave>=0&&Board.actions[grave].to==1&&AimAt(Zone.Grave,0,0)==-1,"card deeper in grave");
            string revived=db.Name(Board.sides[0].grave[1]);
            Snap("grave");
            yield return Press(CommandKey(picked));
            Verify(overlay==Overlay.Pile&&choosingTarget,"choose a grave target first");
            Snap("revive");yield return Press(revived);
            Verify(Board.rev==5&&match.tape.moves[4].to==1,"grave click commits the selected index");

            yield return LayoutTest();
            yield return TributeTest();
            yield return Scenario("pokemon","vtuber",14094,0,0);
            yield return ClickHand(3);
            for(int i=0;i<6&&Board.actions[picked].verb!="set";i++)yield return NextMethod();
            Verify(Board.actions[picked].verb=="set","set first copy of ritual");
            yield return Press(CommandKey(picked));
            Verify(Board.sides[0].supports[2].id==db.Id("PK13"),"auto-set one ritual");
            yield return WaitForHuman(false);
            yield return ClickHand(2);
            Verify(selectedId==db.Id("PK16")&&Cost(picked).Contains("Phép tay 4"),"remaining copy in hand");
            Snap("via-hand");
            Verify(methods.Count==2,"copies of one spell do not duplicate the stance menu");
            int reserveCost=methods[moveGroup].payment.FindIndex(g=>Board.actions[g[0]].reserve);
            Verify(reserveCost>=0,"reserve copy is available");
            yield return Press(CommandKey(picked));
            VerifyUnpaid(1);
            var fromTable=Board.actions[PaymentTarget(reserveCost)];
            for(int i=0;i<64;i++)if((fromTable.material&(1UL<<i))!=0)yield return Press(CostSite(i));
            VerifyUnpaid(1);
            Verify(requiredCards==fromTable.material&&paymentCount.Contains("Phép 0 / 1"),"ingredients alone do not select a spell copy");
            Snap("ritual-source");
            yield return Press(ViaSite(fromTable));
            Verify(PaymentComplete&&Board.actions[PaymentTarget(selectedPayment)].reserve,"choose the set copy by location");
            yield return Press(ViaSite(fromTable));
            VerifyUnpaid(1);
            Verify(selectedSpell<0&&requiredCards==fromTable.material,"remove just the chosen spell");
            yield return Press(ViaSite(fromTable));
            Verify(PaymentComplete&&paymentCount.Contains("Phép 1 / 1"),"the original spell can be reselected");
            yield return Press("Phép tay 4");
            Verify(PaymentComplete&&!Board.actions[PaymentTarget(selectedPayment)].reserve&&requiredCards==fromTable.material&&
                Board.rev==1,"switch to the copy in hand without losing materials or paying");
            yield return Press("Quay lại");
            SetPayment(reserveCost);yield return Drawn;
            Verify(Cost(picked).Contains("Phép úp 3"),"reserve spell origin");
            Snap("via-table");
            yield return Press(CommandKey(picked));
            yield return Press("Đọc Phép úp 3");
            Verify(overlay==Overlay.Inspect&&inspectId==db.Id("PK13"),"reserve spell details");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.Materials,"return from inspection");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.None&&Board.rev==1,"preview does not act");
            int asUnit=picked;
            // The commands stand over this slot, but the space beside a disc still belongs to the card.
            var paired=stage.Bounds(stage.Find(Zone.Back,0,2));
            var gapAt=new Vector2(CommandArea.x+12,CommandArea.y+40);
            Verify(paired.Contains(gapAt),"the commands stand over the paired spell");
            yield return HitPoint(gapAt,"paired spell");
            Verify(asUnit==picked&&selectedZone==Zone.Back,"transition from ritual to its supporting spell");
            yield return ClickHand(2);
            Verify(asUnit==picked,"back to the same ritual preserves the actual cost");

            yield return Scenario("brainrot","ai-hoi",2466,1,5);
            yield return ClickHand(2);
            var old=Board.actions[picked];
            Verify(selectedId==db.Id("BR-15")&&old.to==5&&old.verb=="merge","fusion into left shared slot");
            yield return NextPayment();
            var alternate=Board.actions[picked];
            Verify(alternate.material!=old.material&&alternate.to==5,"changing cost preserves destination");
            yield return NextMethod();
            var guard=Board.actions[picked];
            Verify(guard.guard&&guard.to==5&&guard.material==alternate.material,"guard preserves material");
            yield return NextPayment();
            var again=Board.actions[picked];
            yield return NextMethod(-1);
            Verify(!Board.actions[picked].guard&&Board.actions[picked].to==again.to&&
                Board.actions[picked].material==again.material,"attack preserves material");
            int previous=picked;
            yield return Press(CommandKey(picked));Snap("material");
            Verify(materialOptions.Count>1&&ingredients.Count>1,"several legal costs");
            int other=ingredients.FindIndex(x=>(Board.actions[previous].material&(1UL<<x))==0);
            Verify(other>=0,"alternative available");
            int bit=ingredients[other];
            yield return Press(CostSite(bit));
            Verify(requiredCards==(1UL<<bit)&&picked==previous,"select one material without spending");
            foreach(int i in materialOptions)Verify((Board.actions[PaymentTarget(i)].material&requiredCards)!=0,"only compatible costs");
            Snap("narrowed");
            yield return Press("Lá được gọi");
            Verify(inspectId==db.Id("BR-E4"),"spell shows the summoned monster");
            yield return Press("Quay lại");
            int proposal=PaymentTarget(selectedPayment);
            yield return PayByCard(proposal);
            Verify(picked==proposal&&picked!=previous&&Board.rev==5&&overlay==Overlay.None,"preview before play");
            Verify(Board.actions[picked].to==5,"chosen slot kept");
            Snap("proposed");
            yield return Press("Bộ phụ");
            yield return Press(db.Name(db.Id("BR-E4")));
            Verify(picked==proposal&&selectedZone==Zone.Extra,"same payment viewed from the boss");
            yield return ClickHand(2);
            Verify(picked==proposal,"same payment viewed from the spell");
            var chosen=Board.actions[picked];
            yield return Press(CommandKey(picked));
            Verify(overlay==Overlay.Materials,"fusion payment is never implicit");
            yield return PayByCard(proposal);
            if(choosingTarget)yield return PressTarget(picked);
            Verify(Board.rev==6&&match.tape.moves[5].Equals(chosen),"committed exact fusion");

            yield return Scenario("toang","cs",35,0,14);
            Verify(PassInTray,
                "coached pass stays in the tray beside the legal replies");
            Verify(OpeningAction().Contains("Ô chung trái")&&OpeningAction().Contains("Ô quái 3")&&
                OpeningAction().Contains(db.Name(db.Id("TG-08"))),"attack threat uses public target");
            yield return Press("Tạm dừng");
            yield return Press("Giảm chuyển động");
            Verify(profile.reduced&&stage.reduced&&stage.Shake==0,"pause can silence movement before replying");
            Snap("quiet");
            yield return Press("TIẾP TỤC");
            yield return Drawn;
            Verify(canPlay&&Board.rev==14&&ChainOpen,"quiet mode retains response");
            Snap("reply-quiet");
            // The longest names still leave the question inside its tray, with both numbers.
            var blow=Board.chain[0];
            var hitter=Board.sides[1].units;var struck=Board.sides[0].units;
            int longest=0,fromId=hitter[blow.from].id,toId=struck[blow.to].id,said=0;
            for(int k=0;k<db.cards.Length;k++)if(db.cards[k].atk>0&&db.Name(k).Length>db.Name(longest).Length)longest=k;
            hitter[blow.from].id=struck[blow.to].id=longest;
            bool inside=true;
            G.Drawn=(source,_,area,_)=>{
                if(!source.EndsWith("… "+hitter[blow.from].atk,StringComparison.Ordinal)&&!source.EndsWith("… "+struck[blow.to].atk,StringComparison.Ordinal))return;
                said++;inside&=area.xMin>=Drawer.xMin&&area.xMax<=Drawer.xMax;
            };
            yield return Drawn;yield return Drawn;
            G.Drawn=null;Snap("reply-long");
            hitter[blow.from].id=fromId;struck[blow.to].id=toId;
            Verify(said>=2&&inside,"long names stay inside the reply tray "+said);
            yield return Press("Tạm dừng");
            yield return Press("Giảm chuyển động");
            yield return Press("TIẾP TỤC");
            Verify(!stage.reduced&&canPlay&&ChainOpen&&Board.rev==14,"pause toggle preserves reply window");
            yield return Press("drawer/fold");yield return Drawn;
            Verify(!controls.Exists(c=>c.label=="Không đáp trả")&&canPlay&&Board.rev==14,"folding the tray uncovers the hand without passing");
            Snap("folded");
            yield return ClickHand(1);
            Verify(Board.rev==14,"the uncovered hand can be read during a reply");
            GUIReset();yield return Drawn;
            yield return Press("drawer/fold");yield return Drawn;
            Verify(controls.Exists(c=>c.label=="Không đáp trả"),"the tray opens again");
            Snap("threat");
            OpenChain();yield return Drawn;Snap("attack");
            yield return PeekLink(1);yield return Press("Về bàn đấu");
            Verify(Board.rev==14&&overlay==Overlay.None,"view only");
            int reply=activations[0].action;
            Verify(Board.actions[reply].verb!="pass"&&Drawer.Contains(Control(VerbLabel(reply))),"the reply waits beside the pass button");
            Verify(CommandNote(reply).Contains(db.Name(db.Id("TG-08")))&&CommandNote(reply).Contains(DuelLanguage.Display("Ô quái 3")),
                "quick spell names its fixed target before activation");
            yield return Press("ready/0");
            Verify(overlay==Overlay.Inspect&&Board.rev==14,"the only reply card opens for reading, it is not played");
            yield return Press("Quay lại");
            Verify(ChainOpen&&Board.rev==14,"response held");
            Snap("answer");
            yield return Answer();
            Verify(Board.rev==15,"commit reply");

            yield return PaidReplyTest();
            yield return DirectTargetTest();
            yield return Fixture("direct");
            Verify(OpeningAction().Contains("trực tiếp"),"direct attack");
            Snap("direct");
            yield return Scenario("ai-hoi","brainrot",86452324,0,11);
            Verify(OpeningAction().Contains("phép Dung hợp")&&OpeningAction().Contains(db.Name(db.Id("BR-15"))),"fusion spell visible");
            Snap("fusion");
            yield return Press("Không đáp trả",1);
            Verify(stage.Materials.Count==3&&stage.Materials[0]==db.Id("CE1-BR4")&&stage.Materials[1]==db.Id("RL6")&&
                stage.Materials[2]==db.Id("BR-02"),"AI material includes the card publicly paid from hand");
            Verify(stage.SummonedCode=="BR-E3","merge shows the result, not the enabling spell");
            yield return Scenario("sekai","toang",80491625,0,8,2);
            Verify(OpeningAction().Contains("phép Nghi lễ")&&OpeningAction().Contains(db.Name(db.Id("TG-13"))),"ritual spell visible");
            Snap("ritual");
            yield return Press("Không đáp trả",1);
            Verify(stage.Materials.Count==2&&stage.Materials[0]==db.Id("TG-08")&&stage.Materials[1]==db.Id("TG-12"),
                "true ritual hand costs after resuming a chain");
            Verify(stage.SummonedCode=="TG-11","ritual result");
            for(int i=0;i<180&&stage.Elapsed<.55f;i++)yield return Drawn;
            Snap("enemy-ritual");
            yield return Fixture("chain");
            Verify(Board.chain.Length==9&&ResolutionOrder(9)=="#9 → #8 → #7 → … → #1","long chain active");
            Verify(PassInTray,"pass stays available for a long chain");
            Snap("nine-prompt");
            yield return Press("Xem chuỗi");
            Verify(chainPage==0&&controls.Find(c=>c.label=="Mắt xích 9").rect.y<
                controls.Find(c=>c.label=="Mắt xích 8").rect.y&&!controls.Exists(c=>c.label=="Mắt xích 1"),
                "show pending links from newest to oldest");
            Snap("chain9");
            G.Probe=controls.Find(c=>c.label=="Mắt xích 9").rect.center;
            yield return Drawn;Snap("chain-hover");G.Probe=noPointer;
            yield return PeekLink(9);
            yield return Press("Sau",0);yield return PeekLink(1);Snap("chain1");
            yield return Press("Về bàn đấu");
            Verify(Board.rev==20&&overlay==Overlay.None,"chain dismissed");

            yield return Fixture("payments");
            yield return ClickHand(6);
            for(int i=0;i<12;i++){
                if(methods[moveGroup].payment.Count==120)break;
                yield return NextMethod();
            }
            Verify(methods[moveGroup].payment.Count==120&&Board.actions.Length==1296,"all 120 costs");
            yield return Press(CommandKey(picked));
            VerifyUnpaid(5);
            Verify(ingredients.Count==10&&ingredientPage==0&&materialOptions.Count==120,"ten physical cards for 120 costs");
            Snap("cost120");
            yield return Press("Sau");
            Verify(ingredientPage==1,"second page of material cards");
            int required=ingredients[9];
            yield return Press(CostSite(required));
            int next=ingredients[8];
            Verify(ingredientPage==1&&controls.Exists(c=>c.label==CostSite(next)),"other cards stay in place");
            yield return Press(CostSite(next));
            Verify(requiredCards==((1UL<<required)|(1UL<<next))&&materialOptions.Count==8,"intersection of two costs");
            VerifyUnpaid(5);
            Snap("cost8");
            yield return Press("Trước");
            yield return Press(CostSite(ingredients[0]));
            Verify(PaymentComplete&&materialOptions.Count==1&&Board.rev==5,"cross-page selection determines one legal cost");
            int row=selectedPayment;
            int proposed=PaymentTarget(row);
            Verify(Board.actions[proposed].material==requiredCards,"pay only the three named cards");
            Snap("cost-ready");
            yield return Press("Bỏ chọn");
            VerifyUnpaid(5);
            Verify(requiredCards==0&&materialOptions.Count==120,"clear all material selections across both pages");
            yield return PayByCard(proposed);
            Verify(paymentIndex==row&&picked==proposed&&Board.rev==5,"same cost in either selection order, awaiting a slot");
            // With the current Tuner the eleventh card is drawn on move 63.
            yield return Scenario("phong-an","khoi",12,0,63);
            Verify(Board.sides[0].hand.Length==11,"wide hand");
            for(int i=1;i<=11;i++)yield return ClickHand(i);
            Snap("wide");
            G.Probe=CardPoint(9);yield return Frames(20);
            var beside=handPoses[0][9];
            Verify(cardUnderPointer==Board.sides[0].hand[9]&&!CommandArea.Overlaps(new Rect(beside.at-beside.size*.5f,beside.size)),
                "a neighbour does not rise under the open commands");
            Snap("beside");G.Probe=noPointer;
            yield return Press("Kết thúc lượt",1);
            if(overlay==Overlay.EndTurn)yield return Press("Kết thúc lượt");
            yield return WaitForHuman(false);
            Verify(Board.phase=="discard"&&Board.sides[0].hand.Length==11,"force hand limit");
            int discardAt=Board.rev;
            yield return ClickHand(11);Snap("discard");
            yield return Press("Bỏ xuống mộ");
            Verify(Board.sides[0].hand.Length==10&&match.tape.moves[discardAt].from==10,"discard rightmost card");
            yield return Scenario("doraemon","ai-hoi",137,0,18);
            var begin=Engine.Review(match.tape,17);
            stage.Play(begin.state,Board,null,true);
            yield return ClickHand(1);
            Verify(stage.Busy,"selection while a new turn animates");
            string graveName=db.Name(Board.sides[0].grave[2]);
            yield return HitPoint(stage.Bounds(stage.Find(Zone.Grave,0,0)).center,"open grave during draw");
            Verify(stage.Busy&&overlay==Overlay.Pile,"frozen draw");
            yield return Press("Quay lại");
            Verify(Board.rev==18,"viewing the pile during transition never commits a move");
            stage.CancelScene();yield return Drawn;
            yield return Press(CommandKey(picked));
            yield return Press(graveName);
            Verify(Board.rev==19&&match.tape.moves[18].to==2,"confirmed during draw");
            yield return Scenario("mixi","naruto",171,0,1);
            Verify(Verb("special")>=0,"special opportunity");
            yield return Press("Kết thúc lượt",1);
            Verify(overlay==Overlay.EndTurn,"warn before leaving a possible special");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.None&&Board.rev==1,"cancelled end");
            Debug.Log("Tactics PASS • "+clicks+" clicks • targeted casts, stance, materials, chain, wide hand");
        }
    }
}
