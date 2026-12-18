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

        // Several monsters can be summoned by the same spell. Keep them distinct
        // in both the UI and pointer probes, even if they have the same stance.
        bool ViaSelected(Move a)=>a.via>=0&&selectedZone==(a.reserve?Zone.Back:Zone.Hand)&&selectedIndex==a.via;
        string CommandKey(int index){
            var a=Board.actions[index];
            return ViaSelected(a)?VerbLabel(index)+" / "+db.Name(packet.source[index])+" #"+(a.from+1):VerbLabel(index);
        }
        int CommandsPerPage=>methods.Count>2&&selectedId>=0&&db.cards[selectedId].kind=="spell"?2:3;
        // Commands occupy the same rail as activations. The board and hand
        // remain visible even when all slots are occupied.
        bool HasCommands=>canPlay&&picked>=0&&methods.Count>0&&!choosingTarget&&!isHint;
        static Rect CommandArea=>R(RailX,424,RailW,219);
        bool InsideCommands=>HasCommands&&CommandArea.Contains(Mouse);

        void ActionMenu()
        {
            if(!HasCommands)return;
            var box=CommandArea;
            int first=moveGroup/CommandsPerPage*CommandsPerPage;
            int count=Math.Min(CommandsPerPage,methods.Count-first);
            bool paged=methods.Count>CommandsPerPage;
            Border(box,C(0x08122b),Thin,12);
            if(paged){
                Text(R(box.x+13,box.y+5,121,39),"Hành động",17,Mint,Face.Bold,TextAnchor.MiddleLeft,false,13);
                int pages=(methods.Count+CommandsPerPage-1)/CommandsPerPage;
                int current=first/CommandsPerPage;
                int next=G.Page(R(box.xMax-169,box.y+6,117,36),current,pages);
                next=Scroll(box,next,pages);
                if(next!=current){SetMethod(next*CommandsPerPage);return;}
            }else{
                SummaryText(R(box.x+13,box.y+2,box.width-68,45),db.Name(selectedId),19,Ivory,Face.Bold,14);
            }
            if(Button(R(box.xMax-46,box.y+6,37,36),"×",null,true,21)){GUIReset();return;}
            if(count==1){
                if(ChainOpen||HasEffect(selectedZone,selectedIndex))EffectExcerpt(box,selectedId,picked);
                else if(profile.coach){
                    string guide=Board.phase=="discard"?StepAdvice():
                        Board.actions[picked].verb=="set"&&db.cards[selectedId].kind=="trap"?
                        "Bạn có thể lật bẫy khi đủ điều kiện.":RoutinePosition(picked)?
                        "Bấm để tự xếp. Kéo lá hoặc kéo nút lệnh nếu muốn chọn ô.":"";
                    SummaryText(R(box.x+13,box.y+129,box.width-26,80),guide,17,Pale);
                }
            }
            float step=count==3?55:80;
            for(int k=0;k<count;k++){
                int j=first+k;
                int action=j==moveGroup?picked:methods[j].choices[0];
                var r=R(box.x+9,box.y+49+k*step,box.width-18,step-5);
                string info=CommandNote(action);
                bool main=j==moveGroup;
                bool hot=Hot(r);
                Color fill=main?Sun:hot?C(0x263d68):C(0x182d50);
                Color fg=main?Ink:Ivory;
                if(hot&&main)fill=Color.Lerp(Sun,Ivory,.26f);
                Border(r,fill,hot?Ivory:main?Sun:C(0x5673a9),8,hot?2:1);
                bool second=info.Length>0;
                var label=R(r.x+7,r.y+(second?(r.height-51)*.5f:0),r.width-14,second?28:r.height);
                Mid(label,VerbLabel(action),20,fg,Face.Bold,14);
                if(second){
                    var line=R(label.x,label.yMax-1,label.width,23);
                    var ink=main?C(0x392903):Mint;
                    if(ChainOpen||ViaSelected(Board.actions[action]))SummaryText(line,info,16,ink,Face.Bold,14,TextAnchor.MiddleCenter);
                    else Mid(line,info,16,ink,Face.Bold,12);
                }
                if(HoldCard(r,selectedZone,selectedSide,selectedIndex,selectedId,false,true,j))return;
                if(Hit(r,CommandKey(action))){ChooseAction(j);return;}
            }
        }
    }
}
