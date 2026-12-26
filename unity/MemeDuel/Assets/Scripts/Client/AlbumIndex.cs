using System;
using UnityEngine;

namespace MemeDuel
{
    // Vietnamese rules and their display aliases are the same for every player.
    // Ship only these folded lines. Locales, pins and deck state stay in the client.
    public sealed class AlbumIndex : ScriptableObject
    {
        internal const string Key = "AlbumRuleIndex";
        [SerializeField] string[] codes = Array.Empty<string>();
        [SerializeField] string[] lines = Array.Empty<string>();

        internal static ResourceRequest Request() => Resources.LoadAsync<AlbumIndex>(Key);

        internal static string[] Load(Library db, ResourceRequest request = null)
        {
            var asset = request == null ? Resources.Load<AlbumIndex>(Key) : request.asset as AlbumIndex;
            if (!asset) return null;
            try
            {
                int n = db.cards.Length;
                if (asset.codes?.Length != n || asset.lines?.Length != n) return null;
                for (int i = 0; i < n; ++i)
                {
                    var print = db.cards[i].original;
                    if (asset.codes[i] != print.code || string.IsNullOrEmpty(asset.lines[i]) != print.held)
                        return null;
                }
                return asset.lines;
            }
            finally { Resources.UnloadAsset(asset); }
        }

#if UNITY_EDITOR
        internal static AlbumIndex Generate()
        {
            var db = Engine.Load();
            var room = new CollectionRoom(db, null);
            string[] codes = Array.ConvertAll(db.cards, card => card.original.code);
            string[] lines = room.FoldCatalogue();
            var asset = CreateInstance<AlbumIndex>();
            asset.codes = codes;
            asset.lines = lines;
            Debug.Log("Meme Duel • baked album rules " + db.Playable);
            return asset;
        }
#endif
    }

    internal sealed partial class CollectionRoom
    {
        ResourceRequest ruleRequest;
        string[] packed;
        bool checkedPack;

        internal string[] FoldCatalogue()
        {
            var lines = new string[index.Length];
            for (int i = 0; i < lines.Length; ++i)
                if (!db.cards[i].original.held) lines[i] = FoldCard(i);
            return lines;
        }
    }
}
