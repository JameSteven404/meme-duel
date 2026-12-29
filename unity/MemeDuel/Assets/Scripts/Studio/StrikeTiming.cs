namespace MemeDuel
{
    // Seconds on the board clock. The outcome has already been adjudicated.
    // Only a full attack uses this clock. A default value keeps the compact path.
    internal readonly struct StrikeTiming
    {
        internal readonly float WindUp,Tail;
        internal readonly bool Last,SplitCard;
        internal bool Full=>WindUp>0;
        internal float Duration=>WindUp+Tail;
        internal const float HornAt=.30f;
        internal const float Split=1.10f,CollapseAt=1.06f,StillAt=2.48f;
        internal const float VerdictAt=StillAt+1.50f;
        internal float CountAt=>Last?1.10f:1.20f;
        // The last points are gone just before the table falls, at Tail+CollapseAt.
        internal float CountEnd=>Last?2.95f:1.76f;

        internal StrikeTiming(bool direct,bool last,bool broken,bool points)
        {
            Last=last;SplitCard=broken;
            WindUp=direct?(last?.84f:.7084f):(last?.78f:.72f);
            Tail=last?1.98f:broken||points?1.84f:.96f;
        }

        // Keep the travelling print, its trail and sight at the same place
        // on contact. Let the print return before the counter finishes.
        internal float DirectPose(float elapsed,float contact)
        {
            if(elapsed<WindUp)return contact*elapsed/WindUp;
            float f=(elapsed-WindUp)/(Last?1.87f:.84f);
            return f>=1?1:contact+(1-contact)*f;
        }

        // A card which never left its slot breaks there. Advance the cuts,
        // stand and floor with one clock, then hold the empty half still.
        internal static float RuinTime(float t,float first,float end)
        {
            if(t<=CollapseAt)return t*first/CollapseAt;
            if(t>=StillAt)return end;
            return first+(end-first)*((t-CollapseAt)/(StillAt-CollapseAt));
        }
    }
}
