using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using JsonUtility=UnityEngine.JsonUtility;

namespace MemeDuel
{
    [Serializable] internal sealed class AlbumCard
    {
        public string id,power;
        public int coat;
        public bool Valid=>AlbumRules.Key(id)&&Array.IndexOf(AlbumRules.Powers,power)>=0&&coat>=0&&coat<3;
    }
    [Serializable] internal sealed class AlbumStock
    {
        public string id,power;
        public int coat,count,bound;
        public int Free=>count-bound;
    }
    [Serializable] internal sealed class AlbumOpening
    {
        public int revision,size,quantity,cost;
        public long utc;
        public string pack,table;
        public bool usedPromise,nextPromise;
        public AlbumCard[] cards;
    }
    [Serializable] internal sealed class AlbumLedger
    {
        const int CurrentSchema=1;
        public int schema=CurrentSchema,revision,balance;
        // A restored backup can reach the same revision by a different purchase.
        // Old saves have no stamp until the first committed change.
        public string stamp;
        public (int revision,string stamp) Version=>(revision,stamp??"");
        public int[] ink=new int[4];
        public List<AlbumStock> stock=new List<AlbumStock>();
        public List<AlbumOpening> history=new List<AlbumOpening>();
        public List<string> promises=new List<string>(),rewards=new List<string>(),goods=new List<string>();

        [Serializable] sealed class Header { public int schema=0; }
        static readonly string[] RequiredArrays={nameof(ink),nameof(stock),nameof(history),nameof(promises),nameof(rewards),nameof(goods)};
        static void CheckSchema(int value)
        {
            if(value>CurrentSchema)throw new NotSupportedException("Sổ này cần phiên bản trò chơi mới hơn.");
        }
        internal static AlbumLedger Decode(string data)
        {
            // Missing lists are not empty lists: losing the receipt list could
            // pay an old win again. Only stamp is optional in the first format.
            var book=new AlbumLedger{
                schema=0,revision=-1,balance=-1,ink=null,stock=null,history=null,promises=null,rewards=null,goods=null
            };
            try{JsonUtility.FromJsonOverwrite(data,book);}
            catch(ArgumentException){
                // A future version may also have changed field types. Probe
                // only the schema before declaring it safe to use the backup.
                var header=new Header();
                JsonUtility.FromJsonOverwrite(data,header);
                CheckSchema(header.schema);
                throw;
            }
            CheckSchema(book.schema);
            if(!Journal.HasArrays(data,RequiredArrays))throw new InvalidDataException("Sổ sưu tầm thiếu danh sách bắt buộc.");
            return book;
        }

        // A changed catalogue must not erase or reinterpret a retired card, a
        // finish earned earlier or a historic price. Validate the save on its own.
        static bool Keys(List<string> keys)=>keys!=null&&keys.All(AlbumRules.Key)&&keys.Distinct().Count()==keys.Count;
        public bool Valid()
        {
            if(!string.IsNullOrEmpty(stamp)&&(stamp.Length!=32||!Guid.TryParseExact(stamp,"N",out _)))return false;
            if(schema!=CurrentSchema||revision<0||balance<0||ink==null||ink.Length!=4||ink.Any(i=>i<0)||
               history==null||stock==null||!Keys(promises)||!Keys(rewards)||!Keys(goods))return false;
            var seen=new HashSet<(string,string,int)>();
            foreach(var row in stock){
                if(row==null||!AlbumRules.Key(row.id)||Array.IndexOf(AlbumRules.Powers,row.power)<0||
                   row.coat<0||row.coat>=3||row.count<=0||row.bound<0||row.bound>row.count||
                   !seen.Add((row.id,row.power,row.coat)))return false;
            }
            int previous=0;
            var owed=new HashSet<string>();
            foreach(var item in history){
                if(item==null||item.revision<=previous||item.revision>revision||item.utc<=0||item.utc>DateTime.MaxValue.Ticks||
                   !AlbumRules.Key(item.pack)||!AlbumRules.Key(item.table)||item.cost<=0||
                   item.size<2||item.size>32||item.quantity<1||item.quantity>20||
                   item.cards==null||item.cards.Length!=item.size*item.quantity||item.cards.Any(c=>c==null||!c.Valid))return false;
                bool box=item.quantity>1;
                if(item.usedPromise!=(box&&owed.Contains(item.pack)))return false;
                if(box){
                    if(item.usedPromise&&item.cards[item.cards.Length-1].power!="UR")return false;
                    if(item.cards.Any(c=>c.power=="UR"))owed.Remove(item.pack);else owed.Add(item.pack);
                }
                if(item.nextPromise!=owed.Contains(item.pack))return false;
                previous=item.revision;
            }
            return owed.SetEquals(promises);
        }

        public int Owned(string id)=>stock.Where(s=>s.id==id).Sum(s=>s.count);
        public AlbumStock Stack(string id,string power,int coat)=>stock.Find(s=>s.id==id&&s.power==power&&s.coat==coat);
        internal void Credit(AlbumCard card,bool bound)
        {
            var row=Stack(card.id,card.power,card.coat);
            if(row==null){
                row=new AlbumStock{id=card.id,power=card.power,coat=card.coat};
                stock.Add(row);
            }
            checked{row.count++;if(bound)row.bound++;}
        }
    }

