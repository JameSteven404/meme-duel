using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Do not pass a cosmetic press through the rules engine or its log.
        // Dragging belongs to the camera only in the field preview.
        // Cards and scenery share the same 1600 × 900 pointer space.
        const float DragThresholdSq=9f*9f;
        bool fieldHeld,spinningField;
        Vector2 fieldStart,fieldStartAngles;
        int heldProp=-1,heldBand,propClicks,lastSound=-1;
        Board clearView,pressBoard;
        Vector2 pressPoint;
        int pressObject=-1,pressIndex;
        void BeginFieldTap(int key,int band,Vector2 location)
        {
            pressBoard=Board;pressPoint=location;
            pressObject=key;pressIndex=band;
        }
        void TrackFieldTap()
        {
            if(pressBoard==null)return;
            var type=Event.current.rawType;
            if(pressBoard!=Board||!CanSeeField||!Inside||type==EventType.Ignore||
               type==EventType.MouseLeaveWindow||type==EventType.MouseDown||
               (Mouse-pressPoint).sqrMagnitude>=DragThresholdSq)pressBoard=null;
        }
        void ReleaseFieldTap(int key,int band,Vector2 location)
        {
            if(pressBoard!=null&&pressBoard==Board&&CanSeeField&&
               (location-pressPoint).sqrMagnitude<DragThresholdSq&&key==pressObject&&band==pressIndex)
                StrikeProp(key,band);
            pressBoard=null;
        }
        bool CanSeeField=>!isReview&&page==Place.Arena&&Board!=null&&!Board.Over&&
            !dealing&&RoomInput&&!RoomInterrupted&&!stage.Busy&&!hasChoice&&!choosingTarget&&
            !WaitingForPayment&&carry==null&&pendingDrop==null&&!ChainOpen&&overlay==Overlay.None;
        bool WithoutPanels=>clearView!=null&&clearView==Board&&CanSeeField;
        void Overview(bool show)
        {
            if((clearView!=null)==show)return;
            clearView=show?Board:null;
            stage.FieldOverview(show);
        }
        // From the pause sheet, so the duel itself carries one button less.
        bool ViewButton(Rect r)
        {
            if(!Button(r,"Góc toàn sân",null,!isReview&&!stage.Busy&&!ChainOpen&&!Board.Over,16))return false;
            ClosePopup();GUIReset();Overview(true);
            return true;
        }
        int seatClicks,lastSeatKey=-1;
        void StrikeProp(int key,int band)
        {
            if(key>=DuelStage.ObjectCount){
                int offset=key-DuelStage.ObjectCount;
                if((uint)offset>=4||stage.ViewingItem)return;
                int seat=offset/2;
                bool stand=offset%2!=0;
                stage.TapSeat(seat,stand);
                float pan=(Mouse.x-800)/800f;
                if(stand)audioBus.StandCue(stage.PodiumStyle(seat),pan);
                else audioBus.MateCue(stage.pets[seat].Model,pan);
                seatClicks++;lastSeatKey=key;
                return;
            }
            int id=stage.TriggerProp(key,band);
            if(id<0)return;
            lastSound=id;propClicks++;
            if(page==Place.Field)lastProp=key;
            audioBus.SceneryCue(id,stage.ViewingItem?0:(Mouse.x-800)/800f);
        }
        void StopFieldDrag()
        {
            fieldHeld=spinningField=false;heldProp=-1;pressBoard=null;
        }
        void BeginRotation(Vector2 cursor,int key,int section)
        {
            fieldHeld=true;spinningField=false;
            heldProp=key;heldBand=section;fieldStart=cursor;
            fieldStartAngles=stage.ViewingItem?new Vector2(stage.ItemYaw,stage.ItemTilt):
                new Vector2(stage.FieldYaw,stage.FieldTilt);
        }
        void MoveCamera(Vector2 cursor)
        {
            var d=cursor-fieldStart;
            if(!spinningField&&d.sqrMagnitude<DragThresholdSq)return;
            spinningField=true;
            if(stage.ViewingItem)stage.AimItem(fieldStartAngles.x+d.x*.37f,fieldStartAngles.y-d.y*.19f);
            else stage.AimField(fieldStartAngles.x+d.x*.20f,fieldStartAngles.y-d.y*.14f);
        }
        void EndRotation(Vector2 cursor,bool cancelled,int key,int band)
        {
            MoveCamera(cursor);
            if(!spinningField&&!cancelled&&key>=0&&heldProp==key&&heldBand==band)StrikeProp(heldProp,heldBand);
            StopFieldDrag();
        }
        void PreviewGesture(bool reserved)
        {
            var e=Event.current;
            bool repaint=e.type==EventType.Repaint;
            if(fieldHeld&&!Probe.HasValue){
                if(e.type==EventType.MouseDrag&&e.button==0){MoveCamera(Mouse);e.Use();return;}
                if(e.rawType==EventType.MouseUp&&e.button==0){
                    int sectionUp=-1;
                    int up=Inside&&!reserved?stage.SceneryAt(Mouse,out sectionUp):-1;
                    EndRotation(Mouse,Block||Consumed,up,sectionUp);
                    if(e.type!=EventType.Used)e.Use();
                    return;
                }
                if(e.type==EventType.MouseDown||e.type==EventType.Ignore||e.type==EventType.MouseLeaveWindow)
                    StopFieldDrag();
            }
            if(reserved||Block||Consumed||!Inside||spinningField||
                !repaint&&e.type!=EventType.MouseDown)return;
            int key=stage.SceneryAt(Mouse,out int section);
            if(repaint)stage.HighlightProp(key,section);
            if(Probe.HasValue){
                if(key>=0&&Hit(R(Mouse.x-3,Mouse.y-3,6,6),quiet:true))StrikeProp(key,section);
            }else if(e.type==EventType.MouseDown&&e.button==0){
                BeginRotation(Mouse,key,section);e.Use();ConsumePointer();
            }
        }
        bool RailCoversScenery()
        {
            return OnSeal||ToolRow.Contains(Mouse)||Fresh&&ReplyArea.Contains(Mouse)||BanishedButton.Contains(Mouse)||Gear.Contains(Mouse)||TurnStripArea.Contains(Mouse);
        }
        void FieldDuringDuel(bool covered)
        {
            if(!CanSeeField||Block){Overview(false);return;}
            bool full=WithoutPanels;
            var toggle=R(16,16,176,48);
            if(full&&Button(toggle,"Trở về sân",Mint,true,17)){Overview(false);return;}
            if(!Inside||covered||Consumed||raisedIndex>=0||cardUnderPointer!=-2||
                full&&toggle.Contains(Mouse)||
                LifeFrame(0).Contains(Mouse)||LifeFrame(1).Contains(Mouse))return;
            if(!full){
                if(RailCoversScenery()||Board.rev>0&&RecentArea.Contains(Mouse))return;
            }
            if(Mouse.y<=63&&Mouse.x>505&&Mouse.x<1094||HasToast&&ToastArea.Contains(Mouse))return;
            var e=Event.current;
            if(e.type!=EventType.MouseDown&&e.type!=EventType.MouseUp&&e.type!=EventType.Repaint)return;
            int key=stage.SceneryAt(Mouse,out int segment);
            if(key<0)return;
            foreach(var slot in stage.slots)if(stage.SlotBounds(slot).Contains(Mouse))return;
            if(e.type==EventType.Repaint)stage.HighlightProp(key,segment);
            if(e.type==EventType.MouseUp&&e.button==0&&pressBoard!=null){
                ReleaseFieldTap(key,segment,Mouse);
                e.Use();ConsumePointer();
            }else if(Hit(R(Mouse.x-3,Mouse.y-3,6,6),quiet:true)){
                BeginFieldTap(key,segment,Mouse);
                if(Probe.HasValue)ReleaseFieldTap(key,segment,Mouse);
            }
        }
    }
}
