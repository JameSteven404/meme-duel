using System;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class CollectionRoom
    {
        // The player may have used a custom deck without saving it to the
        // shelf. Do not exchange that single slot for a different build until
        // there is a readable copy in the collection.
        internal bool KeepPrevious(Deck previous,Deck next,out bool stored)
        {
            stored=false;
            if(previous==null||Same(previous.main,next.main)&&Same(previous.extra,next.extra))return true;
            try{
                using(Journal.Lock(FileKey)){
                    // Re-read under the lock so an older open editor cannot
                    // discard another window's saved decks or pinned cards.
                    LoadAlbum();
                    if(readOnly)return false;
                    if(slots.Exists(d=>Same(previous.main,d.main)&&Same(previous.extra,d.extra)))return true;
                    // An older list of the very deck the player has saved over.
                    if(previous.id==next.id&&Shelved(next))return true;
                    var backup=previous.Copy();
                    backup.id=NewId();
                    backup.name=FreshName(backup.name);
                    slots.Add(backup);
                    if(!Store()){slots.Remove(backup);return false;}
                    stored=true;
                    return true;
                }
            }catch(Exception e){
                Debug.LogWarning("Meme Duel • collection: "+e.Message);
                Note("Không ghi được tủ bài. Thay đổi vẫn còn trên bàn sửa.",true);
                return false;
            }
        }

        internal bool Shelved(Deck deck)=>slots.Exists(d=>d.id==deck.id&&Same(deck.main,d.main)&&Same(deck.extra,d.extra));
        internal int ArchivedCopies(Deck deck)=>slots.FindAll(d=>d.id!=deck.id&&Same(deck.main,d.main)&&Same(deck.extra,d.extra)).Count;
    }
}
