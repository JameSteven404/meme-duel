using System;
using System.IO;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Only a committed local victory can be deferred. Keep its actual game
        // until we have a durable receipt, even if the user replaces the slot.
        static string WinKey(MatchFile game)=>game.episode>=0?"chapter/"+game.episode:
            "duel/"+game.tape.seed.ToString("x16");
        static string PendingName(string key)=>"pending-"+key.Replace('/','-');

        // Saving a library entry can fill in the result text and closing
        // timestamp later. Compare the validated game, not that presentation.
        bool SameWinTape(MatchFile prior,MatchFile game,string key)=>
            prior?.tape!=null&&WinKey(prior)==key&&CompatibleSlot(game.episode>=0?"chapter":"table",prior)&&
            JsonUtility.ToJson(prior.tape)==JsonUtility.ToJson(game.tape);

        void KeepPendingWin(string key,MatchFile game)
        {
            try{
                string name=PendingName(key);
                using(Journal.Lock("pending")){
                    if(Journal.Has(name)){
                        MatchFile prior=null;
                        try{prior=Journal.Read<MatchFile>(name,refresh:true);}
                        catch(Exception e){Debug.LogWarning("Giữ riêng chứng từ cũ. "+e.Message);}
                        // A name alone does not prove a win. Keep mismatches
                        // and damaged bytes separately, including a lone .bak.
                        if(!Journal.NeedsRecovery(name)&&SameWinTape(prior,game,key))return;
                        Journal.Protect(name);
                    }
                    Journal.Store(name,game);
                }
            }catch(Exception e){
                // Disk full or read-only folder. Preserve the original slot.
                Debug.LogWarning("Chưa lưu được bản chờ nhận thưởng. "+e.Message);
            }
        }

        void ClearPendingWin(string key,MatchFile game)
        {
            try{
                string name=PendingName(key);
                var path=Journal.PathOf(name);
                if(!File.Exists(path))return;
                using(Journal.Lock("pending")){
                    // A damaged or unrelated file is not ours to remove.
                    var saved=Journal.Read<MatchFile>(name,refresh:true);
                    if(!Journal.NeedsRecovery(name)&&SameWinTape(saved,game,key))
                        File.Delete(path);
                }
            }catch(Exception e){Debug.LogWarning("Đã có biên nhận, còn bản chờ. "+e.Message);}
        }

        void RecoverPendingWins()
        {
            if(!Directory.Exists(Journal.Root))return;
            try{
                // Release the queue lock before applying an award. The ledger's
                // receipt, not removal of this copy, makes a retry idempotent.
                foreach(var path in Directory.GetFiles(Journal.Root,"pending-*.json")){
                    try{
                        string name=Path.GetFileNameWithoutExtension(path);
                        if(name.Contains("."))continue; // Includes the .old archives Journal preserves.
                        string slot=name.StartsWith("pending-chapter-",StringComparison.Ordinal)?"chapter":
                            name.StartsWith("pending-duel-",StringComparison.Ordinal)?"table":null;
                        if(slot==null)continue;
                        MatchFile saved;
                        using(Journal.Lock("pending"))saved=Journal.Read<MatchFile>(name,refresh:true);
                        if(saved?.tape==null||Journal.NeedsRecovery(name)||PendingName(WinKey(saved))!=name||
                            !CompatibleSlot(slot,saved))continue;
                        var state=Engine.Review(saved.tape,saved.tape.Length).state;
                        // A bank failure applies to the remaining items too. Try
                        // again at the next visit instead of blocking the menu.
                        if(!CreditLocalWin(slot,saved,state))break;
                    }catch(Exception e){Debug.LogWarning("Giữ bản chờ nhận thưởng. "+e.Message);}
                }
            }catch(Exception e){Debug.LogWarning("Chưa đọc được các ván chờ nhận thưởng. "+e.Message);}
        }
    }
}
