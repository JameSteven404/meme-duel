using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class Prints
    {
        // The figure of a GIF without its background, made by scripts/arena/cutouts.py --pack. Only a card whose
        // picture really moves has one. Places count from the top left of the cut picture, 0 to 1, over the whole
        // clip. A side where the clip itself cuts the figure is true here.
        [Serializable] internal sealed class Figure
        {
            public string code;
            public float x0,y0,x1,y1;
            public bool foot,left,right;
        }
        [Serializable] sealed class FigureList { public Figure[] figures; }
        // The cut picture is larger than the clip by this share of its side, for the white rim.
        internal const float CutoutPad=30f/480;
        // The picture window from the top left of the whole card.
        internal static readonly Rect Window=new Rect((float)OffsetX/FaceW,(float)(FaceH-OffsetY-Edge)/FaceH,(float)Edge/FaceW,(float)Edge/FaceH);
        readonly Dictionary<int,Figure> figures=new Dictionary<int,Figure>();

        static string FigureFolder=>Path.Combine(Application.streamingAssetsPath,"Cutout");
        static string FigurePath(string code)=>Path.Combine(FigureFolder,code+".mjpg");
        string FigureFile(int id)=>FigurePath(figures[id].code);
        void FindFigures()
        {
            try{
                string list=Path.Combine(FigureFolder,"index.json");
                if(!File.Exists(list))return;
                foreach(var f in JsonUtility.FromJson<FigureList>(File.ReadAllText(list)).figures)
                    if(library.Id(f.code) is var id&&ClipInstalled(id)&&File.Exists(FigurePath(f.code)))figures[id]=f;
            }catch(Exception e) when(e is IOException||e is UnauthorizedAccessException||e is ArgumentException){
                Debug.LogWarning("Không đọc được hình nhân vật tách nền. "+e.Message);
            }
        }
        // A still picture never leaves its card.
        internal bool Leaps(int id)=>figures.ContainsKey(id)&&Plays(id);
        internal Figure Cutout(int id)=>figures[id];
        internal int FigureStep(int id){var c=Held(id,true);return c==null||c.broken?-1:c.shown;}
        // This moment of the figure with its white rim, or null until the first picture is read.
        internal Texture MovingFigure(int id){var c=Hold(id,true);return c==null||c.shown<0?null:c.picture;}
    }

    // A GIF does not stay in its card. The card lies on the table, the figure jumps out of its picture, fills the
    // height of the screen beside its own name, and dives back in. That dive is the landing of the summon.
    internal sealed partial class DuelStage
    {
        // An ordinary summon, from the hand to the contact.
        const float Leap=1.95f;
        const float LeapUp=.18f,LeapRise=.34f,LeapFall=.42f;
        const float BigFall=.5f;
        bool leaps;
        // How much of the name and the figure is there. The phase button makes way for them.
        float nameBand;
        // The ribbon already carries the name and the points of this great scene.
        internal bool NameOnBand=>dramatic&&leaps;
        // For the checks: the figure on this frame, and whether it is out of its card.
        internal Rect FigureAt{get;private set;}
        internal bool Leaping{get;private set;}
        float LeapStart=>dramatic?BigOpen:LeapUp;

        void WarmLeap()
        {
            if(clipOpen||Elapsed<LeapStart)return;
            clipOpen=true;prints.Rewind(Shot.id,true);
            if(!dramatic)sound?.Cue("leap");
        }
        static Rect ArtOf(Rect card)=>R(card.x+card.width*Prints.Window.x,card.y+card.height*Prints.Window.y,
            card.width*Prints.Window.width,card.height*Prints.Window.height);
        static Rect Mix(Rect a,Rect b,float f)
        {
            // Sizes change by equal steps to the eye, not by equal pixels.
            float side=a.width*Mathf.Pow(b.width/a.width,f);
            return Central(Vector2.LerpUnclamped(a.center,b.center,f),side,side);
        }
        // The square of the cut picture, so that the figure stands on its side of the screen. A side cut by the
        // clip lies on the edge of the screen, where nobody sees the cut.
        Rect Tall(Prints.Figure f,out bool right)
        {
            right=f.right&&!f.left||f.left==f.right&&Shot.side==1;
            float side=Mathf.Min((f.foot?800:730)/(f.y1-f.y0),(f.left&&f.right?1000:860)/(f.x1-f.x0));
            float foot=f.foot?908:842,middle=(f.x0+f.x1)*.5f;
            float x=f.left&&!right?-8-f.x0*side:f.right&&right?1608-f.x1*side:(right?1130:470)-middle*side;
            return new Rect(x,foot-f.y1*side,side,side);
        }
        void DrawLeapIn(float t)
        {
            var goal=OnTable(destination,destination.guard,false);
            Pose? from=settling?goal:starts.Count>0?starts[0]:null;
            // It is still on its way to the slot when the figure starts to leave it.
            float down=Ease(0,LeapUp+.1f,t);
            var pose=from.HasValue&&!from.Value.back?Between(from.Value,goal,down):goal;
            // A light card is down a little early and the real one comes up under the print.
            float fade=force>0?1:1-Mathf.InverseLerp(touchAt-.12f,touchAt,t);
            if(fade<1)destination.face.enabled=destination.shadow.enabled=true;
            float fall=touchAt-LeapFall;
            float dark=Ease(LeapUp,LeapUp+.2f,t)*(1-Ease(fall+.1f,touchAt-.06f,t));
            Box(R(0,0,1600,900),Alpha(Night,.62f*dark));
            var card=Central(pose.at,pose.size.x,pose.size.y);
            if(from.HasValue&&!from.Value.back||t>.05f)FlatPrint(Shot.id,card,pose.angle,fade,hue,.9f*dark,-1,fade);
            ClipOnScreen=true;ShownId=Shot.id;ClipRect=card;ClipArt=ArtOf(card);
            DrawLeap(t,LeapUp,fall,touchAt,ArtOf(card),ArtOf(card),pose.angle);
        }
        void DrawBigLeap(float t,float exit)
        {
            float fall=exit-BigFall;
            var card=FaceRect(origin-Vector2.up*15,597);
            Box(R(0,0,1600,900),Alpha(Night,.5f*Ease(BigOpen,BigOpen+.2f,t)*(1-Ease(fall,exit,t))));
            ClipOnScreen=true;ShownId=Shot.id;ClipRect=card;ClipArt=ArtOf(card);
            float whole=EaseOut((t-fall)/.3f);
            if(whole>0)FlatPrint(Shot.id,FaceRect(card.center,597*Mathf.Lerp(.55f,1,whole)),-1,whole,hue,.5f*whole);
            // It comes out of the point where the materials met, and goes into the finished card.
            DrawLeap(t,BigOpen,fall,exit,Central(origin,60,60),ArtOf(card),-1);
        }
        void DrawLeap(float t,float up,float fall,float end,Rect hole,Rect home,float tilt)
        {
            // The ribbon opens a moment before an ordinary figure moves. That is the warning that it will.
            float early=dramatic?0:.08f;
            if(t<up-early)return;
            var f=prints.Cutout(Shot.id);
            var look=new Style(db.cards[Shot.id]);
            var picture=prints.MovingFigure(Shot.id);
            var tall=Tall(f,out bool right);
            float way=right?-1:1;
            float back=Mathf.InverseLerp(fall,end,t);
            // The window it left stays empty and lit.
            float empty=Mathf.Clamp01((t-up)/.08f)*(1-Ease(.8f,1,back));
            var matrix=GUI.matrix;
            if(hole==home&&empty>0){
                G.Rotate(tilt,ClipRect.center);
                Box(home,Alpha(Color.Lerp(Night,look.main,.5f),empty));
                Border(home,Color.clear,Alpha(Ivory,empty),2,2);
                GUI.matrix=matrix;
            }
            nameBand=EaseOut((t-up+early)/.3f)*(1-Ease(.55f,.9f,back));
            LeapBand(look,t-up+early,1-Ease(0,.42f,back),right,right?tall.x+tall.width*f.x0:tall.x+tall.width*f.x1);
            if(!dramatic)Throw(look,hole.center,hole.width*.5f,190,(t-up)/.5f,12,54);
            if(!picture||t<up)return;
            float flight=Mathf.Clamp01(LeapPath.Arc(t,up,LeapRise)+LeapPath.Arc(t,fall+.12f,end-fall-.12f));
            var (at,angle)=Stand(t);
            FigureAt=Rect.MinMaxRect(at.x+at.width*f.x0,at.y+at.height*f.y0,at.x+at.width*f.x1,at.y+at.height*f.y1);
            Leaping=t-up>=LeapRise&&back<=0;
            // Where it really was a moment ago, in the colours of its family.
            for(int n=3;n>0&&flight>.02f;n--){
                var (then,tip)=Stand(Mathf.Max(up,t-.026f*n));
                G.Rotate(tip,then.center);
                Picture(then,picture,Alpha(n==1?Ivory:n==2?look.accent:look.main,(.46f-.1f*n)*flight));
                GUI.matrix=matrix;
            }
            G.Rotate(angle,at.center);
            float size=at.width/tall.width;
            Picture(new Rect(at.x+18*size*way,at.y+20*size,at.width,at.height),picture,C(0x01051d,.55f));
            Picture(at,picture,Color.white);
            GUI.matrix=matrix;

            (Rect,float) Stand(float m)
            {
                float k=LeapPath.Out(m,up),h=LeapPath.Home(m,fall,end),inside=Mathf.Clamp01(h);
                var r=Mix(Mix(Padded(hole),tall,k),Padded(home),h);
                float rise=LeapPath.Arc(m,up,LeapRise),dive=LeapPath.Arc(m,fall+.12f,end-fall-.12f);
                // A slow push in while it plays, and a stretch along its way while it flies.
                float grown=1+.035f*Ease(up+LeapRise,fall,m)*(1-inside),pull=.05f*rise+.09f*dive;
                var foot=new Vector2(r.x+r.width*(f.x0+f.x1)*.5f,r.y+r.height*f.y1);
                float w=grown*(1-.6f*pull),v=grown*(1+pull);
                r=new Rect(foot.x+(r.x-foot.x)*w,foot.y+(r.y-foot.y)*v-70*(rise+dive),r.width*w,r.height*v);
                return (r,way*(-13*rise+22*dive)+tilt*Mathf.Max(inside,1-Mathf.Clamp01(k)));
            }
        }
        static Rect Padded(Rect art){float pad=art.width*Prints.CutoutPad;return new Rect(art.x-pad,art.y-pad,art.width+2*pad,art.height+2*pad);}
        // The ribbon of its family across the whole screen, with the name as large as it goes.
        float bandTilt;
        bool OnLeapBand(Vector2 p)
        {
            float a=bandTilt*Mathf.Deg2Rad;
            return Mathf.Abs(Mathf.Cos(a)*(p.y-450)-Mathf.Sin(a)*(p.x-800))<170;
        }
        void LeapBand(in Style look,float t,float shown,bool right,float side)
        {
            float open=EaseOut((t-.05f)/.3f)*shown;
            // The name has the room beside the figure, and goes behind a very wide one.
            float way=right?-1:1,wide=Mathf.Clamp((right?side:1600-side)-50,600,860),middle=right?30+wide*.5f:1570-wide*.5f;
            var matrix=GUI.matrix;
            bandTilt=-6*way;
            G.Rotate(bandTilt,new Vector2(800,450));
            Strip(look,t,shown,way,450,340,dramatic?hue:Ivory);
            if(open>.01f){
                var words=R(middle-wide*.5f+(1-open)*260*way,310,wide,250);
                string name=db.Name(Shot.id);
                Text(R(words.x+7,words.y+8,words.width,words.height),name,132,Alpha(Night,open),Face.Smash,TextAnchor.MiddleCenter,true,56);
                Text(words,name,132,Alpha(Color.white,open),Face.Smash,TextAnchor.MiddleCenter,true,56);
                Box(Central(new Vector2(words.center.x,588),230,46),Alpha(Night,.72f*open),6);
                Mid(R(words.x,566,words.width,44),"GẮT "+LiveAttack,34,Alpha(Sun,open),Face.Number,20);
            }
            GUI.matrix=matrix;
        }
    }
}
