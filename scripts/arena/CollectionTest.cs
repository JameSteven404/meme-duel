// Run with check-collection.ps1. This is a file-system and rule test, not a Unity launch.
// Use a minimal catalogue and System.Text.Json here. The Player's ledger scenario
// also exercises the real Library, JsonUtility, Resources, and a completed Rust duel.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using MemeDuel;
using UnityEngine;

namespace UnityEngine
{
    internal struct Color {}
    internal static class Application { internal static string root; public static string persistentDataPath=>root??throw new InvalidOperationException("Private path only"); }
    internal static class Debug { public static void LogWarning(object text)=>Console.Error.WriteLine(text); }
    internal static class JsonUtility
    {
        static readonly JsonSerializerOptions Options=new JsonSerializerOptions{IncludeFields=true,IgnoreReadOnlyProperties=true};
        public static T FromJson<T>(string text)=>JsonSerializer.Deserialize<T>(text,Options);
        // Like Unity's overwrite API, leave absent fields at the caller's
        // initial value. The ordinary JSON constructor would fill them in.
        public static void FromJsonOverwrite(string text,object target)
        {
            try{
                using var doc=JsonDocument.Parse(text);
                foreach(var field in target.GetType().GetFields())
                    if(doc.RootElement.TryGetProperty(field.Name,out var value))
                        field.SetValue(target,value.Deserialize(field.FieldType,Options));
            }catch(JsonException e){throw new ArgumentException("Invalid JSON",e);}
        }
        public static string ToJson(object obj)=>JsonSerializer.Serialize(obj,Options);
    }
}
namespace MemeDuel
{
    internal sealed class MatchFile {}
    internal sealed class Entry { public string kind; public PrintInfo original; }
    internal sealed class PrintInfo { public string id,code,family; public bool held; }
    // Clans.Name runs unchanged. Only the display helper Clans.Line needs this stub.
    internal static class DuelLanguage { public static bool Native=>true; public static string Exact(string text)=>text; public static string Present(string text)=>text; }
    internal sealed class Happening { public string kind;public int n; }
    // The colours of SummonNames are not under test.
    internal static class G { public static Color C(int rgb)=>default; }
    internal static class Swatch { public static readonly Color Sun=default,Rose=default; }
}

internal static class CollectionTest
{
    sealed class Roll:Random
    {
        public int grade,coat,step;
        public override int Next(int maxValue)
        {
            int pick=step++%3;
            return pick==1?0:pick==0?grade:coat;
        }
    }
    sealed class First:Random { public override int Next(int maxValue)=>0; }
    sealed class Last:Random { public override int Next(int maxValue)=>maxValue-1; }
    static int checks;
    static string local;
    static void Check(bool ok,string label)
    {
        if(!ok)throw new Exception("FAIL · "+label);
        checks++;
    }
    static void Throws<T>(Action f,string name) where T:Exception
    {
        try{f();}catch(T){checks++;return;}
        throw new Exception("Accepted "+name);
    }
    static string SourcePath=>Journal.PathOf(AlbumBank.FileKey);
    static void Reset(string key)=>Journal.Root=Path.Combine(local,key);
    static string Problem(AlbumBank bank)
    {
        try{bank.Read();return null;}catch(Exception e){return AlbumBank.Problem(e);}
    }
    static void CheckSame(Action f,string name)
    {
        string a=File.ReadAllText(SourcePath);
        f();
        Check(a==File.ReadAllText(SourcePath),name);
    }
    static void Progress(AlbumRules rules,JsonElement source,HashSet<string> active,Dictionary<string,JsonElement> decks)
    {
        Reset("pages");
        var bank=new AlbumBank(rules,new First());
        Entry Read(JsonElement row)
        {
            string Text(string key)=>row.GetProperty(key).GetString();
            string code=Text("code");
            return new Entry{kind=Text("kind"),original=new PrintInfo{
                code=code,id=Text("id"),family=Text("family"),
                held=!active.Contains(code)||(row.TryGetProperty("held",out var h)&&h.GetBoolean())}};
        }
        var cards=source.EnumerateArray().Select(Read).ToArray();
        var ids=cards.ToDictionary(c=>c.original.code,c=>c.original.id);
        var empty=bank.Progress(bank.Read(),cards);
        Check(!File.Exists(SourcePath)&&empty.Revision==0&&empty.All.Collected==0&&empty.All.Total==rules.Count&&
            empty.All.Missing==rules.Count&&empty.All.Cover==AlbumCover.Hidden,"read-only empty album");
        Check(empty.All.Active==cards.Count(c=>!c.original.held)&&empty.All.Shelved+empty.All.Active==cards.Length&&
            empty.All.OutsidePool==empty.All.Active-rules.Count,"ungraded active vs shelved");
        Check(empty.ByFamily.Values.Sum(p=>p.Total)==rules.Count&&empty.ByFamily.Values.Any(p=>p.Total==0)&&
            empty.ByFamily.Values.Where(p=>p.Total==0).All(p=>p.Cover==AlbumCover.Unavailable&&!p.PoolComplete&&!p.ActiveComplete),
            "no cover for an empty family");
        var monsters=cards.Where(c=>c.kind=="monster"&&rules.Grade(c.original.id)>=0).ToArray();
        Check(empty.ByClan.Count==2&&empty.ByClan.Values.Sum(p=>p.Total)==monsters.Length,"spells and traps have no clan");
        Check(empty.ByClan[Clans.Moving].Total==14&&empty.ByClan[Clans.Still].Total==38&&rules.Count==94&&
            empty.ByFamily.Count(g=>g.Value.Total>0)==11,"approved pool by clan and family");
        var first=cards.First(c=>rules.Grade(c.original.id)>=0);
        var conflicting=new Entry{kind=first.kind,original=new PrintInfo{code=first.original.code,id=first.original.id,family="other"}};
        Throws<InvalidDataException>(()=>bank.Progress(bank.Read(),cards.Append(conflicting)),"conflicting family for one ID");
        Throws<InvalidDataException>(()=>bank.Progress(bank.Read(),cards.Where(c=>c!=first)),"missing eligible slot");
        var retired=new AlbumLedger();
        foreach(string id in new[]{"retired-card",ids["X6"],cards.First(c=>!c.original.held&&rules.Grade(c.original.id)<0).original.id})
            retired.Credit(new AlbumCard{id=id,power="N"},false);
        Check(retired.Valid()&&bank.Progress(retired,cards).All.Collected==0,"archived and ungraded stock cannot fill a slot");

        foreach(var prize in rules.Policy.prizes){
            var deck=decks[prize.deck];
            var grant=new[]{"main","extra"}.SelectMany(key=>deck.GetProperty(key).EnumerateArray()).Select(c=>ids[c.GetString()]);
            Check(bank.Win("chapter/"+prize.episode,grant),"each chapter grants its bound deck");
            if(prize.episode==0){
                var chapter=bank.Progress(bank.Read(),cards);
                Check(chapter.All.Collected==22&&chapter.ByClan[Clans.Moving].Collected==6&&
                    chapter.ByClan[Clans.Still].Collected==12,"first chapter counts distinct cards and excludes four non-monsters from clans");
            }
        }
        var earned=bank.Read();
        var full=bank.Progress(earned,cards.Concat(cards));
        Check(earned.stock.All(s=>s.Free==0)&&earned.Owned(ids["Q8"])>=2&&full.All.Total==rules.Count&&
            full.All.Collected==rules.Count&&full.All.Cards.Count(c=>c.id==ids["Q8"])==1,"shared code counts once even with bound copies");
        Check(full.ByClan.Values.All(p=>p.PoolComplete&&!p.ActiveComplete&&p.Cover==AlbumCover.CurrentPool)&&
            full.All.PoolComplete&&!full.All.ActiveComplete&&full.Version==earned.Version,"edition completion is not full library completion");
        var seal=full.ByFamily["phong-an"];
        Check(seal.Total==5&&seal.Shelved==1&&seal.OutsidePool==0&&seal.ActiveComplete&&seal.Cover==AlbumCover.AllActive&&
            !seal.Cards.Any(c=>c.id==ids["X6"]),"all active seal pieces, X6 shelved");
        foreach(var row in cards.Where(c=>rules.Grade(c.original.id)>=0)){
            var c=row.original;
            var subset=new AlbumLedger{stock=earned.stock.Where(s=>s.id!=c.id).ToList()};
            var cut=bank.Progress(subset,cards);
            string clan=Clans.Name(row);
            Check(cut.All.Missing==1&&cut.All.Cards.Single(s=>!s.owned).id==c.id&&cut.ByFamily[c.family].Missing==1&&
                cut.ByFamily[c.family].Cover==AlbumCover.Hidden&&cut.ByClan.Values.Sum(p=>p.Missing)==(clan==""?0:1)&&
                (clan==""||cut.ByClan[clan].Missing==1),"remove each stable ID "+c.code);
        }
        CheckSame(()=>Check(bank.Progress(earned,cards).All.PoolComplete,"re-reading completion"),"viewing a cover never writes");

        // Earn the last card in two finishes, salvage both, then craft it back.
        Reset("last-copy");
        string pack=rules.Policy.packs.First(p=>p.common==rules.Policy.size).key;
        string item=ids[rules.Policy.groups[0].codes[0]];
        bank.Win("fixture",full.All.Cards.Where(c=>c.id!=item).Select(c=>c.id));
        for(int i=0;i<10&&bank.Read().balance<2*rules.Policy.price;i++)bank.Win("credit/"+i);
        var shiny=new AlbumBank(rules,new Roll{coat=9999});
        bank.Open(pack,1,bank.Read().Version);
        shiny.Open(pack,1,shiny.Read().Version);
        var both=bank.Read();
        var before=bank.Progress(both,cards);
        Check(before.All.PoolComplete&&both.stock.Count(s=>s.id==item)==2,"multiple finishes count as one slot");
        bank.Salvage(item,"N",0,both.Stack(item,"N",0).Free,both.Version);
        var one=shiny.Read();
        Check(shiny.Progress(one,cards).All.PoolComplete,"last finish still present");
        shiny.Salvage(item,"N",1,one.Stack(item,"N",1).Free,one.Version);
        var none=bank.Read();
        var lost=bank.Progress(none,cards);
        Check(!lost.All.PoolComplete&&lost.All.Missing==1&&lost.ByClan[Clans.Moving].Cover==AlbumCover.Hidden&&
            before.All.PoolComplete&&lost.Revision==before.Revision+2,"salvaging final copy hides cover, history does not count");
        bank.Craft(item,none.Version);
        var again=shiny.Read();
        Check(shiny.Progress(again,cards).ByClan[Clans.Moving].PoolComplete&&again.balance==both.balance&&
            again.rewards.SequenceEqual(both.rewards)&&again.goods.SequenceEqual(both.goods)&&again.history.Count==both.history.Count,
            "regaining a cover creates no rewards or purchases");
        again.Credit(new AlbumCard{id=item,power="UR",coat=2},false);
        Check(again.Valid()&&bank.Progress(again,cards).All.Collected==rules.Count,"previous grade shares the slot");
        again.stock.RemoveAll(s=>s.id==item&&s.power=="N");
        Check(again.Valid()&&bank.Progress(again,cards).All.PoolComplete,"only the previous grade remains");
        CheckSame(()=>Check(!bank.Win("fixture",new[]{item}),"repeat receipt after reassembly"),"no extra earnings");
    }

