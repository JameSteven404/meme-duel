using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // The table fills the screen and stays playable: nothing covers a place on either half.
        // On stone all four holes open their pile and nothing of the old field shows or answers.
        // Centres on a 1920x1080 picture of the original duel screen, own side then rival side.
        static readonly (Zone zone,int side,float y,float[] x)[] measured={
            (Zone.Unit,0,677,new[]{609f,784,960,1135,1311}),(Zone.Back,0,848,new[]{599f,779,960,1141,1321}),
            (Zone.Unit,1,327,new[]{630f,795,960,1125,1290}),(Zone.Back,1,184,new[]{639f,799,960,1121,1281}),
            (Zone.Ground,0,686,new[]{451f}),(Zone.Ground,1,314,new[]{1439f}),(Zone.Grave,0,759,new[]{1506f}),(Zone.Grave,1,226,new[]{464f})};
        // Upper and lower edge of a card on a place. A deck is measured with about 35 cards in it.
        static readonly (Zone zone,int side,int index,float top,float bottom)[] edges={
            (Zone.Unit,0,2,591.5f,753),(Zone.Unit,0,5,415,568),(Zone.Back,0,2,775.5f,917.5f),(Zone.Ground,0,0,620,740.5f),
            (Zone.Unit,1,2,250,395.5f),(Zone.Back,1,2,122,232),(Zone.Ground,1,0,260,367.5f)};
        void MeasuredPlaces()
        {
            float worst=0;
            void Near(string what,Vector2 at,float x,float y,float room=6)
            {
                float off=Vector2.Distance(at*1.2f,new Vector2(x,y));
                worst=Mathf.Max(worst,off);
                Verify(off<=room,$"measured place {what}: {at*1.2f} instead of ({x}, {y})");
            }
            foreach(var row in measured)for(int i=0;i<row.x.Length;i++){
                var s=stage.Find(row.zone,row.side,i);
                Near(row.zone+" "+row.side+" "+i,row.zone==Zone.Grave?stage.PitMouth(row.side):stage.ToUI(s.at),row.x[i],row.y);
            }
            Near("shared 0",stage.ToUI(stage.Find(Zone.Unit,0,5).at),789,497);
            Near("shared 1",stage.ToUI(stage.Find(Zone.Unit,0,6).at),1131,497);
            Near("banished 0",stage.VoidBounds(0).center,1532,635);
            Near("banished 1",stage.VoidBounds(1).center,420,333);
            foreach(var (zone,side,index,top,bottom) in edges){
                var r=stage.PrintBounds(stage.Find(zone,side,index),false);
                Debug.Log($"Card {zone} {side} {index}: {r.y*1.2f:F1} to {r.yMax*1.2f:F1}, measured {top} to {bottom}");
                Verify(Mathf.Abs(r.y*1.2f-top)<=6&&Mathf.Abs(r.yMax*1.2f-bottom)<=6,"measured card on "+zone+" "+side);
            }
            Debug.Log($"Measured places • furthest off {worst:F1} px of 1920");
        }
        void BoardLayout(string where)
        {
            Rect near=stage.PrintBounds(stage.Find(Zone.Unit,0,2),false),far=stage.PrintBounds(stage.Find(Zone.Back,1,2),false);
            // Two panels stand beside a lesson, so its cards are smaller. The table fills the room between them.
            if(stage.aside)Verify(near.width>=81&&near.height>=111&&far.width>=63&&far.height>=81,where+": cards large enough "+near.size+" "+far.size);
            else{
                float left=1600,right=0,top=900,bottom=0;
                foreach(var s in stage.slots){
                    var r=stage.SlotBounds(s);
                    left=Mathf.Min(left,r.xMin);right=Mathf.Max(right,r.xMax);top=Mathf.Min(top,r.yMin);bottom=Mathf.Max(bottom,r.yMax);
                }
                Debug.Log("Board size • "+(right-left)+" x "+(bottom-top)+" • near card "+near.size+" • far card "+far.size);
                Verify(right-left>=1050&&bottom-top>=860,where+": the table fills the screen "+(right-left)+" x "+(bottom-top));
                Verify(near.width>=90&&near.height>=130&&far.width>=74&&far.height>=91,where+": cards large enough "+near.size+" "+far.size);
            }
            var taken=new List<(string name,Rect r)>{("own LP",LifeFrame(0)),("rival LP",LifeFrame(1)),("own face",LifeBadge(0)),("rival face",LifeBadge(1))};
            if(page==Place.Guided)taken.AddRange(new[]{("lesson",R(LessonX,368,256,516)),("card",R(16,88,296,400)),("reader",ReaderFrame),("back",R(16,828,296,56))});
            else taken.AddRange(new[]{("seal",SealArea),("recent",RecentArea),("notice",ToastArea),("menu",Gear),("turn",TurnStripArea),("reader",ReaderFrame)});
            if(isReview)taken.AddRange(new[]{("replay words",ReplaySide),("replay bar",ReplayBar),("journal",controls.Find(c=>c.label=="Nhật ký").rect)});
            else if(Duelling)taken.AddRange(new[]{("tools",ToolRow),("reason",RefusalArea)});
            for(int side=0;Stone&&side<2;side++)foreach(var (name,area) in taken)
                Verify(!stage.VoidBounds(side).Overlaps(area),where+": "+name+" clear of banished "+side+" "+stage.VoidBounds(side));
            foreach(var s in stage.slots){
                Verify(!Stone||s.halo,where+": on the stone "+s.zone+" "+s.side+" "+s.index);
                var r=stage.SlotBounds(s);
                foreach(var (name,area) in taken)Verify(!r.Overlaps(area),
                    where+": "+name+" clear of "+s.zone+" "+s.side+" "+s.index+" "+r);
                foreach(var other in stage.slots)
                    Verify(s==other||!r.Overlaps(stage.SlotBounds(other)),where+": places apart "+s.zone+s.side+s.index+" "+other.zone+other.side+other.index);
                for(int side=0;Stone&&side<2;side++)Verify(!Inset(r,1).Overlaps(stage.VoidBounds(side)),where+": banished hole clear of "+s.zone+" "+s.side+" "+s.index+" "+stage.VoidBounds(side)+" "+r);
                foreach(bool guard in new[]{false,true}){
                    if(guard&&s.zone!=Zone.Unit)continue;
                    var card=stage.PrintBounds(s,guard);
                    // Decks are thick, and on stone every card floats: its upper edge stands a little above the place.
                    // The rival's full deck is seen from the front, so it rises most.
                    bool pile=s.zone==Zone.Deck||s.zone==Zone.Extra;
                    float slack=Stone&&pile?8:3;
                    Verify(card.xMin>=r.xMin-slack&&card.xMax<=r.xMax+slack&&card.yMin>=r.yMin-(Stone?pile&&s.side==1?13:9:pile?7:3)&&card.yMax<=r.yMax+3,
                        where+": card fits "+s.zone+" "+s.side+" "+s.index+" "+card+" in "+r);
                    if(!Stone||page!=Place.Arena||s.zone!=Zone.Unit)continue;
                    float half=StatHalf*StatScale(r.width);
                    var plate=R(card.center.x-card.width*.6f,StatLine(card,s.side==1,guard)-half,card.width*1.2f,half*2);
                    var cut=Mathf.Max(0,Mathf.Min(plate.yMax,card.yMax)-Mathf.Max(plate.y,card.y));
                    Verify(cut/card.height<=.06f,where+": numbers hide at most 6 % of the print "+s.side+" "+s.index+" "+cut+" of "+card.height);
                    foreach(var other in stage.slots)
                        Verify(other==s||other.zone!=Zone.Unit&&other.zone!=Zone.Back||!plate.Overlaps(stage.PrintBounds(other,false)),
                            where+": numbers of "+s.side+" "+s.index+(guard?" on its side":"")+" clear of "+other.zone+" "+other.side+" "+other.index);
                }
            }
            Verify(stage.Pet(0).gameObject.activeSelf!=(Stone&&stage.aside),where+": the own companion makes room for a lesson");
            for(int seat=0;Stone&&seat<2;seat++)Verify(stage.Shaded(seat)==stage.Pet(seat).gameObject.activeSelf,where+": a companion and its shadow "+seat);
            for(int seat=Stone&&stage.aside?1:0;seat<2;seat++){
                var pet=stage.DefendedUI(seat);
                Verify(pet.x>20&&pet.x<1580&&pet.y>90&&pet.y<800,where+": companion on screen "+seat+" "+pet);
                var body=R(pet.x-45,pet.y-60,90,120);
                Verify(!Stone||stage.aside||pet.x>78&&pet.y>LifeFrame(1).yMax+90,where+": companion whole "+seat+" "+pet);
                foreach(var s in stage.slots)Verify(!stage.SlotBounds(s).Overlaps(body),where+": companion off the places "+seat);
                // The head reaches 80 above the chest. The strike label hangs below the rival's.
                body=R(pet.x-45,pet.y-80,90,140);
                var strike=StrikeWords(pet);
                foreach(var (name,area) in taken){
                    // The reader lies over the own companion while a card is read, as on the original.
                    Verify(name=="reader"&&seat==0||!body.Overlaps(area),where+": "+name+" clear of companion "+seat+" "+body);
                    // Nothing can be attacked any more when the badge above the lesson's panel appears.
                    Verify(seat==0||!strike.Overlaps(name=="lesson"?R(LessonX,424,256,460):area),where+": "+name+" clear of the strike label "+strike);
                }
            }
            if(Stone)for(int x=10;x<1600;x+=20)for(int y=10;y<900;y+=20){
                int key=stage.SceneryAt(new Vector2(x,y),out _);
                Verify(key<0||key>=DuelStage.ObjectCount,where+": no old ornament at "+x+" "+y);
            }
        }
        IEnumerator TableControls()
        {
            var signal=new Reveal();
            Verify(signal.Read(1,0,ActionSeconds,false)==0&&signal.Read(1,ActionSeconds*.5f,ActionSeconds,false)>.5f&&
                signal.Read(1,ActionSeconds,ActionSeconds,false)==1,"commands ease to rest");
            Verify(signal.Read(2,0,ActionSeconds,true)==1,"reduced motion skips the entrance");
            var edge=new Vector2(PhaseTab.xMax-6,PhaseTab.yMax-5);
            Verify((edge-Seal).magnitude>SealRadius,"test the label beyond the disc");
            int turn=Board.rev;
            yield return HitPoint(edge,"outer phase label");
            Verify(PhaseMenu&&Board.rev==turn,"phase label only opens the choices");
            yield return HitPoint(edge,"close phase label");
            Verify(!PhaseMenu&&Board.rev==turn,"phase label closes without a move");

            yield return DragSetup("duo",0);
            foreach(bool still in new[]{true,false}){
                profile.reduced=still;
                yield return Drawn;
                int size=Board.sides[0].hand.Length;
                var card=HandLayout.Bounds(0,size,0,false,false,still);
                Vector2 v=HandTab(card).center-card.center;
                float a=still?0:HandLayout.Angle(0,size,0)*Mathf.Deg2Rad;
                var p=card.center+new Vector2(-v.y*Mathf.Sin(a),v.y*Mathf.Cos(a));
                Verify(ShowKeys&&Usable(Zone.Hand,0)&&p.y<card.y-4,"the hand key stands above the card");
                yield return HitPoint(p,"hand shortcut");
                Verify(selectedZone==Zone.Hand&&selectedIndex==0&&HasCommands&&Board.rev==0,"shortcut selects, never plays");
                for(int i=0;i<size;i++)Verify(HandLayout.Bounds(0,size,i,false,false,true).y-CommandArea.yMax>=6,"commands clear of hand card "+i+" of "+size+" "+HandLayout.Bounds(0,size,i,false,false,true)+" "+CommandArea);
                if(still){
                    yield return Press("card/deselect");
                    Verify(!hasChoice&&Board.rev==0,"deselect is free and available without motion");
                }
            }
            int action=CommandAt(0),target=Board.actions[action].to;
            Rect label=default;
            var before=G.Drawn;
            G.Drawn+=(source,_,area,_)=>{if(source==CommandCaption(action))label=area;};
            yield return Frames(2);
            G.Drawn=before;
            var dial=controls.FindLast(c=>c.label==CommandKey(action)).rect;
            var far=new Vector2(label.xMax-4,label.center.y);
            Verify(dial.width>=80&&far.x>dial.xMax,"command caption reaches beyond the icon");
            // The empty corner beside the disc lies inside the menu's protected area.
            Probe=new Vector2(far.x,dial.y+12);ProbeClick=true;yield return Drawn;
            Verify(!Consumed&&Board.rev==0&&HasCommands,"empty space neither confirms nor clicks through");
            yield return DragEvent(CardPointer.Press,far);
            yield return DragEvent(CardPointer.Release,far);
            Verify(Board.rev==1&&Board.sides[0].units[target].id==db.Id("Q15"),"caption commits exactly once");
            stage.CancelScene();
            yield return DragSetup("duo",0);
            var dst=stage.Bounds(stage.Find(Zone.Unit,0,1)).center;
            yield return DragEvent(CardPointer.Press,CardPoint(0));
            yield return DragEvent(CardPointer.Move,dst);
            yield return DragEvent(CardPointer.Release,dst);
            int guard=Offered("summon",true),upright=Offered("summon",false);
            Probe=Control("drop/"+guard);yield return Frames(2);
            Verify(pendingDrop.action==guard,"hover selects the second stance");
            DropCursor(pendingDrop.options.IndexOf(upright));yield return Frames(3);
            Verify(pendingDrop.action==upright&&Board.rev==0,"stationary pointer respects keyboard choice");
            label=default;
            G.Drawn+=(source,_,area,_)=>{if(source==CommandCaption(guard))label=area;};
            yield return Drawn;
            G.Drawn=before;
            Verify(label.width>86,"defensive caption is wider than the dial");
            yield return HitPoint(new Vector2(label.xMax-3,label.center.y),"drop caption");
            Verify(pendingDrop==null&&Board.rev==1&&Board.sides[0].units[1].hidden,"caption plays the chosen stance");
            stage.CancelScene();
            yield return DragSetup("duo",0);
            yield return DragEvent(CardPointer.Press,CardPoint(0));
            yield return DragEvent(CardPointer.Release,dst);
            Verify(pendingDrop!=null,"confirmation after moving from hand");
            yield return Press("drop/cancel");
            Verify(Board.rev==0&&pendingDrop==null&&!Carrying&&overlay==Overlay.None,"cancel returns the card without a move");
        }
        IEnumerator TablePreviewTest()
        {
            Verify(Journal.Root==System.IO.Path.Combine(audit,"profile","TablePreview"),"a separate preview profile");
            for(int k=0;k<600&&dealing;k++)yield return Drawn;
            Verify(Stone&&page==Place.Arena&&canPlay&&Board.rev==0&&Board.sides[0].hand[0]==db.Id("Q15"),
                "a playable opening from the table demo");
            BoardLayout("preview");Snap("ready");
            yield return DragEvent(CardPointer.Press,CardPoint(0));
            yield return DragEvent(CardPointer.Release,stage.Bounds(stage.Find(Zone.Unit,0,1)).center);
            Snap("choose");
            yield return Press("drop/"+Offered("summon"));
            for(int k=0;k<600&&stage.Busy;k++)yield return Drawn;
            Verify(Board.rev==1&&Board.sides[0].units[1].id==db.Id("Q15"),"the first card is played");
            Home();yield return Drawn;
            Verify(freePending&&Journal.Has("table"),"the preview was saved");
            OpenTablePreview();yield return Frames(3);
            Verify(page==Place.Arena&&Board.rev==1&&Board.sides[0].units[1].id==db.Id("Q15"),"preview resumes the same turn");
            Snap("resumed");
        }
        // The quick look at the table alone: every place against the measurements, and one full board.
        IEnumerator MeasuredTest()
        {
            StartGame(-1,true);
            yield return Drawn;yield return Drawn;
            MeasuredPlaces();Snap("empty");
            yield return Scenario("ai-hoi","toang",183,1,15);
            Snap("full",true);
            var board=capture.EncodeToPNG();
            Verify(board.Length>1000,"a picture of the table");
        }
        IEnumerator StoneTest()
        {
            profile.reduced=false;profile.coach=true;
            yield return Scenario("cs","one-piece",11170,1,4);
            Verify(Stone,"started with the stone field");
            BoardLayout("duel");
            Snap("board");
            yield return Press("Gợi ý nước đi   [H]");
            Verify(isHint&&picked>=0,"a suggested move");
            var advice=CardHint?CommandArea.center:Seal;
            G.Probe=advice;yield return Drawn;yield return Drawn;
            Verify(CardHint||PhaseHint,"the hint opens the command itself");
            Snap("hint");
            GUIReset();G.Probe=noPointer;yield return Drawn;
            // A real mouse also sends events between two repaints. The band must stay lit.
            var goal=stage.Find(Zone.Unit,0,3);
            yield return DragEvent(CardPointer.Press,CardPoint(0));
            yield return DragEvent(CardPointer.Move,stage.Bounds(goal).center);
            Verify(Carrying&&goal.halo.enabled,"a stone slot lights up for the card over it");
            Snap("drag");
            bool moved=false,kept=false;
            var observe=G.Drawn;
            G.Drawn+=(source,_,_,_)=>{
                if(moved||source!="LP")return;
                moved=true;
                stage.Light(goal,true,true);
                var repaint=Event.current;
                Event.current=new Event{type=EventType.MouseDrag};
                CarryBoard();
                Event.current=repaint;
                kept=goal.halo.enabled;
            };
            yield return Drawn;yield return Drawn;
            G.Drawn=observe;
            Verify(moved&&kept,"the slot stays lit while the mouse moves");
            yield return DragEvent(CardPointer.Cancel,stage.Bounds(goal).center);
            G.Probe=noPointer;yield return Drawn;
            yield return HitPoint(BanishedButton.center,"banished hole");
            Verify(overlay==Overlay.Pile&&pileZone==Zone.Out&&pileSide==0,"own banished pile");
            yield return Press("Quay lại");
            yield return HitPoint(stage.Bounds(stage.Find(Zone.Deck,0)).center,"deck");
            Verify(overlay!=Overlay.None,"own deck list");
            overlay=Overlay.None;yield return Drawn;
            // The rival's half answers the same way.
            yield return HitPoint(stage.Bounds(stage.Find(Zone.Extra,1)).center,"rival extra deck");
            Verify(overlay==Overlay.None&&HasToast,"the rival's extra deck stays closed");
            yield return HitPoint(stage.VoidBounds(1).center,"rival banished hole");
            Verify(overlay==Overlay.Pile&&pileZone==Zone.Out&&pileSide==1,"rival banished pile");
            overlay=Overlay.None;yield return Drawn;
            foreach(var (zone,side) in new[]{(Zone.Extra,0),(Zone.Grave,1)}){
                yield return HitPoint(stage.Bounds(stage.Find(zone,side)).center,zone+" "+side);
                Verify(overlay==Overlay.Pile&&pileZone==zone&&pileSide==side,"open "+zone+" "+side);
                overlay=Overlay.None;yield return Drawn;
            }
            foreach(var name in new[]{"Trạng thái sân","Nhật ký","Bộ phụ"}){
                yield return Press(name);
                Verify(overlay!=Overlay.None,"open "+name);
                overlay=Overlay.None;yield return Drawn;
            }
            Verify(Verb("battle")>=0,"battle can start");
            yield return HitPoint(Seal,"phase disc");
            Verify(PhaseMenu&&Board.phase=="main","the disc opens the ways out of the phase");
            yield return Drawn;Snap("phases");
            yield return HitPoint(new Vector2(700,560),"outside the phase choice");
            Verify(!PhaseMenu&&Board.phase=="main","a press elsewhere closes the choice");
            yield return Press("Vào giao tranh");
            Verify(Board.phase=="battle","the disc starts the battle phase");
            for(int k=0;k<240&&!(stage.Announcing&&stage.ActionTime>.3f);k++)yield return Drawn;
            Verify(stage.Announcing,"the new phase is announced");Snap("band");

            // All of the spell's names and stances stay readable outside the playing area.
            var lesson=JsonUtility.FromJson<Tape>(JsonUtility.ToJson(Array.Find(practice.clips,c=>c.key=="brainrot").tape));
            Array.Resize(ref lesson.moves,2);
            yield return InPosition(lesson,1);
            yield return Press("Gợi ý nước đi   [H]");
            for(picked=0;picked<Board.actions.Length&&Board.actions[picked].verb!="merge";)picked++;
            Verify(picked<Board.actions.Length,"a fusion spell to suggest");
            Verify(SelectCommand(Zone.Hand,Board.actions[picked].via,picked),"select the fusion spell");
            string label=CommandCaption(picked);bool fits=false;
            G.Drawn+=(source,text,area,style)=>{
                if(source==label)fits=style.CalcHeight(new GUIContent(text),area.width)<=area.height+2;
            };
            yield return Drawn;yield return Drawn;
            G.Drawn=observe;
            Verify(fits,"complete command "+label);
            var list=CommandArea;
            Verify(list.x==ListLeft&&!list.Overlaps(ToolRow)&&!list.Overlaps(ToastArea),"long commands clear of tools");
            Verify(list.x==ToolRow.x&&list.xMax==ToolRow.xMax&&ToolRow.y-list.yMax>=8&&list.y-ToastArea.yMax>=8,"the list keeps to the column of the tools");
            foreach(var slot in stage.slots)
                Verify(!stage.SlotBounds(slot).Overlaps(list),"command list clear of "+slot.zone+" "+slot.side);
            yield return Frames(20);Snap("long-hint");
            int pages=(methods.Count+CommandsPerPage-1)/CommandsPerPage;
            Verify(pages>1&&FirstCommand==0,"multi-page list opens at the first pair");
            for(int n=1;n<=pages;n++){
                yield return Press("Sau");
                Verify(CommandArea==list&&FirstCommand==n%pages*CommandsPerPage&&Board.rev==2&&
                    !WaitingForPayment,"stable list and no payment on page "+n);
            }
            yield return Press("card/deselect");
            Verify(!hasChoice&&Board.rev==2,"dismiss the list without using the spell");

            // What a hint lights up, a second lit slot and the words under a disc all answer a click.
            yield return Scenario("cs","one-piece",11170,1,4);
            yield return Press("Gợi ý nước đi   [H]");
            Verify(CardHint&&Placement(picked),"a hinted place");
            int revision=Board.rev;
            yield return HitPoint(DropBounds(picked).center,"hinted slot");
            Verify(Board.rev==revision+1,"the lit slot plays the hint");
            yield return Scenario("cs","one-piece",11170,1,4);
            yield return ClickHand(1);
            foreach(int column in new[]{1,3}){
                yield return HitPoint(stage.Bounds(stage.Find(Zone.Unit,0,column)).center,"slot "+column);
                Verify(pendingDrop!=null&&Board.actions[pendingDrop.anchor].to==column,"the choice moves to slot "+column);
            }
            CancelChoice(true);GUIReset();yield return Drawn;
            yield return HitPoint(Seal,"phase disc");
            yield return HitPoint(new Vector2(1030,563),"words under the disc");
            Verify(Board.phase=="battle","the words answer like the disc above them");
            yield return Scenario("cs","one-piece",11170,1,4);
            yield return TableControls();

            // Both rows, the shared slot and the graveyard filled by ordinary play.
            yield return Scenario("ai-hoi","toang",183,1,15);
            var mine=Board.sides[0];
            Verify(mine.units[3].id>=0&&mine.units[6].id>=0&&mine.supports[3].hidden&&mine.supports[4].hidden&&mine.grave.Length==2,"cards on the stone");
            Snap("cards");
            foreach(var (zone,side,index) in new[]{(Zone.Unit,0,3),(Zone.Unit,0,6),(Zone.Back,0,4),(Zone.Extra,0,0),(Zone.Ground,1,0),(Zone.Unit,1,0),(Zone.Grave,0,0)}){
                var s=stage.Find(zone,side,index);
                G.Probe=stage.Bounds(s).center;yield return Drawn;yield return Drawn;
                Verify(s.pointed&&s.halo.enabled,"lit "+zone+" "+side+" "+index);
            }
            Snap("pit");
            G.Probe=noPointer;
            yield return HitPoint(stage.Bounds(stage.Find(Zone.Grave,0)).center,"graveyard");
            Verify(overlay==Overlay.Pile&&pileZone==Zone.Grave&&pileSide==0,"own graveyard");
            yield return Press("Quay lại");
            yield return HitPoint(stage.Bounds(stage.Find(Zone.Unit,0,3)).center,"unit on the stone");
            Verify(selectedZone==Zone.Unit&&selectedIndex==3,"select a unit on the stone");
            Snap("selected");
            // The card being read leaves the rival's piles free, and their click too.
            foreach(var (zone,at) in new[]{(Zone.Out,stage.VoidBounds(1).center),(Zone.Grave,stage.Bounds(stage.Find(Zone.Grave,1)).center)}){
                Verify(ReaderOpen&&selectedIndex==3,"a card is being read");
                yield return HitPoint(at,"rival "+zone+" beside the reader");
                Verify(overlay==Overlay.Pile&&pileZone==zone&&pileSide==1,"the reader leaves the rival's "+zone+" its click");
                overlay=Overlay.None;yield return Drawn;
            }
            toastEnd=0;
            yield return HitPoint(stage.Bounds(stage.Find(Zone.Deck,1)).center,"rival deck beside the reader");
            Verify(HasToast,"the reader leaves the rival's deck its click");
            toastEnd=0;
            // An attacker's commands open below its numbers and above the hand.
            GUIReset();G.Probe=noPointer;yield return Press("Vào giao tranh");
            for(int k=0;k<600&&stage.Busy;k++)yield return Drawn;
            yield return HitPoint(stage.Bounds(stage.Find(Zone.Unit,0,3)).center,"attacker on the stone");
            Verify(HasCommands&&selectedZone==Zone.Unit&&selectedIndex==3,"commands of an attacker");
            var fighter=stage.PrintBounds(stage.Find(Zone.Unit,0,3),false);
            Verify(CommandPrice(CommandAt(0)).Length==0&&CommandArea.y-(StatLine(fighter,false,false)+StatHalf)>=3,"attack commands clear of the attacker's numbers "+CommandArea+" "+fighter);
            for(int i=0;i<mine.hand.Length;i++)
                Verify(HandLayout.Bounds(0,mine.hand.Length,i,false,false,true).y-CommandArea.yMax>=3.9f,"attack commands clear of hand card "+i+" "+CommandArea);
            yield return Frames(20);Snap("attacker");
            // The same command as a suggestion: its advice stays off the hand and off the attacker.
            isHint=true;reasonHint="Đánh meme này trước. Đối thủ còn một lá úp ở hàng sau, nên giữ lại lá đáp trả trên tay.";yield return Drawn;
            var tip=ReasonArea(CommandArea);
            Verify(CardHint&&tip.yMax<=776&&tip.yMax<=stage.SlotBounds(stage.Find(Zone.Unit,0,3)).y-4&&!tip.Overlaps(SealArea)&&
                tip.yMax<=StatLine(stage.PrintBounds(stage.Find(Zone.Unit,0,6),false),false,false)-16.5f,"advice clear of the hand, the attacker, the shared monster's numbers and the phase disc");
            yield return Frames(20);Snap("advice");
            yield return Scenario("hoyo","doraemon",103,1,28);
            Verify(Board.sides[0].units[4].guard,"a guarding unit on the stone");
            Snap("guard");
            yield return Press("Góc toàn sân");yield return Drawn;yield return Drawn;Snap("orbit");
            yield return Scenario("hoyo","doraemon",568,0,35);
            yield return Frames(20);Snap("full");
            Board.sides[0].lp=900;Board.sides[1].lp=2600;stage.State(Board);yield return Drawn;yield return Drawn;
            Snap("worn");
            yield return Scenario("ai-hoi","toang",183,1,15);
            Do(Verb("end"));yield return Drawn;yield return Drawn;
            for(int k=0;k<400&&stage.Busy;k++)yield return Drawn;
            Snap("rival");
            // The two screens with a panel on the right.
            Home();yield return Drawn;
            StartGame(-1,true);
            for(int k=0;k<600&&dealing&&dealClock<1.2f;k++)yield return Drawn;
            Verify(dealing,"the opening shows who goes first");Snap("opening");
            for(int k=0;k<600&&dealing&&dealClock<1.67f;k++)yield return Drawn;
            Verify(dealing&&Board.rev==0&&controls.TrueForAll(c=>c.label=="Bỏ qua   [Space]"),
                "opening labels do not capture input");
            Snap("deal-counts");
            yield return Press("Bỏ qua   [Space]");
            Verify(!dealing&&Board.rev==0,"skip from the fading banner commits no move");
            Home();yield return Drawn;
            yield return Press("HƯỚNG DẪN CHƠI");yield return Drawn;yield return Drawn;
            Verify(page==Place.Guided,"first lesson");
            BoardLayout("lesson");Snap("lesson");
            Home();yield return Drawn;
            profile.familiar=(profile.familiar+1)%DuelStage.Names.Length;
            OpenLibrary(false);yield return Drawn;
            ShowExample(db.Id("PN25"));yield return Drawn;yield return Drawn;
            Verify(page==Place.Arena&&FromAlbum,"album example");
            BoardLayout("album");Snap("album");
            ExitReview();yield return Drawn;
            yield return DecorTest();
            // The free camera of the decoration room looks past the bricks to the horizon.
            Home();TryField();stage.AimField(-19,28);yield return Drawn;yield return Drawn;Snap("low");
            stage.AimField(140,19);yield return Drawn;yield return Drawn;Snap("lowest");
        }
    }
}
