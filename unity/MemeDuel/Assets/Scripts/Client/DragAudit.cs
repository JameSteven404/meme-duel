using System;
using System.Collections;
using UnityEngine;
using static MemeDuel.G;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        int dragEventNumber;
        IEnumerator DragEvent(CardPointer input,Vector2 p)
        {
            Probe=p;cardProbe=input;dragEventNumber++;
            yield return Drawn;
            Verify(cardProbe==CardPointer.None&&Consumed,"pointer "+dragEventNumber+" "+input+" "+p+" at "+page+" "+overlay+" rev "+Board?.rev);
            yield return Drawn;
        }
        Vector2 PlaceOf(Zone zone,int side,int index)=>stage.Bounds(stage.Find(zone,side,index)).center;
        int Offered(string act)
        {
            Verify(pendingDrop!=null&&pendingDrop.owner.board==Board&&overlay==Overlay.None,"waiting for player after release");
            int way=pendingDrop.options.Find(i=>Picks[i].act==act);
            Verify(Picks[way].act==act,"post-drop option "+act+" • "+string.Join(" ",pendingDrop.options.ConvertAll(i=>Picks[i].act)));
            return way;
        }
        IEnumerator ConfirmDrop(string act)
        {
            yield return Press("drop/"+Offered(act));
            Verify(pendingDrop==null,"choice dismissed after "+act);
        }
        IEnumerator Drop(Vector2 from,Vector2 to,string picture=null)
        {
            yield return DragEvent(CardPointer.Press,from);
            yield return DragEvent(CardPointer.Move,to);
            if(picture!=null)Snap(picture);
            yield return DragEvent(CardPointer.Release,to);
        }
        IEnumerator DragTest()
        {
            for(int n=1;n<=60;n++){
                for(int side=0;side<2;side++)for(int i=0;i<n;i++){
                    var r=HandLayout.Bounds(side,n,i,false);
                    float radians=HandLayout.Angle(side,n,i)*Mathf.Deg2Rad;
                    float dy=Mathf.Abs(Mathf.Sin(radians))*r.width*.5f+Mathf.Abs(Mathf.Cos(radians))*r.height*.5f;
                    // Both hands run off the canvas, the outer cards of a long one furthest. The own hand covers the last 8 of the back row, as measured on the original.
                    var back=stage.SlotBounds(stage.Find(Zone.Back,side,2));
                    var full=HandLayout.Bounds(side,n,i,false,true);
                    Verify(side!=0||HandLayout.Bounds(0,n,i,false,true,true).yMax<=898,"a raised card shows whole without motion "+n+" "+i);
                    Verify(r.x>80&&r.xMax<1520&&(side==0?r.center.y-dy>=back.yMax-(Stone?9:2)&&r.y<880&&full.yMax<=898:
                        r.center.y+dy<=back.y+2&&r.yMax>-10),"hand edges "+side+" "+n+" "+i+" "+r+" "+back);
                }
            }
            yield return OpeningHand();
            BoardLayout("duel");
            // The bottom row of the screen is where a fast mouse ends up.
            bool calm=profile.reduced;
            foreach(bool still in new[]{false,true}){
                profile.reduced=still;
                Probe=new Vector2(CardPoint(0).x,899);yield return Drawn;yield return Drawn;
                int first=raisedIndex;yield return Drawn;
                Verify(first==0&&raisedIndex==0,"a card stays raised at the bottom edge, reduced "+still+" "+first+" "+raisedIndex);
            }
            profile.reduced=calm;Probe=noPointer;yield return Drawn;
            var pos=CardPoint(0);
            var dst=PlaceOf(Zone.Unit,0,1);
            var empty=new Vector2(224,354);
            int start=Board.rev,mine=Board.sides[0].hand[0];
            bool Untouched()=>Board.rev==start&&Board.sides[0].hand[0]==mine&&!Carrying;
            for(int j=0;j<5;j++){
                var slot=stage.Find(Zone.Unit,0,j);
                var place=stage.Bounds(slot).center;
                yield return Drop(pos,place);
                int set=Offered("set");
                Probe=Control("drop/"+set);
                yield return Frames(4);
                Verify(Untouched()&&pendingDrop.goal.at==slot&&pendingDrop.action==set&&stage.HasPreview(slot),"set preview at column "+(j+1));
                Snap("slot-"+(j+1));
                yield return DragEvent(CardPointer.Cancel,place);
                Probe=noPointer;yield return Drawn;
                Verify(!stage.HasPreview(slot)&&pendingDrop==null&&Untouched(),"cancel each column");
            }
            // A single click still selects. A short movement before release is a click, too.
            yield return DragEvent(CardPointer.Press,pos);
            yield return DragEvent(CardPointer.Release,pos+new Vector2(3,-2));
            Verify(hasChoice&&methods.Count==2&&Untouched(),"click fallback");Snap("tap");
            // A lit place asks the same question as a drop there.
            yield return HitPoint(dst,"lit place");
            Verify(pendingDrop!=null&&pendingDrop.goal.at==stage.Find(Zone.Unit,0,1)&&Untouched(),"a lit place offers both ways");
            CancelChoice(false);GUIReset();yield return Drawn;

            yield return DragEvent(CardPointer.Press,pos);
            yield return DragEvent(CardPointer.Move,empty);
            Verify(Carrying&&DropAt(empty)==null,"invalid spot");
            yield return DragEvent(CardPointer.Release,empty);
            Verify(!hasChoice&&Untouched(),"bounce");
            yield return Drop(pos,dst,"summon");
            Verify(pendingDrop.options.Count==2&&Untouched(),"both ways offered without spending");Snap("decide");
            int down=Offered("set");
            Probe=Control("drop/"+down);yield return Frames(4);
            Verify(pendingDrop.action==down&&stage.HasPreview(stage.Find(Zone.Unit,0,1)),"set preview");Snap("rotate");
            yield return Press("Đọc toàn bộ");
            Verify(overlay==Overlay.Inspect&&inspectId==mine&&Untouched(),"read during decision");
            yield return Press("Quay lại");
            Verify(pendingDrop!=null&&pendingDrop.action==down&&overlay==Overlay.None&&Untouched(),"reading keeps the place and the way");
            yield return HitPoint(new Vector2(70,672),"outside drop choices");
            Verify(Untouched()&&pendingDrop==null&&!hasChoice,"outside cancels");
            yield return Drop(pos,dst);
            yield return HitPoint(PlaceOf(Zone.Unit,0,4),"change destination");
            Verify(Untouched()&&pendingDrop.goal.at==stage.Find(Zone.Unit,0,4),"new cell before accepting");
            var retained=pendingDrop;
            var goal=retained.goal;
            int action=retained.action;
            int cursor=retained.cursor;
            bool SameDrop()=>Untouched()&&pendingDrop==retained&&retained.goal.Equals(goal)&&
                retained.cursor==cursor&&retained.action==action;
            if(glossDrawn&&glossLinks.Count>0){
                yield return HitPoint(glossLinks[0].area.center,"explain a term before confirming");
                Verify(glossaryOpen&&SameDrop(),"opening a term keeps the pending action");
                yield return DragEvent(CardPointer.Next,GlossPanel.center);
                Verify(glossaryOpen&&SameDrop()&&!retained.followPointer,"the glossary owns scroll above a drop menu");
                Probe=GlossClose.center;ProbeClick=true;
                yield return Drawn;
                Verify(Consumed&&!glossaryOpen&&SameDrop()&&!retained.followPointer,"closing a term keeps the command");
                yield return Drawn;
                Verify(SameDrop()&&!retained.followPointer,"a stationary pointer stays out after closing");
                Probe=noPointer;yield return Drawn;
            }
            yield return HitPoint(new Vector2(ReaderFrame.center.x,ReaderFrame.yMax-18),"card text beside the choice");
            Verify(Untouched(),"the reader does not play the card");
            if(overlay!=Overlay.None)yield return Press("Quay lại");
            Verify(SameDrop(),"reading keeps the same object, goal and action");
            CancelChoice(false);yield return Drawn;
            Verify(Untouched()&&pendingDrop==null,"choice cancels");
            // The core asks for a place of its own. The drop has already answered it.
            yield return DragEvent(CardPointer.Press,pos);
            yield return DragEvent(CardPointer.Release,dst);
            yield return ConfirmDrop("summon");
            yield return Drawn;
            for(int k=0;k<600&&Board.sides[0].units[1].id!=mine;k++){
                Verify(stage.HasPreview(stage.Find(Zone.Unit,0,1))&&HiddenByDrag(0),"the card waits where it was let go");
                yield return Drawn;
            }
            yield return Decided();
            Verify(Board.sides[0].units[1].id==mine&&!Board.sides[0].units[1].hidden,"summoned where it was let go");Snap("placed");
            yield return OpeningHand();
            mine=Board.sides[0].hand[0];
            yield return Drop(CardPoint(0),PlaceOf(Zone.Unit,0,3));
            yield return ConfirmDrop("set");
            yield return Decided();
            var guard=Board.sides[0].units[3];
            Verify(guard.id==mine&&guard.guard&&guard.hidden,"set where it was let go");Snap("guard");
            yield return CheckDropKeys();
            yield return SpellDrops();
            yield return AttackDrops();
            yield return ExtraDrop();
            yield return TributeDrop();
            Debug.Log("Drag checks • click, release, cancel, set, summon, spell, attack, direct, extra");
        }
        // A Tribute Summon names its price and marks what it takes, before anything is paid.
        IEnumerator TributeDrop()
        {
            yield return Reach("a tribute summon without a question",p=>Turn(p)&&Array.Find(p.view.actions,a=>a.act=="summon"&&a.n>0)is Pick way&&
                way.n==Array.FindAll(p.state.sides[0].units,u=>u.id!=-2).Length);
            int rev=Board.rev,summon=Array.FindIndex(Picks,a=>a.act=="summon"&&a.n>0),free=Array.FindIndex(Board.sides[0].units,u=>u.id==-2);
            var card=Picks[summon];
            bool Told(int n)=>PickLabel(n)==(Picks[n].act=="set"?"Hiến tế và úp":"Triệu hồi hiến tế")&&stage.slots.FindAll(Pays).Count==card.n;
            yield return ClickHand(card.slot+1);
            // The card may offer an effect of its own first.
            SetMethod(methods.IndexOf(summon));yield return Drawn;
            Verify(picked==summon&&Told(picked),"the command says what it costs");Snap("tribute-command");
            GUIReset();yield return Drawn;
            yield return Drop(CardPoint(card.slot),PlaceOf(Zone.Unit,0,free));
            Verify(Board.rev==rev&&Told(Offered("summon"))&&Told(Offered("set")),"a drop asks before it takes a monster");Snap("tribute-drop");
            CancelChoice(false);yield return Drawn;
            Verify(Board.rev==rev&&stage.slots.FindAll(Pays).Count==0,"cancelling keeps every monster");
        }
        IEnumerator CheckDropKeys()
        {
            yield return OpeningHand();
            int mine=Board.sides[0].hand[0],rev=Board.rev;
            yield return Drop(CardPoint(0),PlaceOf(Zone.Unit,0,2));
            int set=Offered("set");
            DropCursor(pendingDrop.options.IndexOf(set)-1);
            var choice=pendingDrop;
            int original=choice.cursor;
            var under=new Vector2(380,GlossPanel.center.y);
            TrackDropPointer(choice,under,true);
            Verify(!choice.followPointer&&choice.pointer==under,"reader suspends command hover");
            var close=GlossClose.center;
            TrackDropPointer(choice,close,true);
            TrackDropPointer(choice,close,false);
            Verify(!choice.followPointer&&choice.cursor==original&&choice.action==choice.options[original],
                "repainting after close cannot move the keyboard selection");
            TrackDropPointer(choice,close+Vector2.right,false);
            Verify(choice.followPointer,"fresh motion restores hover");
            TrackDropPointer(choice,Mouse,true);
            // Let the sound of opening the choice finish before the first key.
            float ready=uiTime+FocusGap+.04f;
            while(uiTime<ready)yield return Drawn;
            int focus=0,taps=0;
            void Heard(string cue){if(cue=="hover")focus++;if(cue=="tap")taps++;}
            audioBus.Heard+=Heard;
            try{
                ChoiceKey(KeyCode.RightArrow);
                Verify(pendingDrop.action==set&&Board.rev==rev&&focus==1&&taps==0,"focus one drop action by key");
                yield return Drawn;
                ChoiceKey(KeyCode.Return);
                Verify(pendingDrop==null&&taps==1,"one keyboard drop confirmation");
            }finally{audioBus.Heard-=Heard;}
            yield return Decided();
            var guard=Board.sides[0].units[2];
            Verify(guard.id==mine&&guard.guard&&guard.hidden,"set in the chosen slot by key");
        }
        // One spell, one free cell of the back row: played there, set there, or played from the open middle.
        IEnumerator SpellDrops()
        {
            foreach(string way in new[]{"set","activate","middle"}){
                int hand=-1;
                yield return Reach("a spell to drop",p=>{
                    if(!Turn(p)||p.state.sides[0].supports[3].id!=-2)return false;
                    hand=Array.FindIndex(p.state.sides[0].hand,id=>id>=0&&Engine.Kind(id)=="spell"&&db.cards[id].style!="field");
                    return hand>=0&&PickOf(p,"set",Zone.Hand,hand)>=0&&PickOf(p,"activate",Zone.Hand,hand)>=0;
                });
                int spell=Board.sides[0].hand[hand],start=Board.rev;
                if(way=="middle"){
                    yield return Drop(CardPoint(hand),ActivateHere.center,"spell-middle");
                    Verify(pendingDrop==null&&Board.rev>start,"the middle only activates");
                }else{
                    yield return Drop(CardPoint(hand),PlaceOf(Zone.Back,0,3));
                    Verify(pendingDrop.options.Count==2&&Board.rev==start&&Board.sides[0].supports[3].id==-2,"release spends nothing");
                    Snap("spell-"+way);
                    yield return ConfirmDrop(way);
                }
                if(way=="set"){
                    yield return Decided();
                    var support=Board.sides[0].supports[3];
                    Verify(support.hidden&&support.id==spell,"set only in the requested cell");
                }else Verify(Array.Exists(packet.view.events,e=>e.kind=="activated"&&e.id==spell)||
                    packet.view.ask.id==spell||Array.Exists(packet.view.chain,l=>l.id==spell),"the spell is being played");
            }
        }
        IEnumerator AttackDrops()
        {
            // Two targets, so the core would ask which one.
            int from=-1;
            yield return Reach("an attack with two targets",p=>Turn(p)&&(from=PickOf(p,"attack",Zone.Unit,-1))>=0&&
                Array.FindAll(p.state.sides[1].units,u=>u.id!=-2).Length>1);
            int attacker=Picks[from].slot,victim=Array.FindLastIndex(Board.sides[1].units,u=>u.id!=-2);
            var origin=PlaceOf(Zone.Unit,0,attacker);
            yield return DragEvent(CardPointer.Press,origin);
            yield return DragEvent(CardPointer.Release,LifeFrame(1).center);
            Verify(!Carrying&&pendingDrop==null&&FreeTurn,"life gauge is not a target");
            yield return Drop(origin,PlaceOf(Zone.Unit,1,victim),"attack");
            Verify(plan==null||Planned>=0,"the chosen target is offered");
            for(int k=0;k<120&&plan!=null&&packet.view.ask.kind=="victim";k++){stage.CancelScene();wait=0;yield return Drawn;}
            Verify(Array.Exists(packet.view.events,e=>e.kind=="attack"&&e.to.slot==victim)||packet.view.fight.to.slot==victim,"attack the monster it was dropped on");
            yield return Reach("a direct attack",p=>Turn(p)&&(from=PickOf(p,"attack",Zone.Unit,-1))>=0&&
                Array.TrueForAll(p.state.sides[1].units,u=>u.id==-2));
            int rev=Board.rev;
            yield return Drop(PlaceOf(Zone.Unit,0,Picks[from].slot),stage.DefendedUI(1),"direct");
            Verify(Board.rev>rev,"attack the rival by gesture");
        }
        // The list of the extra deck closes under the card. Its cost is still chosen in the core's own questions.
        IEnumerator ExtraDrop()
        {
            int way=-1;
            yield return Reach("a summon from the extra deck",p=>Turn(p)&&
                (way=Array.FindIndex(p.view.actions,a=>a.act is "synchro" or "xyz" or "link"))>=0);
            int id=Picks[way].id;
            yield return Press("Bộ phụ");
            var item=controls.Find(x=>x.label==db.Name(id));
            Verify(item.rect.width>0,"extra list");
            var to=Grip(item.rect,Zone.Extra,Array.IndexOf(Board.sides[0].extra,id),id,true).drops[0].goal;
            int rev=Board.rev;
            yield return DragEvent(CardPointer.Press,item.rect.center);
            yield return DragEvent(CardPointer.Move,stage.Bounds(to.at).center);
            Verify(overlay==Overlay.None&&carry.pile&&Carrying&&Board.rev==rev,"leave pile while dragging");Snap("extra");
            yield return DragEvent(CardPointer.Release,stage.Bounds(to.at).center);
            for(int k=0;k<20&&!Array.Exists(Board.sides[0].units,u=>u.id==id);k++){
                yield return Decided();
                if(FreeTurn)break;
                if(!Array.Exists(Board.sides[0].units,u=>u.id==id))Answer(Engine.Hint());
            }
            Verify(Board.sides[0].units[to.at.index].id==id,"the big monster stands where it was let go");
            yield return Decided();Snap("extra-placed");
        }
    }
}
