using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        int returningId=-1,returningSlot=-1;
        Board returningBoard;
        Rect returnFrom,returnToCard;
        float returnStart;
        const float ReturnSeconds=.21f;

        bool Returning=>returningId>=0&&returningBoard==Board&&uiTime-returnStart<ReturnSeconds&&overlay==Overlay.None;
        bool HiddenByDrag(int handIndex)=>
            (Carrying||pendingDrop!=null)&&(carry??pendingDrop.owner).zone==Zone.Hand&&
            (carry??pendingDrop.owner).index==handIndex||Placing&&plan.index==handIndex||Returning&&returningSlot==handIndex;
        static Rect FlyingCard(Vector2 point)
        {
            float w=HandLayout.Width(0)+12,h=w*Prints.FaceH/Prints.FaceW;
            return R(Mathf.Clamp(point.x-w*.5f,14,1586-w),Mathf.Clamp(point.y-h*.64f,14,886-h),w,h);
        }
        void DrawReturningCard()
        {
            if(!Returning||Event.current.type!=EventType.Repaint||Carrying)return;
            float t=Mathf.Clamp01((uiTime-returnStart)/ReturnSeconds);
            float ease=1-(1-t)*(1-t)*(1-t);
            var point=Vector2.Lerp(returnFrom.center,returnToCard.center,ease);
            point.y=Mathf.Max(98,point.y-22*Mathf.Sin(t*Mathf.PI));
            var dims=Vector2.Lerp(returnFrom.size,returnToCard.size,ease);
            var rect=new Rect(point-dims*.5f,dims);
            // It turns into its place in the fan on the way.
            var saved=GUI.matrix;
            if(page==Place.Arena&&returningSlot>=0)G.Rotate(HandLayout.Angle(0,Board.sides[0].hand.Length,returningSlot)*ease,rect.center);
            Box(Inset(rect,-3),Ink,7);
            prints.DrawFace(rect,returningId,6);
            GUI.matrix=saved;
        }
        static void DrawDropRing(Rect r,Color ink,bool hot)
        {
            float fat=hot?5:3;
            Box(r,Alpha(ink,hot?.24f:.12f),7);
            for(int j=0;j<4;j++){
                float dx=(j&1)==0?1:-1,dy=j<2?1:-1;
                float x=dx>0?r.x:r.xMax,y=dy>0?r.y:r.yMax;
                Line(x,y,x+dx*22,y,ink,fat);
                Line(x,y,x,y+dy*22,ink,fat);
            }
        }
        static void RimCorner(Vector2 corner,Vector2 across,Vector2 along,Color tone,bool hot)
        {
            var a=Vector2.Lerp(corner,across,.072f);
            var b=Vector2.Lerp(corner,along,.048f);
            var aa=Vector2.Lerp(corner,across,.244f);
            var bb=Vector2.Lerp(corner,along,.169f);
            float px=hot?5:3;
            Line(aa.x,aa.y,a.x,a.y,tone,px);
            Line(a.x,a.y,b.x,b.y,tone,px);
            Line(b.x,b.y,bb.x,bb.y,tone,px);
        }
        void PaintSlot(Station s,Color tone,bool active)
        {
            stage.Light(s,true,active);
            stage.SlotCorners(s,out var tl,out var tr,out var br,out var bl);
            if(Stone){
                GuideMark(s,stage.SlotBounds(s),active);
                return;
            }
            RimCorner(tl,tr,bl,tone,active);RimCorner(tr,tl,br,tone,active);
            RimCorner(br,bl,tr,tone,active);RimCorner(bl,br,tl,tone,active);
        }
        void CarryBoard()
        {
            // Keep the two docks clear of the board. Temporarily hide actions
            // that would take a second input while a pointer owns this card.
            var d=pendingDrop;
            var c=d?.owner??carry;
            var hit=d==null?DropAt(Mouse):d.goal;
            // Before a choice, the card shows the first thing it does there.
            int way=d?.action??c.drops.Find(x=>hit==null||x.goal.Equals(hit.Value)).way;
            var m=Board.actions[way];
            bool facedown=Picks[way].act=="set",lands=hit?.Own==true;
            if(lands)stage.PreviewAt(hit.Value.at,facedown?-1:c.id,m.guard);
            else stage.ClearPreview();
            // Zones() below puts the lights out and only a repaint turns them on again.
            if(Stone&&Event.current.type!=EventType.Repaint)return;
            QuietPerimeter();
            raisedIndex=-1;Zones();Hands(-1);
            // The controls stay where they are and wait, so nothing blinks around a moving card.
            if(d==null||!DropPanel(d).Overlaps(SealArea))StoneSeal(SealArea,C(0xb99a62),false);
            StoneTool(0,"H","Gợi ý","Gợi ý nước đi   [H]",true);
            StoneTool(1,"i","Trạng thái sân","Trạng thái sân",true);
            StoneTool(2,"≡","Nhật ký","Nhật ký",true);
            SharedMenu();
            if(d==null)ReadOnBoard(c.id,false);
            if(studying)StudyPanel();
            Life(0);Life(1);
            if(Event.current.type!=EventType.Repaint)return;
            var color=hit!=null?Sun:Mint;
            foreach(var goal in new HashSet<Goal>(c.drops.ConvertAll(x=>x.goal))){
                bool lit=hit!=null&&goal.Equals(hit.Value);
                // While choosing, only the other places stay open.
                if(d!=null&&!lit&&(goal.at==null||hit.Value.at==null))continue;
                var region=DropBounds(goal);
                var tone=lit?Sun:Mint;
                if(goal.at!=null)PaintSlot(goal.at,tone,lit);
                else DrawDropRing(region,tone,lit);
                if(lit&&lands)continue;
                if(goal.direct)MarkDirect(region.center,lit);
                else if(goal.at==null)
                    Outlined(Inset(region,6),"THẢ ĐỂ KÍCH HOẠT",20,lit?Color.white:Mint,Face.Bold,TextAnchor.MiddleCenter,12);
                else if(!Stone&&goal.Own){
                    if(goal.at.index>=5){
                        Diamond(region.center.x,region.center.y,16,tone);
                        Diamond(region.center.x,region.center.y,8,Ink);
                        continue;
                    }
                    var badge=R(region.center.x-17,region.center.y-17,34,34);
                    Box(badge,Ink,7);
                    Mid(badge,(goal.at.index+1).ToString(),22,tone,Face.Count);
                }
            }
            if(d!=null||lands)return;
            if(m.verb=="attack"){
                bool direct=hit?.direct==true;
                var end=hit==null?Mouse:DropBounds(hit.Value).center;
                var origin=c.source.center;
                var dir=(end-origin).normalized;
                Ribbon(origin+dir*58,hit==null?end:end-dir*(direct?80:58),Charge(0));
                return;
            }
            var flying=FlyingCard(Mouse);
            var old=GUI.matrix;
            float lean=hit==null?c.lean*Mathf.Clamp01(1-(uiTime-c.lastMotion)*7):0;
            if(m.guard){
                flying.x=Mathf.Clamp(flying.x,48,1552-flying.width);
                G.Rotate(90+lean,flying.center);
            }else if(lean!=0)G.Rotate(lean,flying.center);
            Box(R(flying.x+4,flying.y+8,flying.width,flying.height),C(0x020518,.52f),9);
            Box(Inset(flying,-2),color,8);
            prints.DrawFace(flying,facedown?-1:c.id,7);
            GUI.matrix=old;
        }
    }
}
