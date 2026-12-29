using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        int logFocus=-1,materialPage;
        int chainFocus=-1,chainHistoryPage;
        // The list itself does not darken the table. The views it opens do.
        bool LogAside=>overlay==Overlay.Log&&chainFocus<0&&logFocus<0;
        void OpenLog()
        {
            logFocus=-1;logPage=0;
            chainFocus=-1;chainHistoryPage=0;
            Pop(Overlay.Log);
        }
        void LogPanel()
        {
            if(chainFocus>=0)
            {
                if(chainFocus<history.Count&&history[chainFocus].side==ChainEvent&&history[chainFocus].resolution?.Length>0)
                {
                    var item=history[chainFocus];
                    ChainHistoryPanel(item.resolution,item.label,item.turn);
                    return;
                }
                chainFocus=-1;chainHistoryPage=0;
            }
            if(logFocus>=0&&logFocus<history.Count){LogMaterials();return;}
            // A narrow column at the right edge. The table stays bright and visible beside it.
            const int rows=7;
            var panel=R(1308,117,272,694);
            Border(panel,C(0x080d1f,.95f),C(0x44568c),6,2);
            Text(R(panel.x+16,panel.y+4,196,44),"NHẬT KÝ TRẬN ĐẤU",18,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,13);
            var shut=R(panel.xMax-48,panel.y+4,44,44);
            Place(shut,"Quay lại");
            Mid(shut,"×",28,Hot(shut)?Sun:Pale,Face.Bold);
            if(Hit(shut,"Quay lại")){ClosePopup();return;}
            int pages=Math.Max(1,(history.Count+rows-1)/rows);
            logPage=Scroll(panel,logPage,pages);
            for(int n=0;n<rows;n++){
                int k=history.Count-1-logPage*rows-n;
                if(k<0)break;
                var entry=history[k];
                var r=R(panel.x+8,panel.y+52+n*84,256,80);
                bool chain=entry.side==ChainEvent;
                bool hasChain=chain&&entry.resolution?.Length>0;
                bool hasMaterials=!chain&&entry.paid?.Length>0;
                // The public opening card distinguishes chains resolved on the same turn.
                int id=hasChain?entry.resolution[0].link.id:entry.id;
                bool visible=(uint)id<(uint)db.cards.Length,face=hasChain||!chain&&entry.id>=0;
                var more=R(r.xMax-40,r.y,40,r.height);
                var tone=chain?Sky:entry.side<0?Sun:OwnerText(entry.side);
                Box(r,face&&Hot(r)?C(0x203760):n%2==0?Card:Night,4);
                Box(R(r.x,r.y,4,r.height),tone);
                if(face)prints.DrawFace(R(r.x+12,r.y+9,42.4f,62),visible?id:-1,3);
                float x=face?r.x+64:r.x+16,wide=r.xMax-x-(hasChain||hasMaterials?40:8);
                string who=chain?"Chuỗi":entry.side==LinkEvent?RoomText("LAN"):entry.side==TieEvent?"Hòa":entry.side==0?"Bạn":"Đối thủ";
                float half=entry.turn>0?wide*.54f:wide;
                Text(R(x,r.y+5,half,24),who,16,tone,Face.Bold,TextAnchor.MiddleLeft,false,12);
                if(entry.turn>0)Text(R(x+half,r.y+5,wide-half,24),"Lượt "+entry.turn,15,Pale,Face.Plain,TextAnchor.MiddleRight,false,11);
                Text(R(x,r.y+29,wide,46),hasChain?visible?db.Shown(id):"Lá úp":entry.label,16,Ivory,Face.Plain,TextAnchor.UpperLeft,true,12,hasChain&&visible);
                if(hasChain||hasMaterials)Chevron(more.center,1,Hot(more)||hasChain&&Hot(r)?Sun:Pale,7);
                if(hasChain&&Hit(r,"Xem chuỗi")){chainFocus=k;chainHistoryPage=0;return;}
                if(hasMaterials&&Hit(more,"log-paid/"+k)){logFocus=k;materialPage=0;return;}
                if(face&&!hasChain&&Hit(r,"log-card/"+k)){Inspect(id);return;}
            }
            if(pages>1)logPage=G.Page(R(panel.x+16,panel.yMax-50,240,44),logPage,pages);
            if(!Hot(panel)&&Hit(R(0,0,1600,900),null,true,0,true))ClosePopup();
        }
        void LogMaterials()
        {
            var entry=history[logFocus];
            var costs=entry.paid;
            Sheet(R(232,96,1144,712),"Nguyên liệu đã dùng");
            if(overlay!=Overlay.Log||logFocus<0)return;
            var tone=OwnerText(entry.side);
            var r=R(280,208,224,360);
            prints.DrawFace(r,entry.id,11);
            if(Hit(r,"log-summon")){Inspect(entry.id);return;}
            Mid(R(264,584,248,32),entry.side==0?"Bạn":"Đối thủ",17,tone,Face.Bold,13);
            Text(R(248,624,280,72),db.Name(entry.id),19,Ivory,Face.Bold,TextAnchor.UpperCenter,true,14);
            Box(R(544,208,1,488),Thin);
            int pages=Math.Max(1,(costs.Length+5)/6);
            materialPage=Scroll(R(568,208,768,496),materialPage,pages);
            for(int n=0;n<6;n++){
                int k=materialPage*6+n;
                if(k>=costs.Length)break;
                var cost=costs[k];
                if((uint)cost.id>=db.cards.Length)continue;
                var row=R(568,210+n*81,760,75);
                Box(row,Hot(row)?Card:Night,8);
                prints.DrawFace(R(row.x+10,row.y+5,43.8f,64),cost.id,4);
                Text(R(row.x+69,row.y+4,405,67),db.Name(cost.id),18,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,13);
                Text(R(row.x+479,row.y+4,237,67),cost.slot>=0?UnitLabel(cost.slot):"Từ tay",17,tone,Face.Bold,TextAnchor.MiddleRight,true,12);
                Chevron(new Vector2(row.xMax-20,row.center.y),1,Pale,6);
                if(Hit(row,"log-material/"+k)){Inspect(cost.id);return;}
            }
            if(pages>1)materialPage=G.Page(R(568,728,232,40),materialPage,pages);
            if(Button(R(1008,720,320,48),"Trở lại nhật ký",null,true,17))logFocus=-1;
        }
    }
}
