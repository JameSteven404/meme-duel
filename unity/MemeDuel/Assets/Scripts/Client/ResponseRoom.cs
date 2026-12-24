using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Keep card positions fixed while choosing. Every allowed combination,
        // including the destination of a drag, comes from the current Rust view.
        readonly List<int> paymentChoices=new List<int>(),materialOptions=new List<int>();
        readonly List<int> ingredients=new List<int>(),graveCosts=new List<int>(),spellCopies=new List<int>();
        readonly HashSet<(int via,bool reserve)> compatibleSpells=new HashSet<(int,bool)>();
        const int IngredientsPerPage=8,SpellsPerPage=3;
        int selectedPayment,selectedGrave,selectedSpell,ingredientPage,spellPage,chainPage;
        ulong requiredCards,availableCards;
        bool PaymentComplete {get;set;}
        bool singleMaterial;
        string paymentCount,chosenNames;
        int missingCards;

        static bool SameSpell(Move a,Move b)=>a.via==b.via&&a.reserve==b.reserve;
        int IngredientId(int n)=>n<7?Board.sides[0].units[n].id:Board.sides[0].hand[n-7];
        static int CountBits(ulong mask)
        {
            int n=0;
            while(mask!=0){mask&=mask-1;n++;}
            return n;
        }
        void OpenPayments()
        {
            if(!canPlay||picked<0||methods.Count==0)return;
            paymentChoices.Clear();ingredients.Clear();graveCosts.Clear();spellCopies.Clear();compatibleSpells.Clear();
            var payments=methods[moveGroup].payment;
            ulong all=0;singleMaterial=true;
            for(int j=0;j<payments.Count;j++){
                var list=payments[j];
                if(WaitingForPayment&&!list.Exists(action=>SameDrop(action,payDestination)))continue;
                paymentChoices.Add(j);
                int index=list[0];
                var a=Board.actions[index];
                all|=a.material;
                singleMaterial&=CountBits(a.material)==1;
                if(a.verb=="special"&&a.a>=0)graveCosts.Add(a.a);
                if(a.via>=0&&compatibleSpells.Add((a.via,a.reserve)))spellCopies.Add(index);
            }
            if(paymentChoices.Count==0){EndDragPayment();return;}
            for(int bit=0;bit<64;bit++)if((all&(1UL<<bit))!=0)ingredients.Add(bit);
            selectedPayment=paymentIndex;
            ingredientPage=spellPage=0;
            ClearPayment();
            Pop(Overlay.Materials);
        }
        void ClearPayment()
        {
            requiredCards=0;selectedGrave=-1;
            selectedSpell=spellCopies.Count==1?spellCopies[0]:-1;
            Refilter();
        }

        // A proposal keeps the stance and slot, but it cannot authorize a
        // payment. Confirm only an exact match, never an implicit superset.
        void Refilter()
        {
            var payments=methods[moveGroup].payment;
            materialOptions.Clear();compatibleSpells.Clear();availableCards=0;
            int min=64,max=0,exact=-1;
            foreach(int j in paymentChoices){
                var a=Board.actions[payments[j][0]];
                bool compatible=(a.material&requiredCards)==requiredCards;
                if(compatible&&a.via>=0)compatibleSpells.Add((a.via,a.reserve));
                if(selectedGrave>=0&&a.a!=selectedGrave||
                   selectedSpell>=0&&!SameSpell(a,Board.actions[selectedSpell]))continue;
                if(singleMaterial)availableCards|=a.material;
                if(!compatible)continue;
                materialOptions.Add(j);availableCards|=a.material;
                int count=a.verb=="special"?1:CountBits(a.material);
                min=Math.Min(min,count);max=Math.Max(max,count);
                if(a.material==requiredCards&&a.a==selectedGrave&&
                   (a.via<0||selectedSpell>=0))exact=j;
            }
            PaymentComplete=exact>=0;
            if(PaymentComplete)selectedPayment=exact;
            else if(!materialOptions.Contains(selectedPayment))selectedPayment=materialOptions[0];

            var names=new List<string>();
            int levels=0;
            if(selectedGrave>=0)names.Add(db.Name(Board.sides[0].grave[selectedGrave])+" ("+DuelLanguage.Display("Mộ "+(selectedGrave+1))+")");
            foreach(int bit in ingredients)if((requiredCards&(1UL<<bit))!=0){
                var card=db.cards[IngredientId(bit)];
                levels+=card.level;
                names.Add(card.Name+" ("+DuelLanguage.Display(CostSite(bit))+")");
            }
            missingCards=min==max?min-names.Count:-1;
            paymentCount=names.Count+" / "+(min==max?min.ToString():min+"–"+max);
            var result=db.cards[packet.source[picked]];
            if(result.style=="synchro")paymentCount+="    ·    Cấp "+levels+" / "+result.level;
            if(spellCopies.Count>1)paymentCount+="    ·    Phép "+(selectedSpell>=0?1:0)+" / 1";
            if(spellCopies.Count>1&&selectedSpell>=0)
                names.Insert(0,db.Name(packet.via[selectedSpell])+" ("+DuelLanguage.Display(ViaSite(Board.actions[selectedSpell]))+")");
            chosenNames=string.Join("   ·   ",names);
        }

        bool PaymentNeedsSlot(int index)=>!WaitingForPayment&&paymentCommand&&
            !(isHint&&index==picked)&&NeedsPosition(index,methods[moveGroup].payment[selectedPayment].Count);
        string PaymentLabel()
        {
            int index=PaymentTarget(selectedPayment);
            var a=Board.actions[index];
            if(!paymentCommand&&!WaitingForPayment)return "Xác nhận";
            if(PaymentNeedsSlot(index))return "Chọn ô trên sân";
            if(a.verb=="summon")return a.guard?"Hiến tế và úp":"Hiến tế và gọi";
            if(a.verb=="special")return "Loại và gọi";
            return a.via>=0?"Kích hoạt phép":"Triệu hồi";
        }
        string PaymentRule(Move a,Entry card)
        {
            if(a.verb=="summon")return "Quái đã chọn sẽ rời sân để nhường chỗ cho quái mới.";
            if(a.verb=="special")return "Lá đã chọn sẽ bị loại khỏi mộ.";
            if(a.verb=="ritual")return "Chọn quái để hiến tế khi phép Nghi lễ có hiệu lực.";
            if(a.verb=="merge")return "Phép Dung hợp có thể dùng cả quái trên tay.";
            if(card.style=="xyz")return "Xếp các lá đã chọn dưới quái Xyz.";
            if(card.style=="synchro")return "Chọn đúng 1 Tuner. Tổng cấp phải bằng cấp quái mới.";
            return "Các quái đã chọn sẽ rời sân để gọi quái mới.";
        }
        string PaymentDetails(int bit,int id,bool grave,bool xyz)
        {
            var c=db.cards[id];
            string level=c.style=="link"?"Link":c.style=="xyz"?"Xyz":"Cấp";
            string result=grave?"Khu loại":xyz?"Xyz":bit<7&&c.scale>0?"Bộ phụ":"Mộ";
            int atk=!grave&&bit<7?Board.sides[0].units[bit].atk:c.atk;
            return level+" "+c.level+(c.tuner?" · Tuner":"")+" · ATK "+atk+" → "+result;
        }

        // The whole card toggles the physical copy. Keep reading it as a
        // separate target, even when it cannot join the current selection.
        static readonly Color IceText=C(0xe2ebff);
        bool PaymentTile(Rect r,int id,string site,string details,bool on,bool legal,bool hint)
        {
            bool large=r.height>300;
            bool hot=legal&&Hot(r);
            var line=on?Mint:hot?Ivory:hint&&legal?Sun:Thin;
            Border(r,on?C(0x103b43):hot?Card:legal?C(0x14254b):Panel,line,11,on||hot?2:1);
            float h=large?r.height-184:r.height-16,w=h*Prints.FaceW/Prints.FaceH;
            var face=R(large?r.center.x-w*.5f:r.x+10,r.y+8,w,h);
            // Dim with the panel colour. A translucent face would show the printed words again.
            prints.DrawFace(face,id,6);
            if(!legal)Box(face,Alpha(Panel,.42f),6);
            Rect mark,read;
            if(large){
                SummaryText(R(r.x+14,face.yMax+3,r.width-28,58),db.Name(id),21,legal?Ivory:Pale,
                    Face.Bold,14,TextAnchor.MiddleCenter);
                Mid(R(r.x+12,r.yMax-114,r.width-24,26),site,18,Sun,Face.Bold,13);
                Mid(R(r.x+10,r.yMax-86,r.width-20,26),details,17,IceText,Face.Bold,13);
                read=R(r.xMax-104,r.yMax-52,91,40);
                mark=R(r.x+13,read.y,r.width-127,40);
            }else{
                float x=face.xMax+12,span=r.xMax-x-125;
                bool split=r.height>=116;
                float nameHeight=Math.Min(split?58:50,r.height-35);
                float top=r.center.y-(nameHeight+(split?54:26))*.5f;
                SummaryText(R(x,top,span,nameHeight),db.Name(id),19,legal?Ivory:Pale,Face.Bold,14);
                string where=split||string.IsNullOrEmpty(details)?site:site+" · "+details;
                Text(R(x,top+nameHeight,span,26),where,16,legal?IceText:Mute,Face.Bold,TextAnchor.MiddleLeft,false,12);
                if(split)Text(R(x,top+nameHeight+28,span,26),details,16,Pale,Face.Plain,TextAnchor.MiddleLeft,false,13);
                mark=R(r.xMax-115,r.center.y-35,105,33);
                read=R(mark.x,r.center.y+3,105,32);
            }
            string state=on?"Đã chọn":!legal?(PaymentComplete?"Đã đủ":"Không khớp"):hint?"Gợi ý":"Chọn";
            Border(mark,on?Mint:hot?Sky:Card,legal?line:Thin,7);
            Mid(Inset(mark,3),state,large?18:16,on||hot?Ink:!legal?Mute:hint?Sun:Sky,Face.Bold,12);
            Border(read,Hot(read)?Card:Panel,Hot(read)?Ivory:Thin,7);
            Mid(Inset(read,2),"Đọc",16,Ivory,Face.Bold,12);
            if(Hit(read,"Đọc "+site)||Hit(r,null,true,1)){Inspect(id);return false;}
            return legal&&Hit(r,site);
        }
        bool SpellRow(Rect row)
        {
            if(spellCopies.Count==1){
                int k=spellCopies[0];
                string site=ViaSite(Board.actions[k]);
                Border(row,Panel,Thin,10);
                prints.DrawFace(R(row.x+10,row.y+7,45.1f,66),packet.via[k],4);
                Text(R(row.x+68,row.y,190,row.height),site,18,Sun,Face.Bold,TextAnchor.MiddleLeft,false,13);
                Text(R(row.x+265,row.y,row.width-406,row.height),db.Name(packet.via[k]),19,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,14);
                var read=R(row.xMax-119,row.y+20,107,40);
                Border(read,Hot(read)?Card:Panel,Hot(read)?Ivory:Thin,7);
                Mid(read,"Đọc",16,Ivory);
                if(Hit(read,"Đọc "+site)||Hit(row,null,true,1)){Inspect(packet.via[k]);return true;}
                return false;
            }
            int count=Math.Min(SpellsPerPage,spellCopies.Count);
            if(spellCopies.Count>SpellsPerPage){
                int pages=(spellCopies.Count+SpellsPerPage-1)/SpellsPerPage;
                spellPage=G.Page(R(row.xMax-146,row.center.y-19,146,38),spellPage,pages);
                row.width-=156;
            }
            float step=(row.width+10)/count;
            for(int j=0;j<count;j++){
                int i=spellPage*SpellsPerPage+j;
                if(i>=spellCopies.Count)break;
                int k=spellCopies[i];
                var a=Board.actions[k];
                var r=R(row.x+step*j,row.y,step-10,row.height);
                bool hint=isHint&&SameSpell(a,Board.actions[picked]);
                bool legal=compatibleSpells.Contains((a.via,a.reserve));
                if(PaymentTile(r,packet.via[k],ViaSite(a),null,k==selectedSpell,legal,hint)){
                    selectedSpell=selectedSpell==k?-1:k;Refilter();return true;
                }
                if(overlay!=Overlay.Materials)return true;
            }
            return false;
        }
        bool IngredientGrid(Rect area,bool xyz)
        {
            bool grave=graveCosts.Count>0;
            var cards=grave?graveCosts:ingredients;
            int count=Math.Min(cards.Count,IngredientsPerPage);
            if(count==0)return false;
            int columns=count<=3?count:2,rows=(count+columns-1)/columns;
            float dx=(area.width+12)/columns,dy=(area.height+10)/rows;
            for(int j=0;j<count;j++){
                int i=ingredientPage*IngredientsPerPage+j;
                if(i>=cards.Count)break;
                var r=R(area.x+j%columns*dx,area.y+j/columns*dy,dx-12,dy-10);
                if(count==1)r=R(area.center.x-250,r.y,500,r.height);
                int n=cards[i];
                int id=grave?Board.sides[0].grave[n]:IngredientId(n);
                string site=grave?"Mộ "+(n+1):CostSite(n);
                ulong mask=grave?0:1UL<<n;
                bool on=grave?selectedGrave==n:(requiredCards&mask)!=0;
                bool legal=grave||(availableCards&mask)!=0;
                bool hint=isHint&&(grave?Board.actions[picked].a==n:(Board.actions[picked].material&mask)!=0);
                if(PaymentTile(r,id,site,PaymentDetails(n,id,grave,xyz),on,legal,hint)){
                    if(grave)selectedGrave=on?-1:n;
                    else requiredCards=singleMaterial&&!on?mask:requiredCards^mask;
                    Refilter();return true;
                }
                if(overlay!=Overlay.Materials)return true;
            }
            return false;
        }

        string PaymentInstruction(Move a)
        {
            if(spellCopies.Count>1&&selectedSpell<0)return "Chọn phép sẽ dùng";
            if(PaymentComplete)return singleMaterial||selectedGrave>=0?
                "Chọn lá khác hoặc bỏ chọn để đổi.":"Bấm vào lá để chọn. Bấm lại để bỏ chọn.";
            if(requiredCards==0){
                if(a.verb=="summon")return missingCards==1?"Chọn 1 quái hiến tế":"Chọn 2 quái hiến tế";
                if(a.verb=="special")return "Chọn lá để loại";
                if(missingCards>1)return "Chọn "+missingCards+" lá làm nguyên liệu.";
                return "Chọn nguyên liệu";
            }
            if(missingCards<1)return "Chọn thêm lá phù hợp.";
            return missingCards==1?"Chọn thêm 1 lá.":"Cần chọn thêm "+missingCards+" lá.";
        }

        void Payments()
        {
            int proposal=PaymentTarget(selectedPayment);
            var a=Board.actions[proposal];
            int id=packet.source[proposal];
            var card=db.cards[id];
            string title=a.verb=="summon"?"Chọn quái hiến tế":a.verb=="special"?"Chọn lá để loại":"Chọn nguyên liệu";
            Sheet(R(63,55,1475,790),title.ToUpperInvariant(),true,760);
            if(overlay!=Overlay.Materials)return;
            Right(R(957,73,443,48),(a.via>=0?"Nguyên liệu   ":"Đã chọn   ")+paymentCount,24,PaymentComplete?Mint:Sun,Face.Bold,16);
            Mid(R(111,153,326,34),"Lá được gọi",18,Mint);
            var preview=R(150,196,248,399);
            prints.DrawFace(preview,id,12);
            if(Hit(preview,"Lá được gọi")||Hit(preview,null,true,1)){Inspect(id);return;}
            Text(R(111,600,326,58),card.Name,22,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,14);
            Mid(R(111,660,326,29),VerbLabel(proposal),18,Sun,Face.Bold,13);
            string slot=PaymentNeedsSlot(proposal)?"Chọn ô trên sân":
                WaitingForPayment||PaymentComplete||isHint?TargetText(proposal):"Tự xếp";
            Mid(R(111,689,326,26),slot,17,Pale,Face.Bold,13);
            Box(R(450,165,1,550),Thin);

            int pages=(ingredients.Count+graveCosts.Count+IngredientsPerPage-1)/IngredientsPerPage;
            Text(R(472,148,pages>1?792:1014,56),PaymentRule(a,card),20,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,15);
            if(pages>1){
                ingredientPage=G.Page(R(1284,155,206,43),ingredientPage,pages);
                ingredientPage=Scroll(R(470,207,1020,463),ingredientPage,pages);
            }
            float top=210;
            if(spellCopies.Count>0){
                if(SpellRow(R(470,top,1020,80)))return;
                top+=90;
            }
            if(IngredientGrid(R(470,top,1020,670-top),card.style=="xyz"))return;
            if(chosenNames.Length==0)
                Text(R(472,675,1014,50),DuelLanguage.Exact("Bấm vào lá để chọn. Bấm lại để bỏ chọn.")+"   "+
                    DuelLanguage.Exact("Bấm phải để đọc lá."),18,Pale,Face.Plain,TextAnchor.MiddleLeft,true,14,true);
            else SummaryText(R(472,678,1014,48),chosenNames,17,Mint);

            Box(R(110,731,1380,1),Thin);
            if(Button(R(111,753,164,57),"Quay lại")){ClosePopup();return;}
            bool any=chosenNames.Length>0;
            if(Button(R(286,753,151,57),"Bỏ chọn",null,any)){ClearPayment();return;}
            Text(R(472,748,629,67),PaymentInstruction(a),18,PaymentComplete?Pale:Sun,Face.Bold,TextAnchor.MiddleLeft,true,14);
            if(!Button(R(1121,750,369,62),PaymentLabel(),PaymentComplete?Sun:(Color?)null,PaymentComplete,20,true))return;
            if(WaitingForPayment){
                if(!SameDrop(proposal,payDestination))return;
                ClosePopup();Do(proposal);
            }else{
                bool submit=paymentCommand;
                SetPayment(selectedPayment);ClosePopup();
                if(submit)FinishCommand();
            }
        }
        string OpeningAction()
        {
            if(Board.chain.Length==0)return "";
            var root=Board.chain[0];
            string actor=root.side==0?"Bạn":"Đối thủ";
            if(root.verb=="attack"){
                var unit=Board.sides[root.side].units[root.from];
                string from=UnitLabel(root.from);
                if(root.to<0)return actor+" đánh trực tiếp từ "+from.ToLowerInvariant()+" với "+unit.atk+" công.";
                var target=Board.sides[1-root.side].units[root.to];
                return from+"   →   "+UnitLabel(root.to)+"\nATK "+unit.atk+"   →   "+db.Name(target.id)+"  "+(target.hidden?"Úp":target.guard?"DEF "+target.def:"ATK "+target.atk);
            }
            if(root.verb=="merge"||root.verb=="ritual"){
                string kind=root.verb=="merge"?"Dung hợp":"Nghi lễ";
                // Only the enabling spell has been revealed while a reply is possible.
                return actor+" dùng phép "+kind+"\n"+db.Name(root.id);
            }
            if(root.verb=="cast"||root.verb=="open"){
                string description=actor+" dùng "+db.Name(root.id);
                int j=root.to;
                if(j<0||root.target<0||root.target>1)return description+".";
                string owner=root.target==0?"Bạn":"Địch";
                var side=Board.sides[root.target];
                string target;
                switch(db.cards[root.id].aim){
                    case "Trap":
                        target=owner+" • "+(j==5?"Phép sân":"Hỗ trợ "+(j+1));
                        break;
                    case "Friend":case "AllyCost":case "Change":case "Foe":case "WeakFoe":
                        target=owner+" • "+UnitLabel(j)+" • "+db.Name(side.units[j].id);
                        break;
                    case "Small":case "Fallen":case "Support":
                        target=owner+" • Mộ "+(j+1)+" • "+db.Name(side.grave[j]);
                        break;
                    default:return description+".";
                }
                return description+"\n→ "+target;
            }
            return actor+" chuẩn bị gọi "+db.Name(root.id)+(root.to<0?".":"\n→ "+UnitLabel(root.to));
        }
        void DrawThreat()
        {
            if(Fresh?!packet.view.fight.from.Card:Board.chain.Length==0||stage.Busy)return;
            var blow=packet.view?.fight;
            var action=blow!=null?new ChainLink{verb="attack",side=blow.from.side,from=blow.from.slot,to=blow.to.slot}:Board.chain[0];
            if(action.verb!="attack"||action.from<0)return;
            var a=stage.Bounds(stage.Find(Zone.Unit,action.side,action.from)).center;
            var b=action.to<0?stage.DefendedUI(1-action.side):
                stage.Bounds(stage.Find(Zone.Unit,1-action.side,action.to)).center;
            var u=(b-a).normalized;
            Ribbon(a+u*58,b-u*(action.to<0?80:58),Charge(action.side));
        }
        // Use the same source numbers, public cards and newest-first order as
        // the post-resolution log. A pending link has no known outcome yet.
        const int LinksPerPage=5;
        void ChainSheet()
        {
            var chain=Board.chain;
            int count=chain.Length;
            int pages=(count+LinksPerPage-1)/LinksPerPage;
            float height=268+Math.Min(count,LinksPerPage)*106;
            var panel=R(100,(900-height)/2,1400,height);
            Sheet(panel,"CHUỖI ĐÁP TRẢ",titleWidth:560);
            if(overlay!=Overlay.Chain)return;
            float left=panel.x+48,width=panel.width-96,top=panel.y+162;
            Text(R(left+620,panel.y+12,width-697,60),"Mắt xích cuối được xử lý trước",19,Pale,
                 Face.Bold,TextAnchor.MiddleRight,true,15);
            Text(R(left+10,top-70,384,32),isReview?"Thứ tự xử lý":"Nếu không đáp trả",20,Mint,Face.Bold,TextAnchor.MiddleLeft,false,15);
            Text(R(left+10,top-39,384,29),ResolutionOrder(count),19,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
            Text(R(left+414,top-70,width-424,62),"#1   ·   "+DuelLanguage.Display(OpeningAction()),
                19,Ivory,Face.Bold,TextAnchor.MiddleRight,true,14,true);
            chainPage=Scroll(R(left,top,width,height-258),chainPage,pages);
            for(int i=0;i<LinksPerPage;i++){
                int number=count-chainPage*LinksPerPage-i;
                if(number<=0)break;
                var link=chain[number-1];
                float y=top+106*i;
                var line=R(left,y,width,96);
                bool first=number==count;
                Border(line,Hot(line)?C(0x1b3459):first?C(0x132b42):Night,first?Sun:Thin,10,first?2:1);
                if(HistoryCard(R(left,y,476,96),link,number,"Mắt xích "+number))return;
                // Reply order is public. A later link may still change the outcome.
                if(first)Mid(R(left+482,y+13,161,34),"Xử lý trước",18,Sun,Face.Bold,13);
                Mid(R(left+482,y+(first?48:31),161,34),number==1?"Mở chuỗi":"Đáp lại #"+(number-1),
                    16,IceText,Face.Bold,13);
                Box(R(left+655,y+13,1,70),Thin);
                if((uint)link.id>=(uint)db.cards.Length)continue;
                var area=R(left+677,y+9,width-697,78);
                var effect=db.cards[link.id].text;
                if(link.verb=="attack")effect=DuelLanguage.Exact("Tấn công")+"   ·   ATK "+Board.sides[link.side].units[link.from].atk;
                SummaryText(area,string.IsNullOrEmpty(effect)?RuleTag(db.cards[link.id]):effect,18,Ivory);
                if(Hit(line)){Inspect(link.id);return;}
            }
            float bottom=panel.yMax-80;
            if(pages>1)chainPage=G.Page(R(left,bottom,211,47),chainPage,pages);
            Text(R(left+(pages>1?242:8),bottom,width-569,49),"Chọn một lá để đọc kỹ hiệu ứng.",18,Pale,Face.Plain,TextAnchor.MiddleLeft,true,14);
            if(Button(R(panel.xMax-358,bottom,310,52),"Về bàn đấu",Mint,true,19))ClosePopup();
        }
    }
}
