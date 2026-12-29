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
        Reveal threatReveal,callReveal;
        bool Declared(out Blow blow)
        {
            blow=null;
            // The card itself flies now, and after that the attack is over.
            if(Board.Over||stage.Striking||packet.view.stage is "dmg_after" or "dmg_end")return false;
            blow=packet.view.fight;
            // The target may be gone. That does not make it a direct attack. A fighter may have left the table by now.
            return blow.from.Where==Zone.Unit&&(blow.to.Card?blow.to.Where==Zone.Unit:blow.direct);
        }
        // Whether this blow, as it stands, takes the last points. A covered card or one in defence gives no
        // warning: it would tell what lies there.
        static bool CanEnd(Board b,Blow blow)
        {
            int atk=b.sides[blow.from.side].units[blow.from.slot].atk,left=b.sides[1-blow.from.side].lp;
            if(!blow.to.Card)return atk>=left;
            var to=b.sides[blow.to.side].units[blow.to.slot];
            return !to.hidden&&!to.guard&&atk-to.atk>=left;
        }
        // Two strips down the edges, from the declaration of a blow that can end the match until it lands.
        void DrawLastCall()
        {
            if(Event.current.type!=EventType.Repaint)return;
            float shown=stage.LastCall;
            if(shown<=0&&!isReview&&Declared(out var blow)&&CanEnd(Board,blow))shown=callReveal.Read(0,uiTime,.25f,profile.reduced);
            if(shown<=0)return;
            var matrix=GUI.matrix;
            for(int side=0;side<2;side++){
                var middle=new Vector2(side==0?23:1577,450);
                Box(R(middle.x-23,0,46,900),C(0x852032,.9f*shown));
                Box(R(side==0?43:1554,0,3,900),C(0xffc469,.94f*shown));
                G.Rotate(side==0?-90:90,middle);
                Mid(R(middle.x-350,428,700,44),"Đòn quyết định",30,Alpha(Ivory,shown),Face.Smash,18);
                GUI.matrix=matrix;
            }
        }
        void DrawThreat()
        {
            if(!Declared(out var blow))return;
            bool direct=!blow.to.Card;
            var a=stage.Bounds(stage.Find(Zone.Unit,blow.from.side,blow.from.slot)).center;
            var b=direct?stage.DefendedUI(1-blow.from.side):stage.Bounds(stage.Find(Zone.Unit,blow.to.side,blow.to.slot)).center;
            var u=(b-a).normalized;
            a+=u*58;b-=u*(direct?80:58);
            // It runs out of the attacker instead of lying there at once.
            int id=(blow.from.side*8+blow.from.slot)*16+(direct?15:blow.to.side*8+blow.to.slot);
            Ribbon(a,Vector2.Lerp(a,b,threatReveal.Read(id,uiTime,.25f,profile.reduced)),Charge(blow.from.side));
        }
        static readonly List<string> linkTags=new List<string>();
        static string LinkTag(int n){while(linkTags.Count<=n)linkTags.Add("#"+linkTags.Count);return linkTags[n];}
        // Above the line where a fighter has its numbers.
        static Rect LinkSeal(Rect place)=>R(place.xMax-34,place.yMax-64,34,34);
        // The cards on the table that the open chain points at, in the colour of the one who chose them. The card
        // that a link comes from has the same number in a seal at its foot.
        void DrawTargets()
        {
            if(Board.Over||stage.Busy||Event.current.type!=EventType.Repaint)return;
            for(int k=0;k<packet.view.chain.Length;k++){
                var link=packet.view.chain[k];
                if(link.state!="waiting")continue;
                var tone=Charge(link.seat);
                foreach(var t in link.targets){
                    if(!t.OnTable||stage.Find(t.Where,t.side,Math.Max(0,t.slot)) is not Station s)continue;
                    var r=Inset(stage.Bounds(s),-6);
                    for(int coat=0;coat<2;coat++)for(int j=0;j<4;j++){
                        var ink=coat==0?Ink:tone;float wide=coat==0?9:5;
                        float x=j%2==0?r.x:r.xMax,y=j<2?r.y:r.yMax,dx=j%2==0?26:-26,dy=j<2?26:-26;
                        Line(x,y,x+dx,y,ink,wide);Line(x,y,x,y+dy,ink,wide);
                    }
                    if(packet.view.chain.Length<2)continue;
                    var tag=R(r.center.x-20,r.y-15,40,28);
                    Border(tag,tone,Ink,7,2);
                    Mid(tag,LinkTag(k+1),17,Color.white,Face.Bold,12);
                }
                if(link.OnTable&&stage.Find(link.Where,link.side,Math.Max(0,link.slot)) is Station own&&own.id==link.id){
                    var seal=LinkSeal(stage.Bounds(own));
                    Box(seal,Ink,17);Box(Inset(seal,2),tone,15);
                    Mid(seal,LinkTag(k+1),16,Color.white,Face.Bold,11);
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
            if(Button(R(panel.xMax-358,bottom,310,52),"Về bàn đấu",null,true,19))ClosePopup();
        }
    }
}
