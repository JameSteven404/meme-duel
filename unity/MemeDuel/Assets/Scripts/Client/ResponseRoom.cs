using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        int chainPage;
        static readonly Color IceText=C(0xe2ebff);
        string OpeningAction()
        {
            var root=Board.chain[0];
            return (root.side==0?"Bạn":"Đối thủ")+" dùng "+db.Name(root.id)+".";
        }
        void DrawThreat()
        {
            var blow=packet.view.fight;
            bool direct=!blow.to.Card;
            // A fighter may have left the table by now.
            if(blow.from.Where!=Zone.Unit||!direct&&blow.to.Where!=Zone.Unit)return;
            var a=stage.Bounds(stage.Find(Zone.Unit,blow.from.side,blow.from.slot)).center;
            var b=direct?stage.DefendedUI(1-blow.from.side):stage.Bounds(stage.Find(Zone.Unit,blow.to.side,blow.to.slot)).center;
            var u=(b-a).normalized;
            Ribbon(a+u*58,b-u*(direct?80:58),Charge(blow.from.side));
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
