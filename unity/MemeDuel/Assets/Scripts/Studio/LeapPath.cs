using System;

namespace MemeDuel
{
    // Where a figure is on its way out of the card and back. One curve for each way, so that it never stops
    // or starts within a single frame. scripts/arena/check-collection.ps1 runs it without Unity.
    internal static class LeapPath
    {
        const float Tau=2*(float)Math.PI;
        // From the window (0) to full size (1), a little past it and back, like a spring let go from rest.
        public static float Out(float t,float up)
        {
            const float slow=12,swing=9;
            float s=t-up;
            return s<=0?0:1-(float)(Math.Exp(-slow*s)*(Math.Cos(swing*s)+slow/swing*Math.Sin(swing*s)));
        }
        // From where it stands (0) to the card (1): it draws back first, then falls faster and faster.
        public static float Home(float t,float fall,float end)
        {
            float b=Math.Max(0,Math.Min(1,(t-fall)/(end-fall)));
            return b*b*(1.95f*b-.95f);
        }
        // Up and down once, at rest at both ends.
        public static float Arc(float t,float from,float length)
        {
            float u=Math.Max(0,Math.Min(1,(t-from)/length));
            return .5f-.5f*(float)Math.Cos(Tau*u);
        }
    }
}
