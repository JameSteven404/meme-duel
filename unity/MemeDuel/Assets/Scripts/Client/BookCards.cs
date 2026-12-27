using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        const int BookColumns=6,BookPageSize=BookColumns*2;
        // One tile per stable ID. Different finishes and older power ratings
        // share that tile, but each stack keeps its own exchange value.
        readonly struct BookLeaf
        {
            public readonly string id;
            public readonly int index,grade;
            public readonly long count,gifts;
            public long Free=>count-gifts;
            public BookLeaf(string id,int index,int grade,AlbumLedger view)
            {
                this.id=id;this.index=index;this.grade=grade;count=gifts=0;
                foreach(var s in view.stock)if(s.id==id){count+=s.count;gifts+=s.bound;}
            }
        }
        readonly List<BookLeaf> bookLeaves=new List<BookLeaf>();
        readonly List<AlbumStock> bookLayers=new List<AlbumStock>();
        AlbumProgress listedBook;
        int bookOwner,bookGrade=-1,bookCursor,bookLayer;
        string bookFocusId;
        int BookPages=>(bookLeaves.Count+BookPageSize-1)/BookPageSize;
        int BookPageNumber=>bookCursor/BookPageSize;
        AlbumStock BookLayer=>bookLayers.Count==0?null:bookLayers[bookLayer];

        void ResetBookCards()=>FocusBookCard(null);
        void FocusBookCard(string id)
        {
            bookTrade=null;listedBook=null;bookFocusId=id;
            bookLeaves.Clear();bookLayers.Clear();
            bookOwner=bookCursor=bookLayer=0;bookGrade=-1;
        }
        bool BackBookCards()
        {
            if(!BookCardsModal)return false;
            bookTrade=null;
            return true;
        }
        bool LoadBookCards()
        {
            if(bookView==null||bookProgress==null||bookProgress.Version!=bookView.Version){
                bookTrade=null;return false;
            }
            if(bookTrade!=null&&(!BookWritable||bookTrade.version!=bookView.Version)){
                bookTrade=null;
                Tell(BookCopy(BookWritable?"book.cards.changed":"book.cards.readOnly"),5,local:true);
            }
            if(listedBook==bookProgress)return true;
            listedBook=bookProgress;
            var rules=CardAlbum.Rules;
            bookLeaves.Clear();
            int found=-1;
            foreach(var item in bookProgress.All.Cards){
                int grade=rules.Grade(item.id);
                if(grade<0||bookGrade>=0&&grade!=bookGrade||
                   bookOwner==1&&!item.owned||bookOwner==2&&item.owned)continue;
                var leaf=new BookLeaf(item.id,BookIndex(item.id),grade,bookView);
                if(bookOwner==3&&leaf.Free==0)continue;
                if(item.id==bookFocusId)found=bookLeaves.Count;
                bookLeaves.Add(leaf);
            }
            // After removing the last copy under a filter, stay at the nearest
            // remaining slot. Do not carry a pending order to the new card.
            SelectBookLeaf(found>=0?found:Math.Min(bookCursor,bookLeaves.Count-1));
            return true;
        }
        void SelectBookLeaf(int n)
        {
            var prior=BookLayer;
            bookCursor=Math.Max(0,n);
            bookLayer=0;bookLayers.Clear();
            if(n<0)return;
            bookFocusId=bookLeaves[n].id;
            foreach(var s in bookView.stock)if(s.id==bookFocusId)bookLayers.Add(s);
            // Prefer a common finish to a costly one. Never jump from a
            // depleted stack into a second confirmation on another one.
            var value=CardAlbum.Rules.Policy.salvage;
            bookLayers.Sort((a,b)=>{
                int c=(a.Free==0).CompareTo(b.Free==0);
                if(c==0)c=value[a.coat].CompareTo(value[b.coat]);
                if(c==0)c=a.coat.CompareTo(b.coat);
                return c==0?Array.IndexOf(AlbumRules.Powers,a.power).CompareTo(Array.IndexOf(AlbumRules.Powers,b.power)):c;
            });
            if(prior?.id==bookFocusId){
                int old=bookLayers.FindIndex(s=>s.coat==prior.coat&&s.power==prior.power);
                if(old>=0&&bookLayers[old].Free>0)bookLayer=old;
            }
        }
        void FilterBook(int owner,int grade)
        {
            if(bookOwner==owner&&bookGrade==grade)return;
            bookOwner=owner;bookGrade=grade;bookCursor=0;listedBook=null;
            LoadBookCards();
        }
        void TurnBookPage(int next)
        {
            if(next<0||next>=BookPages||next==BookPageNumber)return;
            SelectBookLeaf(Math.Min(next*BookPageSize+bookCursor%BookPageSize,bookLeaves.Count-1));
        }
        void BookCardsKeys()
        {
            bool pending=BookCardsModal;
            if(Input.GetMouseButtonDown(0)||overlay!=Overlay.None||!LoadBookCards())return;
            if(pending&&!BookCardsModal)return; // A stale confirmation cannot open a different card.
            bool Key(KeyCode k)=>Input.GetKeyDown(k);
            bool enter=Key(KeyCode.Return)||Key(KeyCode.KeypadEnter);
            int horizontal=Key(KeyCode.LeftArrow)?-1:Key(KeyCode.RightArrow)?1:0;
            if(BookCardsModal){
                if(enter){FeedbackTap();CommitBookTrade();}
                else if(horizontal!=0&&StepBookQuantity(horizontal))FeedbackFocus();
                return;
            }
            if(Key(KeyCode.F)||Key(KeyCode.R)){
                if(Key(KeyCode.F))FilterBook((bookOwner+1)%4,bookGrade);
                else FilterBook(bookOwner,bookGrade==AlbumRules.Powers.Length-1?-1:bookGrade+1);
                FeedbackFocus();return;
            }
            if(bookLeaves.Count==0){
                if(enter){FeedbackTap();FilterBook(0,-1);}
                return;
            }
            if(enter){FeedbackTap();Inspect(bookLeaves[bookCursor].index);return;}
            if(Key(KeyCode.C)||Key(KeyCode.D)){
                if(OfferBookTrade(Key(KeyCode.D)))FeedbackTap();
                return;
            }
            int before=bookCursor,layer=bookLayer;
            if(Key(KeyCode.PageUp)||Key(KeyCode.PageDown))
                TurnBookPage(BookPageNumber+(Key(KeyCode.PageUp)?-1:1));
            else if(Key(KeyCode.LeftBracket)||Key(KeyCode.RightBracket)){
                if(bookLayers.Count>1)bookLayer=(bookLayer+(Key(KeyCode.LeftBracket)?-1:1)+bookLayers.Count)%bookLayers.Count;
            }else{
                int next=bookCursor+horizontal;
                if(Key(KeyCode.UpArrow))next=bookCursor-BookColumns;
                else if(Key(KeyCode.DownArrow)&&(bookCursor/BookColumns+1)*BookColumns<bookLeaves.Count)
                    next=Math.Min(bookCursor+BookColumns,bookLeaves.Count-1);
                if(next!=bookCursor&&(uint)next<bookLeaves.Count)SelectBookLeaf(next);
            }
            if(before!=bookCursor||layer!=bookLayer)FeedbackFocus();
        }

        void BookCardsRoom()
        {
            bool blocked=Block,modal=BookCardsModal;
            if(!LoadBookCards())return;
            Block=blocked||modal;
            try{
                BookCardFilters();
                if(bookLeaves.Count==0)EmptyBookCards();
                else{
                    DrawBookLeaves();
                    BookCardDetail(bookLeaves[bookCursor]);
                }
            }finally{Block=blocked;}
            if(modal&&BookCardsModal&&!blocked)BookTradePanel();
        }
        void BookCardFilters()
        {
            int x=48;
            for(int i=0;i<4;i++){
                int width=i==0?88:i==1?112:i==2?120:144;
                string label=BookCopy(i==0?"book.cards.all":i==1?"book.cards.owned":i==2?"book.cards.missing":"book.cards.free");
                if(Tab(R(x,208,width,48),label,bookOwner==i))FilterBook(i,bookGrade);
                x+=width+8;
            }
            if(Tab(R(552,208,128,48),BookCopy("book.cards.grades"),bookGrade<0))FilterBook(bookOwner,-1);
            for(int g=0;g<AlbumRules.Powers.Length;g++){
                Rect r=R(688+72*g,208,64,48);
                string power=AlbumRules.Powers[g];
                var color=AlbumTone(g);bool chosen=bookGrade==g;
                G.Place(r,power);
                Border(r,chosen?Color.Lerp(Card,color,.21f):Hot(r)?Lit:Panel,chosen?color:Thin,5,2);
                if(chosen)Box(R(r.x+2,r.y+2,r.width-4,4),color);
                Mid(r,power,18,color);
                if(Hit(r,power))FilterBook(bookOwner,g);
            }
        }
        void EmptyBookCards()
        {
            Border(R(48,272,1504,576),Panel,Thin);
            Racing(780,420,20,Mint);
            Mid(R(240,468,1120,48),BookCopy("book.cards.empty"),27,Ivory);
            Mid(R(240,522,1120,48),BookCopy("book.cards.obtain"),18,Pale,Face.Plain,14);
            if(Button(R(624,604,352,56),BookCopy("book.cards.clear"),Mint))FilterBook(0,-1);
        }
        void DrawBookLeaves()
        {
            int turn=Scroll(R(48,272,920,576),BookPageNumber,BookPages);
            TurnBookPage(Page(R(396,800,224,48),turn,BookPages));
            int start=BookPageNumber*BookPageSize;
            for(int i=0;i<BookPageSize&&i+start<bookLeaves.Count;i++){
                var leaf=bookLeaves[start+i];
                var tile=R(48+156*(i%BookColumns),272+260*(i/BookColumns),140,244);
                bool selected=bookCursor==i+start,hot=Hot(tile),own=leaf.count>0;
                var grade=AlbumTone(leaf.grade);
                string code=db.cards[leaf.index].original.code;
                G.Place(tile,code);
                Border(tile,selected?C(0x1c344b):hot?Lit:Panel,selected?Mint:hot?Ivory:Thin,6,selected?3:1);
                var art=R(tile.x+6,tile.y+6,128,128);
                // Identify the shipped art even with a local crop. ReferenceArt
                // prefers the thumbnail cache and keeps the original for high DPI.
                prints.ReferenceArt(art,leaf.index);
                if(!own&&!selected&&!hot)Box(art,C(0x0a1232,.35f));
                if(selected){
                    Box(R(tile.x+6,tile.y+6,28,28),Mint,3);
                    Chevron(new Vector2(tile.x+20,tile.y+20),1,Ink,6);
                }
                var mark=R(tile.x+12,tile.y+142,44,26);
                Border(mark,Color.Lerp(Night,grade,.09f),Alpha(grade,.62f),4);
                Mid(mark,AlbumRules.Powers[leaf.grade],15,grade);
                Right(R(tile.x+59,tile.y+140,69,30),"×"+leaf.count,19,own?Mint:Mute,Face.Bold,11);
                SummaryText(R(tile.x+12,tile.y+172,116,64),BookName(leaf.id),16,
                    own||selected||hot?Ivory:Pale,Face.Bold,14,TextAnchor.MiddleLeft,true);
                if(Hit(tile,code))SelectBookLeaf(i+start);
            }
            Text(R(48,800,336,48),BookCopy("book.cards.results")+"   "+bookLeaves.Count,17,Pale,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
            Right(R(632,800,336,48),"F   "+BookCopy("book.cards.filter")+"     /     R   "+BookCopy("book.cards.grade"),15,Pale,Face.Bold,12);
        }
        void BookCardFact(int y,string label,long value,Color tone)
        {
            Text(R(1184,y,208,34),label,17,Pale,Face.Plain,TextAnchor.MiddleLeft,false,13,true);
            Right(R(1392,y,136,34),value.ToString(),22,tone,Face.Bold,14);
        }
        void BookCardDetail(BookLeaf leaf)
        {
            var grade=AlbumTone(leaf.grade);
            var card=db.cards[leaf.index];
            string power=AlbumRules.Powers[leaf.grade];
            Border(R(992,208,560,640),Panel,Thin,6);
            Box(R(993,209,558,4),grade,2);
            Text(R(1016,227,254,32),BookCopy("book.cards.grade")+"    "+power,18,grade,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
            Right(R(1272,227,256,32),DuelLanguage.Exact(card.Kind)+"    /    "+card.original.code,17,Pale,Face.Bold,13);
            SummaryText(R(1016,263,512,76),BookName(leaf.id),25,Ivory,Face.Smash,16,TextAnchor.MiddleLeft,true);
            var face=R(1016,344,140,140f*Prints.FaceH/Prints.FaceW);
            Border(Inset(face,-3),Ink,Alpha(grade,.6f),6);
            prints.DrawFace(face,leaf.index,5);
            BookCardFact(342,BookCopy("book.cards.copies"),leaf.count,Ivory);
            BookCardFact(377,BookCopy("book.cards.earned"),leaf.Free,Mint);
            BookCardFact(412,BookCopy("book.cards.gifts"),leaf.gifts,Ivory);
            BookCardFact(447,BookCopy("album.ink")+"  "+power,bookView.ink[leaf.grade],grade);
            bool read=Button(R(1184,496,344,48),BookCopy("book.cards.read")+"    [Enter]",Mint);
            if(read||Hit(face,card.original.code+" / "+BookCopy("book.cards.read"))){Inspect(leaf.index);return;}
            Box(R(1016,566,512,1),Thin);
            BookTradeOptions(leaf);
        }
    }
}
