using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        AlbumBank bank;
        AlbumBank CardAlbum=>bank??(bank=new AlbumBank(ReadAlbumRules(),new System.Random()));

        AlbumRules ReadAlbumRules()
        {
            var resource=Resources.Load<TextAsset>("AlbumPolicy");
            if(!resource)throw new InvalidOperationException("Thiếu bảng gói bài.");
            AlbumPolicy policy;
            try{policy=JsonUtility.FromJson<AlbumPolicy>(resource.text);}
            finally{Resources.UnloadAsset(resource);}
            string Resolve(string code)
            {
                int id=db.Id(code);
                if(id<0)return null;
                var card=db.cards[id].original;
                return !card.held&&card.code==code&&db.Evidence(id).Verified?card.id:null;
            }
            var rules=new AlbumRules(policy,Resolve);
            foreach(var prize in policy.prizes){
                int index=db.PlayIndex(prize.deck);
                AlbumRules.Require(prize.episode<season.episodes.Length&&db.IsCurated(index),"Bộ thưởng chưa được duyệt.");
                var deck=db.PlayDeck(index);
                AlbumRules.Require(deck.main.Concat(deck.extra).All(id=>rules.Grade(id)>=0),"Thiếu lá trong bộ thưởng.");
            }
            return rules;
        }

        // Called only after a successful local save or a slot validated by
        // CompatibleSlot + Engine.Review. A replay file is not a reward source.
        static string LocalWinKey(string file,MatchFile game,Board state)
        {
            if(state==null||!state.Over||state.winner!=0||game?.tape==null||game.tape.Length!=state.rev||
               !string.IsNullOrEmpty(game.practice)||(file!="chapter"&&file!="table"))return null;
            return (game.episode>=0)==(file=="chapter")?WinKey(game):null;
        }
        // What the ledger added last, and for which match. The result of any other match stays silent.
        MatchFile paidGame;
        int paidCoins;
        string paidDeck;
        // Labels and deck names are translated one by one. Draw the result verbatim.
        string PaidLine()
        {
            string line=DuelLanguage.Display("Đã nhận   /")+"   +"+paidCoins+" "+DuelLanguage.Display(CardAlbum.Rules.Policy.currency);
            return paidDeck==null?line:line+"   /   "+DuelLanguage.Display("Bộ bài")+": "+DuelLanguage.DeckName(paidDeck);
        }
        // Read back from the disk, so no result page tells what it pays. The lobby does.
        bool CreditLocalWin(string file,MatchFile game,Board state)=>CreditLocalWin(file,game,state,out _,late:true);
        bool CreditLocalWin(string file,MatchFile game,Board state,out bool secured,bool late=false)
        {
            secured=true;
            string key=LocalWinKey(file,game,state);
            // The window that owns the profile pays the reward.
            if(key==null||Journal.ViewOnly)return true;
            try{
                // Both destinations must be durable before a chapter proof
                // may be removed, including a menu read after a failed retry.
                if(file=="chapter"&&!RestoreChapter(game))
                    throw new InvalidOperationException("Chưa lưu được tiến độ chương.");
                var book=CardAlbum;
                var prize=Array.Find(book.Rules.Policy.prizes,p=>p.episode==game.episode);
                IEnumerable<string> gift=null;
                string given=null;
                if(prize!=null){
                    var deck=db.PlayDeck(db.PlayIndex(prize.deck));
                    gift=deck.main.Concat(deck.extra);
                    given=deck.name;
                }
                // A different window may have restored a backup that predates
                // this win. Only the receipts read under the lock are current.
                if(book.Win(key,gift,out int coins,late)){paidGame=game;paidCoins=coins;paidDeck=given;}
                ClearPendingWin(key,game);
                return true;
            }catch(Exception e){
                // Never turn an album error into a broken primary match save.
                Debug.LogWarning("Sổ sưu tầm · "+e.Message);
                // Only release the staged copy for "last" if its proof is safe.
                secured=KeepPendingWin(key,game);
                Tell(PendingWinMessage,6);
                return false;
            }
        }
    }
}
