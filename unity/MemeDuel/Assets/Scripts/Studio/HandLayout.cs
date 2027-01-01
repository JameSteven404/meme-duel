using UnityEngine;

namespace MemeDuel
{
    // Use the same anchors for the deal, hand, hit tests, flight and replay.
    // The hand is the nearest thing to the player, so its cards are the largest. They
    // start under the back row and run off the canvas. A raised card grows, so that its picture and
    // numbers read without the large view, and shows all of itself.
    internal static class HandLayout
    {
        // The fan is the original's: the pitch only shrinks where the row would
        // reach the tools on its right (x 1404, even with the last card raised), each card leans a little more, and all tops lie on one large circle.
        const float Curve=1960;
        public static float Spacing(int side,int count)=>side==0?
            Mathf.Min(108,1030f/Mathf.Max(1,count-1)):Mathf.Min(89.6f,1100f/Mathf.Max(1,count-1));
        public static float Width(int side)=>side==0?133:109.5f;
        public static float Height(int side)=>Width(side)*Prints.FaceH/Prints.FaceW;
        public static float Top(bool replay)=>758;
        public const float RaisedWidth=172,RaisedTop=896-RaisedWidth*Prints.FaceH/Prints.FaceW;
        public static Vector2 Center(int side,int count,int index,bool replay)
        {
            float f=index-(count-1)*.5f,x=Spacing(side,count)*f,drop=x*x/(2*Curve)+Mathf.Clamp(count-5,0,2)*4.5f;
            return new Vector2(800+x,side==0?Top(replay)+Height(0)*.5f+drop:80-Height(1)*.5f-drop);
        }
        public static float Angle(int side,int count,int index)
        {
            float f=index-(count-1)*.5f;
            // A squeezed fan turns as much as it moves, so it stays one circle.
            return side==0?f*2.7f*Spacing(0,count)/108:180-f*2.5f;
        }
        public static Rect Bounds(int side,int count,int index,bool replay,bool raised=false,bool reduced=false)
        {
            var v=Center(side,count,index,replay);
            float w=raised&&side==0?RaisedWidth:Width(side);
            float h=w*Prints.FaceH/Prints.FaceW;
            // A raised card shows whole wherever it lies in the fan.
            float y=raised&&side==0?RaisedTop:v.y-Height(side)*.5f;
            return new Rect(v.x-w*.5f,y,w,h);
        }
    }
}
