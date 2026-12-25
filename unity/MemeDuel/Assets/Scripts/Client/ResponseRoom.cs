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
        const int LinksPerPage=5;
        void ChainSheet()
        {
            var chain=Board.chain;
            int count=chain.Length,pages=(count+LinksPerPage-1)/LinksPerPage;
            float height=196+Math.Min(count,LinksPerPage)*106;
            var panel=R(420,(900-height)/2,760,height);
            Sheet(panel,"CHUỖI ĐÁP TRẢ",titleWidth:560);
            if(overlay!=Overlay.Chain)return;
            float left=panel.x+48,width=panel.width-96,top=panel.y+92;
            chainPage=Scroll(R(left,top,width,height-196),chainPage,pages);
            for(int i=0;i<LinksPerPage;i++){
                int number=chainPage*LinksPerPage+i+1;
                if(number>count)break;
                var line=R(left,top+106*i,width,96);
                Border(line,Hot(line)?C(0x1b3459):Night,OwnerInk(chain[number-1].side),10,number==count?2:1);
                if(HistoryCard(line,chain[number-1],number,"Mắt xích "+number))return;
            }
            float bottom=panel.yMax-80;
            if(pages>1)chainPage=G.Page(R(left,bottom,211,47),chainPage,pages);
            if(Button(R(panel.xMax-358,bottom,310,52),"Về bàn đấu",Mint,true,19))ClosePopup();
        }
    }
}
