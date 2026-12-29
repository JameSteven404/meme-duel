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
        Reveal threatReveal;
        void DrawThreat()
        {
            // The card itself flies now, and after that the attack is over.
            if(stage.Striking||packet.view.stage is "dmg_after" or "dmg_end")return;
            var blow=packet.view.fight;
            bool direct=!blow.to.Card;
            // The target may be gone. That does not make it a direct attack.
            if(direct&&!blow.direct)return;
            // A fighter may have left the table by now.
            if(blow.from.Where!=Zone.Unit||!direct&&blow.to.Where!=Zone.Unit)return;
            var a=stage.Bounds(stage.Find(Zone.Unit,blow.from.side,blow.from.slot)).center;
            var b=direct?stage.DefendedUI(1-blow.from.side):stage.Bounds(stage.Find(Zone.Unit,blow.to.side,blow.to.slot)).center;
            var u=(b-a).normalized;
            a+=u*58;b-=u*(direct?80:58);
            // It runs out of the attacker instead of lying there at once.
            int id=(blow.from.side*8+blow.from.slot)*16+(direct?15:blow.to.side*8+blow.to.slot);
            Ribbon(a,Vector2.Lerp(a,b,threatReveal.Read(id,uiTime,.25f,profile.reduced)),Charge(blow.from.side));
        }
        // The cards on the table that the open chain points at, in the colour of the one who chose them.
        void DrawTargets()
        {
            if(Board.Over||stage.Busy||Event.current.type!=EventType.Repaint)return;
            for(int k=0;k<packet.view.chain.Length;k++){
                var link=packet.view.chain[k];
                if(link.state!="waiting")continue;
                foreach(var t in link.targets){
                    if(!t.OnTable||stage.Find(t.Where,t.side,Math.Max(0,t.slot)) is not Station s)continue;
                    var r=Inset(stage.Bounds(s),-6);
                    var tone=Charge(link.seat);
                    foreach(var (ink,wide) in new[]{(Ink,9f),(tone,5f)})for(int j=0;j<4;j++){
                        float x=j%2==0?r.x:r.xMax,y=j<2?r.y:r.yMax,dx=j%2==0?26:-26,dy=j<2?26:-26;
                        Line(x,y,x+dx,y,ink,wide);Line(x,y,x,y+dy,ink,wide);
                    }
                    if(packet.view.chain.Length<2)continue;
                    var tag=R(r.center.x-20,r.y-15,40,28);
                    Border(tag,tone,Ink,7,2);
                    Mid(tag,"#"+(k+1),17,Color.white,Face.Bold,12);
                }
            }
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