    static void Policy(AlbumRules rules,string json,Dictionary<string,string> ids)
    {
        AlbumPolicy Next()=>JsonUtility.FromJson<AlbumPolicy>(json);
        void Invalid(Action<AlbumPolicy> mutate,string label)
        {
            var p=Next();mutate(p);
            Throws<InvalidDataException>(()=>new AlbumRules(p,code=>ids.GetValueOrDefault(code)),label);
        }
        Invalid(p=>p.price=-1,"negative price");
        Invalid(p=>p.craft=0,"free craft");
        Invalid(p=>p.box=int.MaxValue,"oversized box");
        Invalid(p=>p.guarantee=p.ordinary,"invalid promise");
        Invalid(p=>p.ordinary[0]++,"odds over 100%");
        Invalid(p=>p.groups[3].coat[1]=-1,"negative foil chance");
        Invalid(p=>p.groups[2].codes[0]="not-eligible","card outside pool");
        Invalid(p=>p.groups[2].codes[0]=p.groups[0].codes[0],"duplicated grade");
        Invalid(p=>p.packs[1].featured=new[]{p.groups[0].codes[0]},"sparse theme");
        Invalid(p=>p.packs[1].key=p.packs[0].key,"duplicated theme");
        Invalid(p=>p.packs[1].common=0-1,"wrong split");
        Invalid(p=>p.packs[1].featured[0]=p.packs[1].featured[1],"duplicated selection");
        Invalid(p=>p.prizes[1].episode=p.prizes[0].episode,"duplicated chapter");
        var policy=rules.Policy;
        var roller=new Roll();
        var general=policy.packs.First(p=>p.common==policy.size);
        foreach(var row in new[]{policy.ordinary,policy.last,policy.final,policy.guarantee}){
            var actual=new int[4];
            for(int i=0;i<AlbumRules.Unit;i++){
                roller.grade=i;
                var draw=rules.Draw(general,row==policy.ordinary?0:policy.size-1,row==policy.final||row==policy.guarantee,
                    row==policy.guarantee,roller);
                actual[rules.Grade(draw.id)]++;
            }
            Check(actual.SequenceEqual(row),"exact integer boundaries");
        }
        for(int g=0;g<4;g++){
            roller.grade=policy.ordinary.Take(g).Sum();
            if(policy.ordinary[g]==0)continue;
            var actual=new int[3];
            for(int i=0;i<AlbumRules.Unit;i++){
                roller.coat=i;
                var card=rules.Draw(general,0,false,false,roller);
                Check(card.power==AlbumRules.Powers[g],"power vs foil");
                actual[card.coat]++;
            }
            Check(actual.SequenceEqual(policy.groups[g].coat),"finish boundaries");
        }
        var alt=Next();
        alt.ordinary=new[]{0,0,0,10000};
        var changed=new AlbumRules(alt,code=>ids[code]);
        Check(changed.Draw(alt.packs[0],0,false,false,new First()).power=="UR","file drives rates");
        var first=new First();
        var rand=new Random(72081);
        foreach(var p in policy.packs){
            var seen=new HashSet<string>();
            for(int i=0;i<10000;i++){
                int slot=i%policy.size;
                var item=rules.Draw(p,slot,false,false,rand);
                if(slot>=p.common)Check(rules.Featured(p.key,item.id),"themed draw");
                else seen.Add(item.id);
            }
            if(p.common>0&&p.featured.Length>0)Check(seen.Any(id=>!rules.Featured(p.key,id)),"common pool is shared");
            Check(rules.Draw(p,policy.size-1,true,true,first).power=="UR","box guarantee");
        }
    }
    static void RecoveredOrders(AlbumRules rules)
    {
        Reset("recovered-orders");
        var a=new AlbumBank(rules,new First());
        var b=new AlbumBank(rules,new First());
        var policy=rules.Policy;
        var pack=policy.packs.First(p=>p.common==policy.size);
        var card=rules.Draw(pack,0,false,false,new First());
        // A real schema-1 layout with no stamp. Every order below is affordable
        // on both branches so a rejection cannot be caused by depleted stock.
        var old=new AlbumLedger{revision=7,balance=policy.price*policy.box*2};
        old.ink[0]=policy.craft;
        old.Credit(card,true);old.Credit(card,false);
        old.goods.Add("mat/1");old.rewards.Add("chapter/0");
        using var json=JsonDocument.Parse(JsonUtility.ToJson(old));
        var fields=json.RootElement.EnumerateObject().Where(p=>p.Name!="stamp").ToDictionary(p=>p.Name,p=>p.Value);
        Journal.Store(AlbumBank.FileKey,JsonSerializer.Serialize(fields));
        var original=a.Read();
        Check(original.Version==(7,"")&&!File.Exists(SourcePath+".bak"),"old journal opens without a rewrite");
        CheckSame(()=>Check(!a.Win("chapter/0"),"old receipt retained"),"no write for old receipt");
        a.Open(pack.key,policy.box,original.Version);
        var quote=a.Read();
        Check(quote.promises.Contains(pack.key)&&quote.stamp.Length==32&&quote.stock.Sum(s=>s.bound)==1&&
            quote.goods.SequenceEqual(old.goods)&&quote.rewards.SequenceEqual(old.rewards)&&quote.ink.SequenceEqual(old.ink),
            "first write preserves legacy earnings and creates a stamp");
        File.WriteAllText(SourcePath,"{bad");
        Check(b.Win("fresh"),"other window recovers the old journal");
        var recovered=b.Read();
        Check(recovered.revision==quote.revision&&recovered.Version!=quote.Version&&!recovered.promises.Contains(pack.key),
            "different recovery can reach the quoted revision without a promise");
        var prices=new Dictionary<string,int>{{"pet/2",1}};
        CheckSame(()=>{
            Throws<InvalidOperationException>(()=>a.Open(pack.key,policy.box,quote.Version),"stale promised box");
            Throws<InvalidOperationException>(()=>a.Unlock(prices,quote.Version),"stale outfit");
            Throws<InvalidOperationException>(()=>a.Craft(card.id,quote.Version),"stale craft");
            Throws<InvalidOperationException>(()=>a.Salvage(card.id,card.power,card.coat,1,quote.Version),"stale salvage");
        },"no debit or stock change under an old confirmation");
        var first=a.Open(pack.key,policy.box,recovered.Version);
        var next=b.Open(pack.key,policy.box,b.Read().Version);
        Check(!first.usedPromise&&first.nextPromise&&next.usedPromise&&next.cards.Last().power=="UR",
            "fresh confirmations still earn and redeem the guarantee");
    }

