using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // This is a local intent, never a Move. It expires with the exact snapshot
        // whose action indices it references. Costs stay in the usual payment UI.
        sealed class DropChoice
        {
            public Carry owner;
            public int anchor,action,cursor;
            public bool pairByMonster;
            public Vector2 pointer;
            public bool followPointer;
            public readonly List<int> options=new List<int>();
        }
        DropChoice pendingDrop;
        readonly RulesPages dropRules=new RulesPages();
        const int DropPageSize=4;
        bool Placement(int i)
        {
            var m=Board.actions[i];
            return Aim(i)==Target.Empty||m.verb=="set"||m.verb=="scale";
        }
        bool IsHandSpell(Carry c,Move m)=>c.zone==Zone.Hand&&
            (m.verb=="cast"||m.via==c.index&&!m.reserve);

        // A spell dropped onto our back row can be set there OR activated
        // from hand. The latter can have its own target, unrelated to the cell.
        // Never reinterpret a direct drag onto an actual opponent as a Set.
        void AskDrop(Carry c,int anchor)
        {
            var d=new DropChoice{owner=c,anchor=anchor,action=anchor,pointer=Mouse};
            bool back=Board.actions[anchor].verb=="set";
            foreach(var group in c.modes){
                int k=group.FindIndex(i=>SameDrop(i,anchor));
                if(k>=0)d.options.Add(group[k]);
                else if(back&&IsHandSpell(c,Board.actions[group[0]]))d.options.Add(group[0]);
            }
            if(d.options.Count==0)return;
            // A fusion spell can reach several different monsters at the
            // exact same position. Keep each monster's two poses together.
            if(!back&&Aim(anchor)==Target.Empty&&Board.actions[anchor].via>=0){
                d.options.Sort((left,right)=>{
                    var a=Board.actions[left];var b=Board.actions[right];
                    int order=a.from.CompareTo(b.from);
                    return order!=0?order:a.guard.CompareTo(b.guard);
                });
                d.pairByMonster=d.options.Count%2==0;
                for(int n=0;d.pairByMonster&&n<d.options.Count;n+=2){
                    var x=Board.actions[d.options[n]];var y=Board.actions[d.options[n+1]];
                    d.pairByMonster=x.verb==y.verb&&x.from==y.from&&!x.guard&&y.guard;
                }
            }
            int preferred=anchor;
            if(pendingDrop!=null&&pendingDrop.owner==c){
                var method=ActionKind(Board.actions[pendingDrop.action]);
                int at=d.options.FindIndex(i=>ActionKind(Board.actions[i])==method&&SameDrop(i,anchor));
                if(at>=0)preferred=d.options[at];
            }
            d.action=preferred;
            d.cursor=Math.Max(0,d.options.IndexOf(preferred));
            if(pendingDrop==null){dropRules.at=0;dropReveal.Close();}
            pendingDrop=d;
            toastEnd=0;
            audioBus.Cue("tap");
        }
        void CancelChoice(bool animate)
        {
            if(pendingDrop==null)return;
            carry=pendingDrop.owner;pendingDrop=null;
            CancelCarry(animate);
        }
        bool DropValid(DropChoice d)=>d.owner.board==Board&&d.owner.page==page&&
            human&&!stage.Busy&&!dealing&&(overlay==Overlay.None||overlay==Overlay.Inspect)&&
            !RoomInterrupted&&!showResult;

        void CommitChoice(int index)
        {
            var d=pendingDrop;
            if(d==null||!DropValid(d)||(uint)index>=(uint)d.options.Count){
                CancelChoice(false);return;
            }
            var c=d.owner;
            int i=d.options[index];
            pendingDrop=null;
            if(!SameDrop(i,d.anchor)){
                // The player chose to activate instead. Use the same sequence
                // of target/material choices as the button for that spell.
                if(SelectCommand(c.zone,c.index,i))ChooseAction(moveGroup);
                return;
            }
            ResolveDrop(c,i);
        }
        void DropCursor(int next)
        {
            var d=pendingDrop;
            d.followPointer=false;
            d.cursor=(next+d.options.Count)%d.options.Count;
            d.action=d.options[d.cursor];
        }
        bool ChoiceKeys()
        {
            var d=pendingDrop;
            if(d==null||overlay==Overlay.Inspect)return false;
            if(!DropValid(d))CancelChoice(false);
            else if(Input.GetKeyDown(KeyCode.Escape))CancelChoice(true);
            else if(Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.KeypadEnter))CommitChoice(d.cursor);
            else if(Input.GetKeyDown(KeyCode.LeftArrow)||Input.GetKeyDown(KeyCode.UpArrow))DropCursor(d.cursor-1);
            else if(Input.GetKeyDown(KeyCode.RightArrow)||Input.GetKeyDown(KeyCode.DownArrow)||Input.GetKeyDown(KeyCode.Tab))DropCursor(d.cursor+1);
            return true;
        }
        void TrackChoice()
        {
            var d=pendingDrop;
            if(!DropValid(d)){CancelChoice(false);return;}
            if(overlay==Overlay.Inspect)return;
            if(CardEvent==CardPointer.Cancel){
                ConsumeCardEvent();CancelChoice(true);return;
            }
            if(CardEvent==CardPointer.Next||CardEvent==CardPointer.Previous){
                if(ReaderFrame.Contains(Mouse))return;
                if(d.options.Count>DropPageSize)DropCursor(d.cursor+(CardEvent==CardPointer.Next?1:-1));
                ConsumeCardEvent();
            }
        }
        int DropPageStart(DropChoice d)=>d.cursor/DropPageSize*DropPageSize;
        // The commands open above the chosen place, or below it when that would leave the table.
        // In the back row they stand beside it, off the monsters in front.
        Rect DropPanel(DropChoice d)
        {
            var slot=DropBounds(d.anchor);
            int first=DropPageStart(d),count=Math.Min(DropPageSize,d.options.Count-first),lines=1;
            float step=110;
            for(int j=first;j<first+count;j++){
                string caption=CommandCaption(d.options[j]);
                lines=Math.Max(lines,CaptionLines(caption));
                step=Mathf.Max(step,CommandStride(caption));
            }
            float width=count*step+(d.options.Count>DropPageSize?52:0),height=114+lines*16;
            if(UseList(width,d.options.Count>DropPageSize))return ListFrame(count,d.options.Count>DropPageSize);
            var place=DropStation(d.anchor);
            if(place!=null&&place.zone==Zone.Back&&place.side==0){
                float side=slot.xMax+16+width<=1288?slot.xMax+16:slot.x-16-width;
                if(side>=336)return R(side,Mathf.Min(636,774-height),width,height);
            }
            bool pages=d.options.Count>DropPageSize;
            // The page button stays off the rival's extra deck count.
            Rect Above(float gap,float right)=>R(Mathf.Clamp(slot.center.x-width*.5f,336,right-width),slot.y-height-gap,width,height);
            var over=Above(4,pages?1236:1288);
            // On the neon table a monster above has its number plate where the captions would go.
            if(!Stone&&stage.slots.Exists(s=>s.zone==Zone.Unit&&s.occupied&&
                NumberPlate(stage.SlotBounds(s)).Overlaps(R(over.x,over.y+108,over.width,over.height-108))))
                over=Above(36,pages?1176:1288);
            if(over.y<100)over.y=slot.yMax+12;
            return over;
        }
        void DropMenu()
        {
            var d=pendingDrop;
            // Keep reading available until confirmation. Viewing the card
            // must neither spend a resource nor dismiss a chosen cell.
            ReadOnBoard(d.pairByMonster?packet.source[d.action]:d.owner.id,false,-1,0,dropRules);
            if(overlay!=Overlay.None||CancelSelection(true))return;
            var panel=DropPanel(d);
            int first=DropPageStart(d),visible=Math.Min(DropPageSize,d.options.Count-first);
            bool pages=d.options.Count>DropPageSize;
            // A stationary mouse must not undo an arrow key on the next repaint.
            if(Event.current.type!=EventType.Layout&&Mouse!=d.pointer){
                d.pointer=Mouse;
                d.followPointer=true;
            }
            float reveal=dropReveal.Read(d.anchor*64+first,uiTime,ActionSeconds,profile.reduced);
            if(panel.x==ListLeft){
                if(CommandList(panel,first,visible,reveal,d))return;
            }else if(DropButtons(d,panel,first,visible,pages,reveal))return;
            d.action=d.options[d.cursor];
            // The backdrop swallows clicks so a cancellation cannot also click
            // End Turn, another card, or the board behind the menu.
            if(!Consumed&&(CardEvent==CardPointer.Press||Probe.HasValue&&ProbeClick)){
                bool insidePanel=panel.Contains(Mouse);
                int candidate=Inside&&!insidePanel?DropAt(Mouse,d.owner):-1;
                if(CardEvent==CardPointer.Press)ConsumeCardEvent();
                else {ConsumePointer();ProbeClick=false;}
                if(insidePanel||ReaderFrame.Contains(Mouse))return;
                if(candidate>=0&&Placement(candidate)&&Placement(d.anchor)){
                    if(candidate!=d.anchor)AskDrop(d.owner,candidate);
                }else CancelChoice(true);
            }
        }
        bool DropButtons(DropChoice d,Rect panel,int first,int visible,bool pages,float reveal)
        {
            float step=(panel.width-(pages?52:0))/visible;
            if(pages){
                var more=R(panel.xMax-46,panel.y+41,46,46);
                Dial(more,"More",Hot(more));
                Chevron(more.center+new Vector2(2,0),1,Color.white,9);
                if(Hit(more,"Sau")){DropCursor(first+DropPageSize<d.options.Count?first+DropPageSize:0);return true;}
            }
            string shared=visible<2?"":CommandPrice(d.options[first]);
            for(int j=1;j<visible;j++)if(CommandPrice(d.options[first+j])!=shared)shared="";
            if(shared.Length>0){float hud=HudAlpha;HudAlpha*=reveal;PriceTag(new Vector2(panel.x+step*visible*.5f,panel.y+24-TagLift),360,shared);HudAlpha=hud;}
            for(int j=0;j<visible;j++){
                int at=first+j,i=d.options[at];
                var p=new Vector2(panel.x+step*(j+.5f),panel.y+64);
                var r=CommandCell(p,step,panel.yMax);
                var button=new CommandButton(r,CommandCaption(i));
                if(button.Hot&&d.followPointer)d.cursor=at;
                Command(button,Board.actions[i],shared.Length>0?"":CommandPrice(i),
                    visible>1?step-6:240,at==d.cursor?Mint:CoolLine,reveal,j);
                if(button.Hit("drop/"+i)){CommitChoice(at);return true;}
            }
            return false;
        }
    }
}