    // A cover describes this snapshot. It never grants currency or unlocks an item.
    internal enum AlbumCover { Unavailable, Hidden, CurrentPool, AllActive }

    internal sealed class AlbumPage
    {
        public readonly IReadOnlyList<(string id,bool owned)> Cards;
        public readonly int Collected,OutsidePool,Shelved;
        public int Total=>Cards.Count;
        public int Missing=>Total-Collected;
        public int Active=>Total+OutsidePool;
        public bool PoolComplete=>Total>0&&Missing==0;
        public bool ActiveComplete=>PoolComplete&&OutsidePool==0;
        public AlbumCover Cover=>Total==0?AlbumCover.Unavailable:!PoolComplete?AlbumCover.Hidden:
            ActiveComplete?AlbumCover.AllActive:AlbumCover.CurrentPool;

        internal AlbumPage(AlbumRules rules,HashSet<string> owned,IEnumerable<(string id,bool held)> members)
        {
            var slots=new List<(string id,bool owned)>();
            foreach(var row in members){
                if(row.held){Shelved++;continue;}
                if(rules.Grade(row.id)<0){OutsidePool++;continue;}
                bool have=owned.Contains(row.id);
                slots.Add((row.id,have));
                if(have)Collected++;
            }
            Cards=slots.AsReadOnly();
        }
    }

    // Build on opening the album or on a version change. The deck lists overlap,
    // and the same card may live in multiple stacks with different grades or finishes.
    internal sealed class AlbumProgress
    {
        public readonly (int revision,string stamp) Version;
        public int Revision=>Version.revision;
        public readonly AlbumPage All;
        public readonly IReadOnlyDictionary<string,AlbumPage> ByFamily,ByClan;

        internal AlbumProgress(AlbumRules rules,AlbumLedger book,IEnumerable<Entry> catalogue)
        {
            Version=book.Version;
            var owned=new HashSet<string>(book.stock.Where(s=>s.count>0).Select(s=>s.id),StringComparer.Ordinal);
            var rows=catalogue.Select(c=>(c.original.id,c.original.family,c.original.held,clan:Clans.Name(c)))
                .Distinct().ToArray();
            var seen=new HashSet<string>(StringComparer.Ordinal);
            AlbumRules.Require(rows.All(c=>AlbumRules.Key(c.id)&&AlbumRules.Key(c.family)&&seen.Add(c.id)),
                "Thiếu mã, thiếu hệ hoặc một lá thuộc nhiều mục.");
            AlbumPage Page(IEnumerable<(string id,string family,bool held,string clan)> group)=>
                new AlbumPage(rules,owned,group.Select(c=>(c.id,c.held)));
            All=Page(rows);
            AlbumRules.Require(All.Total==rules.Count,"Một lá có bậc đã bị cất hoặc thiếu trong kho.");
            ByFamily=rows.GroupBy(c=>c.family).ToDictionary(g=>g.Key,g=>Page(g),StringComparer.Ordinal);
            // Spells and traps still have a family, but belong to neither meme clan.
            ByClan=rows.Where(c=>c.clan!="").GroupBy(c=>c.clan)
                .ToDictionary(g=>g.Key,g=>Page(g),StringComparer.Ordinal);
        }
    }

