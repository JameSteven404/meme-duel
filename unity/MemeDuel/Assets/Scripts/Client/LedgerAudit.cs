using System;
using System.Collections;
using System.IO;
using System.Linq;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        sealed class LowestRoll:System.Random
        {
            public override int Next(int maxValue)=>0;
        }
        string CheckAlbumPages(AlbumBank wallet,AlbumLedger earned,string[] gift)
        {
            var pages=wallet.Progress(earned,db.cards);
            var unique=gift.Distinct().ToArray();
            Verify(pages.Version==earned.Version&&pages.All.Total==wallet.Rules.Count&&
                pages.All.Active==db.Playable&&pages.All.Shelved==db.cards.Length-db.Playable,
                "album matches the current library");
            Verify(pages.All.Collected==unique.Length&&pages.All.Cards.All(c=>c.owned==unique.Contains(c.id))&&
                pages.ByFamily.Values.Sum(p=>p.Collected)==unique.Length,"bound cards fill one slot per ID");
            foreach(string clan in new[]{Clans.Moving,Clans.Still}){
                var page=pages.ByClan[clan];
                var entries=db.cards.Where(c=>Clans.Name(c)==clan).ToArray();
                Verify(page.Collected==entries.Count(c=>unique.Contains(c.original.id))&&
                    page.Active==entries.Count(c=>!c.original.held)&&page.Shelved==entries.Count(c=>c.original.held)&&
                    page.Cards.All(c=>Clans.Name(db.cards[db.Id(c.id)])==clan),"real clan membership "+clan);
            }

            // Preview a full edition entirely in memory. Keep the earned save untouched.
            var sample=new AlbumLedger();
            foreach(var slot in pages.All.Cards)
                sample.Credit(new AlbumCard{id=slot.id,power=AlbumRules.Powers[wallet.Rules.Grade(slot.id)]},true);
            var full=wallet.Progress(sample,db.cards);
            Verify(full.All.Cover==AlbumCover.CurrentPool&&full.ByClan.Values.All(p=>p.Cover==AlbumCover.CurrentPool)&&
                full.ByFamily["phong-an"].Cover==AlbumCover.AllActive&&wallet.Read().revision==earned.revision,
                "current edition vs all active cards, no extra reward");
            string Line(string key){
                var page=pages.ByClan[key];
                return key+" "+page.Collected+"/"+page.Total+" · active "+page.Active+" · shelved "+page.Shelved;
            }
            return "\n"+Line(Clans.Moving)+"\n"+Line(Clans.Still)+"\nUnique "+pages.All.Collected+"/"+pages.All.Total+
                " · active "+pages.All.Active+" · shelved "+pages.All.Shelved+" · families "+pages.ByFamily.Values.Count(p=>p.Total>0);
        }

        IEnumerator CheckDelayedPrize(MatchFile win,Board end,int giftCount)
        {
            var root=Journal.Root;
            try{
                Journal.Root=Path.Combine(root,"deferred-win");
                Verify(!Directory.Exists(Journal.Root),"isolated deferred win check");
                Journal.Store(AlbumBank.FileKey,new AlbumLedger());
                string path=Journal.PathOf(AlbumBank.FileKey),name=PendingName(WinKey(win));
                var flags=File.GetAttributes(path);
                try{
                    File.SetAttributes(path,flags|FileAttributes.ReadOnly);
                    var priorDraw=G.Drawn;
                    bool priorPending=winReceiptPending;
                    try{
                        winReceiptPending=!CreditLocalWin("chapter",win,end);
                        Verify(winReceiptPending&&!FreeWinPending&&Journal.Has(name),"valid win retained while ledger read-only");
                        var shown=new System.Collections.Generic.HashSet<string>();
                        G.Drawn=(source,text,r,style)=>{priorDraw?.Invoke(source,text,r,style);shown.Add(source);};
                        yield return Drawn;
                        Verify(showResult&&shown.Contains(PendingWinMessage)&&!shown.Contains(Current.prize)&&
                            shown.Contains("XEM ĐOẠN KẾT")&&shown.Contains("Xem lại ván này")&&
                            shown.Contains("Về sảnh")&&!shown.Contains("Thử lưu kết quả"),"chapter notice and normal buttons");
                        Snap("chapter-wait");
                    }finally{G.Drawn=priorDraw;winReceiptPending=priorPending;}
                    RecoverPendingWins();
                    Verify(CardAlbum.Read().balance==0&&Directory.GetFiles(Journal.Root,"pending-*.json").Length==1,
                        "no debit, no second proof for the same win");
                    File.WriteAllText(Journal.PathOf(name),"{bad");
                    Verify(!CreditLocalWin("chapter",win,end)&&File.ReadAllText(
                        Directory.GetFiles(Journal.Root,name+".json.old-*.json").Single())=="{bad","preserve damaged proof bytes");
                }finally{File.SetAttributes(path,flags);}
                Verify(!Journal.Has("chapter")&&!Journal.Has("last"),"no active slot or replay for this test");
                RecoverPendingWins();
                var claimed=CardAlbum.Read();
                Verify(claimed.balance==CardAlbum.Rules.Policy.win&&claimed.rewards.SequenceEqual(new[]{"chapter/0"})&&
                    claimed.stock.Sum(s=>s.bound)==giftCount&&!Journal.Has(name),"revalidate and grant once from the retained win");
                RecoverPendingWins();
                Verify(CardAlbum.Read().Version==claimed.Version,"no duplicate when revisiting the lobby");
                Verify(CardAlbum.TakeLate()==CardAlbum.Rules.Policy.win,"the lobby is given the sum to tell");
            }finally{Journal.Root=root;}
        }

        IEnumerator LedgerTest()
        {
            Verify(isAudit&&Path.GetFullPath(Journal.Root)==Path.Combine(audit,"profile")&&!Journal.Has(AlbumBank.FileKey),
                "empty private album");
            var wallet=CardAlbum;
            var rules=wallet.Rules;
            var policy=rules.Policy;
            Verify(wallet.Read().revision==0&&wallet.Read().balance==0,"no reward for opening the app");
            // Seed an empty backup before winning, inside this fresh QA profile.
            Journal.Store(AlbumBank.FileKey,new AlbumLedger());
            var prize=Array.Find(policy.prizes,p=>p.episode==0);
            var deck=db.PlayDeck(db.PlayIndex(prize.deck));
            var gift=deck.main.Concat(deck.extra).ToArray();
            profile.custom=null;profile.difficulty=1;profile.reduced=true;
            StartGame(0,true);EndDeal();
            for(int trial=1;trial<=5;trial++){
                int steps=0;
                while(!Board.Over){
                    Verify(++steps<8000&&Board.rev<4000,"bounded story match");
                    stage.CancelScene();wait=0;waitingForSeal=false;
                    int before=Board.rev;
                    if(human&&canPlay&&SkippedReply<0)Answer(Engine.Hint());else Advance(1);
                    FinishMoveSave();
                    if(steps%23==0||before==Board.rev)yield return Drawn;
                }
                stage.CancelScene();wait=0;waitingForSeal=false;Advance(.1f);FinishMoveSave();
                if(Board.winner==0)break;
                Verify(wallet.Read().balance==0,"no award for losing");
                Verify(trial<5,"chapter can be won");
                RestartMatch(true);EndDeal();
            }
            Verify(Board.winner==0&&savedAtEnd,"actual chapter won and saved");
            var shown=new System.Collections.Generic.HashSet<string>();
            var priorDraw=G.Drawn;
            try{
                G.Drawn=(source,text,r,style)=>{priorDraw?.Invoke(source,text,r,style);shown.Add(source);};
                yield return Drawn;
            }finally{G.Drawn=priorDraw;}
            Verify(paidGame==match&&paidCoins==policy.win&&paidDeck==deck.name&&shown.Contains(PaidLine())&&shown.Contains(Current.prize),
                "the result names the coins, the deck and the souvenir just paid");
            Snap("earned");
            var earned=wallet.Read();
            Verify(earned.balance==policy.win&&earned.rewards.SequenceEqual(new[]{"chapter/0"})&&
                earned.stock.Sum(s=>s.bound)==gift.Length&&earned.stock.All(s=>s.Free==0),"protected set, one victory receipt");
            string pages=CheckAlbumPages(wallet,earned,gift);
            Verify(SaveGame(),"second save");
            var saved=ReadMatch("chapter",out var end);
            Verify(saved!=null&&end.winner==0&&wallet.Read().Version==earned.Version,"resuming the winning tape pays once");
            yield return CheckDelayedPrize(saved,end,gift.Length);
            var prior=earned.Version;
            File.WriteAllText(Journal.PathOf(AlbumBank.FileKey),"{bad");
            Verify(wallet.Read().rewards.Count==0,"backup predates victory");
            ReadMatch("chapter",out _);
            earned=wallet.Read();
            Verify(earned.Version!=prior&&earned.revision==prior.revision&&earned.balance==policy.win&&
                earned.rewards.SequenceEqual(new[]{"chapter/0"})&&earned.stock.Sum(s=>s.bound)==gift.Length,
                "same window restores a missing reward");
            ReadMatch("chapter",out _);
            Verify(wallet.Read().Version==earned.Version,"restored receipt pays once");
            var fixedRoll=new AlbumBank(rules,new LowestRoll());
            var stack=earned.stock.First();
            try{fixedRoll.Salvage(stack.id,stack.power,stack.coat,1,earned.Version);Verify(false,"bound card salvaged");}
            catch(InvalidOperationException e) when(e.Message.Contains("phân rã")){}
            // Only synthetic receipts in this throwaway QA profile fund the box tests.
            int total=policy.price*(policy.box*2+1);
            for(int paid=earned.balance,n=0;paid<total;paid+=policy.win,n++)fixedRoll.Win("fixture/"+n);
            var snapshot=fixedRoll.Read();
            var pack=policy.packs.First(p=>p.featured.Length>0);
            var first=fixedRoll.Open(pack.key,policy.box,snapshot.Version);
            Verify(first.nextPromise&&!first.usedPromise&&first.cards.Length==policy.box*policy.size,"box without UR");
            var single=fixedRoll.Open(pack.key,1,fixedRoll.Read().Version);
            Verify(single.nextPromise&&!single.usedPromise,"single pack preserves the guarantee");
            var again=new AlbumBank(ReadAlbumRules(),new LowestRoll());
            var last=again.Open(pack.key,policy.box,again.Read().Version);
            Verify(last.usedPromise&&!last.nextPromise&&last.cards.Last().power=="UR","promise across reopen");
            for(int i=0;i<last.cards.Length;i++)
                if(i%policy.size>=pack.common)Verify(rules.Featured(pack.key,last.cards[i].id),"themed half");
            var ledger=again.Read();
            Verify(ledger.Valid()&&ledger.history.Count==3&&ledger.balance==snapshot.balance-total,"Unity JSON round trip");
            var plain=ledger.stock.First(s=>s.Free>=3&&s.coat==0&&s.power=="N");
            int needed=policy.craft/policy.salvage[plain.coat];
            int old=ledger.Owned(plain.id);
            again.Salvage(plain.id,plain.power,plain.coat,needed,ledger.Version);
            var made=fixedRoll.Craft(plain.id,fixedRoll.Read().Version);
            var finished=again.Read();
            Verify(made.power==plain.power&&finished.ink.Sum()==0&&finished.Owned(plain.id)==old-needed+1&&
                finished.stock.Sum(s=>s.bound)==gift.Length,"salvage and craft against the same grade");
            Verify(page==Place.Arena&&showResult&&savedAtEnd&&!needsSave,"saved chapter result ready");
            needsSave=true;saveIssue="QA";
            resultEnter=true;yield return Drawn;yield return Drawn;
            Verify(page==Place.Arena&&showResult&&!needsSave,"Enter saves again instead of skipping a failed save");
            resultEnter=true;
            for(int k=0;k<120&&page!=Place.Lines;k++)yield return Drawn;
            Verify(page==Place.Lines&&part==1&&lineNumber==0&&wallet.Read().Version==finished.Version,
                "keyboard opens the winning dialogue without another reward");
            File.WriteAllText(Path.Combine(audit,"ledger.log"),"Power entries "+rules.Count+"; bound "+gift.Length+
                "; receipts "+finished.rewards.Count+"; open "+finished.history.Count+"; drops "+finished.history.Sum(h=>h.cards.Length)+
                "; revision "+finished.revision+"; backup reward restored once; replay did not duplicate; craft preserved gift."+pages);
        }
    }
}
