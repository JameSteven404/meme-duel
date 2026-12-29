using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // These labels are keyed. A term used in the workshop need not mean the
        // same thing as a label in the deck builder. The latter keeps its own save.
#pragma warning disable CS0649
        [Serializable] sealed class BookText { public string key; public string[] values; }
        [Serializable] sealed class BookStrings { public BookText[] lines; }
#pragma warning restore CS0649
        static Dictionary<string,string[]> bookLabels;
        static string BookCopy(string key)
        {
            if(bookLabels==null){
                var file=Resources.Load<TextAsset>("GameArt/book-ui");
                if(!file)throw new InvalidDataException("Thiếu bảng chữ của sổ sưu tầm.");
                try{
                    var source=JsonUtility.FromJson<BookStrings>(file.text);
                    bookLabels=source.lines.ToDictionary(row=>row.key,row=>row.values,StringComparer.Ordinal);
                }finally{Resources.UnloadAsset(file);}
            }
            return bookLabels[key][DuelLanguage.Current];
        }
        internal static Color AlbumTone(int grade)=>grade switch{
            0=>Pale,1=>Sky,2=>Violet,3=>Sun,_=>Ivory
        };
        // A card has one grade wherever it is shown: the one the packs go by, else the one of its print.
        string[] cardGrades;
        string GradeOf(int id)
        {
            if(cardGrades==null){
                cardGrades=Array.ConvertAll(db.cards,c=>c.original.rarity);
                // The library still opens when the pack table does not.
                try{
                    var rules=CardAlbum.Rules;
                    for(int i=0;i<cardGrades.Length;i++){
                        int g=rules.Grade(db.cards[i].original.id);
                        if(g>=0)cardGrades[i]=AlbumRules.Powers[g];
                    }
                }catch(Exception e){Debug.LogWarning("Sổ sưu tầm · "+e.Message);}
            }
            return cardGrades[id];
        }
        int BookIndex(string id)
        {
            int i=db.Id(id);
            return i>=0&&!db.cards[i].original.held&&db.cards[i].original.id==id?i:-1;
        }
        string BookName(string id)
        {
            int i=BookIndex(id);
            return i>=0?db.Shown(i):id;
        }
        string BookPackTitle(string key)
        {
            foreach(var p in CardAlbum.Rules.Policy.packs)
                if(p.key==key)return DuelLanguage.Exact(p.label);
            return key;
        }

        enum BookPage { Packs, Cards, Records }
        BookPage bookPage;
        AlbumLedger bookView;
        AlbumProgress bookProgress;
        bool BookWritable {get;set;}
        string bookProblem;
        static string BookLocked(string key)=>Journal.ViewOnly?DuelLanguage.Exact(Journal.ViewOnlyText):BookCopy(key);
        int recordPick;
        const int RecordRows=5;
        bool BookBusy=>bookPage==BookPage.Packs?PackOverlay:
            bookPage==BookPage.Cards&&BookCardsModal;

        bool ReloadBook()
        {
            try{
                var current=CardAlbum.Read();
                if(bookProgress==null||current.Version!=bookProgress.Version)
                    bookProgress=CardAlbum.Progress(current,db.cards);
                bookView=current;
                BookWritable=!Journal.ViewOnly&&!Journal.NeedsRecovery(AlbumBank.FileKey);
                bookProblem=null;
                recordPick=Mathf.Clamp(recordPick,0,Math.Max(0,current.history.Count-1));
                return true;
            }catch(Exception e){
                BookWritable=false;
                bookProblem=AlbumBank.Problem(e);
                Debug.LogWarning("Sổ sưu tầm · "+e.Message);
                return false;
            }
        }
        // A failed refresh after a committed change must not ask the player
        // to pay a second time. The persisted opening can always be revisited.
        bool CommitBook(Action action)
        {
            if(!BookWritable||bookProblem!=null)return false;
            var version=bookView.Version;
            try{action();}
            catch(Exception e){
                Debug.LogWarning("Sổ sưu tầm · "+e.Message);
                if(ReloadBook())Tell(BookCopy(bookView.Version!=version?"book.changed":"book.noWrite"),5,local:true);
                return false;
            }
            if(ReloadBook())return true;
            bookProblem="book.committed";
            return false;
        }
        void OpenBook()
        {
            ClearBook();
            bookPage=BookPage.Packs;
            Change(Place.Book);
            if(ReloadBook())PreparePacks();
        }
        void ClearBook()
        {
            ClosePackReveal();ResetPackDesk();ResetBookCards();
            previewOpening=null;previewCards=null;
            bookView=null;bookProgress=null;bookProblem=null;BookWritable=false;recordPick=0;
        }
        void FinishPackReveal()
        {
            ClosePackReveal();
            if(bookPage==BookPage.Packs)ReloadBook();
        }
        void GoBookCard(string id)
        {
            if(BookIndex(id)<0||CardAlbum.Rules.Grade(id)<0)return;
            bookPage=BookPage.Cards;
            ResetBookCards();FocusBookCard(id);
        }
        void BookSelect(BookPage target)
        {
            if(target==bookPage)return;
            if(localNotice)toastEnd=0;
            if(!ReloadBook())return;
            bookPage=target;
            if(target==BookPage.Cards)ResetBookCards();
            if(target==BookPage.Records)recordPick=0;
        }
        void LeaveBook()
        {
            if(bookProblem==null){
                if(InPackReveal){BackPackReveal();return;}
                if(bookPage==BookPage.Cards&&BackBookCards())return;
                if(bookPage==BookPage.Packs&&PackOverlay){BackPackDesk();return;}
            }
            Home();
        }
        void BookKeys()
        {
            if(Input.GetMouseButtonDown(0))return;
            if(bookProblem!=null){
                if(Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.KeypadEnter))OpenBook();
                return;
            }
            if(InPackReveal){PackRevealKeys();return;}
            if(!BookBusy&&Input.GetKeyDown(KeyCode.Tab)){
                int step=Input.GetKey(KeyCode.LeftShift)||Input.GetKey(KeyCode.RightShift)?2:1;
                FeedbackTap();BookSelect((BookPage)(((int)bookPage+step)%3));return;
            }
            if(bookPage==BookPage.Cards)BookCardsKeys();
            else if(bookPage==BookPage.Packs)PackDeskKeys();
            else if(bookView.history.Count>0){
                int delta=Input.GetKeyDown(KeyCode.PageUp)?-RecordRows:Input.GetKeyDown(KeyCode.PageDown)?RecordRows:
                    Input.GetKeyDown(KeyCode.UpArrow)?-1:Input.GetKeyDown(KeyCode.DownArrow)?1:0;
                if(delta!=0)MoveRecord(delta);
                else if(Input.GetKeyDown(KeyCode.Return)||Input.GetKeyDown(KeyCode.KeypadEnter)){
                    FeedbackTap();ReplayRecord(recordPick);
                }
            }
        }
        static readonly string[] bookTabs={"book.packs","book.cardsTab","book.records"};
        void BookRoom()
        {
            if(bookProblem==null&&InPackReveal){PackRevealRoom();return;}
            bool blocked=Block;
            try{
                Block=blocked||bookProblem==null&&BookBusy;
                Header(BookCopy("book.title"));
                if(page!=Place.Book)return;
                if(bookProblem!=null){
                    Box(R(404,298,792,264),Panel,4);
                    Text(R(444,320,712,112),BookCopy(bookProblem),23,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,16,true);
                    if(Button(R(536,455,244,62),BookCopy("book.retry"),Mint,true,19))OpenBook();
                    else if(Button(R(812,455,244,62),BookCopy("book.home"),null,true,19))Home();
                    return;
                }
                var wallet=R(922,32,300,48);
                Border(wallet,C(0x0c1329),Thin,6);
                Text(R(940,32,117,48),BookCopy("album.fish"),17,Pale,Face.Bold,TextAnchor.MiddleLeft,false,12,true);
                CostTag(R(1064,32,140,48),bookView.balance);
                for(int i=0;i<bookTabs.Length;i++){
                    bool selected=i==(int)bookPage;
                    var tab=R(48+228*i,128,216,60);
                    string caption=BookCopy(bookTabs[i]);
                    Color fill=selected?Band:Hot(tab)?Lit:Panel;
                    Border(tab,fill,selected?Mint:Thin,5,selected?2:1);
                    MenuSymbol(i==0?14:i==1?0:5,tab.x+35,tab.center.y,selected?Mint:Mute,fill);
                    Text(R(tab.x+65,tab.y+3,tab.width-75,54),caption,19,selected?Ivory:Pale,Face.Bold,TextAnchor.MiddleLeft,true,13,true);
                    string tag="book/tab/"+i;
                    G.Place(tab,tag);
                    if(Hit(tab,tag)){BookSelect((BookPage)i);return;}
                }
                if(!BookWritable){
                    Text(R(754,130,798,56),BookLocked("book.backup"),18,Sun,Face.Bold,TextAnchor.MiddleRight,true,13,true);
                }else{
                    int covered=bookProgress.All.Collected,all=bookProgress.All.Total;
                    Text(R(902,128,298,48),BookCopy("book.owned"),17,Pale,Face.Bold,TextAnchor.MiddleRight,false,12,true);
                    Right(R(1214,124,123,54),covered+" / "+all,29,Mint,Face.Number,18);
                    Box(R(1356,148,196,10),Band,5);
                    if(covered>0)Box(R(1356,148,196f*covered/all,10),Mint,5);
                }
                Block=blocked;
                if(bookPage==BookPage.Packs)PackDeskRoom();
                else if(bookPage==BookPage.Cards)BookCardsRoom();
                else BookRecords();
            }finally{Block=blocked;}
        }

        void MoveRecord(int delta)
        {
            int next=Mathf.Clamp(recordPick+delta,0,bookView.history.Count-1);
            if(next!=recordPick){recordPick=next;FeedbackFocus();}
        }
        void ReplayRecord(int index)
        {
            recordPick=index;
            BeginPackReveal(bookView.history[bookView.history.Count-1-index],true);
        }
        // Pick three different cards from this exact receipt. When one
        // appears twice, keep its best finish, then the earlier occurrence.
        AlbumOpening previewOpening;
        int[] previewCards;
        void PreviewRecord(AlbumOpening line)
        {
            if(previewOpening==line)return;
            previewOpening=line;
            previewCards=Enumerable.Range(0,line.cards.Length)
                .OrderByDescending(i=>Array.IndexOf(AlbumRules.Powers,line.cards[i].power))
                .ThenByDescending(i=>line.cards[i].coat)
                .GroupBy(i=>line.cards[i].id).Select(g=>g.First()).Take(3).ToArray();
        }
        static string OpeningDate(AlbumOpening line)=>
            new DateTime(line.utc,DateTimeKind.Utc).ToLocalTime()
                .ToString("dd/MM/yyyy   HH:mm",System.Globalization.CultureInfo.InvariantCulture);

        bool RecordRow(AlbumOpening line,int index,float y)
        {
            var rect=R(48,y,540,98);
            bool active=index==recordPick;
            Border(rect,active?Lit:Hot(rect)?Card:Panel,active?Mint:Thin,5,active?2:1);
            int offer=Array.FindIndex(packShelf,s=>s.pack.key==line.pack);
            if(offer<0)MenuSymbol(14,97,rect.center.y,Mint,Night);
            else PackWrapper(69,rect.y+11,52,packShelf[offer],WrapperTone(offer));
            Text(R(144,y+8,389,42),BookPackTitle(line.pack),22,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
            Text(R(144,y+50,250,36),OpeningDate(line),16,Pale);
            Right(R(398,y+50,127,36),"× "+line.quantity,19,active?Mint:Pale,Face.Bold,14);
            Chevron(new Vector2(555,y+49),1,active?Mint:Mute,8);
            string tag="book/record/"+index;
            G.Place(rect,tag);
            if(!Hit(rect,tag))return false;
            if(active)ReplayRecord(index);else recordPick=index;
            return true;
        }

        void ReceiptPanel(AlbumOpening line)
        {
            PreviewRecord(line);
            var cards=line.cards;
            var tone=AlbumTone(Array.IndexOf(AlbumRules.Powers,cards[previewCards[0]].power));
            Box(R(608,206,944,640),Color.Lerp(Panel,tone,.035f),4);
            Box(R(633,229,5,76),tone,3);
            Text(R(658,219,628,60),BookPackTitle(line.pack),30,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,17,true);
            Text(R(658,275,640,38),string.Format(BookCopy("book.order"),line.quantity,cards.Length),
                18,Pale,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
            Text(R(1306,228,214,36),BookCopy("book.spent"),16,Pale,Face.Bold,TextAnchor.MiddleRight,false,12,true);
            CostTag(R(1330,267,190,46),line.cost);
            Box(R(632,326,896,1),Thin);
            if(Event.current.type==EventType.Repaint){
                for(int side=-1;side<=1;side+=2){
                    float x=1080+side*410;
                    Diamond(x,476,20,tone);
                    Diamond(x,476,13,Panel);
                    Box(R(x-1,367,2,89),Alpha(tone,.4f));
                    Box(R(x-1,496,2,89),Alpha(tone,.4f));
                }
            }
            for(int j=0;j<previewCards.Length;j++){
                int at=previewCards[j];
                var card=cards[at];
                int grade=Array.IndexOf(AlbumRules.Powers,card.power);
                float x=1080+(j-(previewCards.Length-1)*.5f)*267;
                var area=R(x-82,351,164,243);
                if(Hot(area))Box(Inset(area,-10),Alpha(Ivory,.34f),9);
                PackPrint(area,card,grade,true);
                Border(R(x-30,574,60,32),Ink,AlbumTone(grade),4,2);
                Mid(R(x-30,574,60,32),card.power,16,AlbumTone(grade));
                string tag="book/highlight/"+at;
                G.Place(area,tag);
                if(Hit(area,tag)){
                    BeginPackReveal(line,true);
                    if(reveal!=null){reveal.Results();PackCard(reveal,at);}
                    return;
                }
            }
            for(int g=0;g<4;g++){
                int count=0;
                foreach(var card in cards)if(card.power==AlbumRules.Powers[g])count++;
                var band=R(640+224*g,634,208,50);
                Border(band,Ink,count>0?Alpha(AlbumTone(g),.55f):Band,5);
                Mid(band,AlbumRules.Powers[g]+"   × "+count,20,count>0?AlbumTone(g):Steel,Face.Bold,14);
            }
            Text(R(640,710,475,104),BookCopy("book.replayNote"),18,Pale,Face.Plain,TextAnchor.MiddleLeft,true,14,true);
            if(Button(R(1130,724,390,76),BookCopy("book.replay"),Mint,true,21,true))ReplayRecord(recordPick);
        }

        void BookRecords()
        {
            var history=bookView.history;
            if(history.Count==0){
                MenuSymbol(14,800,380,Mint,Ink);
                Text(R(300,420,1000,70),BookCopy("book.empty"),26,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,18,true);
                if(Button(R(646,526,308,66),BookCopy("book.packs"),Sun,true,20,true))BookSelect(BookPage.Packs);
                return;
            }
            int first=recordPick/RecordRows*RecordRows,pages=(history.Count+RecordRows-1)/RecordRows;
            int turn=Scroll(R(48,206,540,638),first/RecordRows,pages)*RecordRows;
            if(turn!=first){MoveRecord(turn-first);return;}
            for(int i=first;i<Math.Min(first+RecordRows,history.Count);i++)
                if(RecordRow(history[history.Count-1-i],i,206+112*(i-first)))return;
            if(history.Count>RecordRows){
                if(Arrow(R(48,788,56,56),-1,first>0))MoveRecord(-RecordRows);
                Mid(R(108,788,420,56),(1+first/RecordRows)+" / "+pages,20,Ivory);
                if(Arrow(R(532,788,56,56),1,first+RecordRows<history.Count))MoveRecord(RecordRows);
            }
            ReceiptPanel(history[history.Count-1-recordPick]);
        }
    }
}
