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
        bool CreditLocalWin(string file,MatchFile game,Board state)
        {
            if(state==null||!state.Over||state.winner!=0||game?.tape==null||game.tape.Length!=state.rev||
               !string.IsNullOrEmpty(game.practice)||(file!="chapter"&&file!="table"))return true;
            bool chapter=game.episode>=0;
            if(chapter!=(file=="chapter"))return true;
            string key=WinKey(game);
            try{
                var book=CardAlbum;
                var prize=Array.Find(book.Rules.Policy.prizes,p=>p.episode==game.episode);
                IEnumerable<string> gift=null;
                if(prize!=null){
                    var deck=db.PlayDeck(db.PlayIndex(prize.deck));
                    gift=deck.main.Concat(deck.extra);
                }
                // A different window may have restored a backup that predates
                // this win. Only the receipts read under the lock are current.
                book.Win(key,gift);
                ClearPendingWin(key,game);
                return true;
            }catch(Exception e){
                // Never turn an album error into a broken primary match save.
                Debug.LogWarning("Sổ sưu tầm · "+e.Message);
                KeepPendingWin(key,game);
                Tell(PendingWinMessage,6);
                return false;
            }
        }
    }
}