    static void BusyFile(AlbumRules rules)
    {
        Reset("busy-file");
        var bank=new AlbumBank(rules,new First());
        bank.Win("one");bank.Win("two");
        var newest=bank.Read().Version;
        FileStream Hold()=>new FileStream(SourcePath,FileMode.Open,FileAccess.Read,FileShare.None);
        using(var hold=Hold()){
            // The deck shelf and the frames read like this, once and outside a lock.
            var read=Task.Run(()=>Journal.Read<AlbumLedger>(AlbumBank.FileKey).Version);
            System.Threading.Thread.Sleep(60);hold.Dispose();
            Check(read.Result==newest&&!Journal.NeedsRecovery(AlbumBank.FileKey),"a file that was busy for a moment is current, not damaged");
        }
        // The write below would fail anyway while the file is held. The read alone must refuse too.
        using(Hold())Throws<IOException>(()=>Journal.Read<AlbumLedger>(AlbumBank.FileKey,refresh:true),"the copy before a busy ledger, for a write");
        CheckSame(()=>{using(Hold())Throws<IOException>(()=>bank.Win("three"),"a win written over a busy ledger");},"a busy ledger keeps every byte");
        Check(bank.Read().Version==newest&&bank.Win("three")&&bank.Read().rewards.Count==3,"the same win is paid later, on top of the others");
    }
    static void NewerFormat(AlbumRules rules)
    {
        Reset("newer-format");
        var bank=new AlbumBank(rules,new First());
        string door=Path.Combine(Journal.Root,"window.lock");
        Directory.CreateDirectory(Journal.Root);
        File.WriteAllBytes(door,Array.Empty<byte>());
        Journal.Claim();
        Check(!Journal.ViewOnly&&bank.Win("a"),"a profile of an older game opens and saves");
        Journal.Release();
        byte own=File.ReadAllBytes(door).Single();
        Journal.Claim();
        Check(own>0&&!Journal.ViewOnly&&bank.Win("b"),"so does one of this format");
        Journal.Release();
        File.WriteAllBytes(door,new[]{(byte)(own+1)});
        Journal.Claim();
        Check(Journal.ViewOnly&&Journal.Newer&&File.ReadAllBytes(door).Single()==own+1,"a newer one keeps its mark and stays free for its own game");
        CheckSame(()=>Throws<InvalidOperationException>(()=>bank.Win("c"),"a write to a newer profile"),"and every byte");
        Journal.Release();
        Check(!Journal.ViewOnly&&!Journal.Newer,"the next profile starts afresh");
    }
    static void InterruptedOrders(AlbumRules rules)
    {
        Reset("interrupted-orders");
        var a=new AlbumBank(rules,new First());
        var b=new AlbumBank(rules,new Last());
        var policy=rules.Policy;
        var pack=policy.packs.First(p=>p.common==policy.size);
        var card=rules.Draw(pack,0,false,false,new First());
        var initial=new AlbumLedger{balance=3*policy.price};
        initial.Credit(card,true);initial.Credit(card,false);
        initial.ink[0]=policy.craft;
        Journal.Store(AlbumBank.FileKey,initial);
        a.Win("seed");
        var offer=a.Read();
        // B exited after committing but before showing its result. No UI state
        // or animation is needed to recover the pull or reject a repeated click.
        b.Open(pack.key,1,offer.Version);
        var saved=a.Read();
        Check(saved.history.Single().revision==saved.revision&&saved.balance==offer.balance-policy.price&&
            saved.stock.Sum(s=>s.count)==2+policy.size,"opening is durable before presentation");
        CheckSame(()=>Throws<InvalidOperationException>(()=>a.Open(pack.key,1,offer.Version),
            "replay after lost acknowledgement"),"a lost acknowledgement does not debit twice");
        var main=File.ReadAllBytes(SourcePath);
        string backup=SourcePath+".bak";
        var prior=File.ReadAllBytes(backup);
        Check(offer.Version==JsonUtility.FromJson<AlbumLedger>(File.ReadAllText(backup)).Version,
            "A's stale quote exactly matches B's backup");
        File.WriteAllText(SourcePath,"{bad");
        var prices=new Dictionary<string,int>{{"pet/2",1}};
        CheckSame(()=>{
            // No preliminary Read here. Recheck under the writer lock.
            Throws<InvalidOperationException>(()=>a.Open(pack.key,1,offer.Version),"stale order on backup");
            var peek=a.Read();
            Check(peek.Version==offer.Version&&Journal.NeedsRecovery(AlbumBank.FileKey),"backup is visible, not current");
            Throws<InvalidOperationException>(()=>a.Unlock(prices,peek.Version),"outfit on backup");
            Throws<InvalidOperationException>(()=>a.Craft(card.id,peek.Version),"craft on backup");
            Throws<InvalidOperationException>(()=>a.Salvage(card.id,card.power,card.coat,1,peek.Version),"salvage on backup");
        },"no order overwrites the damaged primary");
        Check(prior.SequenceEqual(File.ReadAllBytes(backup)),"orders keep the last readable copy intact");
        File.Move(SourcePath,SourcePath+".aside");
        Check(a.Read().Version==offer.Version&&Journal.NeedsRecovery(AlbumBank.FileKey),"lone backup available for inspection");
        Throws<InvalidOperationException>(()=>b.Open(pack.key,1,offer.Version),"purchase with missing primary");
        Check(!File.Exists(SourcePath)&&prior.SequenceEqual(File.ReadAllBytes(backup)),"a purchase cannot promote a backup");
        File.WriteAllBytes(SourcePath,main);
        Check(b.Read().Version==saved.Version&&!Journal.NeedsRecovery(AlbumBank.FileKey),"another writer repaired the primary");
        a.Salvage(card.id,card.power,card.coat,1,saved.Version);
        Check(a.Read().Stack(card.id,card.power,card.coat).bound==1,"repaired primary accepts a fresh order");
    }
    static void UnavailableLedger(AlbumRules rules)
    {
        Reset("unavailable");
        var bank=new AlbumBank(rules,new First());
        bank.Win("before");bank.Win("current");
        var main=bank.Read();
        var backup=File.ReadAllBytes(SourcePath+".bak");
        CheckSame(()=>{
            using(new FileStream(SourcePath,FileMode.Open,FileAccess.Read,FileShare.None)){
                Throws<IOException>(()=>bank.Read(),"fallback on transient read failure");
                Throws<IOException>(()=>bank.Win("queued"),"award while the primary is busy");
                Check(Problem(bank)=="book.unavailable","a busy book asks to close the other window");
            }
        },"a busy file is not a damaged save");
        Check(!Journal.NeedsRecovery(AlbumBank.FileKey)&&bank.Read().Version==main.Version,"busy read never rolls back");
        main.schema++;
        File.WriteAllText(SourcePath,JsonUtility.ToJson(main));
        CheckSame(()=>{
            Throws<NotSupportedException>(()=>bank.Read(),"downgrade to older ledger");
            Throws<NotSupportedException>(()=>bank.Win("queued"),"overwrite of a newer schema from backup");
            Check(Problem(bank)=="book.version","a newer book asks for a newer game");
        },"future data is not replaced with a stale copy");
        // Even if the reader cannot bind a field before seeing the schema.
        File.WriteAllText(SourcePath,"{\"ink\":{\"N\":30},\"schema\":2}");
        CheckSame(()=>Throws<NotSupportedException>(()=>bank.Win("queued"),"newer schema with different field types"),
            "a type change cannot make a newer wallet look corrupt");
        using(var oversized=new FileStream(SourcePath,FileMode.Open,FileAccess.Write))oversized.SetLength(4*1024*1024+1);
        Throws<NotSupportedException>(()=>bank.Win("queued"),"rollback from an oversized ledger");
        Check(new FileInfo(SourcePath).Length==4*1024*1024+1&&backup.SequenceEqual(File.ReadAllBytes(SourcePath+".bak")),
            "neither copy replaced while the current one is unavailable");
        main.schema--;
        File.WriteAllText(SourcePath,JsonUtility.ToJson(main));
        Check(bank.Win("queued")&&!bank.Win("queued")&&bank.Read().balance==3*rules.Policy.win,
            "the queued win can be applied once with the compatible ledger");
        // Two bad copies are not the same as one bad copy and one that is only busy or newer.
        // The message for a damaged book asks to move both files away.
        File.WriteAllText(SourcePath,"{bad}");
        CheckSame(()=>{
            using(new FileStream(SourcePath+".bak",FileMode.Open,FileAccess.Read,FileShare.None)){
                Throws<IOException>(()=>bank.Win("busy-backup"),"award while the backup is busy");
                Check(Problem(bank)=="book.unavailable","a busy backup may still be good");
            }
        },"a damaged book waits for its busy backup");
        Check(bank.Read().Version==main.Version&&bank.Win("repair")&&!Journal.NeedsRecovery(AlbumBank.FileKey),
            "the next win puts the backup back in use");
        main.schema++;
        File.WriteAllText(SourcePath,"{bad}");File.WriteAllText(SourcePath+".bak",JsonUtility.ToJson(main));
        Check(Problem(bank)=="book.version","a backup of a newer game asks for that game");
    }
    static void ConcurrentOrders(AlbumRules rules)
    {
        Reset("concurrent-orders");
        var a=new AlbumBank(rules,new First());
        var b=new AlbumBank(rules,new First());
        var policy=rules.Policy;
        var pack=policy.packs.First(p=>p.common==policy.size);
        var card=rules.Draw(pack,0,false,false,new First());
        a.Win("chapter/0",new[]{card.id});
        // Both windows could pay even in sequence; insufficient funds must
        // not conceal a missing version check on the second confirmation.
        for(int i=0;a.Read().balance<3*policy.price;i++)a.Win("duel/"+i);
        a.Open(pack.key,1,a.Read().Version);
        AlbumLedger Race(Action<AlbumBank,(int revision,string stamp)> commit,string name){
            var first=a.Read();
            var second=b.Read();
            bool one=false,two=false;
            bool Try(AlbumBank bank,AlbumLedger quote){
                try{commit(bank,quote.Version);return true;}
                catch(InvalidOperationException){return false;}
            }
            Parallel.Invoke(()=>one=Try(a,first),()=>two=Try(b,second));
            var after=a.Read();
            Check(one!=two&&after.revision==first.revision+1&&after.Version==b.Read().Version,name);
            return after;
        }
        var balance=a.Read().balance;
        var opened=Race((bank,v)=>bank.Open(pack.key,1,v),"parallel pack confirmation");
        var pile=opened.Stack(card.id,card.power,card.coat);
        Check(opened.balance==balance-policy.price&&opened.history.Count==2&&pile.bound==1&&pile.Free>=12,"only one order paid");
        var salvaged=Race((bank,v)=>bank.Salvage(card.id,card.power,card.coat,6,v),"parallel salvage");
        Check(salvaged.ink[0]==2*policy.craft&&salvaged.Owned(card.id)==pile.count-6,"only six free copies used");
        var made=Race((bank,v)=>bank.Craft(card.id,v),"parallel craft");
        Check(made.ink[0]==policy.craft&&made.Owned(card.id)==pile.count-5&&made.stock.Sum(s=>s.bound)==1,
            "one new card and the protected gift");
        var attributes=File.GetAttributes(SourcePath);
        try{
            File.SetAttributes(SourcePath,attributes|FileAttributes.ReadOnly);
            CheckSame(()=>Throws<UnauthorizedAccessException>(()=>a.Open(pack.key,1,made.Version),
                "read-only pack order"),"failed save keeps the previous order");
        }finally{File.SetAttributes(SourcePath,attributes);}
        Check(!Directory.EnumerateFiles(Journal.Root,"*.new").Any()&&b.Read().Version==made.Version,
            "no staging file or version left by the failed order");
    }
    static void IncompleteLedger(AlbumRules rules)
    {
        Check(Journal.HasArrays(" { \"pins\" : [\"a\\\"b\", \"[}\"] ,\n \"slots\" : [ {\"pins\":false} ] }","pins","slots"),
            "arrays tolerate whitespace and escaped quotes");
        Check(!Journal.HasArrays("{\"text\":\"\\\"pins\\\":[]\", \"data\":{\"pins\":[]}, \"slots\":[]}","pins","slots"),
            "nested names and strings are not top-level arrays");
        Check(!Journal.HasArrays("{\"pins\":[],\"pins\":[]}","pins")&&
            !Journal.HasArrays("{\"pins\":null}","pins")&&!Journal.HasArrays("{\"pins\":\"[]\"}","pins"),
            "reject repeated arrays and wrong types");
        Reset("incomplete");
        var bank=new AlbumBank(rules,new First());
        bank.Win("chapter/0");
        using var json=JsonDocument.Parse(File.ReadAllText(SourcePath));
        var fields=json.RootElement.EnumerateObject().ToArray();
        foreach(string key in new[]{"rewards","stock","balance","history","promises","goods","ink","revision","schema"}){
            var missing=fields.Where(p=>p.Name!=key).ToDictionary(p=>p.Name,p=>p.Value);
            File.WriteAllText(SourcePath,JsonSerializer.Serialize(missing));
            CheckSame(()=>Throws<InvalidDataException>(()=>bank.Win("chapter/0"),"ledger without "+key),
                "no duplicate award or reset without "+key);
            Check(Problem(bank)=="book.damaged","a book without "+key+" is damaged, not busy");
        }
        File.WriteAllText(SourcePath,"{bad}");
        Check(Problem(bank)=="book.damaged","so is one that is not JSON");
        // The last primary lacks schema, the backup lacks balance.
        var older=fields.Where(p=>p.Name!="balance").ToDictionary(p=>p.Name,p=>p.Value);
        File.WriteAllText(SourcePath+".bak",JsonSerializer.Serialize(older));
        CheckSame(()=>Throws<InvalidDataException>(()=>bank.Win("other"),"complementary broken records"),
            "a backup never inherits fields from an incomplete primary");
    }
    // The core tests pin the events themselves: hieu_ung_pha_bi_can_het_thi_mat_xich_chi_co_su_kien_la_chan.
    static void ShieldedLinks()
    {
        bool Held(bool fresh,string story)
        {
            var all=story.Split(' ').Select(s=>s.Split(':')).Select(s=>new Happening{kind=s[0],n=int.Parse(s[1])}).ToArray();
            return ChainShield.Held(all,all.Length-1,fresh);
        }
        Check(Held(false,"activated:1 spared:0 resolved:1"),"all it met was a shield");
        Check(Held(false,"activated:1 activated:2 stopped:0 resolved:2 spared:0 spared:0 resolved:1"),"the work of the link above is not its own");
        Check(!Held(true,"activated:1 resolved:1"),"no shield at all");
        Check(!Held(true,"activated:1 spared:1 resolved:1"),"a shield that broke");
        Check(!Held(true,"activated:1 stopped:0 spared:0 resolved:1"),"it stopped the attack");
        Check(!Held(true,"activated:1 spared:0 lp:-300 resolved:1"),"it dealt damage as well");
        Check(Held(true,"spared:0 resolved:1"),"played before the list began, and only now at work");
        Check(!Held(false,"spared:0 resolved:1"),"half of its work was told before the list began");
    }
    // "Mèo Meme" ends in the very word the game shows for a monster.
    static void ThemeNames(string root)
    {
        Dictionary<string,string[]> Rows(string file,string part)
        {
            return JsonDocument.Parse(File.ReadAllText(Path.Combine(root,"arena/data",file))).RootElement.GetProperty(part).EnumerateObject()
                .ToDictionary(p=>p.Name,p=>p.Value.EnumerateArray().Select(v=>v.ToString()).ToArray());
        }
        var forms=Rows("card-words.json","phrases");
        var themes=Rows("i18n/cards.json","messages").Where(r=>r.Key.StartsWith("family.")).Select(r=>r.Value).ToArray();
        // A lesson that quotes the theme goes through the word swaps instead of the card phrases.
        var lesson=Rows("i18n/lessons.json","messages")["lesson.fusion.1.why"];
        Check(themes.Length>=35&&lesson.All(l=>l.Contains("Mèo Meme")),"themes read");
        for(int i=1;i<11;i++){
            var table=forms.ToDictionary(r=>r.Key,r=>r.Value[i]);
            string kind=CardWords.Write("monster",table,i,s=>s);
            foreach(var theme in themes){
                string said=CardWords.Write("noun 10\nmonster\ngap 1\n="+theme[i]+new string('\n',8),table,i,s=>s);
                Check(said.Contains(theme[i],StringComparison.OrdinalIgnoreCase),"theme kept: "+said);
                foreach(string line in new[]{said,SummonNames.Apply(i,lesson[0],lesson[i].Replace("Mèo Meme",theme[i]))})
                    Check(line.Contains(kind)&&new[]{""," ","の"}.All(gap=>!line.Contains(kind+gap+kind)),"theme and monster word: "+line);
            }
        }
    }
    // languages.mjs marks each card a line quotes. In any of those lines the word swaps must leave every card name as it is.
    static void QuotedNames(string root,string folder)
    {
        var codes=JsonDocument.Parse(File.ReadAllText(Path.Combine(root,"arena/data/card-names.json"))).RootElement.GetProperty("locales").EnumerateArray().Select(c=>c.GetString()).ToArray();
        for(int i=1;i<codes.Length;i++){
            var file=JsonDocument.Parse(File.ReadAllText(Path.Combine(folder,"lang-"+codes[i]+".json"))).RootElement;
            string all=string.Join(" ",file.GetProperty("names").EnumerateArray().Select(n=>n.GetProperty("value").GetString()));
            int lines=0;
            foreach(string part in new[]{"lines","formats"})foreach(var line in file.GetProperty(part).EnumerateArray()){
                string text=line.GetProperty("value").GetString();
                string key=part=="lines"?line.GetProperty("source").GetString():string.Concat(line.GetProperty("chunks").EnumerateArray().Select(c=>c.GetString()));
                if(!text.Contains('\u0002'))continue;
                lines++;
                string shown=SummonNames.Apply(i,key,Regex.Replace(text,"\u0002[^\u0002]*\u0002","\u0002"+all+"\u0002"));
                Check(shown.Contains(all)&&!shown.Contains('\u0002')&&!Regex.IsMatch(shown,"[Ѐ-ӿ]"),codes[i]+" changes a card name in: "+key);
            }
            Check(lines>100,"lines with card names in "+codes[i]);
        }
        foreach(string range in new[]{"1至4","1到4","1–4","1星至4"})foreach(var (language,level) in new[]{(4,"人气"),(5,"人氣")})
            Check(SummonNames.Apply(language,"cấp 1–4",range+"星")==level+range.Replace("星",""),"level range "+range);
    }
    static void LateWins(AlbumRules rules)
    {
        // The game was closed right after these wins, and the next visit to the lobby pays them.
        Reset("late-wins");
        var bank=new AlbumBank(rules,new First());
        bank.Win("duel/now");
        Check(bank.TakeLate()==0,"a win paid on its own result is not told again");
        foreach(string receipt in new[]{"duel/a","duel/a","duel/now","duel/b"})bank.Win(receipt,null,out _,late:true);
        Throws<InvalidDataException>(()=>bank.Win("duel/bad",new[]{"?"},out _,late:true),"late win that cannot be written");
        Check(bank.TakeLate()==2*rules.Policy.win&&bank.Read().balance==3*rules.Policy.win,"the sum told is the sum added late");
        Check(bank.TakeLate()==0,"and it is told once");
    }
    static void Ledger(AlbumRules rules)
    {
        Reset("two-windows");
        var bank=new AlbumBank(rules,new First());
        var other=new AlbumBank(rules,new Last());
        var policy=rules.Policy;
        var focus=policy.packs.First(p=>p.featured.Length>0);
        var plain=policy.packs.First(p=>p.common==policy.size);
        var sample=rules.Draw(plain,0,false,false,new First());
        var item=sample.id;
        Check(bank.Read().balance==0&&!File.Exists(SourcePath),"empty wallet");
        Throws<InvalidOperationException>(()=>bank.Open(focus.key,1,bank.Read().Version),"overspending before play");
        Check(!File.Exists(SourcePath),"no empty file written");
        // The deck shelf of the library lives in the same folder.
        Directory.CreateDirectory(Journal.Root);
        string shelf=Journal.PathOf("collection"),decks="{\"pins\":[\""+item+"\"],\"slots\":[]}";
        File.WriteAllText(shelf,decks);
        Check(bank.Win("chapter/0",new[]{item,item},out int paid)&&paid==policy.win&&bank.Read().balance==paid,"earn once, and tell the sum added");
        Check(File.ReadAllText(shelf)==decks,"a reward leaves the saved decks alone");
        var version=bank.Read().Version;
        CheckSame(()=>{
            Check(!other.Win("chapter/0",new[]{item},out int again)&&again==0,"no second payment");
            Throws<InvalidDataException>(()=>bank.Win("bad",new[]{item,"?"}),"missing grant");
            Throws<InvalidOperationException>(()=>bank.Salvage(item,"N",0,1,version),"protected card");
            Throws<InvalidOperationException>(()=>bank.Craft(item,version),"zero ink");
            Throws<ArgumentOutOfRangeException>(()=>bank.Salvage(item,"N",0,-1,version),"negative count");
            Throws<ArgumentOutOfRangeException>(()=>bank.Open(focus.key,2,version),"invalid order");
            Throws<ArgumentException>(()=>bank.Open("?",1,version),"unknown pack");
            Throws<OverflowException>(()=>bank.Unlock(new Dictionary<string,int>{{"a",int.MaxValue},{"b",1}},version),"overflow");
        },"failures leave bytes untouched");
        var earned=other.Read();
        Check(earned.revision==1&&earned.Owned(item)==2&&earned.stock.Single().Free==0,"protected on reload");
        int reserve=policy.price*(policy.box*3+3);
        for(int i=0;bank.Read().balance<reserve;i++)bank.Win("free/"+i);
        var pre=bank.Read();
        var a=bank.Open(focus.key,policy.box,pre.Version);
        Check(a.nextPromise&&!a.usedPromise&&a.cards.Length==policy.size*policy.box&&a.cards.Last().power=="SR","first dry box");
        CheckSame(()=>Throws<InvalidOperationException>(()=>other.Open(plain.key,1,pre.Version),"stale request"),"no double spend");
        var b=other.Open(focus.key,1,other.Read().Version);
        Check(!b.usedPromise&&b.nextPromise&&b.cards.All(c=>c.power=="UR"&&c.coat==2),"single UR leaves promise untouched");
        var c=bank.Open(plain.key,policy.box,bank.Read().Version);
        Check(!c.usedPromise&&c.nextPromise,"other banner independent");
        var d=bank.Open(focus.key,policy.box,bank.Read().Version);
        var reopened=other.Read();
        Check(d.usedPromise&&!d.nextPromise&&d.cards.Last().power=="UR"&&reopened.promises.SequenceEqual(new[]{plain.key}),"owed once");
        Check(reopened.balance==pre.balance-(3*policy.box+1)*policy.price&&
              reopened.stock.Sum(s=>s.count)==2+(3*policy.box+1)*policy.size&&reopened.history.Count==4,"stock matches receipts");
        int free=reopened.Stack(item,"N",0).Free;
        CheckSame(()=>Throws<InvalidOperationException>(()=>bank.Salvage(item,"N",0,free+1,reopened.Version),"protected remainder"),"mix of bound and ordinary");
        bank.Salvage(item,"N",0,3,reopened.Version);
        string high=b.cards[0].id;
        var salvaged=bank.Read();
        CheckSame(()=>Throws<InvalidOperationException>(()=>bank.Craft(high,salvaged.Version),"wrong ink"),"ink locked to grade");
        var made=bank.Craft(item,salvaged.Version);
        var next=bank.Read();
        Check(next.ink.Sum()==0&&made.coat==0&&next.Stack(item,"N",0).bound==2&&next.Stack(item,"N",0).Free==free-2,"three for one");
        bank.Salvage(high,"UR",2,1,next.Version);
        var foil=bank.Read();
        Check(foil.ink[3]==policy.salvage[2],"highest finish");
        var prices=new Dictionary<string,int>{{"mat/1",10},{"pet/2",20}};
        Check(bank.Unlock(prices,foil.Version),"full set");
        var bought=other.Read();
        CheckSame(()=>Check(!other.Unlock(prices,bought.Version),"owned goods"),"no duplicate price");
        prices["cover/1"]=5;
        Check(other.Unlock(prices,bought.Version),"one missing piece");
        Check(other.Read().balance==next.balance-35&&bank.Read().goods.Count==3,"pay only for the missing piece");
        var broken=bank.Read();
        broken.promises.Clear();Check(!broken.Valid(),"missing promise not silently accepted");
        broken=bank.Read();broken.stock.First().count=-3;Check(!broken.Valid(),"negative copies");
        broken=bank.Read();broken.history[1].cards[0].coat=4;Check(!broken.Valid(),"unknown finish");
        broken=bank.Read();broken.stamp="bad";Check(!broken.Valid(),"malformed stamp");
        var committed=bank.Read().Version;
        Check(committed.revision==reopened.revision+5,"one revision per purchase, craft, or salvage");
        var attr=File.GetAttributes(SourcePath);
        try{
            File.SetAttributes(SourcePath,attr|FileAttributes.ReadOnly);
            CheckSame(()=>Throws<UnauthorizedAccessException>(()=>bank.Win("read-only"),"read-only disk"),"commit rolled back");
        }finally{File.SetAttributes(SourcePath,attr);}
        Check(bank.Read().Version==committed,"no new version on write failure");
        File.WriteAllText(SourcePath,"{bad");
        Check(bank.Read().Version==bought.Version&&Journal.NeedsRecovery(AlbumBank.FileKey),"backup recovered");
        Check(bank.Win("after-recovery"),"commit backup safely");
        Check(Directory.GetFiles(Journal.Root,AlbumBank.FileKey+".json.old-*").Length==1,"damaged bytes retained");
        File.WriteAllText(SourcePath,"{bad");File.WriteAllText(SourcePath+".bak","{bad backup");
        CheckSame(()=>Throws<InvalidDataException>(()=>bank.Win("fail-closed"),"both copies damaged"),"no reset on corrupt save");
    }
    static void Themes(AlbumRules rules,string root)
    {
        Reset("outfits");
        string data=File.ReadAllText(Path.Combine(root,"unity/MemeDuel/Assets/Resources/ThemeSets.json"));
        bool Known(string key)=>rules.Policy.prizes.Any(p=>p.deck==key);
        ThemeSets Load()=>JsonUtility.FromJson<ThemeSets>(data);
        void Invalid(Action<ThemeSet[]> change,string label)
        {
            var set=Load();change(set.sets);
            Throws<InvalidDataException>(()=>set.Validate(Known,5,4),label);
        }
        Invalid(a=>a[0].price[2]=1,"paid default");
        Invalid(a=>a[1].chapter[0]=1,"two prices");
        Invalid(a=>a[1].price[1]=0,"no way to earn");
        Invalid(a=>a[2].chapter[2]=5,"impossible chapter");
        Invalid(a=>a[1].price[1]=int.MaxValue,"overflow");
        Invalid(a=>a[2].code=a[1].code,"duplicate style");
        Invalid(a=>a[1].deck="unknown","no matching deck");
        Invalid(a=>a[1].style=0,"wrong visual index");
        Invalid(a=>a[1].price=new int[6],"missing item");
        var catalog=Load();catalog.Validate(Known,5,4);
        var bank=new AlbumBank(rules,new First());
        var plain=new int[7];
        var empty=bank.Read();
        var off=catalog.Quote(0,ThemeSets.All,empty,0,plain);
        Check(off.Cost==0&&!off.CanUse(0)&&off.requires==0,"free default is already worn");
        var bright=catalog.Quote(4,0,empty,0,plain);
        Check(!catalog.Has(4,0,empty,0)&&bright.Cost>0&&!bright.CanUse(0)&&bright.CanUse(bright.Cost),"colourful field is earned, not required");
        var locked=catalog.Quote(2,ThemeSets.All,empty,0,plain);
        Check(locked.requires==1&&!locked.CanUse(int.MaxValue),"achievement cannot be bought");
        for(int cleared=0;cleared<4;cleared++){
            var q=catalog.Quote(2,ThemeSets.All,empty,cleared,plain);
            var set=catalog.sets[2];
            var left=set.chapter.Where(n=>n>0&&(cleared&(1<<(n-1)))==0).Distinct().OrderBy(n=>n);
            Check(q.episodes.SequenceEqual(left)&&q.Cost==set.price.Sum(),"full terms include price and every unfinished episode");
            Check(q.CanUse(q.Cost)==!left.Any(),"nothing bypasses the other episode");
        }
        Check(catalog.Quote(2,ThemeSets.All,empty,1,plain).requires==2,"second milestone still locked");
        Check(catalog.Quote(2,ThemeSets.All,empty,3,plain).requires==0,"both chapter bits");
        for(int style=1;style<catalog.sets.Length;style++){
            var s=catalog.sets[style];
            var full=catalog.Quote(style,ThemeSets.All,empty,-1,plain);
            Check(full.Cost==s.price.Sum()&&full.after.All(i=>i==style),"sum of all parts");
            Check(!full.CanUse(full.Cost-1)&&full.CanUse(full.Cost),"affordability boundary");
            for(int piece=0;piece<7;piece++){
                var q=catalog.Quote(style,piece,empty,0,plain);
                Check(q.requires==s.chapter[piece]&&q.Cost==s.price[piece],"individual quote");
                Check(q.after[piece]==style&&q.changes==1&&q.after.Count(i=>i==0)==6,"only named piece changes");
                Check(catalog.Has(style,piece,empty,-1)==(s.chapter[piece]>0),"achievement and currency");
            }
        }
        Check(plain.All(i=>i==0)&&empty.goods.Count==0&&bank.Read().revision==0,"preview is read only");
        int price=catalog.sets[1].price.Sum();
        for(int i=0;bank.Read().balance<price&&i<12;i++)bank.Win("fixture/"+i);
        var old=bank.Read();
        var single=catalog.Quote(1,1,old,0,plain);
        var stale=catalog.Quote(1,ThemeSets.All,old,0,plain);
        Check(bank.Unlock(single.prices,single.version),"buy sleeve");
        CheckSame(()=>Throws<InvalidOperationException>(()=>bank.Unlock(stale.prices,stale.version),"stale quote"),"concurrent purchase untouched");
        var rest=catalog.Quote(1,ThemeSets.All,bank.Read(),0,single.after);
        Check(rest.Cost==price-single.Cost&&rest.prices.Count==6,"deduct sleeve");
        Check(bank.Unlock(rest.prices,rest.version),"remaining six items");
        var now=bank.Read();
        Check(now.balance==old.balance-price&&now.goods.Count==7,"no double spending");
        var free=catalog.Quote(1,ThemeSets.All,now,0,plain);
        Check(free.Cost==0&&free.CanUse(0),"reuse for another deck");
        var mixed=catalog.Quote(0,(int)ThemePart.Banish,now,0,free.after);
        Check(mixed.after[4]==1&&mixed.after[5]==0,"independent grave and banished");
        var looks=new DeckLooks();
        looks.Save("set/a",rest.after);looks.Save("set/b",mixed.after);
        var saved=JsonUtility.FromJson<DeckLooks>(JsonUtility.ToJson(looks));
        Check(saved.Valid(catalog.sets.Length)&&saved.For("set/b")[5]==0&&saved.For("set/a")[5]==1&&saved.For("other")==null,"separate profiles");
        saved.Save("set/a",plain);plain[1]=3;
        Check(saved.records.Count==2&&saved.For("set/a")[1]==0,"replace by value");
        saved.records[0].parts[4]=5;
        Check(!saved.Valid(catalog.sets.Length),"reject bad index");
        const int oldPets=8;
        var prior=new DeckLooks();
        var legacy=new[]{1,1,oldPets-1,1,1,1,1};
        prior.Save("set/old",legacy);
        Check(prior.Valid(catalog.sets.Length,oldPets)&&!prior.Valid(catalog.sets.Length),"only the companion slot accepts old IDs");
        prior.For("set/old")[0]=oldPets-1;
        Check(!prior.Valid(catalog.sets.Length,oldPets),"old pet ID cannot grant a table");
        var safe=catalog.Wearable(legacy,empty,0,oldPets);
        Check(safe.SequenceEqual(new[]{0,0,oldPets-1,0,0,0,0})&&legacy[0]==1,"filter locked choices without overwriting the save");
        var pet=catalog.Quote(0,(int)ThemePart.Pet,empty,0,safe);
        Check(pet.CanUse(0)&&pet.after.All(i=>i==0),"can return from an old pet to the free cat");
        off.ApplyOnly=locked.ApplyOnly=true;
        Check(off.CanUse(0)&&!locked.CanUse(int.MaxValue),"assign an existing look without bypassing chapters");
        var paid=catalog.Wearable(legacy,now,0,oldPets);
        Check(paid.SequenceEqual(legacy)&&!ReferenceEquals(paid,legacy),"retain verified purchases independently");
        for(int style=1;style<catalog.sets.Length;style++){
            var set=catalog.sets[style];
            var chosen=Enumerable.Repeat(style,ThemeSets.Keys.Length).ToArray();
            var receipts=new AlbumLedger{goods=Enumerable.Range(0,chosen.Length).Select(set.Good).ToList()};
            for(int completed=0;completed<16;completed++){
                var visible=catalog.Wearable(chosen,receipts,completed,oldPets);
                for(int i=0;i<visible.Length;i++){
                    int level=set.chapter[i];
                    bool owned=level==0||(completed&(1<<(level-1)))!=0;
                    Check(visible[i]==(owned?style:0),"a receipt never replaces a chapter");
                }
            }
        }
    }

