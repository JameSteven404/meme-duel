using System;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // A room owns one pair of half-tables for its whole lifetime. A rematch
        // can exchange decks but v8 does not renegotiate the two outfits.
        LanDecor roomOutfit;
        int roomSleeve,roomGate;
        void PreviewRoomOutfit()
        {
            if(RoomLocked)return;
            roomOutfit=new LanDecor(profile.skin,profile.familiar,profile.stand,profile.ring);
            roomSleeve=profile.sleeve;roomGate=profile.gate;
            if(DuelStage.AllDecor||string.IsNullOrEmpty(profile.deckLooks))return;
            try{
                // Keep the offline deck and its seven saved choices untouched.
                var pieces=ReadLooks(profile.deckLooks).For(LookKey(db.PlayDeck(roomDeck)));
                if(pieces==null)return;
                var book=CardAlbum.Read();
                if(Journal.NeedsRecovery(AlbumBank.FileKey))return;
                var outfit=Sets.Wearable(pieces,book,profile.completed,DuelFamiliar.Count);
                roomOutfit=new LanDecor(outfit[(int)ThemePart.Field],outfit[(int)ThemePart.Pet],
                    outfit[(int)ThemePart.Stand],outfit[(int)ThemePart.Grave]);
                roomSleeve=outfit[(int)ThemePart.Sleeve];
                roomGate=1+outfit[(int)ThemePart.Banish];
            }catch(Exception e){Debug.LogWarning(e.Message);}
        }
        // Only these two pieces are local to the player. The four networked
        // pieces come from the accepted frame, never from this preview.
        void ApplyLocalPieces()
        {
            int sleeve=NetworkMatch?roomSleeve:profile.sleeve;
            int gate=NetworkMatch?roomGate:profile.gate;
            if(prints!=null)prints.sleeve=StoneArt.Shown(sleeve);
            if(stage!=null)stage.personalGate=gate>0?StoneArt.Shown(gate-1):-1;
        }
    }
}
