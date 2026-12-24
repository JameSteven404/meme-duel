using UnityEngine;

namespace MemeDuel
{
    // Use the same anchors for the deal, hand, hit tests, flight and replay.
    // The hand is the nearest thing to the player, so its cards are the largest. They
    // start under the back row and run off the canvas. A raised card shows all of itself.
    internal static class HandLayout
    {
        // A lesson shows whole cards at the size it draws them, because their text is what it teaches.
        internal static bool Lesson;
        // Outside lessons the fan is the original's: the pitch never shrinks before the row leaves
        // the screen, each card leans a little more, and all tops lie on one large circle.
        const float Curve=1960;
        public static float Spacing(int side,int count)=>side==0?
            Lesson?Mathf.Min(106,656f/Mathf.Max(1,count-1)):Mathf.Min(108,1300f/Mathf.Max(1,count-1)):Mathf.Min(89.6f,1100f/Mathf.Max(1,count-1));
        public static float Width(int side)=>side==0?Lesson?87:133:109.5f;
        public static float Height(int side)=>Width(side)*Prints.FaceH/Prints.FaceW;
        public static float Top(bool replay)=>758;
        public static float Lift(bool reduced)=>!Lesson?96:reduced?3:76;
        public static Vector2 Center(int side,int count,int index,bool replay)
        {
            float f=index-(count-1)*.5f,x=Spacing(side,count)*f,drop=x*x/(2*Curve)+(Lesson?0:Mathf.Clamp(count-5,0,2)*4.5f);
            return new Vector2(800+x,side==0?Top(replay)+Height(0)*.5f+drop:80-Height(1)*.5f-drop);
        }
        public static float Angle(int side,int count,int index)
        {
            float f=index-(count-1)*.5f;
            return side==0?f*(Lesson?1.25f:2.7f):180-f*2.5f;
        }
        public static Rect Bounds(int side,int count,int index,bool replay,bool raised=false,bool reduced=false)
        {
            var v=Center(side,count,index,replay);
            float w=raised&&side==0&&!reduced?Lesson?102:132:Width(side);
            float h=w*Prints.FaceH/Prints.FaceW;
            // A raised card shows whole wherever it lies in the fan.
            float y=raised&&side==0&&!Lesson?Top(replay)-Lift(reduced):v.y-Height(side)*.5f-(raised?Lift(reduced):0);
            return new Rect(v.x-w*.5f,y,w,h);
        }
    }
}
