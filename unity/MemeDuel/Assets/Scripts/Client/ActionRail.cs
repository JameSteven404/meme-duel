using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // One entry per physical card. A single spell may have hundreds of
        // material/stance/placement combinations. Never count those as effects.
        readonly struct ReadyCard
        {
            public readonly Zone zone;
            public readonly int index,action;
            public ReadyCard(Zone zone,int index,int action){this.zone=zone;this.index=index;this.action=action;}
        }
        readonly List<ReadyCard> activations=new List<ReadyCard>();
        Board choicesOf;
        bool actionWindow;
        int readyPage;
        bool playableCard,attackAvailable;
        const float RailX=1296,RailW=285;
        bool ShowDestinations=>choosingTarget||isHint;
        void RefreshChoices()
        {
            if(choicesOf==Board&&actionWindow==human)return;
            choicesOf=Board;actionWindow=human;
            activations.Clear();readyPage=0;playableCard=attackAvailable=false;
            if(!human)return;
            for(int i=0;i<Board.actions.Length;i++){
                var m=Board.actions[i];
                Zone z=Source(m);
                if(z==Zone.None)continue;
                playableCard=true;
                int n=m.from;
                switch(m.verb){
                    case "attack":attackAvailable=true;continue;
                    case "ritual":case "merge":
                        if(m.via<0)continue;
                        z=m.reserve?Zone.Back:Zone.Hand;n=m.via;break;
                    case "cast":case "open":case "trigger":case "hand":case "detach":break;
                    default:continue;
                }
                if(!HasEffect(z,n))activations.Add(new ReadyCard(z,n,i));
            }
        }
        bool HasEffect(Zone zone,int index)
        {
            foreach(var card in activations)if(card.zone==zone&&card.index==index)return true;
            return false;
        }
        static void ReadyMark(float x,float y)
        {
            // A visible action is distinct from a legal Set or Normal Summon.
            Border(R(x-14,y-14,28,28),C(0x061b30),Mint,8,2);
            Line(x+3,y-8,x-5,y+1,Mint,3);
            Line(x-6,y+1,x+6,y-1,Mint,3);
            Line(x+5,y-1,x-3,y+8,Mint,3);
        }
        bool ChainOpen=>Board.chain.Length>0;
        string Unavailable()
        {
            if(!human)return "Chờ tới lượt của bạn.";
            if(Board.sides[0].locked&&selectedId>=0&&db.cards[selectedId].kind=="trap")return "Bẫy đang bị khóa";
            if(ChainOpen)return "Chỉ có thể đáp trả trong chuỗi này.";
            if(Board.phase=="discard")return "Chọn lá khác để bỏ.";
            if(Board.pendulum)return "Chỉ có thể gọi quái phù hợp với hai thang.";
            var side=Board.sides[0];
            if(selectedZone==Zone.Unit&&Board.phase=="battle"){
                var unit=side.units[selectedIndex];
                if(unit.guard)return "Thế thủ không thể tấn công.";
                if(unit.frozen)return "Quái đang bị giữ, chưa thể tấn công.";
                if(unit.used)return "Hết lượt tấn công của quái này.";
            }
            if(selectedZone==Zone.Hand){
                if(Board.phase=="battle")return "Đợi Chính 2 để ra bài.";
                var card=db.cards[selectedId];
                if(card.kind=="monster"&&card.style!="ritual"){
                    if(side.normal<=0)return "Bạn đã hết lượt gọi thường.";
                    int units=0,main=0;
                    for(int i=0;i<side.units.Length;i++)if(side.units[i].id!=-2){units++;if(i<5)main++;}
                    if(card.level>=7&&units<2)return "Cần 2 quái để hiến tế.";
                    if(card.level>=5&&units<1)return "Cần 1 quái để hiến tế.";
                    if(card.level<5&&main==5)return "Cả 5 ô quái của bạn đều đã có bài.";
                }else if(card.kind!="monster"&&card.style!="field"&&!Array.Exists(side.supports,s=>s.id==-2))
                    return "Cần ô trống ở hàng sau.";
            }
            return "Lá này chưa dùng được trong pha hiện tại.";
        }
        string StepAdvice()
        {
            if(!human)return "Đây là lúc đối thủ chọn nước. Bạn vẫn có thể đọc lá ngửa.";
            if(Board.phase=="discard")return "Chọn từng lá để bỏ xuống mộ. Bạn được giữ tối đa 6 lá.";
            if(Board.pendulum)return "Chỉ có thể gọi quái phù hợp với hai thang.";
            if(Board.phase=="battle"){
                if(attackAvailable&&Array.Exists(Board.sides[1].units,u=>u.id>=0&&!u.hidden&&!u.muted&&db.cards[u.id].skill=="Guard"))
                    return "Quái bảo vệ đang chặn các mục tiêu khác.";
                if(!attackAvailable)return "Không còn đòn tấn công. Sang Chính 2 hoặc kết thúc lượt.";
                int attack=Verb("attack");
                return attack>=0&&Board.actions[attack].to<0?"Bấm quái hoặc kéo đến linh thú đối thủ để đánh trực tiếp.":
                    "Bấm quái rồi chọn Tấn công. Hoặc kéo thẳng đến mục tiêu.";
            }
            if(!playableCard)return "Không còn nước ra bài. Chuyển pha để đi tiếp.";
            if(Board.turn==1&&Board.sides[0].normal>0)return "Lượt đầu chưa được tấn công. Hãy gọi quái hoặc úp bẫy.";
            return "Bấm lá rồi chọn lệnh bên phải. Bạn cũng có thể kéo thả.";
        }
        bool showFieldTip;
        bool TipsExpanded=>showFieldTip||Board.pendulum||Board.phase=="discard";
        float CoachHeight=>TipsExpanded?308:57;
        void ContextTips()
        {
            if(!profile.coach&&!Board.pendulum&&Board.phase!="discard")return;
            string title=!human?PhaseWait:Board.pendulum?PendulumWindow():Board.phase=="discard"?"Dọn tay":
                Board.phase=="battle"&&attackAvailable?"Chọn quái":playableCard?"Chọn một lá sáng":"Đến lượt bạn";
            if(!TipsExpanded){
                var panel=R(18,82,284,54);
                Border(panel,Hot(panel)?Card:Fade,Thin,9);
                Box(R(30,99,4,20),Mint,2);
                Text(R(44,86,207,46),title,18,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,13);
                Mid(R(252,89,39,38),"?",21,Mint,Face.Bold);
                if(Hit(panel,"Cách chơi"))showFieldTip=true;
                return;
            }
            Border(R(18,82,284,243),C(0x08122d,.97f),Thin,12);
            Racing(38,101,12,Mint);
            if(showFieldTip&&!Board.pendulum&&Board.phase!="discard"&&Button(R(250,91,41,34),"×",null,true,18))showFieldTip=false;
            Text(R(35,129,250,44),title,23,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,16);
            Para(R(35,182,250,119),StepAdvice(),18,Pale,Face.Plain,15);
            if(Button(R(18,339,284,46),"Cách chơi",null,true,17))Pop(Overlay.Help);
        }
        const float PhaseTop=342;
        void PhaseButtons()
        {
            const float x=RailX,w=RailW;
            // Dim scenery behind the rail while there is a decision to read.
            if(canPlay&&(hasChoice||ChainOpen||activations.Count>0))
                Box(R(x-8,PhaseTop-8,w+16,554),C(0x02091e,.73f),14);
            var tint=OwnerText(Board.active);
            var header=R(x,PhaseTop,w,74);
            Border(header,Panel,Thin,12);
            if(ChainOpen){
                var last=Board.chain[Board.chain.Length-1];
                string label=DuelLanguage.Display("LƯỢT "+Board.turn+"    /    "+(Board.active==0?"BẠN":"ĐỐI THỦ"));
                Text(R(x+12,PhaseTop+3,w-24,24),label,16,tint,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
                string info=Board.chain.Length==1?OpeningAction():
                    DuelLanguage.Exact("Xử lý trước")+"  #"+Board.chain.Length+"  ·  "+db.Name(last.id);
                SummaryText(R(x+12,PhaseTop+26,w-24,44),info,17,Ivory,Face.Bold,14);
            }else{
                Text(R(x+14,PhaseTop+5,w-28,25),"LƯỢT "+Board.turn+"    /    "+(Board.active==0?"BẠN":"ĐỐI THỦ"),16,tint,Face.Bold);
                Text(R(x+13,PhaseTop+26,w-26,36),Phase(Board.phase),24,Ivory,Face.Smash,TextAnchor.MiddleLeft,false,16);
                int at=Board.phase=="main"?0:Board.phase=="battle"?1:Board.phase=="encore"?2:3;
                for(int j=0;j<4;j++)Box(R(x+14+65*j,PhaseTop+64,60,4),j<=at?tint:Thin,2);
            }
            if(canPlay&&isHint&&picked>=0)DrawSuggestion();
            else if(canPlay&&choosingTarget)DrawTargetChoices();
            else if(HasCommands){ /* Draw after the card reader. */ }
            else if(canPlay&&ChainOpen)ActivationList(true);
            else if(canPlay&&hasChoice)RailInfo("Chưa thể ra bài",Unavailable(),Sun);
            else if(canPlay&&activations.Count>0)ActivationList(false);
            else if(Board.phase=="discard"&&human)
                RailInfo("Dọn tay","Bỏ "+Math.Max(1,Board.sides[0].hand.Length-6)+" lá",Sun);
            else if(!canPlay){
                var why=stage.Busy&&!profile.reduced?"PHÍM CÁCH ĐỂ BỎ QUA":!human?PhaseWait:"";
                if(why.Length>0)Mid(R(x,459,w,50),why,16,Pale,Face.Bold,12);
            }else if(Board.phase=="main"||Board.phase=="encore"){
                var remaining=Board.sides[0].normal;
                string msg=remaining>0?"Còn "+remaining+" lần gọi thường":"Đã dùng lượt gọi thường";
                Border(R(x,459,w,54),Panel,Thin,9);
                Mid(R(x+8,461,w-16,49),msg,17,remaining>0?Mint:Pale,Face.Bold,13);
            }
            if(page!=Place.Arena||Board!=choicesOf)return;
            if(canPlay&&ChainOpen&&!choosingTarget&&!isHint&&ChainDetailButton())return;
            if(human&&!choosingTarget&&!isHint){
                int go=Verb("battle"),end=Verb("end");
                if(go<0)go=Verb("encore");
                if(go<0)go=Verb("pass");
                if(go<0)go=Verb("stoppendulum");
                if(go>=0&&PhaseButton(go,end>=0)){
                    Do(go);return;
                }
                if(end>=0&&Button(R(x,709,w,46),"Kết thúc lượt",!playableCard&&go<0?Mint:(Color?)null,canPlay,17,true)){
                    AskEnd(end);return;
                }
            }
            if(Button(R(x,770,w,48),"Gợi ý nước đi   [H]",null,canPlay&&!choosingTarget,16)){Hint();return;}
            if(Button(R(x,831,138,46),"Bộ phụ",Usable(Zone.Extra,-1)&&!choosingTarget?Mint:(Color?)null,true,16))OpenPile(0,Zone.Extra);
            if(Button(R(x+147,831,138,46),"Khu loại",null,true,16))OpenPile(0,Zone.Out);
        }
        static string ResolutionOrder(int count,bool compact=false)
        {
            if(count<=1)return "#1";
            if(count==2)return "#2 → #1";
            if(count==3)return "#3 → #2 → #1";
            if(compact)return "#"+count+" → … → #1";
            if(count==4)return "#4 → #3 → #2 → #1";
            return "#"+count+" → #"+(count-1)+" → #"+(count-2)+" → "+(count==5?"#2":"…")+" → #1";
        }
        bool PhaseButton(int index,bool hasEnd)
        {
            string label=VerbLabel(index);
            if(!canPlay||hasEnd||!ChainOpen||Board.actions[index].verb!="pass")
                return Button(R(RailX,hasEnd?652:709,RailW,46),label,ChainOpen||hasChoice?(Color?)null:Mint,canPlay,17,true);
            // Passing closes this window and resolves the chain. Keep the same
            // legal action and click target whether one or several links exist.
            var r=R(RailX,705,RailW,56);
            bool over=Hot(r);
            Border(r,over?Card:Panel,over?Ivory:Sky,9,2);
            Text(R(r.x+13,r.y+2,r.width-46,28),label,20,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,13);
            Chevron(new Vector2(r.xMax-20,r.y+16),1,Sky,6);
            int n=Board.chain.Length;
            string order=n==1?"":"   "+ResolutionOrder(n,true);
            string consequence=DuelLanguage.Exact("Giải chuỗi ngay")+order;
            Text(R(r.x+13,r.y+29,r.width-22,23),consequence,15,Sky,Face.Plain,TextAnchor.MiddleLeft,false,11);
            return Hit(r,label);
        }
        void RailInfo(string title,string desc,Color accent)
        {
            const float x=RailX,w=RailW;
            Border(R(x,456,w,178),Panel,Thin,11);
            Text(R(x+15,465,w-30,35),title,19,accent,Face.Bold,TextAnchor.MiddleLeft,false,14);
            Para(R(x+15,510,w-30,111),desc,17,Ivory,Face.Plain,14);
        }
        bool ChainDetailButton()
        {
            var detail=R(RailX,648,RailW,50);
            Border(detail,Hot(detail)?Card:Panel,Thin,9);
            Text(R(detail.x+13,detail.y,detail.width-97,detail.height),"Thứ tự xử lý",18,Sky,Face.Bold,TextAnchor.MiddleLeft,false,13);
            Right(R(detail.xMax-110,detail.y,91,detail.height),"#"+Board.chain.Length+"  ›",18,Ivory);
            if(!Hit(detail,"chain/details"))return false;
            OpenChain();return true;
        }
        void EffectExcerpt(Rect box,int id,int action)
        {
            // One decision, one immediately visible effect. The full rules
            // remain in the left reader, including optional follow-up clauses.
            if(id<0)return;
            string effect=Board.actions[action].verb=="detach"?CommandNote(action):db.cards[id].text;
            SummaryText(R(box.x+13,box.y+129,box.width-26,80),effect,17,Ivory);
        }
        void ActivationList(bool response)
        {
            const int rows=2;
            int pages=Math.Max(1,(activations.Count+rows-1)/rows);
            var key=response?Sun:Mint;
            var panel=CommandArea;
            Border(panel,C(0x07122e),key,11);
            readyPage=Scroll(panel,readyPage,pages);
            var heading=response?"Chọn lá để đáp trả":"Chọn lá để kích hoạt";
            if(pages>1){
                readyPage=G.Page(R(panel.xMax-139,panel.y+7,129,36),readyPage,pages);
            }else Right(R(panel.xMax-48,panel.y+5,34,39),activations.Count.ToString(),20,key,Face.Count);
            Text(R(panel.x+13,panel.y+4,panel.width-(pages>1?157:56),42),heading,19,key,Face.Bold,TextAnchor.MiddleLeft,true,12);
            for(int j=0;j<rows;j++){
                int n=readyPage*rows+j;
                if(n>=activations.Count)break;
                var card=activations[n];
                int id=At(card.zone,0,card.index);
                if(id<0)continue;
                var row=R(panel.x+9,panel.y+49+j*80,panel.width-18,74);
                Border(row,Hot(row)?C(0x264469):C(0x152c50),Hot(row)?key:C(0x496693),8,Hot(row)?2:1);
                prints.DrawFace(R(row.x+8,row.y+6,39,62),id,4);
                SummaryText(R(row.x+56,row.y+1,row.width-78,45),db.Name(id),19,Ivory,Face.Bold,14);
                string origin=card.zone==Zone.Hand?"Từ tay":"Từ sân";
                string sub=Board.actions[card.action].verb=="detach"?
                    DuelLanguage.Exact("Tháo 1 nguyên liệu")+" · "+DuelLanguage.Display(UnitLabel(card.index)):
                    DuelLanguage.Exact(origin)+" "+(card.index+1);
                string fee=LifeCost(card.action);
                if(fee.Length>0)sub+="  ·  "+DuelLanguage.Display(fee);
                Text(R(row.x+56,row.y+44,row.width-76,26),sub,16,fee.Length>0?Sun:key,Face.Bold,TextAnchor.MiddleLeft,false,12,true);
                Chevron(new Vector2(row.xMax-14,row.center.y),1,key,6);
                if(Hit(row,"ready/"+n)){
                    SelectCommand(card.zone,card.index,card.action);
                    return;
                }
                if(Hit(row,null,true,1)){Inspect(id);return;}
                if(Hot(row))PointAtCard(id,card.zone==Zone.Unit?card.index:-1,0);
            }
            if(activations.Count==1)EffectExcerpt(panel,At(activations[0].zone,0,activations[0].index),activations[0].action);
        }
        void DrawSuggestion()
        {
            const float x=RailX,w=RailW;
            Border(R(x,456,w,296),Panel,Sun,11);
            Text(R(x+16,465,199,33),"Nước gợi ý",19,Sun,Face.Bold);
            if(Button(R(x+w-50,463,40,38),"×",null,true,21)){GUIReset();return;}
            string why=string.IsNullOrEmpty(reasonHint)?(selectedId>=0?db.Name(selectedId):VerbLabel(picked)):reasonHint;
            Para(R(x+16,507,w-32,112),why,17,Ivory,Face.Plain,13);
            var m=Board.actions[picked];
            string note=NeedsPayment(m)?Cost(picked):Aim(picked)!=Target.None?TargetText(picked):"";
            string fee=LifeCost(picked);
            if(fee.Length>0)note=DuelLanguage.Display(fee)+(note.Length>0?" · "+DuelLanguage.Display(note):"");
            if(!string.IsNullOrEmpty(note))Text(R(x+16,618,w-32,47),note,16,Mint,Face.Bold,TextAnchor.MiddleLeft,true,12);
            Mid(R(x+12,664,w-24,24),NeedsPayment(m)?"Enter để chọn nguyên liệu":"Enter để xác nhận",15,Pale,Face.Bold,12);
            if(Button(R(x+11,693,w-22,48),VerbLabel(picked),Sun,canPlay,17,true))ChooseAction(moveGroup);
        }
        void DrawTargetChoices()
        {
            const float x=RailX,w=RailW;
            var list=Targets();
            int pages=(list.Count+2)/3;
            Border(R(x,424,w,327),Panel,Sun,11);
            Text(R(x+14,432,w-(pages>1?142:28),38),"Chọn mục tiêu",18,Sun,Face.Bold,TextAnchor.MiddleLeft,false,13);
            if(pages>1){
                targetPage=Scroll(R(x,424,w,327),targetPage,pages);
                targetPage=G.Page(R(x+w-127,430,119,38),targetPage,pages);
            }
            string fee=LifeCost(picked);
            if(fee.Length>0)Text(R(x+14,472,w-28,24),fee,16,Sun,Face.Bold);
            float offset=fee.Length>0?23:0;
            Text(R(x+14,474+offset,w-28,61-offset),TargetInstruction(),17,Ivory,Face.Plain,TextAnchor.MiddleLeft,true,12);
            for(int j=0;j<3;j++){
                int n=targetPage*3+j;
                if(n>=list.Count)break;
                int action=list[n];
                var row=R(x+10,539+54*j,w-20,48);
                if(Hot(row))PointAtTarget(action);
                if(Button(row,TargetText(action),action==picked?(Color?)Sun:null,canPlay,17)){
                    Do(action);return;
                }
            }
            if(Button(R(x+10,702,w-20,40),"Đổi lệnh",null,true,16))StopTargeting();
        }
    }
}
