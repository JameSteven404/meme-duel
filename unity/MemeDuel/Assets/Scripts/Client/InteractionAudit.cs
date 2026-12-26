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
            if(recording)Mark("Hai người chọn hai nửa sân");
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
            }
            Home();yield return Drawn;
            if(recording)Mark("Thả vào ô rồi chọn cách ra bài");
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
            yield return Demonstrate("Triệu hồi thường");
            for(int k=0;k<240&&!(packet.view.ask.kind=="slot"&&canPlay);k++)yield return Drawn;
            Verify(Board.rev==1&&packet.view.ask.kind=="slot"&&canPlay,"the place is asked for");
            yield return new WaitForSecondsRealtime(.3f);yield return Drawn;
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
            if(!recording){
                yield return Press("drawer/fold");
                Verify(DrawerFolded&&!TrayOverHand,"a folded tray gives the hand back");
                var ready=Picks[faces[0]];
                Verify(ready.side==0&&ready.Where is Zone.Hand or Zone.Unit or Zone.Back,"the reply lies on the table or in the hand");
                Verify(Usable(ready.Where,ready.slot)&&Activates(ready.Where,ready.slot),"what can reply is lit while the tray is folded");
                yield return Observe("reply-folded");
                yield return HitPoint(ready.Where==Zone.Hand?CardPoint(ready.slot):PlaceOf(ready.Where,0,ready.slot),"the lit card");
                Verify(Board.rev==asked&&!DrawerFolded&&SameCard(Picks[faces[reply]],ready),"pressing it opens the tray on that card");
                yield return Press("Trạng thái sân");
                yield return Press("ĐỐI THỦ");
                Verify(statusSeat==1&&statusUnits.Count>0&&statusUnits.TrueForAll(j=>
                    PublicUnit(Board.sides[1].units[j])),"no hidden opposing monsters in status");
                Snap("status-away");
                yield return Press("Về bàn đấu");
                Verify(Board.rev==asked&&Board.active==1&&Board.actor==0&&Asks,"read during a response");
            }
            yield return Observe("reply-detail",57);
            yield return Demonstrate("pick/0");
            yield return Demonstrate("Kích hoạt");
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