    // The save is the transaction boundary. Read from disk *after* acquiring the
    // same lock in every window. Never publish a change if Journal.Store fails.
    internal sealed class AlbumBank
    {
        // "collection" already holds the saved decks and pins of CollectionRoom.
        internal const string FileKey="ledger";
        public readonly AlbumRules Rules;
        readonly Random random;
        // Added for wins of an earlier visit, until the lobby has named the sum.
        int late;
        internal int TakeLate(){int sum=late;late=0;return sum;}
        internal AlbumBank(AlbumRules rules,Random source)
        {
            Rules=rules??throw new ArgumentNullException(nameof(rules));
            random=source??throw new ArgumentNullException(nameof(source));
        }
        static AlbumLedger Load()=>Journal.ReadTransaction(FileKey,AlbumLedger.Decode,book=>book.Valid())??new AlbumLedger();
        public AlbumLedger Read()
        {
            using(Journal.Lock(FileKey))return Load();
        }
        public AlbumProgress Progress(AlbumLedger snapshot,IEnumerable<Entry> catalogue)=>
            new AlbumProgress(Rules,snapshot,catalogue);
        // What to tell a player whose book did not open. Closing windows does not mend a damaged file.
        internal static string Problem(Exception e)=>e is NotSupportedException?"book.version":
            (e is InvalidDataException or ArgumentException)&&Journal.NeedsRecovery(FileKey)?"book.damaged":"book.unavailable";

        bool Change((int revision,string stamp)? expected,Func<AlbumLedger,bool> apply)
        {
            using(Journal.Lock(FileKey)){
                var book=Load();
                // The last good backup can be exactly the version of an old
                // confirmation. Only a proven win may repair a damaged ledger.
                if(expected.HasValue&&Journal.NeedsRecovery(FileKey))
                    throw new InvalidOperationException("Đang dùng bản dự phòng. Chưa thể đổi vật phẩm.");
                if(expected.HasValue&&expected.Value!=book.Version)
                    throw new InvalidOperationException("Sổ vừa đổi ở cửa sổ khác. Hãy xem lại số dư.");
                if(!apply(book))return false;
                book.revision=checked(book.revision+1);
                book.stamp=Guid.NewGuid().ToString("N");
                AlbumRules.Require(book.Valid(),"Giao dịch chưa thể ghi, sổ cũ vẫn được giữ.");
                Journal.Store(FileKey,book);
                return true;
            }
        }
        static void Spend(AlbumLedger book,int amount)
        {
            if(amount<=0||amount>book.balance)throw new InvalidOperationException("Số dư chưa đủ.");
            book.balance-=amount;
        }