    static void Main(string[] args)
    {
        string root=args[0];local=args[2];
        // Initialize the test's substituted persistentDataPath before invoking Journal.
        Application.root=Path.Combine(local,"stub");
        string Read(string file)=>File.ReadAllText(Path.Combine(root,"arena/data",file));
        var source=JsonDocument.Parse(Read("source.json")).RootElement.GetProperty("cards");
        var mapped=source.EnumerateArray().Where(c=>!c.TryGetProperty("held",out var h)||!h.GetBoolean())
            .ToDictionary(c=>c.GetProperty("code").GetString(),c=>c.GetProperty("id").GetString());
        var reviewed=JsonDocument.Parse(Read("meme-review.json")).RootElement;
        var active=File.ReadLines(Path.Combine(root,"arena/data/effects.jsonl")).Where(s=>s.Length>0)
            .Select(s=>JsonDocument.Parse(s).RootElement.GetProperty("code").GetString()).ToHashSet();
        string Eligible(string code){
            if(!active.Contains(code)||!mapped.ContainsKey(code))return null;
            var card=reviewed.GetProperty(code);
            return card.GetProperty("status").GetString()=="confirmed"&&card.GetProperty("art").GetString()=="match"?mapped[code]:null;
        }
        string json=File.ReadAllText(Path.Combine(root,"unity/MemeDuel/Assets/Resources/AlbumPolicy.json"));
        var rules=new AlbumRules(JsonUtility.FromJson<AlbumPolicy>(json),Eligible);
        var decks=JsonDocument.Parse(Read("decks.json")).RootElement.EnumerateArray().ToDictionary(d=>d.GetProperty("id").GetString());
        Progress(rules,source,active,decks);
        foreach(var p in rules.Policy.prizes){
            var d=decks[p.deck];
            foreach(string side in new[]{"main","extra"})
                foreach(var code in d.GetProperty(side).EnumerateArray())Check(rules.Grade(Eligible(code.GetString()))>=0,"bound deck eligible");
        }
        Policy(rules,json,mapped);
        RecoveredOrders(rules);
        InterruptedOrders(rules);
        UnavailableLedger(rules);
        ConcurrentOrders(rules);
        IncompleteLedger(rules);
        LateWins(rules);
        ShieldedLinks();
        ThemeNames(root);
        QuotedNames(root,args[1]);
        Ledger(rules);
        BusyFile(rules);
        NewerFormat(rules);
        Themes(rules,root);
        Reset("race");
        var bank=new AlbumBank(rules,new First());
        var b=new AlbumBank(rules,new First());
        Parallel.Invoke(()=>bank.Win("only-once"),()=>b.Win("only-once"));
        Check(bank.Read().balance==rules.Policy.win,"concurrent wins");
        Parallel.Invoke(()=>bank.Win("two"),()=>b.Win("three"));
        Check(bank.Read().balance==3*rules.Policy.win,"concurrent independent wins");
        string look=LookTest.Run(root);
        Console.WriteLine($"PASS collection · {rules.Count} cards, {rules.Policy.packs.Length} packs, {checks} checks, 80000 threshold probes · {look}");
    }
}
