namespace MemeDuel
{
    // Public presentation only. Never read the deck, random state or card backs.
    // Timing is authored in 30 Hz film frames but advances on the stage clock.
    internal readonly struct SummonTiming
    {
        public readonly float Open,Read,Fall;
        public readonly int Voice;
        public float Contact=>Open+Read+Fall;
        public float Descent=>Open+Read;
        public float Accent=>Open+Read*.32f;
        SummonTiming(int voice,int lead,int read,int fall)
        {
            Voice=voice;Open=lead/30f;Read=read/30f;Fall=fall/30f;
        }
        SummonTiming(int voice)
        {
            Voice=voice;Open=1.25f;Read=1.798f;Fall=.542f;
        }
        SummonTiming(SummonTiming source,int count)
        {
            Voice=source.Voice;Read=source.Read;Fall=source.Fall;
            Open=source.Open+System.Math.Min(4,count-2)*.1f;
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
            // Allow three extra frames per added partner to read a busy row.
            return materials>2?new SummonTiming(run,materials):run;
        }

        // Keep existing material and caption cues tied to the phases. The
        // falling card itself always uses real seconds to the point of contact.
        public float ArtTime(float elapsed)
        {
            if(Open<=0)return elapsed;
            if(elapsed<Open)return elapsed*(1.25f/Open);
            if(elapsed<Descent)return 1.25f+(elapsed-Open)*(1.798f/Read);
            return 3.048f+(elapsed-Descent)*(.542f/Fall);
        }
    }
}
