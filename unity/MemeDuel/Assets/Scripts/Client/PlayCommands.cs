using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        bool choosingTarget,paymentCommand;
        int targetPage;
        static readonly int[] centerFirst={2,1,3,0,4};
        static bool NeedsPayment(Move a)=>a.material!=0||a.via>=0||a.a>=0||a.b>=0;
        // Never choose an opponent's card, Link arrow, scale or material on behalf
        // of the player. Rust remains the sole source of legal move indices.
        bool RoutinePosition(int index)
        {
            var a=Board.actions[index];
            if(a.side!=0||(uint)a.to>=5)return false;
            if(a.verb=="set")return true;
            if(a.verb!="summon"&&a.verb!="special"&&a.verb!="ritual")return false;
            var units=Board.sides[0].units;
            for(int j=0;j<units.Length;j++){
                if((a.material&(1UL<<j))!=0)continue;
                if(units[j].id>=0&&db.cards[units[j].id].style=="link")return false;
            }
            return true;
        }
        bool NeedsPosition(int index,int count)=>count>1&&!RoutinePosition(index)&&
            (Aim(index)==Target.Empty||Board.actions[index].verb=="scale");
        void ChooseAction(int group)
        {
            if(!canPlay||picked<0||choosingTarget)return;
            if(methods.Count==0){if(isHint)Do(picked);return;}
            if(group<0||group>=methods.Count)return;
            if(Fresh){Answer(methods[group].choices[0]);return;}
            if(group!=moveGroup)SetMethod(group);
            if(NeedsPayment(Board.actions[picked])){
                OpenPayments();paymentCommand=overlay==Overlay.Materials;return;
            }
            FinishCommand();
        }
        void FinishCommand()
        {
            if(!canPlay||picked<0)return;
            var goal=Aim(picked);
            var a=Board.actions[picked];
            // A hint proposes one exact move, including its target. Paying for a
            // different group clears the hint and resumes ordinary targeting.
            if(!isHint&&(NeedsPosition(picked,Targets().Count)||goal==Target.Unit||
                goal==Target.Hand||goal==Target.Ground||goal==Target.Grave||
                goal==Target.Support&&a.verb!="set"&&a.verb!="scale"||
                goal==Target.Overlay&&Targets().Count>1)){
                choosingTarget=true;targetPage=Math.Max(0,Targets().IndexOf(picked))/3;
                if(goal==Target.Grave)OpenPile(a.side,Zone.Grave);
                return;
            }
            Do(picked);
        }
        void StopTargeting(){choosingTarget=false;targetPage=0;toastEnd=0;}
        string TargetInstruction()
        {
            if(picked<0)return "";
            var a=Board.actions[picked];
            if(DestroysAlly(picked))return "Chọn quái của bạn để phá";
            if(a.verb=="scale")return "Chọn mép trái hoặc phải để đặt thang.";
            return Aim(picked) switch{
                Target.Empty=>"Chọn một trong các ô sáng. Vị trí có thể ảnh hưởng đến đồng đội.",
                Target.Support or Target.Ground=>"Chọn lá hỗ trợ hoặc phép sân của đối thủ.",
                Target.Grave=>"Chọn lá trong mộ",
                Target.Hand=>"Chọn một lá trên tay để bỏ.",
                Target.Overlay=>"Chọn nguyên liệu Xyz",
                _=>"Chọn quái cần tác động trên bàn."
            };
        }
        string LifeCost(int i)
        {
            if(Fresh)return "";
            var a=Board.actions[i];
            if(a.verb!="cast"&&a.verb!="open"&&a.verb!="trigger"&&a.verb!="hand")return "";
            if(packet.source[i]<0)return "";
            return db.cards[packet.source[i]].skill switch{
                "Deny" or "Revenge"=>"Trả 600 LP","Silence" or "Exile"=>"Trả 800 LP",_=>""
            };
        }
        bool DestroysAlly(int index)=>Aim(index)==Target.Unit&&packet.source[index]>=0&&
            db.cards[packet.source[index]].aim=="AllyCost";
        string ReplyNote(int index)
        {
            // A quick spell responding to an attack automatically targets the
            // attacker or the defender. There will be no second target picker.
            var first=Board.chain[0];
            int source=packet.source[index];
            if(first.verb=="attack"&&source>=0&&db.cards[source].kind=="spell"){
                bool defend=db.cards[source].aim=="Friend";
                int side=defend?1-first.side:first.side;
                int slot=defend?first.to:first.from;
                if((uint)slot<Board.sides[side].units.Length){
                    var unit=Board.sides[side].units[slot];
                    if(unit.id>=0&&!unit.hidden)return "→  "+DuelLanguage.Display(UnitLabel(slot))+"  ·  "+db.Name(unit.id);
                }
            }
            return "Đáp lại #"+Board.chain.Length;
        }
        string CommandNote(int index)
        {
            if(Fresh)return "";
            var a=Board.actions[index];
            string lp=LifeCost(index);
            if(lp.Length>0)return lp;
            if(ChainOpen&&(a.verb=="trigger"||a.verb=="hand"))return ReplyNote(index);
            if(DestroysAlly(index))return "Phá quái của bạn";
            if(a.verb=="summon"&&a.material!=0)
                return (a.material&(a.material-1))==0?"Chọn 1 quái hiến tế":"Chọn 2 quái hiến tế";
            if(a.verb=="special"&&a.a>=0)return "Chọn lá để loại";
            if(a.verb=="discard")return "Bỏ "+Math.Max(1,Board.sides[0].hand.Length-6)+" lá";
            if(a.via>=0){
                if(ViaSelected(a))return "#"+(a.from+1)+"  "+db.Name(packet.source[index]);
                return "Chọn nguyên liệu";
            }
            if(NeedsPayment(a))return "Chọn nguyên liệu";
            if(a.verb=="scale")return "Chọn thang";
            if(RoutinePosition(index)){
                int source=packet.source[index];
                if(source>=0&&db.cards[source].kind=="monster")
                    return a.guard?"DEF "+db.cards[source].def:"ATK "+db.cards[source].atk;
                return "Tự xếp";
            }
            if(Aim(index)==Target.Direct)return TargetText(index);
            if(a.verb=="turn"||a.verb=="flip")return a.guard?"Ngửa • Thủ":"Ngửa • Công";
            if(Aim(index)==Target.Grave)return "Chọn lá trong mộ";
            if(Aim(index)==Target.Hand)return "Bỏ 1 lá";
            if(Aim(index)==Target.Overlay)return DuelLanguage.Exact("Tháo 1 nguyên liệu")+" · +500 ATK";
            if(Aim(index)!=Target.None)return "Chọn mục tiêu";
            return "";
        }

        // What the move costs or asks for. Attack, stance and "choose a target" are plain on the table.
        string CommandPrice(int index)
        {
            if(Fresh)return "";
            var a=Board.actions[index];
            bool pays=LifeCost(index).Length>0||DestroysAlly(index);
            if(!pays&&NeedsPayment(a)&&ViaSelected(a))return "Chọn nguyên liệu";
            return pays||NeedsPayment(a)||a.verb=="discard"||Aim(index)==Target.Hand?CommandNote(index):"";
        }
        // Several monsters can be summoned by the same spell. Keep them distinct
        // in both the UI and pointer probes, even if they have the same stance.
        bool ViaSelected(Move a)=>a.via>=0&&selectedZone==(a.reserve?Zone.Back:Zone.Hand)&&selectedIndex==a.via;
        string CommandKey(int index){
            var a=Board.actions[index];
            return ViaSelected(a)?VerbLabel(index)+" / "+db.Name(packet.source[index])+" #"+(a.from+1):VerbLabel(index);
        }
        int CommandsPerPage=>ChainOpen?2:4;
        // Commands open right beside the card they belong to. A reply keeps them in its tray.
        bool HasCommands=>canPlay&&picked>=0&&methods.Count>0&&!choosingTarget&&!isHint;
        Rect ChosenCard
        {
            get{
                if(selectedZone==Zone.Hand)
                    return HandLayout.Bounds(0,Board.sides[0].hand.Length,selectedIndex,false,true,profile.reduced);
                if(selectedZone==Zone.Out)return stage.VoidBounds(selectedSide);
                var pile=selectedZone==Zone.High?Zone.Extra:selectedZone;
                var slot=stage.Find(pile,selectedSide,pile==Zone.Unit||pile==Zone.Back?selectedIndex:0);
                return slot==null?R(750,700,100,60):stage.SlotBounds(slot);
            }
        }
        // A suggested move opens one command of its own.
        bool CardHint=>canPlay&&isHint&&picked>=0&&methods.Count>0&&!choosingTarget&&!ChainOpen;
        int FirstCommand=>moveGroup/CommandsPerPage*CommandsPerPage;
        int CommandCount=>CardHint?1:Math.Min(CommandsPerPage,methods.Count-FirstCommand);
        int CommandAt(int k)=>CardHint||FirstCommand+k==moveGroup?picked:methods[FirstCommand+k].choices[0];
        // One spell can bring out several monsters. There the monster's name tells the commands apart.
        string CommandCaption(int action)
        {
            var a=Board.actions[action];
            return ViaSelected(a)||pendingDrop!=null&&a.via>=0&&IsHandSpell(pendingDrop.owner,a)?
                db.Name(packet.source[action])+" • "+(a.guard?"Thủ":"Công"):VerbLabel(action);
        }
        Rect CommandArea
        {
            get{
                if(ChainOpen||choosingTarget)return Drawer;
                int count=CommandCount,lines=1;
                float step=110;
                bool priced=CardHint;
                for(int k=0;k<count;k++){
                    string caption=CommandCaption(CommandAt(k));
                    priced|=CommandPrice(CommandAt(k)).Length>0;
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
                // They fit exactly between its numbers and the hand. A price tag above them takes the room of the hand's upper edge.
                float y=selectedZone!=Zone.Unit?card.y-height-3:priced?Mathf.Min(card.yMax+48,774-height):Mathf.Max(card.yMax+18.5f,HandLayout.Top(false)-4-height);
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
                // An exposed part of a face-up or set support remains reachable
                // beside a round button. Empty slots must never confirm through it.
                if(ChainOpen||box.x==ListLeft)return true;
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
            return new CommandButton(CommandCell(at,step,box.yMax),CommandCaption(action));
        }
        bool InsideDrawer=>DrawerOpen&&(Drawer.Contains(Mouse)||!choosingTarget&&!DrawerFolded&&(!Fresh||WideAsk)&&(FoldTab.Contains(Mouse)||Board.chain.Length>1&&ChainTab.Contains(Mouse)));

        // A suggestion is one key away from being played, so it says what it takes first.
        string HintPrice(int action)
        {
            // The extra deck stands at the screen's edge, and the materials already carry ticks.
            if(selectedZone==Zone.Extra&&LifeCost(action).Length==0)return "Enter";
            bool named=Aim(action)==Target.Hand||DestroysAlly(action);
            string text="Enter";
            foreach(var part in new[]{named?LifeCost(action):"",named?TargetText(action):CommandPrice(action)})
                if(part.Length>0)text+="  •  "+DuelLanguage.Display(part);
            return text;
        }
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
            if(ChainOpen||!HasCommands&&!CardHint){commandReveal.Close();return;}
            if(CancelSelection(false)){commandReveal.Close();return;}
            float reveal=commandReveal.Read(((int)selectedZone*256+selectedIndex)*64+FirstCommand,uiTime,ActionSeconds,profile.reduced);
            var box=CommandArea;
            int count=CommandCount;
            if(box.x==ListLeft){CommandList(box,FirstCommand,count,reveal);return;}
            bool paged=!CardHint&&methods.Count>CommandsPerPage;
            float step=(box.width-(paged?52:0))/count;
            if(CardHint&&!string.IsNullOrEmpty(reasonHint)){
                Reason(ReasonArea(box),reasonHint);
            }
            if(paged){
                int pages=(methods.Count+CommandsPerPage-1)/CommandsPerPage,current=FirstCommand/CommandsPerPage;
                var more=R(box.xMax-46,box.y+17,46,46);
                Dial(more,"More",Hot(more));
                Chevron(more.center+new Vector2(2,0),1,Color.white,9);
                int next=Scroll(box,current,pages);
                if(Hit(more,"Sau"))next=(current+1)%pages;
                if(next!=current){SetMethod(next*CommandsPerPage);return;}
            }
            // One price for the whole row is said once.
            string shared=CardHint||count<2?"":CommandPrice(CommandAt(0));
            for(int k=1;k<count;k++)if(CommandPrice(CommandAt(k))!=shared)shared="";
            if(shared.Length>0){float hud=HudAlpha;HudAlpha*=reveal;PriceTag(new Vector2(box.center.x,box.y-TagLift),360,shared);HudAlpha=hud;}
            for(int k=0;k<count;k++){
                int action=CommandAt(k),j=CardHint?moveGroup:FirstCommand+k;
                var button=MenuButton(box,step,k,action);
                Command(button,Board.actions[action],CardHint?HintPrice(action):shared.Length>0?"":CommandPrice(action),
                    count>1?step-6:CardHint?380:240,CardHint?Sun:j==moveGroup?Mint:CoolLine,reveal,k);
                if(Fresh&&button.Hot&&Picks[action].text.Length>0)Reason(ReasonArea(box),Picks[action].text);
                if(button.Hot&&HoldCard(button.cell,selectedZone,selectedSide,selectedIndex,selectedId,false,true,j))return;
                if(button.Hit(CommandKey(action))){ChooseAction(j);return;}
            }
        }
    }
}
