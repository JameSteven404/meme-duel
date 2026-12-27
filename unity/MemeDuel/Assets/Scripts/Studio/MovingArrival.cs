using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // A meme with a real clip arrives as its own GIF. The framed clip is the picture window of a card
    // too large to see whole. Closing it down is one movement: the card appears around the running
    // picture, and that card lands. Nothing waits for the clip. Until it is ready the print stands in.
    internal sealed partial class DuelStage
    {
        // The whole cut-in of an ordinary summon, from the hand to the slot.
        const float CutIn=1.3f,CutOpen=.24f,CutClose=.54f;
        // A big summon opens the clip as its materials meet.
        const float BigOpen=1.25f,BigClose=.38f;
        static readonly Vector2 bigAt=new Vector2(800,360),cutAt=new Vector2(800,326);
        const float BigSide=640,CutSide=440;
        bool playsClip,clipOpen;
        // What is on screen now, for a click on it and for the checks.
        public bool ClipOnScreen{get;private set;}
        internal Rect ClipRect{get;private set;}
        internal Rect ClipArt{get;private set;}

        // The card whose picture window has this side and this centre.
        static Pose Around(Vector2 centre,float side)
        {
            float height=side*Prints.FaceH/Prints.Edge;
            return new Pose(centre+Vector2.up*height*(.5f-Prints.ArtMiddle),FaceRect(default,height).size,0,false);
        }
        void WarmClip()
        {
            if(!playsClip)return;
            prints.Prepare(Shot.id);
            if(leaps){WarmLeap();return;}
            if(clipOpen||!dramatic||Elapsed<BigOpen)return;
            // The scene shows the GIF from its start. A small one goes on from the hand without a cut.
            clipOpen=true;prints.Rewind(Shot.id);
        }
        // body 0 is the bare framed clip, 1 the finished card. slit opens the frame around its middle.
        void DrawClip(in Pose at,float slit,float body,float alpha,Color line,string plate=null)
        {
            var card=Central(at.at,at.size.x,at.size.y);
            float side=card.width*Prints.Edge/Prints.FaceW,tall=card.height*Prints.Edge/Prints.FaceH;
            var art=Central(new Vector2(card.center.x,card.y+card.height*Prints.ArtMiddle),side,tall);
            ClipOnScreen=true;ShownId=Shot.id;ClipArt=art;
            if(body>0)FlatPrint(Shot.id,card,at.angle,alpha*body,hue,.5f*body,-1,Mathf.InverseLerp(.9f,1,alpha)*body);
            if(body>=1){ClipRect=card;return;}
            float show=(1-body)*alpha,rim=side*.018f,foot=plate==null?0:side*.13f;
            var frame=R(art.x-rim,art.center.y-(tall*.5f+rim)*slit,side+2*rim,(tall+2*rim)*slit+foot*Mathf.InverseLerp(.8f,1,slit));
            ClipRect=frame;
            var old=GUI.matrix;
            G.Rotate(at.angle,card.center);
            Box(R(frame.x-4,frame.y+10,frame.width+8,frame.height),C(0x01051d,.55f*show),8);
            Box(Inset(frame,-2),Alpha(C(0xb99a62),show),6);
            Box(frame,Alpha(Night,show),4);
            Box(R(frame.x,frame.y,frame.width,4),Alpha(line,show),2);
            if(plate!=null)Mid(R(frame.x+16,frame.yMax-foot-rim*.5f,frame.width-32,foot+rim*.5f),plate,30,
                Alpha(Ivory,show*Mathf.InverseLerp(.9f,1,slit)),Face.Smash,18);
            // The picture itself never fades: the card brings the same one to the same place.
            var tint=GUI.color;GUI.color=Alpha(Color.white,alpha);
            prints.DrawArt(art,Shot.id,slit);
            GUI.color=tint;GUI.matrix=old;
        }
        static Pose Between(in Pose a,in Pose b,float f)
        {
            // Sizes change by equal steps to the eye, not by equal pixels.
            return new Pose(Vector2.Lerp(a.at,b.at,f),new Vector2(a.size.x*Mathf.Pow(b.size.x/a.size.x,f),a.size.y*Mathf.Pow(b.size.y/a.size.y,f)),Mathf.LerpAngle(a.angle,b.angle,f),false);
        }
        // An ordinary summon. The table stays in view, partners fly in while this one closes.
        void DrawCutIn(float t)
        {
            var large=Around(cutAt,CutSide);
            var goal=OnTable(destination,destination.guard,false);
            float close=touchAt-CutClose,f=Mathf.InverseLerp(close,touchAt,t);
            var matrix=GUI.matrix;float way=Shot.side==0?1:-1;
            G.Rotate(-5*way,cutAt);
            Strip(new Style(db.cards[Shot.id]),t,1-Ease(0,.45f,f),way,cutAt.y,220,Ivory);
            GUI.matrix=matrix;
            if(f<=0){
                // Your own card grows out of the hand. One that nobody saw opens in place.
                Pose? from=settling?goal:starts.Count>0?starts[0]:null;
                float u=EaseOut(t/CutOpen);
                if(from.HasValue&&!from.Value.back)
                    DrawClip(Between(from.Value,large,u),1,1-Ease(.1f,.7f,t/CutOpen),1,hue,db.Name(Shot.id));
                else DrawClip(large,u,0,1,hue,db.Name(Shot.id));
                return;
            }
            // A light card is down a little early and the real one comes up under the print.
            float landed=force>0?1:.963f,fade=1-Mathf.InverseLerp(landed,1,f);
            if(f>=landed&&force<=0)destination.face.enabled=destination.shadow.enabled=true;
            float g=Mathf.Min(1,f/landed);
            DrawClip(Between(large,goal,Mathf.Lerp(Ease(0,1,g),g*g,force)),1,Ease(0,.3f,g),fade,hue,db.Name(Shot.id));
        }
        // The reveal of a big summon, from the opening frame to the card that Arrival takes over.
        void DrawBigClip(float t,float exit)
        {
            float g=Ease(exit-BigClose,exit,t);
            var card=new Pose(origin-Vector2.up*15,FaceRect(default,597).size,-1,false);
            DrawClip(Between(Around(bigAt,BigSide),card,g),EaseOut((t-BigOpen)/.26f),Ease(.3f,1,g),1,hue);
            if(g<=0)JewelBeat(Shot.id,Central(bigAt,BigSide,BigSide),Mathf.InverseLerp(BigOpen+.2f,BigOpen+.75f,t),1);
        }
    }
}
