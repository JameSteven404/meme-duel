using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // This is a local intent, never an answer. It expires with the exact snapshot
        // whose choices it lists. Costs and targets stay in the core's own questions.
        sealed class DropChoice
        {
            public Carry owner;
            public Goal goal;
            public int action,cursor;
            public Vector2 pointer;
            public bool followPointer;
            public List<int> options;
        }
        DropChoice pendingDrop;
        readonly RulesPages dropRules=new RulesPages();
        const int DropPageSize=4;
        // One way is played at once. Two, such as summon or set, are a choice at the chosen place.
        void AskDrop(Carry c,Goal goal)
        {
            var ways=c.drops.FindAll(d=>d.goal.Equals(goal)).ConvertAll(d=>d.way);
            if(ways.Count==0)return;
            if(ways.Count==1){pendingDrop=null;ResolveDrop(c,ways[0],goal);return;}
            // Moving on to another place keeps the way chosen so far.
            int at=pendingDrop?.owner==c?Math.Max(0,ways.IndexOf(pendingDrop.action)):0;
            if(pendingDrop==null){dropRules.at=0;dropReveal.Close();}
            pendingDrop=new DropChoice{owner=c,goal=goal,options=ways,cursor=at,action=ways[at],pointer=Mouse};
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
            pendingDrop=null;
            ResolveDrop(d.owner,d.options[index],d.goal);
        }
        void DropCursor(int next)
        {
            var d=pendingDrop;
            d.followPointer=false;
            d.cursor=(next+d.options.Count)%d.options.Count;
            d.action=d.options[d.cursor];
        }
        static readonly KeyCode[] dropKeys={
            // Moving and confirming at the same time only moves.
            KeyCode.Escape,KeyCode.LeftArrow,KeyCode.UpArrow,KeyCode.RightArrow,
            KeyCode.DownArrow,KeyCode.Tab,KeyCode.Return,KeyCode.KeypadEnter
        };
        bool ChoiceKeys()
        {
            if(pendingDrop==null)return false;
            foreach(var key in dropKeys)if(Input.GetKeyDown(key))return ChoiceKey(key);
            return ChoiceKey(KeyCode.None);
        }
        bool ChoiceKey(KeyCode key)
        {
            var d=pendingDrop;
            if(d==null||overlay==Overlay.Inspect)return false;
            if(!DropValid(d))CancelChoice(false);
            else if(key==KeyCode.Escape)CancelChoice(true);
            else if(key==KeyCode.Return||key==KeyCode.KeypadEnter){
                // Pointer confirmations already sound in G.Hit.
                G.Touch?.Invoke();
                CommitChoice(d.cursor);
            }else if(key!=KeyCode.None){
                int before=d.cursor;
                DropCursor(before+(key==KeyCode.LeftArrow||key==KeyCode.UpArrow?-1:1));
                if(d.cursor!=before)FeedbackFocus();
            }
            return true;
        }
        void TrackChoice()
        {
            var d=pendingDrop;
            if(!DropValid(d)){CancelChoice(false);return;}
            if(overlay==Overlay.Inspect||glossaryOpen||Consumed)return;
            if(CardEvent==CardPointer.Cancel){
                ConsumeCardEvent();CancelChoice(true);return;
            }
            if(CardEvent==CardPointer.Next||CardEvent==CardPointer.Previous){
                if(OverDropReader)return;
                if(d.options.Count>DropPageSize)DropCursor(d.cursor+(CardEvent==CardPointer.Next?1:-1));
                ConsumeCardEvent();
            }
        }
        int DropPageStart(DropChoice d)=>d.cursor/DropPageSize*DropPageSize;
        // The commands open above the chosen place, or below it when that would leave the table.
        // In the back row they stand beside it, off the monsters in front.
        Rect DropPanel(DropChoice d)
        {
            var slot=DropBounds(d.goal);
            int first=DropPageStart(d),count=Math.Min(DropPageSize,d.options.Count-first),lines=1;
            float step=110;
            for(int j=first;j<first+count;j++){
                string caption=PickLabel(d.options[j]);
                lines=Math.Max(lines,CaptionLines(caption));
                step=Mathf.Max(step,CommandStride(caption));
            }
            float width=count*step+(d.options.Count>DropPageSize?52:0),height=114+lines*16;
            if(UseList(width,d.options.Count>DropPageSize))return ListFrame(count,d.options.Count>DropPageSize);
            var place=d.goal.at;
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
        // During a drop the reader belongs to the carried card, even if no
        // card was selected. Include a glossary open beyond its normal frame.
        bool OverDropReader=>ReaderFrame.Contains(Mouse)||OverEffectReader||OverGlossary;
        static void TrackDropPointer(DropChoice d,Vector2 pointer,bool reading)
        {
            // The close event may already have dismissed the glossary. Record
            // the pointer there too, so a repaint cannot change the chosen way.
            if(reading)d.followPointer=false;
            else if(pointer!=d.pointer)d.followPointer=true;
            d.pointer=pointer;
        }
        void DropMenu()
        {
            var d=pendingDrop;
            // Keep reading available until confirmation. Viewing the card
            // must neither spend a resource nor dismiss a chosen cell.
            bool reading=OverDropReader;
            ReadOnBoard(d.owner.id,false,d.owner.zone==Zone.Unit?d.owner.index:-1,0,dropRules,
                d.owner.zone,d.owner.index,action:Picks[d.action]);
            reading|=OverDropReader;
            if(reading){
                if(!Consumed&&CardEvent==CardPointer.Press)ConsumeCardEvent();
                else if(!Consumed&&Probe.HasValue&&ProbeClick){ConsumePointer();ProbeClick=false;}
            }
            TrackDropPointer(d,Mouse,reading||Consumed||glossaryOpen);
            if(overlay!=Overlay.None||CancelSelection(true))return;
            var panel=DropPanel(d);
            int first=DropPageStart(d),visible=Math.Min(DropPageSize,d.options.Count-first);
            bool pages=d.options.Count>DropPageSize;
            float reveal=dropReveal.Read(d.goal.GetHashCode()*8+first/DropPageSize,uiTime,ActionSeconds,profile.reduced);
            if(panel.x==ListLeft){
                if(CommandList(panel,first,visible,reveal,d))return;
            }else if(DropButtons(d,panel,first,visible,pages,reveal))return;
            d.action=d.options[d.cursor];
            // The backdrop swallows clicks so a cancellation cannot also click
            // End Turn, another card, or the board behind the menu.
            if(!Consumed&&(CardEvent==CardPointer.Press||Probe.HasValue&&ProbeClick)){
                bool insidePanel=panel.Contains(Mouse);
                var candidate=insidePanel?null:DropAt(Mouse,d.owner);
                if(CardEvent==CardPointer.Press)ConsumeCardEvent();
                else {ConsumePointer();ProbeClick=false;}
                if(insidePanel||OverDropReader)return;
                // Only a place on the table can take over. The middle of the table is a way out, not a command.
                if(candidate is Goal other&&(other.at!=null||other.Equals(d.goal))){
                    if(!other.Equals(d.goal))AskDrop(d.owner,other);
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
            for(int j=0;j<visible;j++){
                int at=first+j,i=d.options[at];
                var p=new Vector2(panel.x+step*(j+.5f),panel.y+64);
                var r=CommandCell(p,step,panel.yMax);
                var button=new CommandButton(r,PickLabel(i));
                if(button.Hot&&d.followPointer)d.cursor=at;
                Command(button,Board.actions[i],false,at==d.cursor?Mint:CoolLine,reveal,j);
                if(button.Hit("drop/"+i)){CommitChoice(at);return true;}
            }
            return false;
        }
    }
}
