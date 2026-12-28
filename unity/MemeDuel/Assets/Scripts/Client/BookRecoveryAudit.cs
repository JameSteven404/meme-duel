using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Run after the real book tour. Never damage a file in that profile:
        // both windows, the backups and the simulated failures live one level down.
        IEnumerator BookRecoveryTest()
        {
            string root=Journal.Root;
            Verify(isAudit&&Path.GetFullPath(root)==Path.Combine(audit,"profile")&&page==Place.Home&&
                overlay==Overlay.None&&moveSave==null&&Journal.Warning==null,"quiet QA lobby before book recovery");
            string isolated=Path.Combine(root,"book-recovery");
            Verify(!Directory.Exists(isolated)&&!File.Exists(isolated),"unused book recovery folder");
            string source=Journal.PathOf(AlbumBank.FileKey);
            byte[] previous=File.ReadAllBytes(source);
            var priorBank=bank;
            var menu=(menuStory,menuFree,storyPending,freePending,menuFocus,inShelf);
            var message=(toast,toastEnd,localNotice,arenaNotice,toastOnResult);
            var draw=G.Drawn;
            var words=new HashSet<string>();
            try{
                Journal.Root=isolated;
                var rules=CardAlbum.Rules;
                bank=new AlbumBank(rules,new LowestRoll());
                var other=new AlbumBank(rules,new LowestRoll());
                string path=Journal.PathOf(AlbumBank.FileKey),backup=path+".bak";
                var policy=rules.Policy;
                string gift=rules.Draw(policy.packs[0],0,false,false,new LowestRoll()).id;
                Verify(other.Win("fixture/first",new[]{gift}),"isolated protected gift");
                for(int i=0;other.Read().balance<4*policy.price;i++){
                    Verify(i<100,"bounded pack funding");
                    other.Win("fixture/next/"+i);
                }
                G.Drawn=(label,text,area,style)=>{draw?.Invoke(label,text,area,style);words.Add(label);};
                OpenBook();
                Verify(page==Place.Book&&BookWritable&&bookProblem==null,"healthy wallet opens");
                var initial=bookView;
                string pack=PackNow.pack.key;
                RequestPack();
                Verify(packOrder.HasValue,"first purchase quoted");
                other.Open(pack,1,initial.Version);
                ConfirmPack();
                Verify(!PackOverlay&&!InPackReveal&&bookView.history.Count==1&&bookView.balance==initial.balance-policy.price,
                    "a competing order cancels the old confirmation");

                // B's .bak is exactly A's unexpired-looking quote. Lose only
                // the primary and check the second confirmation under the lock.
                var offer=bookView;
                RequestPack();
                Verify(packOrder.HasValue,"second purchase quoted");
                other.Open(pack,1,offer.Version);
                var latest=other.Read();
                var retained=File.ReadAllBytes(backup);
                File.Move(path,path+".aside");
                ConfirmPack();
                RequestPack();
                Verify(!BookWritable&&bookProblem==null&&bookView.Version==offer.Version&&!PackOverlay&&!InPackReveal&&
                    !File.Exists(path)&&retained.SequenceEqual(File.ReadAllBytes(backup)),"lone backup cannot spend");
                Journal.DismissWarning();toastEnd=0;
                words.Clear();yield return Drawn;
                Verify(words.Contains(BookCopy("book.backup")),"backup is visibly read only");
                Snap("book-recovery-backup");
                File.Move(path+".aside",path);
                Verify(ReloadBook()&&BookWritable&&bookView.Version==latest.Version,"current wallet restored");

                using(new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.None)){
                    Verify(!ReloadBook()&&!BookWritable&&bookProblem=="book.unavailable"&&
                        !Journal.NeedsRecovery(AlbumBank.FileKey),"busy primary cannot become its backup");
                }
                OpenBook();
                Verify(BookWritable&&bookView.Version==latest.Version,"retry after sharing violation");
                var flags=File.GetAttributes(path);
                try{
                    File.SetAttributes(path,flags|FileAttributes.ReadOnly);
                    RequestPack();
                    Verify(packOrder.HasValue,"quote before write failure");
                    ConfirmPack();
                    Verify(!InPackReveal&&!PackOverlay&&other.Read().Version==latest.Version&&
                        retained.SequenceEqual(File.ReadAllBytes(backup)),"rejected save cannot reveal or debit");
                }finally{File.SetAttributes(path,flags);}

                // The transaction succeeded, but the immediate refresh failed.
                // A retry must show the completed order, never buy another one.
                FileStream busy=null;
                try{
                    bool ready=CommitBook(()=>{
                        other.Open(pack,1,latest.Version);
                        busy=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.None);
                    });
                    Verify(!ready&&bookProblem=="book.committed"&&!BookWritable,"post-commit read interruption");
                }finally{busy?.Dispose();}
                toastEnd=0;words.Clear();yield return Drawn;
                Verify(words.Contains(BookCopy("book.committed"))&&words.Contains(BookCopy("book.retry"))&&
                    words.Contains(BookCopy("book.home")),"paid order explains retry and exit");
                Snap("book-recovery-paid");
                OpenBook();
                var paid=bookView;
                Verify(BookWritable&&paid.history.Count==3&&paid.balance==initial.balance-3*policy.price&&
                    paid.stock.Sum(s=>s.bound)==1&&!other.Win("fixture/first",new[]{gift}),"exactly three purchases, one gift");

                // JsonUtility must distinguish absent fields from empty lists.
                string json=File.ReadAllText(path);
                string Without(string field){
                    string key="\""+field+"\":";
                    int at=json.IndexOf(key,StringComparison.Ordinal);
                    Verify(at>=0,"serialized field "+field);
                    return json.Remove(at,key.Length).Insert(at,"\"omitted\":");
                }
                foreach(string field in new[]{"schema","revision","balance","rewards","goods","stock","history","promises","ink"}){
                    bool rejected;
                    try{rejected=!AlbumLedger.Decode(Without(field)).Valid();}
                    catch(InvalidDataException){rejected=true;}
                    Verify(rejected,"reject missing "+field);
                }
                var legacy=AlbumLedger.Decode(Without("stamp"));
                Verify(legacy.Valid()&&legacy.Version==(paid.revision,""),"legacy wallet without stamp");
                File.Move(backup,backup+".aside");
                string partial=Without("rewards");
                File.WriteAllText(path,partial);
                OpenBook();
                Verify(!BookWritable&&bookProblem=="book.damaged"&&File.ReadAllText(path)==partial,
                    "lost receipt field does not initialize an empty wallet");
                words.Clear();yield return Drawn;
                Verify(words.Contains(BookCopy("book.damaged")),"a damaged book says where it is kept");
                Snap("book-recovery-damaged");
                File.Move(backup+".aside",backup);
                var future=AlbumLedger.Decode(json);
                future.schema++;
                string newer=JsonUtility.ToJson(future);
                File.WriteAllText(path,newer);
                OpenBook();
                Verify(!BookWritable&&bookProblem=="book.version"&&File.ReadAllText(path)==newer,
                    "an older reader cannot replace a future wallet with a valid backup");
                File.WriteAllText(path,json);
                OpenBook();
                Verify(BookWritable&&bookView.Version==paid.Version&&bookView.history.Count==3,"repair reopens the current wallet");
            }finally{
                G.Drawn=draw;
                try{if(page==Place.Book)Change(Place.Home);}
                finally{
                    Journal.DismissWarning();
                    Journal.Root=root;
                    bank=priorBank;
                    (menuStory,menuFree,storyPending,freePending,menuFocus,inShelf)=menu;
                    (toast,toastEnd,localNotice,arenaNotice,toastOnResult)=message;
                }
            }
            Verify(page==Place.Home&&previous.SequenceEqual(File.ReadAllBytes(source)),"original QA wallet unchanged");
            Debug.Log("Book recovery PASS • stale quote, backup, busy and read-only files, committed order, missing fields, versions");
        }
    }
}
