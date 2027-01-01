using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // The hand, field and Extra Deck all use the same press / move / release contract. A drop is the same
    // answer as the card's command, plus the place: the core still asks for it, and the drop has the reply ready.
    internal sealed partial class DuelClient
    {
        enum CardPointer { None, Press, Move, Release, Cancel, Next, Previous }
        // Where a card can be let go: a place on the table, the rival, or the open middle to activate it.
        readonly struct Goal:IEquatable<Goal>
        {
            public readonly Station at;
            public readonly bool direct;
            public Goal(Station at,bool direct=false){this.at=at;this.direct=direct;}
            // A free place of our own, where the card itself comes to lie.
            public bool Own=>at!=null&&(at.side==0||at.index>=5)&&!at.occupied;
            public bool Equals(Goal other)=>at==other.at&&direct==other.direct;
            public override bool Equals(object other)=>other is Goal goal&&Equals(goal);
            public override int GetHashCode()=>(at,direct).GetHashCode();
        }
        sealed class Carry
        {
            public Board board;
            public Place page;
            public Zone zone;
            public int index,id;
            public Rect source;
            public bool pile,moving;
            public float lean,lastMotion;
            public Vector2 start;
            public readonly List<(int way,Goal goal)> drops=new List<(int,Goal)>();
        }
        Carry carry;
        // QA sends the same pointer transitions through IMGUI as a mouse.
        CardPointer cardProbe;
        bool probeRepeat;
        object firstPressLayer;
        bool firstPressOnCommand;
        // All that one press can swap under a resting pointer. Tabs, steppers and switches stay out: they may be pressed fast.
        object PressLayer=>(page,overlay,pendingDrop!=null,RoomLocked,deciding,studySummary,clipPage,pendingOutfit!=null,
            resetPending,seeSource,chainFocus<0,logFocus<0,stage.CloseMate,libraryRoom?.PressLayer,
            bookPage,packSheet,bookTrade!=null,bookProblem,reveal?.summary,reveal?.detail,glossaryOpen,
            // Returning to a mark puts Activate exactly under the same pointer.
            page==Place.Arena&&Board!=null&&MarkedReply>=0&&!MarkOnPage);
        bool Carrying=>carry!=null&&carry.moving;
        Rect ActivateHere=>R(722,stage.ToUI(Vector3.zero).y-40,156,79);
        CardPointer CardEvent
        {
            get{
                var e=Event.current;
                if(isAudit&&Probe.HasValue)return e.type==EventType.Repaint?cardProbe:CardPointer.None;
                if(e.type==EventType.MouseDown)return e.button==0?CardPointer.Press:CardPointer.Cancel;
                if(e.type==EventType.MouseDrag&&e.button==0)return CardPointer.Move;
                if(e.type==EventType.MouseUp&&e.button==0)return CardPointer.Release;
                if(e.type==EventType.ScrollWheel&&e.delta.y!=0)return e.delta.y>0?CardPointer.Next:CardPointer.Previous;
                if(e.type==EventType.Ignore||e.type==EventType.MouseLeaveWindow)return CardPointer.Cancel;
                return CardPointer.None;
            }
        }
        void ConsumeCardEvent()
        {
            ConsumePointer();
            if(isAudit&&cardProbe!=CardPointer.None){cardProbe=CardPointer.None;return;}
            var e=Event.current;
            if(e.type!=EventType.Ignore&&e.type!=EventType.Repaint)e.Use();
        }
        // A second mouse-down must not press what lies underneath the reader,
        // pass after closing the chain, or execute a command replacing a card.
        // Nor may it cancel the room, confirm the question or start the match that the first one brought up.
        // Keep rapid toggles and paging within the same sheet working. True when the press is spent.
        bool GuardRepeatedPress()
        {
            bool test=isAudit&&Probe.HasValue;
            if(CardEvent!=CardPointer.Press&&!(test&&ProbeClick&&Event.current.type==EventType.Repaint))return false;
            bool repeat=test?probeRepeat:Event.current.clickCount>1;
            if(!repeat){
                firstPressLayer=PressLayer;
                // Commands open over the field. Once they close, the same spot is a target.
                firstPressOnCommand=page==Place.Arena&&pendingDrop==null&&(InsideCommands||PhaseMenu);
                return false;
            }
            bool command=page==Place.Arena&&overlay==Overlay.None&&pendingDrop==null&&
                (firstPressOnCommand||HasCommands&&CommandArea.Contains(Mouse)||!isReview&&OnSeal);
            if(!command&&PressLayer.Equals(firstPressLayer))return false;
            ConsumeCardEvent();
            return true;
        }
        bool HoldCard(Rect rect,Zone zone,int side,int index,int id,bool pile=false)
        {
            if(carry!=null||pendingDrop!=null||side!=0||id<0||Consumed||!Hot(rect)||CardEvent!=CardPointer.Press||
                !human||stage.Busy||dealing||RoomInterrupted||showResult)return false;
            if(page!=Place.Arena||!canPlay&&!pile)return false;
            var c=Grip(rect,zone,index,id,pile);
            if(c==null)return false;
            returningId=-1;
            GUI.FocusControl(null);
            carry=c;
            ConsumeCardEvent();
            return true;
        }
        // While a card's commands are open, its places are lit. A press on one asks the
        // same question as a drop there.
        Carry offer;
        (Board board,Zone zone,int index) offered;
        bool OfferAt(Station s)
        {
            if(!HasCommands||isReview||selectedSide!=0||s.occupied)return false;
            var now=(Board,selectedZone,selectedIndex);
            if(offered!=now||offer==null){
                offered=now;
                offer=Grip(ChosenCard,selectedZone,selectedIndex,selectedId,false)??new Carry();
            }
            return offer.drops.Exists(d=>d.goal.at==s);
        }
        // Everything the card may do and where. Null when nothing it does has a place.
        Carry Grip(Rect rect,Zone zone,int index,int id,bool pile)
        {
            if(!FreeTurn)return null;
            var c=new Carry{source=rect,start=Mouse,zone=zone,index=index,id=id,pile=pile,board=Board,page=page};
            var known=new HashSet<(string,int)>();
            for(int i=0;i<Picks.Length;i++){
                // Two copies in the workshop give the same command twice.
                if(!Offers(i,zone,0,index)||!known.Add((Picks[i].act,Picks[i].effect)))continue;
                foreach(var goal in Goals(i,zone))c.drops.Add((i,goal));
            }
            return c.drops.Count>0?c:null;
        }
        // Only the core knows every ban on a place. If it does not offer the one that was chosen, its question stays open.
        IEnumerable<Goal> Goals(int way,Zone from)
        {
            var p=Picks[way];
            string kind=Engine.Kind(p.id);
            bool field=db.cards[p.id].style=="field";
            IEnumerable<Goal> Free(Zone zone,int first,int end)
            {
                for(int k=first;k<end;k++){
                    var s=stage.Find(zone,0,k);
                    if(s!=null&&!s.occupied)yield return new Goal(s);
                }
            }
            switch(p.act){
                case "attack":
                    foreach(int k in p.places)yield return k<0?new Goal(null,true):new Goal(stage.Find(Zone.Unit,1,k));
                    yield break;
                case "synchro":case "xyz":case "link":
                    foreach(var g in Free(Zone.Unit,0,7))if(Array.IndexOf(p.places,g.at.index)>=0)yield return g;
                    yield break;
                case "summon":case "set":case "own_way":
                    if(kind=="monster"){foreach(var g in Free(Zone.Unit,0,from==Zone.Extra?7:5))yield return g;yield break;}
                    if(field)yield return new Goal(stage.Find(Zone.Ground,0));
                    else foreach(var g in Free(Zone.Back,0,5))yield return g;
                    yield break;
                case "activate":
                    if(from!=Zone.Hand)yield break;
                    if(field)yield return new Goal(stage.Find(Zone.Ground,0));
                    else if(kind=="spell")foreach(var g in Free(Zone.Back,0,5))yield return g;
                    yield return default;
                    yield break;
            }
        }
        void CancelCarry(bool animate=false)
        {
            var c=carry;
            carry=null;pendingDrop=null;stage?.ClearPreview();
            if(!animate) {returningId=-1;return;}
            toastEnd=0;
            if(c==null||!c.moving||Board!=c.board||page!=c.page||overlay!=Overlay.None)return;
            if(c.pile){Pop(Overlay.Pile);return;}
            if(profile.reduced)return;
            returningId=c.id;returningSlot=c.zone==Zone.Hand?c.index:-1;
            returningBoard=Board;returnStart=uiTime;returnFrom=FlyingCard(Mouse);
            returnToCard=c.zone==Zone.Hand?HandLayout.Bounds(0,Board.sides[0].hand.Length,c.index,isReview):c.source;
        }
        bool CarryKeys()
        {
            if(ChoiceKeys())return true;
            if(carry==null)return false;
            if(Input.GetKeyDown(KeyCode.Escape))CancelCarry(true);
            return true;
        }
        // Input coordinates have already been transformed to the 1600 x 900
        // layout by G.Begin. MouseUp is checked even outside the letterbox.
        void TrackCarry()
        {
            if(returningId>=0&&(!Returning||CardEvent==CardPointer.Press))returningId=-1;
            if(pendingDrop!=null){TrackChoice();return;}
            if(carry==null)return;
            var c=carry;var kind=CardEvent;
            if(c.board!=Board||c.page!=page||!human||stage.Busy||RoomInterrupted||
                overlay!=(c.pile&&!c.moving?Overlay.Pile:Overlay.None)){
                CancelCarry();return;
            }
            if(kind==CardPointer.None)return;
            if(kind==CardPointer.Cancel){
                ConsumeCardEvent();CancelCarry(true);return;
            }
            if(kind==CardPointer.Next||kind==CardPointer.Previous){
                ConsumeCardEvent();return;
            }
            if(kind!=CardPointer.Release&&kind!=CardPointer.Move)return;
            ConsumeCardEvent();
            if(!c.moving&&(Mouse-c.start).sqrMagnitude>=DragThresholdSq){
                c.moving=true;
                if(c.pile)ClosePopup();
                toastEnd=0;
                audioBus.Cue("tap");
            }
            if(kind==CardPointer.Move&&c.moving&&!profile.reduced){
                c.lean=Mathf.Clamp(-Event.current.delta.x*.23f,-7,7);c.lastMotion=uiTime;
            }
            if(kind!=CardPointer.Release)return;
            if(!c.moving){
                carry=null;
                if(!Inside||!Inset(c.source,-8).Contains(Mouse))return;
                audioBus.Cue("tap");
                if(c.pile){ClosePopup();Select(c.zone,0,c.index);}
                else SelectOrUse(c.zone,0,c.index);
                return;
            }
            if(!(DropAt(Mouse) is Goal goal)){CancelCarry(true);return;}
            carry=null;raisedIndex=-1;
            AskDrop(c,goal);
        }
        // The rest of a drop: which place answers the core once it asks.
        // Hand: how many cards were held then, or -1 for a card from elsewhere. Sent: the place has been answered.
        sealed class DropPlan { public int id,index,hand=-1; public Goal goal; public bool down,guard,sent; }
        DropPlan plan;
        // The card stays where it was let go until its own scene takes it from there.
        bool Placing=>plan!=null&&plan.hand==Board.sides[0].hand.Length&&!plan.goal.at.occupied;
        int Planned
        {
            get{
                if(plan==null||plan.sent||!human)return -1;
                var ask=packet.view.ask;
                if(ask.id!=plan.id)return -1;
                var to=plan.goal.at;
                return ask.kind switch{
                    "slot"=>to==null||to.zone!=Zone.Unit&&to.zone!=Zone.Back?-1:
                        Array.FindIndex(Picks,p=>p.act=="slot"&&p.n==to.index),
                    "victim"=>Array.FindIndex(Picks,p=>plan.goal.direct?!p.Card&&p.act=="attack":
                        p.Card&&p.Where==Zone.Unit&&p.side==to?.side&&p.slot==to.index),
                    _=>-1};
            }
        }
        // A new command or a reply window ends the plan. Tributes, costs and targets may come before the place.
        // After the place, only the stance of the card itself still keeps it in the hand.
        void KeepPlan()
        {
            var ask=packet.view?.ask;
            if(plan==null||ask!=null&&ask.kind is not ("act" or "respond" or "trigger" or "order")&&
                (!plan.sent||ask.kind=="stance"&&ask.id==plan.id))return;
            plan=null;stage.ClearPreview();
        }
        void ResolveDrop(Carry c,int way,Goal goal)
        {
            stage.ClearPreview();
            if(c.board!=Board||c.page!=page||RoomInterrupted||!canPlay)return;
            if(goal.at!=null)stage.LetGo(goal.at);
            plan=new DropPlan{id=c.id,goal=goal};
            if(goal.Own&&c.zone==Zone.Hand){
                plan.hand=Board.sides[0].hand.Length;plan.index=c.index;
                plan.down=Picks[way].act=="set";plan.guard=Board.actions[way].guard;
            }
            Answer(way);
        }
        Rect DropBounds(Goal goal)
        {
            if(goal.at!=null)return stage.SlotBounds(goal.at);
            if(!goal.direct)return ActivateHere;
            var p=stage.DefendedUI(1);
            return R(p.x-101,p.y-89,202,175);
        }
        Goal? DropAt(Vector2 pos)=>Carrying?DropAt(pos,carry):null;
        Goal? DropAt(Vector2 pos,Carry current)
        {
            if(current==null||!Inside)return null;
            Goal? best=null;
            float distance=float.PositiveInfinity;
            // A generous catch area must never steal the centre of a neighbour.
            foreach(var (_,goal) in current.drops){
                Rect r=DropBounds(goal);
                if(r.width<1||!Inset(r,-4).Contains(pos))continue;
                float d=(r.center-pos).sqrMagnitude;
                if(d<distance){best=goal;distance=d;}
            }
            return best;
        }
    }
}
