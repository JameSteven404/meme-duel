using UnityEngine;
using static MemeDuel.G;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Track the first enabled hit target, never the decoration above it.
        // Repaints without pointer motion, opening a popup under a resting
        // cursor and sweeping through a dense row must not play repeated notes.
        const float Dwell=.075f,FocusGap=.16f;
        Rect pointed,previousTarget;
        Vector2 pointerFrom;
        Place previousPage;
        Overlay previousOverlay;
        float sincePoint,quietUntil,focusBegan;
        int focusedMode=-1;
        bool listen,primed;

        void FeedbackPoint(Rect target)
        {
            if(pointed.width==0)pointed=target;
        }
        void FeedbackTap()
        {
            listen=false;
            quietUntil=uiTime+FocusGap;
            audioBus.Cue("tap");
        }
        void FeedbackFocus()
        {
            listen=false;
            if(uiTime<quietUntil||overlay==Overlay.Options&&audioBus.PreviewPlaying)return;
            quietUntil=uiTime+FocusGap;
            audioBus.Cue("hover");
        }
        void FinishFeedback()
        {
            bool menu=overlay!=Overlay.None||page==Place.Home||page==Place.Setup||
                page==Place.Chapters||page==Place.Academy||page==Place.Archive||page==Place.Rooms||page==Place.Themes||
                page==Place.Book&&!InPackReveal;
            bool fresh=!primed||previousPage!=page||previousOverlay!=overlay;
            if(fresh||!menu||pointed.width==0||G.Consumed||(!G.Probe.HasValue&&
                (!Application.isFocused||Input.GetMouseButton(0)||Input.GetMouseButton(1))))listen=false;
            else if(pointed!=previousTarget){
                sincePoint=uiTime;
                listen=(Mouse-pointerFrom).sqrMagnitude>0;
            }else if(listen&&uiTime-sincePoint>=Dwell)FeedbackFocus();
            if(page!=Place.Home||overlay!=Overlay.None)focusedMode=-1;
            primed=true;previousPage=page;previousOverlay=overlay;
            pointerFrom=Mouse;previousTarget=pointed;pointed=default;
        }
        static Rect ModeButton(int i)=>i==0?R(Edge,424,504,76):R(Edge,516+68*(i-1),504,56);
        float ModeHighlight(int index,bool hot)
        {
            if(!hot){
                if(focusedMode==index)focusedMode=-1;
                return 0;
            }
            if(focusedMode!=index){focusedMode=index;focusBegan=uiTime;}
            return profile.reduced?1:Mathf.SmoothStep(0,1,(uiTime-focusBegan)/.105f);
        }
    }
}
