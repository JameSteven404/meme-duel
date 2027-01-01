using System;
using System.Collections;
using UnityEngine;
using static MemeDuel.G;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Shared by the short automated test and the narrated-by-actions take.
        // Replays establish repeatable decision points, then all choices are
        // made through the same on-screen controls as the Windows player.
        void CheckSlotGeometry()
        {
            for(int seat=0;seat<2;seat++){
                foreach(var row in new[]{Zone.Unit,Zone.Back}){
                    var first=stage.SlotBounds(stage.Find(row,seat,0));
                    float previous=0;
                    for(int i=0;i<5;i++){
                        var slot=stage.Find(row,seat,i);
                        var r=stage.SlotBounds(slot);
                        Verify(Mathf.Abs(first.width-r.width)<.02f&&Mathf.Abs(first.height-r.height)<.02f&&
                            Mathf.Abs(first.y-r.y)<.02f&&r.x>previous,"five separate aligned "+row+" cells");
                        previous=r.xMax;
                    }
                }
            }
            foreach(var cell in stage.slots){
                if(cell.zone!=Zone.Unit&&cell.zone!=Zone.Back)continue;
                var r=stage.SlotBounds(cell);
                foreach(bool guard in new[]{false,true}){
                    var paper=stage.PrintBounds(cell,guard);
                    Verify(r.x+(Stone?-3:1)<paper.x&&r.xMax-(Stone?-3:1)>paper.xMax&&r.y-(Stone?9:-1)<paper.y&&r.yMax-(Stone?-3:1)>paper.yMax,
                        "card fully inside slot "+cell.zone+" "+cell.side+" "+cell.index+" "+guard);
                    Verify((paper.center-r.center).sqrMagnitude<(Stone?36:16),"card centred");
                }
            }
        }
        IEnumerator Demonstrate(string key,int column=-1)
        {
            if(recording)yield return ShowControl(key,column,15,8);
            else yield return Press(key,column);
            // A match opens only once its page is covered.
            while(passage?.enter!=null)yield return Drawn;
        }
        IEnumerator Observe(string key,int duration=36)
        {
            if(recording)yield return Frames(duration);
            else{yield return Frames(3);Snap(key);}
        }
        IEnumerator TrialStyle(string label,bool local)
        {
            int index=controls.FindIndex(v=>v.label==label&&(v.rect.x>1600-DuelStage.ChoicePanel)==local);
            Verify(index>=0,"field picker control "+label);
            var target=controls[index].rect.center;
            if(recording)yield return Follow(target,label,16,8);
            else yield return HitPoint(target,label);
            yield return NewTable();
        }
        // A new stone appears a moment after the choice, when its painters are done.
        IEnumerator NewTable()
        {
            for(float end=Time.realtimeSinceStartup+30;stage.Cutting&&Time.realtimeSinceStartup<end;)yield return Drawn;
            Verify(!stage.Cutting,"the chosen stone reaches the table");
        }
        IEnumerator ShowDrag(Vector2 from,Vector2 to)
        {
            if(recording){tip=from;cursorOpacity=1;Probe=from;yield return Frames(12);tapFrame=frame;tapAt=from;}
            yield return DragEvent(CardPointer.Press,from);
            if(recording){
                for(int step=1;step<24;step++){
                    float t=Mathf.SmoothStep(0,1,step/24f);
                    tip=Vector2.Lerp(from,to,t);
                    Probe=tip;cardProbe=CardPointer.Move;
                    yield return Drawn;
                }
                tip=to;
            }
            yield return DragEvent(CardPointer.Move,to);
            yield return Frames(recording?16:2);
            yield return DragEvent(CardPointer.Release,to);
        }
        IEnumerator SettleTable()
        {
            for(int i=0;i<750&&stage.Busy;i++)yield return Drawn;
            Verify(!stage.Busy,"input available after resolution");
            yield return Frames(3);
        }
        IEnumerator ShowReadbacks()
        {
            if(recording)Mark("Xem bộ ban đầu và nguồn thay đổi");
            int rev=Board.rev;
            yield return Demonstrate("Tạm dừng");
            yield return Demonstrate("Xem bộ của bạn");
            Verify(overlay==Overlay.Roster&&roster.main.Length>=40&&!seeExtra&&members.Count>0,"deck at match start");
            int total=0,last=-1;
            foreach(var member in members){
                Verify(member.id>last,"initial roster groups prints, no draw order");
                last=member.id;total+=member.count;
            }
            Verify(total==roster.main.Length,"all copies in the starting list");
            yield return Observe("initial-list",54);
            if(!recording){
                int first=members[0].id;
                yield return Press("Đọc "+db.cards[first].original.code);
                Verify(overlay==Overlay.Inspect&&inspectId==first,"read an entry from the submitted list");
                yield return Press("Quay lại");
                Verify(overlay==Overlay.Roster&&members.Count>0,"return to list after card detail");
            }
            yield return Demonstrate("Quay lại");
            Verify(overlay==Overlay.Pause,"return to pause after starting list");
            yield return Demonstrate("TIẾP TỤC");
            Verify(overlay==Overlay.None&&Board.rev==rev,"no card played while reading deck");

            yield return Reach("a summon from the extra deck",p=>Turn(p)&&Array.Exists(p.view.actions,a=>a.act is "synchro" or "xyz"));
            int id=Array.Find(Picks,a=>a.act is "synchro" or "xyz").id;
            yield return Demonstrate("Bộ phụ");
            yield return Demonstrate(db.Name(id));
            yield return Observe("extra-card",23);
            yield return Demonstrate(PickLabel(methods[0]));
            // The rest of the summon follows the advice: what it costs, its place and how it stands.
            for(int k=0;k<40&&!history.Exists(h=>h.id==id&&h.paid?.Length>1);k++){
                yield return Decided();
                if(FreeTurn&&k>0)break;
                Answer(Engine.Hint());
            }
            yield return Decided();
            Verify(Array.Exists(Board.sides[0].units,u=>u.id==id),"summoned from the extra deck");
            yield return Demonstrate("Nhật ký");
            yield return Observe("journal",41);
            yield return Demonstrate("log-paid/"+history.FindLastIndex(h=>h.id==id&&h.paid?.Length>1));
            Verify(overlay==Overlay.Log&&logFocus>=0&&history[logFocus].id==id&&
                history[logFocus].paid?.Length>1,"public materials attached to the right summon");
            yield return Observe("journal-paid",63);
            if(!recording){
                yield return Press("log-material/0");
                Verify(overlay==Overlay.Inspect&&inspectId==history[logFocus].paid[0].id,"material card detail");
                yield return Press("Quay lại");
                Verify(overlay==Overlay.Log&&logFocus>=0,"material list retained");
            }
            yield return Demonstrate("Trở lại nhật ký");
            yield return Demonstrate("Quay lại");
            int marked=-1;
            yield return Reach("a monster under an effect",p=>Turn(p)&&(marked=Array.FindIndex(p.state.sides[0].units,u=>u.id>=0&&!u.hidden&&Array.Exists(u.marks,m=>m.id>=0)))>=0);
            marked=Array.FindIndex(Board.sides[0].units,u=>u.id>=0&&!u.hidden&&Array.Exists(u.marks,m=>m.id>=0));
            id=Board.sides[0].units[marked].id;rev=Board.rev;
            yield return Demonstrate("Trạng thái sân");
            Verify(overlay==Overlay.Status&&statusSeat==0&&statusUnits.Contains(marked),"visible affected unit");
            FocusStatus(marked);yield return Drawn;
            yield return Observe("status-home",72);
            if(!recording){
                int sourceIndex=activeRules.FindIndex(item=>item.id>=0);
                Verify(sourceIndex>=0,"named source of an effect");
                yield return Press("status-source/"+sourceIndex);
                Verify(overlay==Overlay.Inspect&&inspectId==activeRules[sourceIndex].id,"read the modifier source");
                yield return Press("Quay lại");
                Verify(overlay==Overlay.Status&&statusIndex==marked&&Board.rev==rev,"modifier detail is read-only");
            }
            yield return Demonstrate("Đọc toàn bộ");
            Verify(overlay==Overlay.Inspect&&inspectId==id,"inspect unit from status");
            yield return Observe("status-card",33);
            yield return Demonstrate("Quay lại");
            Verify(overlay==Overlay.Status&&statusIndex==marked,"selected unit preserved");
            yield return Demonstrate("Về bàn đấu");
            Verify(overlay==Overlay.None&&Board.rev==rev,"read-only panels preserve state");
        }

        static bool Reply(Packet p)=>p.view.ask.kind=="respond"&&!p.view.ask.closing&&p.state.active==1&&
            Array.Exists(p.view.actions,a=>a.act=="activate")&&Array.Exists(p.state.sides[1].units,PublicUnit);
        // Exercise page boundaries without searching hundreds of matches for
        // six simultaneous effects. Repeat only a visible choice in the QA
        // view. Never confirm it, change the engine, save or record this sheet.
        IEnumerator ReplyPageFixture(Pick ready)
        {
            var view=packet.view;
            var legal=view.actions;
            int rev=Board.rev;
            try{
                Pick Row(int n)=>new Pick{act="activate",side=0,zone=ready.zone,slot=ready.slot,id=ready.id,
                    effect=n,text=ready.text,words=ready.words};
                var rows=new[]{Row(0),Row(1),Row(2),Row(3),Row(4),Row(5),Array.Find(legal,p=>p.act=="pass")};
                view.actions=rows;
                askedOf=null;
                ShowSuggestion(5);
                yield return Drawn;
                Verify(AskPageSize==5&&reply==5&&isHint&&picked==faces[reply]&&MarkedReply<0&&
                    controls.Exists(c=>c.label=="pick/5")&&!controls.Exists(c=>c.label=="pick/0")&&
                    !controls.Exists(c=>c.label=="Kích hoạt"),
                    "a suggestion opens the right page without selecting an effect");
                Verify(effectNumbers.Count==6&&effectNumbers[0]=="1/6"&&effectNumbers[5]=="6/6",
                    "different visible effects on one card keep their numbers across pages");
                Snap("fixture-reply-second");
                yield return Press("pick/5");
                Verify(MarkedReply==5&&MarkOnPage&&Board.rev==rev&&controls.Exists(c=>c.label=="Kích hoạt"),
                    "one explicit mark enables confirmation");
                yield return Press("Trước",0);
                Verify(!isHint&&picked<0&&reply==0&&controls.Exists(c=>c.label=="pick/4")&&
                    !controls.Exists(c=>c.label=="pick/5")&&MarkedReply==5&&!MarkOnPage&&
                    !controls.Exists(c=>c.label=="Kích hoạt"),"paging keeps the mark and prevents blind confirmation");
                var returnLayer=PressLayer;
                yield return Press("drawer/marked");
                Verify(reply==5&&MarkOnPage&&Board.rev==rev&&!PressLayer.Equals(returnLayer),
                    "returning to a mark blocks a double click on the new confirmation button");
                yield return Press("Trước",0);
                DecisionKey(KeyCode.Return);
                Verify(picked==5&&reply==5&&MarkedReply==5&&MarkOnPage&&!Painted(5)&&Board.rev==rev,
                    "Enter returns to the off-page mark without replacing it or submitting it");
                yield return Drawn;
                yield return Press("drawer/fold");
                Verify(DrawerFolded&&MarkedReply==5&&!ReaderOpen,"folding hides the column without losing the mark");
                yield return Press("drawer/fold");
                Verify(!DrawerFolded&&MarkOnPage&&controls.Exists(c=>c.label=="Kích hoạt"),"unfolding keeps confirmation");
                yield return Press("pick/5");
                Verify(MarkedReply<0&&reader.id==ready.id&&shownRules==reader&&!controls.Exists(c=>c.label=="Kích hoạt"),
                    "unchecking leaves the description and disables confirmation");
                yield return Press("pick/5");
                Verify(FocusSource(ready.Where,0,ready.slot)&&MarkedReply==5&&replyFocus==rows[5],
                    "reopening the same source keeps its numbered effect");
                ShowSuggestion(6);
                yield return Drawn;
                Verify(picked==6&&isHint&&MarkedReply<0&&replyFocus==null&&!controls.Exists(c=>c.label=="Kích hoạt"),
                    "a pass suggestion replaces the previous mark and its activation button");
                yield return Press("pick/5");
                yield return Press("pick/5");
                yield return Press("Trước",0);
                var previous=G.Drawn;
                var area=Drawer;
                bool duplicate=false;
                string heading=null,sourceCard=null;
                int headingSize=0,sourceSize=0;
                try{
                    G.Drawn=(source,rendered,r,style)=>{
                        previous?.Invoke(source,rendered,r,style);
                        if(!area.Contains(r.center))return;
                        if(r.y==area.y+6&&r.x==area.x+16){heading=rendered;headingSize=style.fontSize;}
                        if(r.y==area.y+34&&r.x==area.x+16){sourceCard=rendered;sourceSize=style.fontSize;}
                        // Only card faces, numbered badges and controls below the question.
                        if(r.y>=area.y+64&&r.yMax<=area.y+218&&style.font!=null&&
                           !string.IsNullOrWhiteSpace(rendered)&&!effectNumbers.Contains(rendered))duplicate=true;
                    };
                    yield return Drawn;
                }finally{G.Drawn=previous;}
                Verify(!duplicate&&ReaderOpen&&shownRules!=null&&shownRules.id==ready.id,
                    "only the left reader contains the effect text");
                Verify(area.center.x==800&&area.width>=600&&area.width<=624&&area.yMax<=900&&area.height>=320&&area.height<=350,
                    "tray centred in the bottom 39 percent of the board");
                for(int n=0;n<AskPageSize;n++){
                    Rect face=AskFace(area,n);
                    Verify(face.width>=91&&face.width<=94&&face.height>=133&&face.height<=137&&area.Contains(face.min)&&area.Contains(face.max)&&
                        !face.Overlaps(AskButtons(area))&&(n==0||!face.Overlaps(AskFace(area,n-1))),
                        "large, separate reply face "+n);
                }
                if(DuelLanguage.Native){
                    var expected=Question(out var sourceName);
                    Verify(heading==expected&&headingSize>=15&&(sourceName.Length==0||sourceCard!=null&&
                        sourceName.StartsWith(sourceCard.TrimEnd('…',' '))&&sourceSize>=15),
                        "separate question and source above a paged response");
                }
                Verify(G.ExcerptEnd("Đã xong. Sửa",11)==8&&G.ExcerptEnd("一二三。五六",5)==4&&
                    G.ExcerptEnd("A😺B",2)==1,"sentence ends and surrogate pairs in summaries");
                Snap("fixture-reply-first");
                for(int i=0;i<6;i++)DecisionKey(KeyCode.Tab);
                yield return Drawn;
                Verify(picked==5&&reply==5&&MarkedReply==5&&controls.Exists(c=>c.label=="pick/5"),
                    "focus crosses to the next page without replacing the action");
                DecisionKey(KeyCode.Tab,true);
                Verify(picked==4&&reply==4&&MarkedReply==4,"reverse navigation crosses back to the previous page");
                yield return Drawn;
                // Do not send any of these fixture actions to the engine.
                var refreshed=(Pick[])rows.Clone();
                (refreshed[4],refreshed[6])=(refreshed[6],refreshed[4]);
                view.actions=refreshed;
                PrepareAsk();
                Verify(picked<0&&paintedAnswer<0&&MarkedReply==6&&replyFocus==rows[4],
                    "a refresh keeps the same effect but disarms the old index");
                view.actions=rows;PrepareAsk();
                // No drawing or input while checking intentionally ambiguous origins.
                rows[0].id=rows[1].id=-1;rows[0].side=rows[1].side=1;
                rows[2].slot=0;rows[3].slot=1;
                rows[4].slot=rows[5].slot=-1;
                NumberEffects();
                Verify(effectNumbers.TrueForAll(s=>s==null),"no badges for hidden opposing cards or distinct copies");
                rows[0]=Row(0);rows[1]=Row(1);rows[1].side=1;
                rows[2].zone=rows[3].zone="extra";rows[2].slot=rows[3].slot=-1;
                NumberEffects();
                Verify(effectNumbers.TrueForAll(s=>s==null),"different seats and unknown slots cannot be grouped");
            }finally{
                view.actions=legal;
                GUIReset();askedOf=null;reply=0;PrepareAsk();
            }
            yield return Drawn;
            Verify(Board.rev==rev&&Picks==legal&&Picks[faces[0]]==ready&&picked<0,
                "the display fixture restores the genuine pending question");
        }
        IEnumerator OverviewDiscardAudit()
        {
            int draw=db.Id("MC10");
            Packet Collect(Packet p){
                if(p.state.actor==1)return Engine.Bot(p.state.rev,0);
                var actions=p.view.actions;
                int at=p.state.sides[0].hand.Length==7?Array.FindIndex(actions,a=>a.act=="activate"&&a.id==draw):-1;
                if(at<0)at=Array.FindIndex(actions,a=>a.act=="go");
                return Engine.Play(p.state.rev,Math.Max(0,at));
            }
            yield return InPosition(Search("two end discards",(_,p)=>p.state.actor==0&&p.view.ask.kind=="discard"&&
                p.view.ask.max==2&&p.state.sides[0].hand.Length==8&&p.state.chain.Length==0,
                "khoi","phong-an",1,18,96,Collect,9110));
            for(int k=0;k<300&&(!DrawerOpen||trayBoard!=Board||!TraySettled);k++)yield return Drawn;
            var board=Board;
            int rev=board.rev,grave=board.sides[0].grave.Length,first=board.sides[0].hand[0];
            Verify(DrawerOpen&&trayBoard==board&&TraySettled&&AskAt(Zone.Hand,0,0)>=0,"visible, settled discard");
            yield return Press("Góc toàn sân");
            Verify(WithoutPanels&&canPlay&&PointerReady,"wide view over a live question");
            CommandKey(KeyCode.Alpha1);
            Verify(WithoutPanels&&Board.rev==rev,"the hand key is quiet while the question is hidden");
            Probe=CardPoint(0);ProbeClick=true;yield return Drawn;Probe=noPointer;
            Verify(!WithoutPanels&&Board==board&&Board.rev==rev&&Board.sides[0].hand.Length==8&&
                Board.sides[0].grave.Length==grave&&!hasChoice,"the first press only brings the hidden question back");
            for(int k=0;k<300&&(!DrawerOpen||trayBoard!=Board||!TraySettled);k++)yield return Drawn;
            CommandKey(KeyCode.Alpha1);
            Verify(Board.rev==rev+1&&Board.sides[0].hand.Length==7&&Board.sides[0].grave.Length==grave+1&&
                Board.sides[0].grave[grave]==first,"same shortcut discards exactly once when visible");
            yield return Decided();
        }
        // The cards of one question may be pressed as fast as the hand goes, but not twice on one spot.
        IEnumerator QuickPicksAudit()
        {
            yield return Before("a second pick for one question",(before,p)=>!p.state.Over&&p.state.actor==0&&p.view.ask.picked==1&&
                before.state.actor==0&&before.view.ask.picked==0&&before.view.ask.kind==p.view.ask.kind&&
                Array.TrueForAll(before.view.actions,a=>a.act=="back"||a.Card&&a.Where==Zone.Unit&&a.side==0));
            for(int k=0;k<300&&(!DrawerOpen||trayBoard!=Board||!TraySettled);k++)yield return Drawn;
            Verify(!NextPick,"a new question is guarded");
            var spot=PlaceOf(Zone.Unit,0,Picks[cutPick].slot);
            if(packet.view.ask.kind=="target"){
                int rev=Board.rev;
                yield return HitPoint(spot,"inspect the first field target");
                Verify(Board.rev==rev&&Aimed(cutPick),"mark the target before paying or resolving");
            }
            yield return HitPoint(spot,"the first pick");
            Probe=spot;yield return Drawn;
            Verify(packet.view.ask.picked==1&&!NextPick,"a double click is not a second pick");
            Probe=spot+new Vector2(90,0);yield return Drawn;
            Verify(NextPick,"another card may follow at once");
            Probe=spot;yield return Drawn;
            for(int k=0;k<300&&!canPlay;k++)yield return Drawn;
            CommandKey(KeyCode.Alpha1);
            Verify(Board.sides[0].hand.Length==0||NextPick,"nor is a key the second press of a click");
            Probe=noPointer;
        }
        IEnumerator ReaderFocusAudit()
        {
            yield return Reach("different hand faces",p=>Turn(p)&&p.state.rev==0&&p.state.sides[0].hand.Length==5&&
                p.state.sides[0].hand[0]!=p.state.sides[0].hand[4]&&PickOf(p,"summon",Zone.Hand,0)>=0,"meo","meo");
            var hand=Board.sides[0].hand;
            Probe=CardPoint(4);yield return Drawn;yield return Drawn;
            Verify(preview.id==hand[4],"hover reads the fifth card");
            CommandKey(KeyCode.Alpha1);
            for(float until=uiTime+1.1f;uiTime<until;)yield return Drawn;
            Verify(selectedId==hand[0]&&reader.id==hand[0]&&preview.id<0&&Picks[picked].slot==0,
                "a stationary mouse never covers the selected card's rules");
            Probe=CardPoint(4)+new Vector2(6,0);yield return Drawn;
            Verify(preview.id==hand[4]&&previewPages.id==hand[4]&&selectedId==hand[0],"moving the mouse previews again");
            Probe=noPointer;
        }
        IEnumerator CommandKeyAudit()
        {
            yield return OverviewDiscardAudit();
            yield return QuickPicksAudit();
            yield return ReaderFocusAudit();
            foreach(bool hint in new[]{false,true}){
                yield return OpeningHand();yield return WaitForHuman(false);
                for(float until=uiTime+.21f;uiTime<until;)yield return Drawn;
                int requests=0,taps=0,hover=0,rev=Board.rev;
                void Requested()=>requests++;
                void Heard(string name){if(name=="tap")taps++;if(name=="hover")hover++;}
                G.Touch+=Requested;audioBus.Heard+=Heard;
                try{
                    CommandKey(KeyCode.Return);CommandKey(KeyCode.RightArrow);CommandKey(KeyCode.Alpha9);
                    Verify(requests==0&&hover==0&&picked<0&&Board.rev==rev,"no sound for an empty command");
                    CommandKey(hint?KeyCode.H:KeyCode.Alpha1);
                    int first=picked;
                    Verify(first>=0&&hover==1&&isHint==hint,"one focus cue for a playable card or hint");
                    Pop(Overlay.Pause);CommandKey(KeyCode.Return);ClosePopup();
                    for(float until=uiTime+.21f;uiTime<until;)yield return Drawn;
                    Verify(requests==0&&hover==1&&picked==first&&Board.rev==rev,"holding focus and confirming under pause are silent");
                    if(!hint){
                        CommandKey(KeyCode.Alpha1);
                        Verify(hover==1&&picked==first,"the same choice is quiet");
                        CommandKey(KeyCode.RightArrow);
                        Verify(hover==2&&picked!=first,"one cue for a changed method");
                    }
                    int wanted=picked;
                    CommandKey(hint?KeyCode.KeypadEnter:KeyCode.Return);
                    Verify(requests==1&&taps==1&&LastAnswer(rev)==wanted,"one tap for the exact keyboard command");
                }finally{G.Touch-=Requested;audioBus.Heard-=Heard;}
                yield return Decided();
            }
        }
        IEnumerator PointerAudit()
        {
            for(int n=1;n<=20;n++)
                Verify(HandLayout.Bounds(0,n,n-1,false,true).xMax<=ToolRow.x-4,"a hand of "+n+" leaves the tools free");
            yield return OpeningHand();yield return WaitForHuman(false);
            var hand=Board.sides[0].hand;
            int other=System.Array.FindIndex(hand,id=>id!=hand[0]);
            Probe=CardPoint(other);yield return Drawn;yield return Drawn;
            Verify(preview.id==hand[other],"the reader follows the mouse");
            CommandKey(KeyCode.Alpha1);yield return Drawn;yield return Drawn;
            Verify(selectedId==hand[0]&&preview.id<0,"a card chosen with a key keeps the reader");
            Probe=CardPoint(other)+new Vector2(4,0);yield return Drawn;yield return Drawn;
            Verify(preview.id==hand[other],"the reader follows the mouse once it moves");
            Probe=noPointer;GUIReset();yield return Drawn;
            var before=replies;
            phaseMenu=Board;yield return Drawn;
            Verify(PhaseMenu,"the ways out are open");
            yield return HitPoint(ReplyArea.center,"beside the ways out");
            Verify(replies==before&&!PhaseMenu,"a press outside only closes the ways out");
            phaseMenu=Board;yield return Drawn;
            yield return HitPoint(new Vector2(-100,450),"the black bar beside the ways out");
            Verify(!PhaseMenu,"a press on the black bar closes them too");
            yield return HitPoint(ReplyArea.center,"Đáp trả");
            Verify(replies!=before,"the next press reaches the switch");
            replies=before;
        }
        IEnumerator InteractionTest()
        {
            if(!recording){
                int historyStart=history.Count;
                Record(new Board{turn=3,winner=-2,cues=new[]{
                    new Cue{kind="discard",side=0,text="drop"},
                    new Cue{kind="turn",side=1,text="new"},
                    new Cue{kind="draw",side=1,text="draw"}}});
                Verify(history[historyStart].turn==2&&history[historyStart+1].turn==3&&history[historyStart+2].turn==3,"last discard belongs to previous turn");
                Record(new Board{turn=60,winner=-1,cues=new[]{new Cue{kind="finish",side=0,text="tie"}}});
                Verify(history[historyStart+3].turn==60&&history[historyStart+3].side==TieEvent,"draw has no winning side");
                history.RemoveRange(historyStart,4);
            }
            if(recording)Mark("Học ngay trên bàn");
            yield return Observe("home",35);
            yield return Demonstrate("HƯỚNG DẪN CHƠI");
            yield return StudyReady();
            yield return Observe("lesson",55);
            Verify(studying&&isHint,"a lesson opens on the table");
            for(int step=studyStep;page==Place.Arena&&studyStep==step;){yield return StudyPress(false);yield return StudyReady();}
            yield return Observe("lesson-next",51);
            LeaveStudy(false);yield return Drawn;
            yield return Demonstrate("Về sảnh");
            if(recording)Mark(DuelStage.AllDecor?"Hai người chọn hai nửa sân":"Linh thú · Thử dáng mèo");
            yield return Demonstrate("Linh thú");
            yield return Observe("wardrobe",24);
            if(DuelStage.AllDecor){
                yield return Demonstrate("Xem thử sân");
                CheckSlotGeometry();
                Verify(stage.FieldSkin(0)==0&&stage.FieldSkin(1)==1,"independent previews");
                yield return Observe("field-01",44);
                yield return TrialStyle(StoneArt.Name(1),true);
                Verify(nearStyle==1&&farStyle==1&&profile.skin==1&&ReadProfile().skin==1,"a choice counts at once");
                yield return Observe("field-11",37);
                yield return TrialStyle(StoneArt.Name(0),false);
                Verify(nearStyle==1&&farStyle==0&&stage.FieldSkin(1)==0,"reverse mixed fields");
                yield return Observe("field-10",44);
                yield return TrialStyle(StoneArt.Name(0),true);
                Verify(nearStyle==0&&farStyle==0,"one table for both");
                yield return Observe("field-00",35);
                yield return Demonstrate("Quay lại");
                Verify(page==Place.Mascots&&profile.skin==0,"back to the wardrobe");
            }else{
                yield return Demonstrate("2");
                Verify(profile.catForm==1&&ReadProfile().catForm==1,"alternate cat shape");
                yield return Observe("wardrobe-scarf",50);
                yield return Demonstrate("1");
                Verify(profile.catForm==0&&ReadProfile().catForm==0,"return to the first cat");
                yield return Observe("wardrobe-seat",35);
            }
            Home();yield return Drawn;
            if(recording)Mark("Thả vào ô rồi chọn cách ra bài");
            else{yield return CommandKeyAudit();yield return PointerAudit();}
            yield return OpeningHand();
            CheckSlotGeometry();
            yield return Observe("before",35);
            var start=CardPoint(0);
            var to=stage.SlotBounds(stage.Find(Zone.Unit,0,1)).center;
            yield return ShowDrag(start,to);
            var choice=Offered("set");
            Verify(Board.rev==0&&pendingDrop.goal.at==stage.Find(Zone.Unit,0,1),"slot 2 reserved");
            yield return Observe("post-drop",30);
            Probe=tip=Control("drop/"+choice);
            yield return Observe("defense",39);
            yield return Demonstrate("drop/"+choice);
            yield return Decided();
            Verify(Board.sides[0].units[1].hidden&&Board.sides[0].units[1].guard,"guard confirmed only once");
            yield return Observe("defense-set",47);
            if(recording)Mark("Bấm để tự đặt và đọc toàn bộ");
            yield return OpeningHand();
            if(recording)yield return Follow(CardPoint(0),"hand",18,8);
            else yield return HitPoint(CardPoint(0),"choose monster");
            yield return Observe("click-menu",46);
            yield return Demonstrate("Đọc toàn bộ",0);
            yield return Observe("read-all",65);
            yield return Demonstrate("Quay lại");
            int summoned=Board.sides[0].hand[0];
            int mouseTaps=0;
            void MouseTap()=>mouseTaps++;
            G.Touch+=MouseTap;
            try{yield return Demonstrate("Triệu hồi thường");}
            finally{G.Touch-=MouseTap;}
            Verify(mouseTaps==1,"one pointer press still requests exactly one tap");
            for(int k=0;k<240&&!(packet.view.ask.kind=="slot"&&canPlay);k++)yield return Drawn;
            Verify(Board.rev==1&&packet.view.ask.kind=="slot"&&canPlay,"the place is asked for");
            yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
            if(!recording){
                int rev=Board.rev;
                var far=new[]{new Pick{zone="monster",side=1,slot=0,id=-1},new Pick{zone="monster",side=1,slot=4,id=-1}};
                var order=new System.Collections.Generic.List<int>();
                for(int n=0;n<far.Length;n++){
                    far[n].Turn(Array.Empty<int>());
                    InsertTarget(order,0,far,n);
                }
                Verify(order[0]==1&&order[1]==0&&far[0].id==-1,"focus follows mirrored positions without revealing a card");
                DecisionKey(KeyCode.Return);
                int slot=picked;
                Verify(slot>=0&&Picks[slot].act=="slot","Enter first points to a legal place");
                DecisionKey(KeyCode.Return);
                Verify(Board.rev==rev&&picked==slot,"a choice must be shown before it can be played");
                var shown=trayBoard;
                try{trayBoard=null;Aim(slot);}
                finally{trayBoard=shown;}
                Aim(-1);Aim(Picks.Length);
                if(keys.Count>0)Aim(keys[0]);
                Verify(Board.rev==rev&&picked==slot,"stale presses, invalid targets and back buttons cannot be aimed at");
                DecisionKey(KeyCode.Tab);
                Verify(picked!=slot&&Picks[picked].act=="slot"&&Picks[picked].n>Picks[slot].n,"Tab moves right to the next empty place");
                DecisionKey(KeyCode.LeftArrow);
                Verify(picked==slot,"the previous place is still reachable");
                yield return Observe("slot-key");
                Back();
                Verify(overlay==Overlay.None&&picked<0&&Board.rev==rev,"Escape clears focus without playing or pausing");
            }
            yield return HitPoint(PlaceOf(Zone.Unit,0,2),"the middle place");
            yield return Decided();
            Verify(Board.sides[0].units[2].id==summoned,"summoned in the middle");
            yield return Observe("centre",44);
            yield return ShowReadbacks();
            if(recording)Mark("Lượt đối thủ và quyền đáp trả");
            yield return Reach("a reply in the rival's turn",Reply);
            Verify(Board.active==1&&Asks&&Array.Exists(Picks,p=>p.act=="pass"),"defender has priority");
            int asked=Board.rev;
            yield return Observe("reply-prompt",63);
            Verify(MarkedReply<0&&!controls.Exists(c=>c.label=="Kích hoạt"),"no answer preselected, including a single candidate");
            Verify(controls.Exists(c=>c.label=="Xem chuỗi")==Board.chain.Length>1,"a single link has no list beside the table");
            if(!recording){
                yield return Press("drawer/fold");
                Verify(DrawerFolded&&!TrayOverHand,"a folded tray gives the hand back");
                var ready=Picks[faces[0]];
                Verify(ready.side==0&&ready.Where is Zone.Hand or Zone.Unit or Zone.Back,"the reply lies on the table or in the hand");
                Verify(Usable(ready.Where,ready.slot)&&Activates(ready.Where,ready.slot),"what can reply is lit while the tray is folded");
                yield return Observe("reply-folded");
                yield return HitPoint(ready.Where==Zone.Hand?CardPoint(ready.slot):PlaceOf(ready.Where,0,ready.slot),"the lit card");
                Verify(Board.rev==asked&&DrawerFolded&&MarkedReply<0&&selectedId==ready.id&&shownRules?.id==ready.id,
                    "reading a lit card under a folded tray cannot mark it");
                yield return Press("drawer/fold");
                Verify(!DrawerFolded&&MarkedReply<0&&!controls.Exists(c=>c.label=="Kích hoạt"),
                    "reading before reopening leaves confirmation disabled");
                yield return Press("Trạng thái sân");
                yield return Press("ĐỐI THỦ");
                Verify(statusSeat==1&&statusUnits.Count>0&&statusUnits.TrueForAll(j=>
                    PublicUnit(Board.sides[1].units[j])),"no hidden opposing monsters in status");
                Snap("status-away");
                yield return Press("Về bàn đấu");
                Verify(Board.rev==asked&&Board.active==1&&Board.actor==0&&Asks,"read during a response");
                yield return Press("drawer/fold");
                DecisionKey(KeyCode.Return);
                Verify(!DrawerFolded&&picked<0&&Board.rev==asked,"Enter only opens a folded question");
                DecisionKey(KeyCode.Tab,true);
                Verify(picked>=0&&Picks[picked].act=="pass","Shift+Tab can reach the pass button");
                yield return Drawn;
                Verify(!TraySettled,"the unfolded question is still guarded");
                DecisionKey(KeyCode.Return);
                Verify(Board.rev==asked,"a double press cannot pass through a newly unfolded sheet");
                yield return Observe("reply-pass-key");
                DecisionKey(KeyCode.Tab);
                Verify(picked==faces[0]&&reply==0,"the focus wraps from pass to the first card");
                yield return Observe("reply-card-key");
                yield return Press("drawer/detail");
                Verify(overlay==Overlay.Inspect&&inspectId==ready.id,"read this reply instead of the opposing link");
                DecisionKey(KeyCode.Return);
                Verify(overlay==Overlay.Inspect&&Board.rev==asked,"Enter does not act under the reader");
                yield return Press("Quay lại");
                Verify(overlay==Overlay.None&&picked==faces[0]&&Board.rev==asked,"reading preserves the pending reply");
                yield return ReplyPageFixture(ready);
            }
            yield return Observe("reply-detail",57);
            yield return Demonstrate("pick/0");
            if(recording)yield return Demonstrate("Kích hoạt");
            else{
                DecisionKey(KeyCode.RightArrow);
                int chosen=faces[reply];
                Verify(picked==chosen,"focus follows the selected face");
                for(int frame=0;frame<180&&!TraySettled;frame++)yield return Drawn;
                yield return Drawn;
                DecisionKey(KeyCode.KeypadEnter);
                Verify(LastAnswer(asked)==chosen,"keypad Enter sends exactly the displayed action");
                var after=Board;
                DecisionKey(KeyCode.Return);
                Verify(Board==after,"a second confirmation cannot leak into the next question");
            }
            Verify(Board.rev>asked,"defender committed the reply");
            yield return Decided();
            yield return Observe("resolved",41);
            Home();yield return Frames(3);
            if(recording)Mark("Thử tay đầu và cài đặt");
            yield return Demonstrate("Kho bài");
            yield return Observe("catalog",27);
            yield return Demonstrate("Rút thử 5 lá");
            yield return Observe("draw",43);
            yield return Demonstrate("sample/4");
            yield return Observe("draw-effect",36);
            yield return Demonstrate("Rút lại");
            yield return Observe("redraw",38);
            yield return Demonstrate("Quay lại");
            EscapeLibrary();yield return Frames(4);
            Verify(page==Place.Home,"leave the unedited library");
            yield return Demonstrate("Cài đặt");
            yield return Observe("sound",32);
            yield return Demonstrate("Hiển thị");
            yield return Observe("graphics",32);
            yield return Demonstrate("Trận đấu");
            yield return Demonstrate("Lớn");
            yield return Observe("settings",34);
            yield return Demonstrate("Đã xong");
            yield return Observe("return",25);
            Debug.Log("Controls PASS • tutorial, both fields, positions, reader, response, sample and settings");
        }
    }
}
