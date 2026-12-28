namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Other GIF cards in the hand and on the table are still live
        // previews, even under the pause panel. Only the star of this shot
        // shares the clock of its movement and sound.
        bool PausedAction=>(page==Place.Arena||page==Place.Toss)&&overlay!=Overlay.None||
            page==Place.Arena&&isReview&&replayFrozen;
        void TickPrints(float dt)
        {
            bool table=page==Place.Arena;
            bool frozen=PausedAction;
            float speed=table&&isReview?Pace:1;
            int actor=table&&stage.Busy&&stage.ClipOnScreen?stage.Shot.id:-1;
            // Twice as fast, eight of the thirteen figures that leap out of their card flash more than three times
            // a second (WCAG 2.3.1), so a GIF never runs faster than it was drawn.
            prints.SceneTime(actor,frozen,UnityEngine.Mathf.Min(speed,1),dt);
            prints.LightTick(uiTime,dt,profile.reduced,!profile.reduced&&!profile.stillCards);
            // Prepare the buses before the first cue at the new speed. The
            // ordinary post-tick update can then align with the latest picture.
            if(audioBus.Paused!=frozen||audioBus.ReplaySpeed!=speed)
                audioBus.SetPlayback(frozen,speed,stage.OutroTime);
        }
    }

    internal sealed partial class Prints
    {
        int sceneId=-1;
        float sceneOffset;
        bool holdScene;

        internal void SceneTime(int id,bool frozen,float rate,float dt)
        {
            sceneId=id;holdScene=frozen;
            sceneOffset=frozen?dt:dt*(1-rate);
        }
        bool HoldSceneFrame(Clip clip)
        {
            if(clip.id!=sceneId||clip.shown<0)return false;
            // Shift the origin instead of the cache or its eviction clock.
            // An outstanding read may finish; its upload waits for resume.
            clip.from+=sceneOffset;
            return holdScene;
        }
    }
}
