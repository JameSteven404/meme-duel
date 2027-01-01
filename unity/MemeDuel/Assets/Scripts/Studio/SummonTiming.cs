namespace MemeDuel
{
    // Public presentation only. Never read the deck, random state or card backs.
    // Timing is authored in 30 Hz film frames but advances on the stage clock.
    internal readonly struct SummonTiming
    {
        public readonly float Open,Read,Fall;
        public readonly int Voice;
        readonly float dwell;
        internal const float Rise=.34f,Offset=.027f;
        internal static float Fold(bool stack)=>stack?.76f:.68f;
        public float Contact=>Open+Read+Fall;
        public float Descent=>Open+Read;
        public float Accent=>Open+Read*.32f;
        SummonTiming(int voice,int lead,int read,int fall)
        {
            Voice=voice;dwell=0;Open=lead/30f;Read=read/30f;Fall=fall/30f;
        }
        SummonTiming(int voice)
        {
            Voice=voice;dwell=0;Open=1.25f;Read=1.798f;Fall=.542f;
        }
        SummonTiming(SummonTiming source,int count)
        {
            Voice=source.Voice;Read=source.Read;Fall=source.Fall;
            // Reserve 12 frames for one partner, 15 for two, then 3 per
            // additional partner up to 27. Keep the rise and fold at speed.
            dwell=(12+3*System.Math.Min(5,count-1))/30f;
            Open=source.Open+dwell;
        }
        public static SummonTiming For(int channel,bool special,bool clip,int materials=0)
        {
            // A pair spins in. A stack settles in steps. An already linked unit
            // snaps along its route. Let a ritual breathe a little at the crest.
            var run=channel switch{
                0=>new SummonTiming(1,38,45,14), // fusion
                1=>new SummonTiming(2,35,42,15), // synchro
                2=>new SummonTiming(3,40,39,17), // overlay
                3=>new SummonTiming(4,44,49,18), // ritual
                4=>new SummonTiming(5,32,41,12), // link
                5=>new SummonTiming(6,36,44,14), // paired scales
                _=>special?new SummonTiming(7,31,40,13):new SummonTiming(8,43,44,18)
            };
            // The moving print has its own source clock, slit and frame closure.
            if(clip)return new SummonTiming(run.Voice);
            return materials>0?new SummonTiming(run,materials):run;
        }

        // Keep existing material and caption cues tied to the phases. The
        // falling card itself always uses real seconds to the point of contact.
        public float ArtTime(float elapsed)
        {
            if(Open<=0)return elapsed;
            if(elapsed<Open){
                if(dwell==0)return elapsed*(1.25f/Open);
                // From .54 to .67 all eight lanes are legible: the last can
                // arrive at .529 and the earliest fold starts at .68.
                float scale=(Open-dwell)/1.25f;
                float start=.54f*scale,span=.13f*scale+dwell;
                if(elapsed<start)return elapsed/scale;
                if(elapsed<start+span)return .54f+.13f*((elapsed-start)/span);
                return (elapsed-dwell)/scale;
            }
            if(elapsed<Descent)return 1.25f+(elapsed-Open)*(1.798f/Read);
            return 3.048f+(elapsed-Descent)*(.542f/Fall);
        }
    }
}
