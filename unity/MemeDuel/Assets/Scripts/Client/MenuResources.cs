#if UNITY_EDITOR
using System;
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEngine;
using Object = UnityEngine.Object;

namespace MemeDuel
{
    // These inputs exist only while the player is being built. Never replace
    // a file from the project or remove a resource created by another job.
    public sealed class MenuResources : IDisposable
    {
        readonly List<(string path, string guid)> created = new List<(string, string)>();

        public static MenuResources ForBuild()
        {
            var batch = new MenuResources();
            try
            {
                batch.Add(AlbumIndex.Key, AlbumIndex.Generate);
                batch.Add(StoneArt.WallKey, StoneArt.MakeWall);
                return batch;
            }
            catch
            {
                batch.Dispose();
                throw;
            }
        }

        void Add(string key, Func<Object> generate)
        {
            string path = "Assets/Resources/" + key + ".asset";
            if (File.Exists(path) || Directory.Exists(path) || File.Exists(path + ".meta"))
                throw new IOException("Reserved menu resource path already in use: " + path);
            var asset = generate();
            try
            {
                AssetDatabase.CreateAsset(asset, path);
                string guid = AssetDatabase.AssetPathToGUID(path);
                if (string.IsNullOrEmpty(guid) || AssetDatabase.GetAssetPath(asset) != path)
                    throw new IOException("Could not create " + path);
                created.Add((path, guid));
            }
            finally
            {
                if (asset && !AssetDatabase.Contains(asset)) Object.DestroyImmediate(asset);
            }
        }

        public void Dispose()
        {
            foreach (var (path, guid) in created)
                if (AssetDatabase.AssetPathToGUID(path) == guid) AssetDatabase.DeleteAsset(path);
            created.Clear();
        }
    }
}
#endif
