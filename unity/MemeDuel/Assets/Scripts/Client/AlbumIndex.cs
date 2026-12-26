using System;
using UnityEngine;
#if UNITY_EDITOR
using System.IO;
using UnityEditor;
#endif

namespace MemeDuel
{
    // Vietnamese rules and their display aliases are the same for every player.
    // Ship only these folded lines. Locales, pins and deck state stay in the client.
    public sealed class AlbumIndex : ScriptableObject
    {
        const string Key = "AlbumRuleIndex";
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
                if (asset.codes.Length != n || asset.lines.Length != n) return null;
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
        const string FileName = "Assets/Resources/" + Key + ".asset";
        sealed class Temporary : IDisposable
        {
            public string guid;
            public void Dispose()
            {
                if (!string.IsNullOrEmpty(guid) && AssetDatabase.AssetPathToGUID(FileName) == guid)
                    AssetDatabase.DeleteAsset(FileName);
            }
        }

        public static IDisposable ForBuild()
        {
            if (File.Exists(FileName) || Directory.Exists(FileName) || File.Exists(FileName + ".meta"))
                throw new IOException("Reserved index path already in use: " + FileName);
            var db = Engine.Load();
            var room = new CollectionRoom(db, null);
            var asset = CreateInstance<AlbumIndex>();
            var temp = new Temporary();
            try
            {
                asset.codes = Array.ConvertAll(db.cards, card => card.original.code);
                asset.lines = room.FoldCatalogue();
                AssetDatabase.CreateAsset(asset, FileName);
                temp.guid = AssetDatabase.AssetPathToGUID(FileName);
                if (string.IsNullOrEmpty(temp.guid) || AssetDatabase.GetAssetPath(asset) != FileName)
                    throw new IOException("Could not create " + FileName);
                Debug.Log("Meme Duel • baked album rules " + db.Playable);
                return temp;
            }
            catch
            {
                temp.Dispose();
                if (asset && !AssetDatabase.Contains(asset)) DestroyImmediate(asset);
                throw;
            }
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
