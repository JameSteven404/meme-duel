using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    /// <summary>A screen-independent animated mascot. Its root transform belongs to the arena.</summary>
    // Editor thumbnails instantiate the rig transiently. Receive OnDestroy there too.
    [ExecuteAlways, DisallowMultipleComponent]
    public sealed partial class DuelFamiliar : MonoBehaviour
    {
        // Stable on disk and over LAN. The original four are the story cast.
        public const int Originals=4, Count=8;
        public static readonly string[] Names={"Mướp","Bit","Yuzu","Quạc","Turbo","Lân","Mực","Luna"};
        public static bool Valid(int model)=>(uint)model<Count;
        public static int Safe(int model)=>Valid(model)?model:0;
        public int Model=>modelIndex;
        int modelIndex = -1;
        bool reducedMotion;
        float lookElevation = 22f;

        // A local comparison only. The eight story and wardrobe IDs still travel unchanged.
        public static int CatOption { get; private set; }
        static readonly List<DuelFamiliar> visible = new List<DuelFamiliar>();
        int rigOption = -1;

        public static void SetCatOption(int option)
        {
            int next = (uint)option < CatForms ? option : 0;
            if (CatOption == next) return;
            CatOption = next;
            foreach (var actor in visible)
                if (actor && actor.modelIndex >= 0) actor.Setup(actor.modelIndex);
        }

        void OnEnable()
        {
            visible.Add(this);
            if (modelIndex >= 0 && rigOption != CatOption) Setup(modelIndex);
        }

        void OnDisable() => visible.Remove(this);

        public void Setup(int model) => SetupCat(Safe(model),CatOption);

        void SetupCat(int index,int option)
        {
            bool same = modelIndex == index;
            if (same && rigOption == option) return;
            var pose = (reaction, clock, elapsed, defending, defendedLoss);
            ReleaseRig();
            rigOption = option;
            modelIndex = index;
            BuildRig(index);
            if (same && modelIndex >= 0)
            {
                (reaction, clock, elapsed, defending, defendedLoss) = pose;
                Pose();
            }
        }

        public void React(string cue)
        {
            if (modelIndex >= 0 && !string.IsNullOrEmpty(cue)) BeginCue(cue);
        }

        public void SetReducedMotion(bool enabled)
        {
            if (reducedMotion == enabled) return;
            reducedMotion = enabled;
            if (modelIndex >= 0) Pose();
        }

        /// <summary>Supply camera elevation above the table in degrees (e.g. 60).</summary>
        public void SetLookElevation(float degrees)
        {
            float elevation = Mathf.Clamp(degrees, 0f, 80f);
            if (Mathf.Approximately(lookElevation, elevation)) return;
            lookElevation = elevation;
            if (modelIndex >= 0) Pose();
        }

        void OnDestroy() => ReleaseRig();

        partial void ReleaseRig();
        partial void BuildRig(int model);
        partial void BeginCue(string cue);
    }
}
