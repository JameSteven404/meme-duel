using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    // One resource per character. Materials and animated joints stay local to the actor.
    [PreferBinarySerialization]
    public sealed class FamiliarMeshes : ScriptableObject
    {
        public const string Folder = "GeneratedFamiliars";
        public static string Key(int id) => Folder + "/Familiar-" + id;
        public int model;
        public Mesh[] parts;

        public static Mesh[] Load(int id)
        {
#if UNITY_EDITOR
            // Always draw the latest procedural art in Play Mode.
            return null;
#else
            if (!DuelFamiliar.Valid(id)) return null;
            var data = Resources.Load<FamiliarMeshes>(Key(id));
            if (!data || data.model != id || data.parts == null || data.parts.Length == 0) return null;
            // An older build may have baked the previous cast or just one cat.
            // Leave ownership with Resources and use the procedural fallback.
            if (!DuelFamiliar.HasCatSets(id,data.parts)) return null;
            foreach (var mesh in data.parts)
                if (mesh.isReadable) mesh.UploadMeshData(true);
            return data.parts;
#endif
        }
    }

    public sealed partial class DuelFamiliar
    {
        const int CatForms=3;
        static string CatSeat(int id,int option) => "Cat.v1-"+id+"-"+option;
        // Stable and distinct subasset names, including the joints the three
        // forms have in common. The first mesh already identifies its form.
        static string CatPart(int option,string joint) => (option==0?"A ":option==1?"B ":"C ")+joint;

        // A mesh set starts with its own seat and ends with the curl. The first
        // visit in an unbaked build can be any form, so do not infer its start
        // from a fixed joint count or the order in which options were selected.
        int FindSeat(string seat)
        {
            if (SharedParts == null) return 0;
            for (int i=0;i<SharedParts.Count;i++)
                if (SharedParts[i].name==seat) return i;
            return SharedParts.Count;
        }

        internal static bool HasCatSets(int id,IReadOnlyList<Mesh> parts)
        {
            // Check the complete order before attaching even the first mesh.
            // A partial or mixed cache must fall back as a unit, otherwise a
            // later option can fail midway through replacing a visible actor.
            int index=0;
            bool Take(string name)
            {
                if (index>=parts.Count) return false;
                var mesh=parts[index++];
                return mesh && mesh.vertexCount>2 && mesh.name==name;
            }
            for (int k=0;k<CatForms;k++)
            {
                bool Part(string name) => Take(CatPart(k,name));
                if (!Take(CatSeat(id,k)) || !Part("Bib") || !Part("Cheeks")) return false;
                for (int i=0;i<2;i++)
                    if (!Part("Velvet ear "+i) || !Part("Iris "+i) || !Part("Sleep "+i) ||
                        !Part("Shoulder "+i) || !Part("Wrist "+i) || !Part("Mittens "+i)) return false;
                if (!Part("Rest") || !Part("Purr") || !Part("Meow")) return false;
                if (k==1 && !Part("Scarf knot")) return false;
                if (!Part("Tail") || !Part("Curl")) return false;
            }
            return index==parts.Count;
        }

#if UNITY_EDITOR
        // Joint() consumes parts in construction order. Bake all choices per ID
        // without changing CatOption on any other, live editor preview.
        public static void WithRigMeshes(int id, System.Action<IReadOnlyList<Mesh>> copy)
        {
            if (Application.isPlaying || CollectingMeshes || !Valid(id))
                throw new System.InvalidOperationException("Cannot bake familiar " + id);
            var holders=new GameObject[CatForms];
            var parts=new List<Mesh>();
            try
            {
                CollectingMeshes = true;
                for (int k=0;k<holders.Length;k++)
                {
                    holders[k]=new GameObject("Bake "+Names[id]) { hideFlags=HideFlags.HideAndDontSave };
                    var rig=holders[k].AddComponent<DuelFamiliar>();
                    rig.SetupCat(id,k);
                    if (rig.Model!=id || rig.allocated.Count!=rig.partIndex)
                        throw new System.InvalidOperationException("Incomplete familiar "+Names[id]+"/"+k);
                    parts.AddRange(rig.allocated);
                }
                CollectingMeshes = false;
                if (!HasCatSets(id,parts))
                    throw new System.InvalidOperationException("Incomplete familiar geometry for " + Names[id]);
                copy(parts);
            }
            finally
            {
                CollectingMeshes = false;
                foreach (var holder in holders) if (holder) DestroyImmediate(holder);
            }
        }
#endif
    }
}