        // Idempotent receipts belong to completed games or earned deck grants,
        // never to menus, playback frames or a button that creates currency.
        internal bool Win(string receipt,IEnumerable<string> bound=null)=>Win(receipt,bound,out _);
        // The result shows the sum added here. A receipt that is already in the book adds 0.
        internal bool Win(string receipt,IEnumerable<string> bound,out int paid,bool late=false)
        {
            AlbumRules.Require(AlbumRules.Key(receipt),"Thiếu mã ván đấu.");
            int sum=0;
            bool added=Change(null,book=>{
                if(book.rewards.Contains(receipt))return false;
                sum=Rules.Policy.win;
                book.balance=checked(book.balance+sum);
                if(bound!=null){
                    int n=0;
                    foreach(var id in bound){
                        int g=Rules.Grade(id);
                        AlbumRules.Require(g>=0,"Lá thưởng chưa có trong sổ.");
                        book.Credit(new AlbumCard{id=id,power=AlbumRules.Powers[g],coat=0},true);
                        n++;
                    }
                    AlbumRules.Require(n>0,"Bộ thưởng trống.");
                }
                book.rewards.Add(receipt);
                return true;
            });
            paid=added?sum:0;
            if(late)this.late+=paid;
            return added;
        }

        public AlbumOpening Open(string key,int quantity,(int revision,string stamp) expected)
        {
            var policy=Rules.Policy;
            var pack=Rules.Find(key);
            bool box=quantity==policy.box;
            if(!box&&quantity!=1)throw new ArgumentOutOfRangeException(nameof(quantity));
            AlbumOpening opening=null;
            Change(expected,book=>{
                int cost=checked(quantity*policy.price);
                Spend(book,cost);
                var cards=new AlbumCard[quantity*policy.size];
                bool owed=box&&book.promises.Contains(key),hit=false;
                for(int i=0;i<cards.Length;i++){
                    var card=Rules.Draw(pack,i%policy.size,box&&i==cards.Length-1,owed,random);
                    cards[i]=card;book.Credit(card,false);
                    if(card.power=="UR")hit=true;
                }
                if(box){
                    book.promises.Remove(key);
                    if(!hit)book.promises.Add(key);
                }
                opening=new AlbumOpening{pack=key,quantity=quantity,size=policy.size,table=policy.table,cost=cost,
                    revision=checked(book.revision+1),utc=DateTime.UtcNow.Ticks,cards=cards,
                    usedPromise=owed,nextPromise=book.promises.Contains(key)};
                book.history.Add(opening);
                return true;
            });
            return opening;
        }
        public void Salvage(string id,string power,int coat,int quantity,(int revision,string stamp) expected)
        {
            if(quantity<=0)throw new ArgumentOutOfRangeException(nameof(quantity));
            Change(expected,book=>{
                var row=book.Stack(id,power,coat);
                if(row==null||quantity>row.Free)throw new InvalidOperationException("Không đủ bản được phân rã.");
                int g=Array.IndexOf(AlbumRules.Powers,row.power);
                book.ink[g]=checked(book.ink[g]+quantity*Rules.Policy.salvage[row.coat]);
                row.count-=quantity;
                if(row.count==0)book.stock.Remove(row);
                return true;
            });
        }
        public AlbumCard Craft(string id,(int revision,string stamp) expected)
        {
            AlbumCard made=null;
            Change(expected,book=>{
                int g=Rules.Grade(id);
                if(g<0||book.ink[g]<Rules.Policy.craft)throw new InvalidOperationException("Chưa đủ mực in đúng bậc để chế lá này.");
                made=Rules.Craft(id,random);
                book.ink[g]-=Rules.Policy.craft;
                book.Credit(made,false);
                return true;
            });
            return made;
        }

        // The dressing room resolves milestone goods itself. Only charge for
        // entries it offers for play-earned currency. Buy the selection once.
        public bool Unlock(IReadOnlyDictionary<string,int> prices,(int revision,string stamp) expected)
        {
            if(prices==null||prices.Count==0||prices.Any(e=>!AlbumRules.Key(e.Key)||e.Value<=0))
                throw new ArgumentException("Danh sách trang trí chưa hợp lệ.");
            return Change(expected,book=>{
                var pending=prices.Where(e=>!book.goods.Contains(e.Key)).ToArray();
                if(pending.Length==0)return false;
                Spend(book,pending.Sum(e=>e.Value));
                book.goods.AddRange(pending.Select(e=>e.Key));
                return true;
            });
        }
    }
}
