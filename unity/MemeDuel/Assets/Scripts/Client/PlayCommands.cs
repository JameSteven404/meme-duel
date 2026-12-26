using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        void ChooseAction(int group)
        {
            if(!canPlay||picked<0)return;
            if(methods.Count==0){if(isHint||Aimed(picked))Answer(picked);}
            else if((uint)group<(uint)methods.Count)Answer(methods[group]);
        }
        const int CommandsPerPage=4;
        // Commands open right beside the card they belong to.
        bool HasCommands=>canPlay&&picked>=0&&methods.Count>0&&!isHint;
        Rect ChosenCard
        {
            get{
                if(selectedZone==Zone.Hand)
                    return HandLayout.Bounds(0,Board.sides[0].hand.Length,selectedIndex,false,true,profile.reduced);
                if(selectedZone==Zone.Out)return stage.VoidBounds(selectedSide);
                var slot=stage.Find(selectedZone,selectedSide,selectedZone==Zone.Unit||selectedZone==Zone.Back?selectedIndex:0);
                return slot==null?R(750,700,100,60):stage.SlotBounds(slot);
            }
        }
        // A suggested move opens one command of its own.
        bool CardHint=>canPlay&&isHint&&picked>=0&&methods.Count>0;
        int FirstCommand=>moveGroup/CommandsPerPage*CommandsPerPage;
        int CommandCount=>CardHint?1:Math.Min(CommandsPerPage,methods.Count-FirstCommand);
        int CommandAt(int k)=>CardHint||FirstCommand+k==moveGroup?picked:methods[FirstCommand+k];
        Rect CommandArea
        {
            get{
                int count=CommandCount,lines=1;
                float step=110;
                for(int k=0;k<count;k++){
                    string caption=PickLabel(CommandAt(k));
                    lines=Math.Max(lines,CaptionLines(caption));
                    step=Mathf.Max(step,CommandStride(caption));
                }
                bool paged=!CardHint&&methods.Count>CommandsPerPage;
                float width=count*step+(paged?52:0),height=90+lines*16;
                if(UseList(width,paged))return ListFrame(count,paged);
                var card=ChosenCard;
                // Below a shared zone stand the player's own monsters. The gap between the two zones is free.
                if(selectedZone==Zone.Unit&&selectedIndex>=5)return R(800-width*.5f,card.center.y-height*.5f+12,width,height);
                // Beside a hand card, a back-row card or the extra deck the commands stay under the monsters'
                // numbers, and the pile can still be opened again. A very wide row still opens above.
                if(selectedZone==Zone.Hand||selectedZone==Zone.Extra||selectedZone==Zone.Back){
                    float side=card.xMax+16+width<=1288?card.xMax+16:card.x-16-width;
                    if(side>=334)return R(side,Mathf.Min(646,HandLayout.Top(false)-6-height),width,height);
                }
                // A monster acts on what stands above it, so its commands open below, off those targets.
                // They fit exactly between its numbers and the hand. The key tag above a suggestion takes the room of the hand's upper edge.
                float y=selectedZone!=Zone.Unit?card.y-height-3:CardHint?Mathf.Min(card.yMax+48,774-height):Mathf.Max(card.yMax+18.5f,HandLayout.Top(false)-4-height);
                return R(Mathf.Clamp(card.center.x-width*.5f,334,1288-width),y,width,height);
            }
        }
        // The discs and their captions cover the table. The space between two discs still belongs to the card below.
        bool InsideCommands
        {
            get{
                if(!HasCommands&&!CardHint)return false;
                var box=CommandArea;
                if(!box.Contains(Mouse))return false;
                // The visible part of a support remains reachable
                // beside a round button. Empty slots must never confirm through it.
                if(box.x==ListLeft)return true;
                int count=CommandCount;
                bool paged=!CardHint&&methods.Count>CommandsPerPage;
                if(paged&&Mouse.x>=box.xMax-52)return true;
                float step=(box.width-(paged?52:0))/count;
                int index=Mathf.Clamp((int)((Mouse.x-box.x)/step),0,count-1);
                if(MenuButton(box,step,index,CommandAt(index)).Contains(Mouse))return true;
                foreach(var s in stage.slots){
                    if(s.side!=0||s.zone!=Zone.Back||!s.occupied)continue;
                    if(stage.PrintBounds(s,false).Contains(Mouse))return false;
                }
                return true;
            }
        }
        CommandButton MenuButton(Rect box,float step,int offset,int action)
        {
            var at=new Vector2(box.x+step*(offset+.5f),box.y+40);
            return new CommandButton(CommandCell(at,step,box.yMax),PickLabel(action));
        }
        bool InsideDrawer=>DrawerOpen&&(Drawer.Contains(Mouse)||!DrawerFolded&&WideAsk&&FoldTab.Contains(Mouse));

        // The words often cross a lit slot, so they carry their own ground.
        static void Reason(Rect r,string words)
        {
            float w=Mathf.Min(r.width,Width(DuelLanguage.Display(words),17,Face.Bold)+28);
            bool one=w<r.width;
            var plate=R(r.center.x-w*.5f,r.y+(one?8:0),w,r.height-(one?16:0));
            Box(plate,C(0x101629,.86f),10);
            var inner=R(plate.x+10,plate.y+1,plate.width-20,plate.height-2);
            if(one)Text(inner,words,17,Ivory,Face.Bold,TextAnchor.MiddleCenter,false,13);
            else SummaryText(inner,words,17,Ivory,Face.Bold,13,TextAnchor.MiddleCenter);
        }
        // Across the middle row, between the number plates of both sides and beside the turn disc.
        // Only a monster in that row has its advice below its commands, still above the hand.
        Rect ReasonArea(Rect box)
        {
            bool below=selectedZone==Zone.Unit&&selectedIndex>=5;
            return R(Mathf.Clamp(box.center.x-270,360,below?700:512),below?box.yMax+10:Mathf.Min(box.y-80,367),540,50);
        }
        void ActionMenu()
        {
            if(!HasCommands&&!CardHint){commandReveal.Close();return;}
            if(CancelSelection(false)){commandReveal.Close();return;}
            float reveal=commandReveal.Read(((int)selectedZone*256+selectedIndex)*64+FirstCommand,uiTime,ActionSeconds,profile.reduced);
            var box=CommandArea;
            int count=CommandCount;
            if(box.x==ListLeft){CommandList(box,FirstCommand,count,reveal);return;}
            bool paged=!CardHint&&methods.Count>CommandsPerPage;
            float step=(box.width-(paged?52:0))/count;
            if(paged){
                int pages=(methods.Count+CommandsPerPage-1)/CommandsPerPage,current=FirstCommand/CommandsPerPage;
                var more=R(box.xMax-46,box.y+17,46,46);
                Dial(more,"More",Hot(more));
                Chevron(more.center+new Vector2(2,0),1,Color.white,9);
                int next=Scroll(box,current,pages);
                if(Hit(more,"Sau"))next=(current+1)%pages;
                if(next!=current){SetMethod(next*CommandsPerPage);return;}
            }
            for(int k=0;k<count;k++){
                int action=CommandAt(k),j=CardHint?moveGroup:FirstCommand+k;
                var button=MenuButton(box,step,k,action);
                Command(button,Board.actions[action],CardHint,CardHint?Sun:j==moveGroup?Mint:CoolLine,reveal,k);
                if(button.Hot&&Picks[action].text.Length>0)Reason(ReasonArea(box),DuelLanguage.Sentence(Picks[action].text,Picks[action].words));
                if(button.Hit(PickLabel(action))){ChooseAction(j);return;}
            }
        }
    }
}
