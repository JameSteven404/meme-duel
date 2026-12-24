using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // A long spell can offer two stances for each of several named monsters.
        // Put that list below the event history, out of all the legal slots. Keep
        // the same page button in place even when the last page has a single row.
        const float ListLeft=1408,ListWidth=184,ListStep=68,TextWidth=126;
        static Rect ListFrame(int count,bool paged)
        {
            float height=40+(paged?4:count)*ListStep;
            return R(ListLeft,784-height,ListWidth,height);
        }
        bool UseList(float width,bool paged)=>Duelling&&Stone&&(paged||width>464);
        bool CommandList(Rect box,int first,int count,float reveal,DropChoice drop=null)
        {
            bool dragged=drop!=null;
            int total=dragged?drop.options.Count:methods.Count;
            int perPage=dragged?DropPageSize:CommandsPerPage;
            int pages=(total+perPage-1)/perPage,pageIndex=first/perPage;
            int At(int offset)=>dragged?drop.options[first+offset]:CommandAt(offset);
            string shared=CommandPrice(At(0));
            for(int k=1;k<count&&shared.Length>0;k++)if(CommandPrice(At(k))!=shared)shared="";
            var head=R(box.x,box.y,box.width,40);
            Border(head,Night,Thin,5,1);
            Text(R(head.x+8,head.y+2,head.width-(pages>1?72:16),36),shared.Length>0?shared:"Chọn thao tác",
                15,shared.Length>0?Sun:Ivory,Face.Bold,TextAnchor.MiddleLeft,true,11);
            if(pages>1){
                var more=R(head.xMax-60,head.y,60,40);
                Box(more,Hot(more)?Ivory:BrassLight,5);
                Mid(R(more.x+1,more.y,40,more.height),(pageIndex+1)+"/"+pages,18,Ink,Face.Count,12);
                Chevron(new Vector2(more.xMax-13,more.center.y),1,Ink,6);
                // Drop scrolling is already handled by TrackChoice.
                int next=dragged?pageIndex:Scroll(box,pageIndex,pages);
                if(Hit(more,"Sau"))next=(pageIndex+1)%pages;
                if(next!=pageIndex){
                    if(dragged)DropCursor(next*perPage);else SetMethod(next*perPage);
                    return true;
                }
            }
            // One size for the whole list. A long name must not make its neighbours look like headings.
            int size=16;
            for(int k=0;k<count&&Event.current.type==EventType.Repaint;k++)
                size=FitText(R(0,0,TextWidth,shared.Length==0&&CommandPrice(At(k)).Length>0?40:60),
                    new GUIContent(DuelLanguage.Display(CommandCaption(At(k)))),size,Face.Bold,TextAnchor.MiddleLeft,true,11).fontSize;
            for(int k=0;k<count;k++){
                int action=At(k),index=first+k;
                var row=R(box.x,box.y+44+k*ListStep,box.width,ListStep-4);
                bool hot=Hot(row)&&(!dragged||drop.followPointer);
                if(dragged&&hot)drop.cursor=index;
                bool selected=index==(dragged?drop.cursor:moveGroup);
                if(Event.current.type==EventType.Repaint){
                    var ring=selected?Mint:CoolLine;
                    var ink=hot?Ink:Ivory;
                    var hover=dragged?dropHover:actionHover;
                    float focus=hover[k].Read(hot,uiTime,profile.reduced);
                    float enter=Mathf.Clamp01(reveal*(1+k*.24f)-k*.24f);
                    float hud=HudAlpha;
                    HudAlpha*=enter;
                    Border(row,hot?Ivory:selected?C(0x10384a):Night,hot?Ivory:ring,6,2);
                    var disc=R(row.x+6,row.center.y-20,40,40);
                    Dial(Inset(disc,(1-enter)*6-focus*2),"List",hot,true,ring);
                    var saved=GUI.matrix;
                    var center=(Vector3)disc.center;
                    GUI.matrix=saved*Matrix4x4.TRS(center,Quaternion.identity,Vector3.one*(.48f+.1f*enter))*Matrix4x4.Translate(-center);
                    CommandSign(Board.actions[action],disc.center);
                    GUI.matrix=saved;
                    string price=shared.Length==0?CommandPrice(action):"";
                    var text=R(row.x+52,row.y+2,TextWidth,price.Length>0?40:60);
                    Text(text,CommandCaption(action),size,ink,Face.Bold,TextAnchor.MiddleLeft,true,11);
                    if(price.Length>0)Text(R(text.x,row.y+42,text.width,20),price,14,hot?Ink:Sun,
                        Face.Bold,TextAnchor.MiddleLeft,false,10);
                    HudAlpha=hud;
                }
                if(!dragged&&HoldCard(row,selectedZone,selectedSide,selectedIndex,selectedId,false,true,index))return true;
                if(Hit(row,dragged?"drop/"+action:CommandKey(action))){
                    if(dragged)CommitChoice(index);else ChooseAction(index);
                    return true;
                }
            }
            return false;
        }
    }
}
