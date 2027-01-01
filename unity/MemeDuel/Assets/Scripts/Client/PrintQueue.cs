using System;
using System.Collections.Generic;
using UnityEngine;

namespace MemeDuel
{
    // Only the lists selected before starting an offline match. The order
    // below never comes from the shuffle, either hand or a network packet.
    internal sealed partial class Prints
    {
        enum PreviewUse { Gallery, Match, Discard }
        PreviewUse previewUse;
        readonly Queue<int> later=new Queue<int>();
        readonly HashSet<int> unusedFaces=new HashSet<int>(),chosen=new HashSet<int>();
        int room;
        string listed;
        internal int PreparedFaces{get;private set;}
        internal bool ReadingFaces=>later.Count!=0||previewUse==PreviewUse.Match;

        internal void PrepareFaces(Deck mine,Deck other)
        {
            // The coin toss reads ahead for the match that follows it. Asking again keeps that work.
            string wanted=string.Join(",",mine.main)+"|"+string.Join(",",other.main);
            if(wanted==listed)return;
            StopReadingFaces();
            listed=wanted;
            PreparedFaces=0;
            // Same cache as normal draws. Reserve slots for the inspector and
            // other cards. Don't grow the cache proactively on small devices.
            int memory=SystemInfo.graphicsMemorySize;
            if(memory<2048)return;
            room=memory>=4096?76:36;
            chosen.Clear();
            void Add(string[] cards,int i)
            {
                if(cards==null||i>=cards.Length)return;
                int id=library.Id(cards[i]);
                if(id>=0&&chosen.Add(id)&&!cache.ContainsKey(id)&&!Customized(id))later.Enqueue(id);
            }
            void Pair(string[] a,string[] b)
            {
                int n=Math.Max(a?.Length??0,b?.Length??0);
                for(int i=0;i<n;i++){Add(b,i);Add(a,i);}
            }
            Pair(mine.main,other.main);
            Pair(mine.extra,other.extra);
        }

        internal bool Loaded(int id)=>cache.ContainsKey(id);
        // Use the album's one decode worker and one upload buffer. Never wait.
        // A face needed sooner takes the normal path and always wins the race.
        internal void ReadNextFace()
        {
            if(Preparing)return;
            // The faces of earlier matches make way. Left in place they kept the next decks from being read at all.
            while(later.Count>0&&cache.Count>=room)if(!DropOldFace())later.Clear();
            while(later.Count>0)if(PrepareFace(later.Dequeue(),true))break;
        }
        bool DropOldFace()
        {
            int old=-1,seen=Time.frameCount-2;
            foreach(var entry in touched)
                if(entry.Key>=0&&entry.Value<seen&&!chosen.Contains(entry.Key)&&cache.ContainsKey(entry.Key)){old=entry.Key;seen=entry.Value;}
            if(old<0)return false;
            Evict(old);
            return true;
        }
        internal void StopReadingFaces()
        {
            later.Clear();
            room=0;listed=null;
            if(previewUse==PreviewUse.Match)previewUse=PreviewUse.Discard;
            // Keep only textures the player actually saw. An evicted face may
            // already be absent. The read path removes hits from unusedFaces.
            foreach(int id in unusedFaces){
                if(!cache.TryGetValue(id,out var tex))continue;
                UnityEngine.Object.Destroy(tex);
                cache.Remove(id);
                touched.Remove(id);
            }
            unusedFaces.Clear();
        }
        static void SetupFace(Texture2D tex,string code)
        {
            tex.name=code;
            tex.wrapMode=TextureWrapMode.Clamp;
            tex.filterMode=FilterMode.Trilinear;
            tex.anisoLevel=4;
        }
    }
}
