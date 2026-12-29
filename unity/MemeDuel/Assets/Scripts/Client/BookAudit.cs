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
        // What lies face down has no grade on it. Only the first pack, which is open, may show its own.
        IEnumerator NoGrades(string what,int open=-1)
        {
            var told=new List<string>();
            void Hear(string source,string text,Rect area,GUIStyle style){if(Array.IndexOf(AlbumRules.Powers,text)>=0)told.Add(text);}
            G.Drawn+=Hear;yield return Drawn;yield return Drawn;G.Drawn-=Hear;
            Verify(told.TrueForAll(t=>open>=2&&t==AlbumRules.Powers[open]),what+" tells "+string.Join(" ",told));
        }
        IEnumerator BookSettle()
        {
            for(int i=0;i<36&&PackRevealBusy;i++)yield return Drawn;
            Verify(!PackRevealBusy,"pack animation settled");
            float impact=reveal.land-reveal.start,expected=reveal.due-reveal.start;
            Verify(impact+.0005f>=expected&&impact<=expected+.035f,"pack cue lands on the first available frame");
            if(reveal.accent>=0&&expected<.1f)Verify(impact<.080f,"draw cue within two frames at 30 fps");
            Debug.Log("Pack cue • "+reveal.accent+" • "+Mathf.RoundToInt(impact*1000)+" ms");
            yield return Drawn;
        }

        // This route clicks the actual controls. Only the test receipts and
        // random seed are fixtures. Nothing is granted during playback.
        IEnumerator BookTour()
        {
            Verify(isAudit&&AudioListener.volume==0,"muted QA only");
            var prior=audioBus.Heard;
            var sound=new List<(int frame,float time,string kind)>();
            try{
                audioBus.Heard=kind=>sound.Add((frame,uiTime,kind));
                yield return BookRoute();
                foreach(string cue in new[]{"flip","draw","reveal"})
                    Verify(sound.Any(s=>s.kind==cue),"missing pack cue "+cue);
                foreach(string cue in new[]{"linkup","succeed"})
                    Verify(sound.Count(s=>s.kind==cue)==1,"one trade cue "+cue);
                if(recording)foreach(var trade in sound.Where(s=>s.kind=="linkup"||s.kind=="succeed"))
                    Verify(!sound.Any(s=>s.frame==trade.frame&&s.kind=="tap"),"no button layered over trade");
            }finally{
                audioBus.Heard=prior;
                File.WriteAllLines(Path.Combine(audit,"book-audio.tsv"),sound.Select(s=>
                    s.frame+"\t"+Mathf.RoundToInt(s.time*1000)+"\t"+s.kind));
            }
        }

        IEnumerator BookRoute()
        {
            Verify(isAudit&&page==Place.Home&&Newcomer&&!DuelStage.AllDecor&&
                Path.GetFullPath(Journal.Root)==Path.Combine(audit,"profile")&&!Journal.Has(AlbumBank.FileKey),
                "book tour requires a fresh private player profile");
            bank=new AlbumBank(ReadAlbumRules(),new System.Random(607));
            var policy=bank.Rules.Policy;
            int target=checked(policy.price*(policy.box+2));
            if(!recording){
                yield return Press(BookCopy("book.title"));
                Verify(page==Place.Book&&BookWritable&&bookView.balance==0,"empty collection");
                yield return Observe("empty");
                yield return Press("book/tab/2");
                Verify(bookView.history.Count==0,"empty history");
                yield return Observe("empty-history");
                yield return Press(BookCopy("book.packs"));
                Verify(bookPage==BookPage.Packs,"back from empty history");
                yield return Press(BookCopy("book.play"));
                Verify(page==Place.Setup&&!Journal.Has(AlbumBank.FileKey),"no-cost route to a free duel");
                Home();yield return Frames(12);
            }
            for(int i=0;i<100&&bank.Read().balance<target;i++)bank.Win("fixture/album/"+i);
            int initial=bank.Read().balance;
            Verify(initial>=target&&bank.Read().stock.Count==0,"starting test receipts");
            filmingMatch=recording;
            Mark("Sảnh · Hồ sơ thử có sẵn Cá khô");
            yield return Observe("lobby",50);
            yield return Press(BookCopy("book.title"));
            Verify(page==Place.Book&&bookView.balance==initial&&BookWritable,"collection from lobby");
            yield return Observe("common",40);
            Mark("Hẻm mèo · Xem lá và tỉ lệ trước khi mở");
            yield return Press("book/pack/1");
            Verify(PackNow.pack.key=="meo"&&!chooseBox,"cat pack selected");
            yield return Observe("featured",34);
            yield return Press(BookCopy("book.contents"));
            Verify(packSheet==PackSheet.Contents,"cat card pool");
            yield return Observe("contents",58);
            if(recording)yield return Press(BookCopy("book.close"));
            else{
                var entry=db.cards[PackList[1]].original;
                yield return Press("book/pool/"+entry.code);
                Verify(overlay==Overlay.Inspect&&inspectId==PackList[1]&&packSheet==PackSheet.Contents,"read a card of the list in place");
                yield return Observe("list-read");
                Back();yield return Drawn;
                Verify(overlay==Overlay.None&&packSheet==PackSheet.Contents&&packPick==1&&poolPick==1,"back to the same card of the list");
                yield return Press(BookCopy("book.close"));
                GoBookCard(entry.id);yield return Drawn;
                Verify(bookPage==BookPage.Cards&&bookFocusId==entry.id&&!PackOverlay,"the same card in the collection");
                yield return Press(BookCopy("book.cards.read")+"    [Enter]");
                Verify(overlay==Overlay.Inspect,"read a card without owning it");
                yield return Observe("inspect");
                Back();yield return Drawn;
                yield return Press("book/tab/0");
                Verify(packPick==1&&bookView.Version==bank.Read().Version,"kept selected pack");
            }
            yield return Press(BookCopy("book.rates"));
            Verify(packSheet==PackSheet.Rates,"real odds panel");
            yield return Observe("rates",81);
            yield return Press(BookCopy("book.close"));
            yield return Press("book/box");
            yield return Observe("box",38);
            if(!recording){
                var prior=bookView.Version;
                yield return Press(BookCopy("book.open"));
                yield return Press(BookCopy("book.cancel"));
                Verify(!PackOverlay&&bank.Read().Version==prior,"cancel box is free");
            }
            Mark("Mở hộp · Xác nhận số lá và số dư");
            yield return Press(BookCopy("book.open"));
            Verify(packOrder.HasValue&&packOrder.Value.Quantity==policy.box&&bank.Read().balance==initial,"box quote");
            yield return Observe("quote",74);
            yield return Press(BookCopy("book.pay"));
            int cost=policy.price*policy.box;
            int count=policy.box*policy.size;
            int balance=initial-cost;
            Verify(InPackReveal&&PackRevealIndex==0&&PackRevealShown==0&&bookView.balance==balance&&
                bookView.history.Count==1&&bookView.stock.Sum(s=>s.Free)==count,"box committed once before revealing");
            var receipt=bookView.history[0];
            var saved=bookView.Version;
            ConfirmPack();
            Verify(bank.Read().Version==saved&&receipt.cost==cost,"second submit ignored");
            Mark("Gói đầu tiên · Bóc gói và lật từng lá");
            yield return Observe("seal",43);
            yield return NoGrades("a sealed pack");
            yield return Press("reveal/open");yield return BookSettle();
            Verify(PackRevealShown==0&&!reveal.Sealed,"seal opens without flipping");
            yield return Observe("sealed-cards",24);
            yield return NoGrades("cards that lie face down");
            yield return Press("reveal/next");yield return BookSettle();
            Verify(PackRevealShown==1,"first card");
            yield return Observe("first",22);
            yield return Press("reveal/card/4");yield return BookSettle();
            Verify(PackRevealShown==2&&reveal.shown[4],"pick an unturned card");
            yield return Observe("picked",34);
            yield return Press("reveal/fast");yield return BookSettle();
            Verify(PackRevealShown==policy.size&&bank.Read().Version==saved,"whole pack");
            yield return Observe("first-pack",50);
            if(!recording){
                // Back, the summary and Done share one corner. The settings of the book lie under it.
                yield return Press("reveal/focus");
                Verify(PackRevealDetail>=0,"read a turned card");
                yield return HitTwice(Control("reveal/back"),"close the card");
                Verify(PackRevealIndex==0&&PackRevealDetail<0&&!PackRevealSummary,"a double click on Back keeps the other packs sealed");
                yield return HitTwice(Control("reveal/summary"),"summary");
                Verify(PackRevealSummary,"a double click opens the summary and leaves it open");
                yield return HitTwice(Control("reveal/done"),"done");
                Verify(!InPackReveal&&overlay==Overlay.None,"a double click on Done opens no settings");
                BeginPackReveal(receipt,false);yield return Drawn;
                yield return Press("reveal/fast");yield return BookSettle();
            }
            Mark("Bỏ qua tới gói có SR hoặc UR");
            int next=reveal.NextRare;
            Verify(next>0,"box still has a rare pack");
            yield return Press("reveal/skip");
            Verify(PackRevealIndex==next&&reveal.Sealed,"skip to a real rare pack");
            yield return Observe("skip",27);
            yield return NoGrades("the next sealed pack",reveal.best[0]);
            yield return Press("reveal/fast");yield return BookSettle();
            yield return Observe("next-pack",46);
            Mark("Tổng kết cả hộp · Lọc các lá hiếm");
            yield return Press("reveal/summary");
            Verify(PackRevealSummary&&reveal.length==count&&reveal.totals.Sum()==count,"including skipped packs");
            yield return Observe("summary",36);
            int high=Array.FindLastIndex(reveal.totals,n=>n>0);
            yield return Press("reveal/filter/"+(high+1));
            Verify(reveal.filter==high&&reveal.length==receipt.cards.Count(c=>c.power==AlbumRules.Powers[high]),"actual grade filter");
            yield return Observe("rare",58);
            yield return Press("reveal/inspect");
            Verify(PackRevealDetail>=0,"show rare print");
            yield return Observe("detail",54);
            yield return Press("reveal/back");
            yield return Press("reveal/done");
            Verify(!InPackReveal&&bank.Read().Version==saved,"reveals never re-roll");
            Mark("Lịch sử · Xem lại miễn phí");
            yield return Press("book/tab/2");
            Verify(bookPage==BookPage.Records&&bookView.history.Count==1,"single opening in history");
            yield return Observe("history",65);
            if(!recording){
                int at=previewCards[0];
                yield return Press("book/highlight/"+at);
                Verify(reveal.replay&&PackRevealDetail==at&&PackRevealSummary,"inspect a highlight from this receipt");
                Back();Back();yield return Drawn;
                Verify(!InPackReveal&&bank.Read().Version==saved,"closing the highlight is free");
            }
            yield return Press(BookCopy("book.replay"));
            Verify(reveal.replay&&JsonUtility.ToJson(bookView.history[0])==JsonUtility.ToJson(receipt),"saved replay");
            yield return Observe("replay",23);
            yield return Press("reveal/fast");yield return BookSettle();
            yield return Observe("replayed",36);
            // The seeded opening includes several ordinary copies of MM-06.
            // Derive the test stack from the receipt, not a separate award.
            int trade=Array.FindIndex(receipt.cards,0,policy.size,c=>c.power=="N"&&c.coat==0&&
                bookView.Stack(c.id,c.power,c.coat).Free>=4);
            Verify(trade>=0,"spare copies from the first pack");
            var spare=receipt.cards[trade];
            yield return Press("reveal/card/"+trade);
            Verify(PackRevealDetail==trade,"inspect original copy");
            yield return Observe("spare",37);
            yield return Press("reveal/book");
            Verify(!InPackReveal&&bookPage==BookPage.Cards&&bookFocusId==spare.id&&bank.Read().Version==saved,
                "from history to exact card, no second charge or cards");
            Mark("Thẻ của tôi · Đổi bản dư lấy mực in");
            yield return Observe("owned",48);
            yield return BookTradeTour(spare);
            Verify(bank.Read().balance==balance&&bookView.history.Count==1,"no charge for craft or replay");
            if(!recording){
                yield return BookLanguageTour();
                yield return BookStaleOrder();
            }
            if(bookPage!=BookPage.Records)yield return Press("book/tab/2");
            yield return Observe("receipt",44);
            yield return Press("Trước",0);
            Verify(page==Place.Home&&bookView==null&&!InPackReveal&&!BookCardsModal,"book closed cleanly");
            yield return Observe("end",40);
            filmingMatch=false;
            if(!recording){
                yield return BookGrades();
                yield return BookRecoveryTest();
                Debug.Log("Book PASS • "+count+" cards • "+clicks+" clicks • "+DuelLanguage.Codes.Length+" languages");
            }
        }

        // The prints of these two were made with another grade than the packs give them.
        IEnumerator BookGrades()
        {
            var draw=G.Drawn;
            var words=new HashSet<string>();
            try{
                G.Drawn=(label,text,area,style)=>{draw?.Invoke(label,text,area,style);words.Add(text);};
                foreach(var (code,grade) in new[]{("AH-20","UR"),("MM-02","N")}){
                    int id=db.Id(code);
                    string print=db.cards[id].original.rarity;
                    Verify(print!=grade,"a print of another grade "+code);
                    OpenLibrary(false);libraryRoom.SearchForMovie(code);yield return Drawn;
                    words.Clear();yield return Press("Phóng to");
                    Verify(libraryRoom.Showing(id)&&words.Contains(grade)&&!words.Contains(print),"grade in the library "+code);
                    Snap("grade-library-"+code);
                    Home();OpenBook();GoBookCard(db.cards[id].original.id);
                    yield return Drawn;words.Clear();yield return Drawn;
                    Verify(words.Contains(BookCopy("book.cards.grade")+"    "+grade),"grade in the book "+code);
                    Snap("grade-book-"+code);
                    Inspect(id);yield return Drawn;
                    Verify(words.Any(w=>w.StartsWith(code+"    /    "+grade+"    /",StringComparison.Ordinal)),"grade in the reader "+code);
                    Back();Home();yield return Drawn;
                }
            }finally{G.Drawn=draw;}
        }

        IEnumerator BookTradeTour(AlbumCard spare)
        {
            var before=bookView.Version;
            int prior=bookView.Owned(spare.id);
            string salvage=BookCopy("book.cards.salvage")+"    [D]";
            yield return Press(salvage);
            Verify(BookCardsModal&&bookTrade.Salvage&&bookTrade.available>=4&&bookTrade.leaf.id==spare.id,"correct stack");
            if(!recording){
                yield return Press(BookCopy("book.cards.cancel")+"    [Esc]");
                Verify(!BookCardsModal&&bank.Read().Version==before,"cancel dismantling");
                yield return Press(salvage);
            }
            int copies=(PackRules.craft+bookTrade.price-1)/bookTrade.price;
            for(int i=1;i<copies;i++)yield return Press("+");
            int gained=copies*bookTrade.price;
            Verify(bookTrade.quantity==copies&&bookTrade.Change==gained&&bookTrade.Copies==prior-copies,"trade preview");
            yield return Observe("salvage",69);
            yield return Press(BookCopy("book.cards.breakOk")+"    [Enter]");
            Verify(!BookCardsModal&&bookView.Owned(spare.id)==prior-copies&&bookView.ink[0]==gained,"only the free stack was reduced");
            CommitBookTrade();
            Verify(bank.Read().Version==bookView.Version&&bookView.revision==before.revision+1,"no repeated dismantling");
            yield return Observe("ink",45);
            Mark("Chế một lá còn thiếu bằng mực cùng bậc");
            yield return Press("N");
            yield return Press(BookCopy("book.cards.missing"));
            Verify(bookLeaves.Count>0&&bookOwner==2&&bookGrade==0&&bookLeaves.All(b=>b.count==0&&b.grade==0),"filtered missing cards");
            var chosen=bookLeaves[Math.Min(1,bookLeaves.Count-1)];
            yield return Press(db.cards[chosen.index].original.code);
            Verify(bookFocusId==chosen.id,"select a missing card");
            yield return Observe("missing-card",39);
            yield return Press(BookCopy("book.cards.craft")+"    [C]");
            Verify(BookCardsModal&&!bookTrade.Salvage&&bookTrade.leaf.id==chosen.id,"craft review");
            yield return Observe("craft",70);
            yield return Press(BookCopy("book.cards.makeOk")+"    [Enter]");
            Verify(bookView.Owned(chosen.id)==1&&bookView.ink[0]==gained-PackRules.craft&&
                bookView.revision==before.revision+2&&!bookLeaves.Any(c=>c.id==chosen.id),"new print leaves missing filter");
            yield return Observe("crafted",45);
            yield return Press(BookCopy("book.cards.owned"));
            yield return Press(BookCopy("book.cards.grades"));
            Verify(bookLeaves.Count==bookProgress.All.Collected&&bookLeaves.Any(c=>c.id==chosen.id),"owned cards after crafting");
            yield return Observe("collection",56);
        }

        IEnumerator BookStaleOrder()
        {
            // Another window changes the wallet while the player is reading the confirmation.
            yield return Press("book/tab/1");
            yield return Press(BookCopy("book.cards.free"));
            yield return Press(BookCopy("book.cards.salvage")+"    [D]");
            var order=bookTrade;
            Verify(order!=null&&order.Salvage,"start a second sale");
            var other=new AlbumBank(bank.Rules,new System.Random(29));
            Verify(other.Win("fixture/book/other"),"other window receipt");
            var expected=other.Read();
            yield return Press(BookCopy("book.cards.breakOk")+"    [Enter]");
            Verify(!BookCardsModal&&bookView.Version==expected.Version&&bookView.Owned(order.leaf.id)==order.leaf.count&&
                other.Read().Version==expected.Version,"stale sale never consumes a card");
            yield return Observe("stale-trade");
            yield return Press("book/tab/0");
            var v=bookView.Version;
            PackDeskKey(KeyCode.R);yield return Drawn;
            Verify(packSheet==PackSheet.Rates,"keyboard to rates");
            Back();PackDeskKey(KeyCode.I);yield return Drawn;
            Verify(packSheet==PackSheet.Contents,"keyboard to list");
            Back();PackDeskKey(KeyCode.Alpha1);PackDeskKey(KeyCode.Return);yield return Drawn;
            Verify(packOrder?.Quantity==1,"single selected");
            PackDeskKey(KeyCode.Return);yield return Drawn;
            Verify(InPackReveal&&bookView.history.Count==2&&bookView.revision==v.revision+1&&
                bookView.balance==expected.balance-PackRules.price,"paid for one single");
            var single=bookView.Version;
            PackRevealKey(KeyCode.Space);yield return BookSettle();
            Verify(PackRevealShown==PackRules.size,"fast key");
            Back();yield return Drawn;
            Verify(PackRevealSummary&&reveal.length==PackRules.size,"escape to full receipt");
            Back();yield return Drawn;
            Verify(!InPackReveal&&bank.Read().Version==single,"escape without another debit");
        }

        IEnumerator BookLanguageTour()
        {
            // Measure the final IMGUI styles, including the actual regional font.
            var prior=G.Drawn;
            var measurement=new GUIContent();
            var overflow=new SortedSet<string>();
            var labels=new SortedSet<string>();
            string room="",language=DuelLanguage.Code;
            var before=bookView.Version;
            G.Drawn=(source,rendered,area,style)=>{
                prior?.Invoke(source,rendered,area,style);
                if(string.IsNullOrWhiteSpace(rendered)||area.yMax<=0||area.yMin>=900||area.xMax<=0||area.xMin>=1600)return;
                string row=DuelLanguage.Code+"\t"+room+"\t"+rendered.Replace("\n"," ");
                labels.Add(row);
                measurement.text=rendered;
                float have=style.wordWrap?area.height:area.width;
                float need=style.wordWrap?style.CalcHeight(measurement,area.width):style.CalcSize(measurement).x;
                if(need>have+1.5f)overflow.Add(row+"\t"+style.fontSize+"\t"+Mathf.CeilToInt(need)+" / "+Mathf.FloorToInt(have));
            };
            try{
                foreach(string code in DuelLanguage.Codes){
                    Verify(DuelLanguage.Select(code),"switch book language "+code);
                    room="packs";BookSelect(BookPage.Packs);SelectPack(1);chooseBox=false;yield return Drawn;
                    Verify(controls.Any(v=>v.label==BookCopy("book.rates")),"local rates button "+code);
                    if(!DuelLanguage.Native)Verify(PackRules.packs.All(p=>BookPackTitle(p.key)!=p.label),"pack names "+code);
                    Snap("packs-"+code,true);
                    room="rates";SetPackSheet(PackSheet.Rates);yield return Drawn;
                    room="list";SetPackSheet(PackSheet.Contents);yield return Drawn;BackPackDesk();
                    room="confirm";RequestPack();yield return Drawn;BackPackDesk();
                    room="short";chooseBox=true;yield return Drawn;
                    room="cards";BookSelect(BookPage.Cards);yield return Drawn;
                    Verify(BookPages>1&&bookLeaves.Count==bank.Rules.Count,"whole catalogue "+code);
                    for(int p=1;p<BookPages;p++){TurnBookPage(p);yield return Drawn;}
                    FilterBook(3,-1);yield return Drawn;
                    Snap("cards-"+code,true);
                    room="salvage";Verify(OfferBookTrade(true),"sale confirmation "+code);yield return Drawn;
                    Verify(BackBookCards(),"cancel "+code);
                    room="history";BookSelect(BookPage.Records);yield return Drawn;
                    room="seal";ReplayRecord(0);yield return Drawn;
                    room="summary";Back();yield return Drawn;
                    room="detail";PackRevealKey(KeyCode.Return);yield return Drawn;
                    Snap("print-"+code,true);
                    Back();Back();yield return Drawn;
                    Verify(!InPackReveal&&bookView.Version==before,"language tour is read only "+code);
                    foreach(string problem in new[]{"book.version","book.damaged","book.unavailable"}){
                        room=bookProblem=problem;yield return Drawn;
                    }
                    // What can be pressed next is what the last frame drew.
                    bookProblem=null;yield return Drawn;
                }
            }finally{
                G.Drawn=prior;
                DuelLanguage.Select(language);
                File.WriteAllLines(Path.Combine(audit,"book-sizes.tsv"),overflow);
                File.WriteAllLines(Path.Combine(audit,"book-labels.tsv"),labels);
            }
            Verify(overflow.Count==0,"book text overflow: "+string.Join(" | ",overflow.Take(4)));
        }
    }
}
