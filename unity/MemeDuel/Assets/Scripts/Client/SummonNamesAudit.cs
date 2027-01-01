using System;
using System.Collections;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using UnityEngine;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        static readonly Regex borrowedNames=new Regex(
            @"\b(?:Độ hot|Khẩu chiến|Hậu chiến|Đăng meme|Xưởng chế|Bộ phụ|Giao tranh|(?<!Pha )Chính [12]|Luồng rep|Mạng [345]G|"+
            @"Lập group|Group x\d|Thế gắt|Thế lì|Phép rep ngay|Bẫy chốt hạ|Phép đạo cụ|Phép phông nền|Phép 24/7|Bẫy 24/7|"+
            @"Nghi lễ|Gọi đặc biệt|Gọi thường|Gọi lật|nhường chỗ|Tag vào|Triệu hồi Cao cấp|Pha Pha|"+
            @"ATK|DEF|LP|Tuner|Link|Ritual|Synchro|Fusion|Extra Deck|Main Phase|Battle Phase|"+
            @"(?:Tay|Chân) (?:Phải|Trái) của Vũ Công)\b|^(?:Gắt|Lì|Fan|Đỉnh|Xưởng|DJ|Remix|Xếp chồng)$|"+
            @"\d (?:Gắt|Lì|Fan)\b|\b(?:Gắt|Lì|Fan|Đỉnh) \d",
            RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
        static readonly Regex oldEnglish=new Regex(
            @"\b(?:Tag(?:ged)? In|Workshop|Script Summon|Make Room|Hype|Guts|Diss|Pile-Up|Montage Summon|Comment War|Wrap-Up|Net Speed|fans?)\b",
            RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);

        readonly SortedSet<string> oldNames=new SortedSet<string>(StringComparer.Ordinal);
        void CollectOldNames(string source,string rendered,Rect area,GUIStyle style)
        {
            // The source panel says which old print a card replaces.
            if(DuelLanguage.Native&&!rendered.StartsWith("Tên cũ · ",StringComparison.Ordinal)&&borrowedNames.IsMatch(rendered))oldNames.Add(rendered);
        }
        // Names and colours of the six summon types. The motion itself has no part here.
        IEnumerator SummonNamesTest()
        {
            Verify(DuelLanguage.Native,"starts in Vietnamese");
            foreach(var (old,now) in new[]{
                ("Dung hợp","Dung hợp"),("Đồng bộ","Đồng bộ"),("Xyz","Xyz"),("Nghi lễ","Nghi thức"),("Link","Liên kết"),
                ("Con lắc","Con lắc"),("Pendulum","Con lắc"),("Tuner","Điều chỉnh"),("Thang","Thang"),("Quái Link","Quái Liên kết"),
                ("Quái đồng bộ","Quái Đồng bộ"),("Quái nghi lễ","Quái Nghi thức"),("TRIỆU HỒI LINK","TRIỆU HỒI LIÊN KẾT"),
                ("TRIỆU HỒI ĐỒNG BỘ","TRIỆU HỒI ĐỒNG BỘ"),("LINK   2","LIÊN KẾT   2"),("TUNER  •  CẤP 4","ĐIỀU CHỈNH  •  CẤP 4"),("THANG   8","THANG   8"),
                ("Đồng bộ • Công","Đồng bộ • Công"),("Link 2     Công 1800","Liên kết 2     Công 1800"),
                ("LP","Điểm sống"),("ATK 1800   DEF 1200","Công 1800   Thủ 1200"),("Trả 600 LP","Trả 600 Điểm sống"),("CẤP 4","CẤP 4"),("HẠNG 4","HẠNG 4"),
                ("BỘ  35","BỘ BÀI  35"),("PHỤ  12","BỘ BÀI PHỤ  12"),("Tăng 500 công và thủ","Tăng 500 Công và Thủ"),("So công với công","So Công với Công"),
                ("CAO CẤP   /   CẤP 7   /   DD3","HIẾN TẾ   /   CẤP 7   /   DD3"),("TRIỆU HỒI CAO CẤP","TRIỆU HỒI HIẾN TẾ"),
                ("Triệu hồi thường","Triệu hồi thường"),("Gọi đặc biệt","Triệu hồi đặc biệt"),("Triệu hồi lật","Triệu hồi lật"),("Thế công","Thế công"),("Hiến tế","Hiến tế"),
                ("Úp quái ở thế thủ","Úp quái ở thế thủ"),("Chuyển sang công","Chuyển sang công"),("Tháo 1 nguyên liệu","Tháo 1 nguyên liệu"),
                ("Bẫy phản công","Bẫy phản công"),("Phép nhanh","Phép nhanh"),("Phép sân","Phép sân"),("Phép liên tục","Phép liên tục"),
                ("Phép trang bị","Phép trang bị"),("Bộ phụ","Bộ bài phụ"),("Chờ","Pha Chờ"),("Chính 1","Pha Chính 1"),("Giao tranh","Pha Chiến đấu"),
                ("Chính 2","Pha Chính 2"),("CHỜ","PHA CHỜ"),("Mắt xích 2","Mắt xích 2"),("Đủ 5 mảnh Phong Ấn","Đủ 5 mảnh Phong Ấn"),("Ô quái 3","Ô quái 3"),
                ("Bạn đánh trực tiếp từ ô quái 2 với 2200 công.","Bạn đánh trực tiếp từ ô quái 2 với 2200 Công."),
                ("Nếu lá này được gọi thường hoặc gọi lật: rút 1 lá.","Nếu lá này được triệu hồi thường hoặc triệu hồi lật: rút 1 lá."),
                ("Trong pha Chờ của bạn: gọi đặc biệt mục tiêu đó ở thế thủ.","Trong Pha Chờ của bạn: triệu hồi đặc biệt mục tiêu đó ở thế thủ."),
                ("Khi đối thủ sắp gọi đặc biệt quái: hiến tế quái trên tay.","Khi đối thủ sắp triệu hồi đặc biệt quái: hiến tế quái trên tay."),
                ("Triệu hồi Cao cấp","Triệu hồi hiến tế"),("Đồng bộ khung hình","Đồng bộ khung hình"),
                // The same words in their ordinary meaning.
                ("VSync đồng bộ khung hình với màn hình.","VSync đồng bộ khung hình với màn hình."),
                ("Tranh in trên ảnh Joker ở cầu thang.","Tranh in trên ảnh Joker ở cầu thang."),
                ("Đang đồng bộ lại lượt","Đang đồng bộ lại lượt"),("Lượt 3 • Chiến thắng","Lượt 3 • Chiến thắng"),
                ("Chưa thể tấn công đối thủ","Chưa thể tấn công đối thủ"),("Triệu hồi thành công","Triệu hồi thành công"),
                ("Nhập IPv4 thủ công","Nhập IPv4 thủ công"),("Cao thủ","Cao thủ"),("vũ công","vũ công"),("khẩn cấp","khẩn cấp"),("Nâng cấp:","Nâng cấp:"),("theo thủ tục","theo thủ tục"),("Công chúa","Công chúa"),("Chờ đối thủ","Chờ đối thủ")})
                Verify(DuelLanguage.Display(old)==now&&DuelLanguage.Exact(old)==now,old+" => "+DuelLanguage.Display(old));
            foreach(var card in db.cards){
                Verify(DuelLanguage.Display(card.Name)==card.Name,"card name "+card.original.code);
                foreach(string line in new[]{card.text,card.title,card.role}){
                    string shown=DuelLanguage.Exact(line);
                    Verify(string.IsNullOrEmpty(line)||!borrowedNames.IsMatch(shown),"rule text "+card.original.code+" • "+shown);
                    // A label is often composed from parts that already went through.
                    Verify(DuelLanguage.Exact(shown)==shown,"second pass changes "+card.original.code+" "+shown);
                }
            }
            foreach(var (code,name) in new[]{("X1","Vũ Công Người Brazil"),("X2","Vẫy Tay Phải"),("X3","Vẫy Tay Trái"),("X4","Đá Chân Phải"),("X5","Đá Chân Trái"),("X6","Lắc Hông")})
                Verify(db.cards[db.Id(code)].Name==name&&DuelLanguage.Exact("X, "+name+".")=="X, "+name+".","dancer "+code);
            Verify(db.cards[db.Id("DD24")].Name.StartsWith("Sát Thủ")&&db.cards[db.Id("RL30")].Name.Contains("Công Khai"),"ordinary words in card names");
            foreach(int speed in new[]{1,2,3})
                Verify(Array.Find(db.cards,c=>c.kind!="monster"&&c.speed==speed).SpellSpeed=="Tốc độ "+speed,"speed "+speed);
            // The player's own deck name stays as typed and never brings an old label back.
            foreach(string deck in new[]{"Link","Đồng bộ Xyz của tôi"}){
                string told=DuelLanguage.Keep("Đã chọn bộ "+deck+".");
                Verify(DuelLanguage.DeckName(deck)==deck&&DuelLanguage.Display(told)==told,"deck name "+deck);
            }
            Verify(DuelLanguage.Display("Link")=="Liên kết"&&DuelLanguage.Display("Xyz")=="Xyz","labels beside a deck called Link");
            OpenLibrary(false);yield return Drawn;
            libraryRoom.CheckSummonNames();
            Home();
            // Vietnamese is what the print says, so nothing is drawn over it.
            bool covered=false;
            G.Drawn=(source,rendered,area,style)=>{covered|=rendered=="GROUP"||rendered=="ĐỈNH"||rendered=="GẮT";CollectOldNames(source,rendered,area,style);};
            try{
                foreach(string code in new[]{"MM-E1","MM-E4","AE-E1","MM-01","DD3","BR-E4","PK5","AH-E3","AH-E2","DD1","LK-08","AE-E5","LK-E5","JJ-E5"}){
                    Inspect(db.Id(code));yield return Frames(3);Snap("card-"+code);
                    Verify(!covered,"printed label drawn twice "+code);
                    seeSource=true;detailPiece=db.Id(code);yield return Frames(3);
                    if(code=="MM-E1")Snap("source-"+code);
                    ClosePopup();
                }
                profile.shortEffects=false;profile.reduced=false;
                for(int i=0;i<5;i++){
                    PlayClip(i);
                    bool gate=false,reveal=false;
                    for(int n=0;n<1200&&!reveal;n++){
                        yield return Drawn;
                        if(!stage.Spotlight)continue;
                        if(!gate&&stage.Elapsed>.54f){gate=true;Snap("gate"+i);}
                        if(stage.Elapsed>2.23f){reveal=true;Snap("reveal"+i);}
                    }
                    Verify(gate&&reveal,"summon plays "+i);
                }
                Home();yield return Drawn;
                var lessons=JsonUtility.FromJson<StudyBook>(Engine.BookJson()).lessons;
                string fusionGoal=Array.Find(lessons,l=>l.key=="fusion").turns[0].goal;
                foreach(string code in DuelLanguage.Codes){
                    Verify(DuelLanguage.Select(code),"language "+code);
                    foreach(string old in new[]{"Đồng bộ","Xyz","Con lắc","Tuner","Thang","Nghi lễ","Link","Dung hợp"})
                        Debug.Log("Name • "+code+" • "+old+" • "+DuelLanguage.Exact(old));
                    // The caption of a summon is one row in each language, never two words put side by side.
                    foreach(string style in DuelStage.Styles)
                        Verify(DuelLanguage.Native||DuelLanguage.Exact("Triệu hồi "+style)!="Triệu hồi "+style,style+" caption in "+code);
                    Verify(DuelLanguage.Native||DuelLanguage.Exact("CỔNG")!="CỔNG","the gate of the story has a name in "+code);
                    libraryRoom.CheckNameSearch();
                    bool standard=code=="vi"||code=="en";
                    Verify(DuelLanguage.Exact("Tuner")==(code=="vi"?"Điều chỉnh":code=="en"?"Tuner":"DJ"),"one word for the tuner in "+code);
                    if(standard){
                        foreach(var (source,vi,en) in new[]{("Bộ phụ","Bộ bài phụ","Extra Deck"),("Bộ bài","Bộ bài","Deck"),("Mộ","Mộ","Graveyard"),
                            (Phase("draw"),"Pha Rút","Draw Phase"),(Phase("standby"),"Pha Chờ","Standby Phase"),
                            (Phase("main"),"Pha Chính 1","Main Phase 1"),(Phase("battle"),"Pha Chiến đấu","Battle Phase"),
                            (Phase("encore"),"Pha Chính 2","Main Phase 2"),(Phase("end"),"Pha Kết thúc","End Phase"),
                            ("1 chính   /   0 phụ","Bộ bài chính: 1 / Bộ bài phụ: 0","Main Deck 1 / Extra Deck 0"),
                            ("2 chính   /   15 phụ","Bộ bài chính: 2 / Bộ bài phụ: 15","Main Deck 2 / Extra Deck 15"),
                            ("40 lá chính    /    6 lá phụ","Bộ bài chính: 40 / Bộ bài phụ: 6","Main Deck 40    /    Extra Deck 6"),
                            ("Thú cưng    /    40 chính    /    6 phụ","Thú cưng    /    Bộ bài chính: 40 / Bộ bài phụ: 6","Pets    /    Main Deck 40    /    Extra Deck 6"),
                            ("Giao tranh và đáp trả","Chiến đấu và đáp trả","Battle and responses"),
                            ("Main Deck có 61 lá, phải từ 40 tới 60.","Bộ bài chính có 61 lá, phải từ 40 tới 60.","Main Deck: 61 (40–60 required)."),
                            ("Extra Deck có 16 lá, tối đa 15.","Bộ bài phụ có 16 lá, tối đa 15.","Extra Deck: 16 (maximum 15)."),
                            ("Thiếu 1 lá chính","Thiếu 1 lá chính","Main Deck short by 1"),
                            ("\"Chân Phải của Vũ Công Người Brazil\" chỉ dùng tối đa 1 bản.","\"Đá Chân Phải\" chỉ dùng tối đa 1 bản.","“Right Leg Kick” • Maximum of 1 in this deck."),
                            ("\"Mèo \"Hả?\"\" không nằm trong Extra Deck được.","Không thể xếp \"Mèo \"Hả?\"\" vào Bộ bài phụ.","“Huh? Cat” cannot go in the Extra Deck."),
                            ("\"Chimpanzini Bananini (Dung Hợp)\" không nằm trong Main Deck được.","Không thể xếp \"Chimpanzini Bananini (Cắt Ghép)\" vào Bộ bài chính.","“Chimpanzini Bananini (Collage)” cannot go in the Main Deck."),
                            ("\"Phần Giữa của Vũ Công Người Brazil\" chưa dùng được ở luật mới.","\"Lắc Hông\" chưa dùng được ở luật mới.","“Hip Sway” is unavailable under the current rules."),
                            ("Bộ bài có lá không tồn tại.","Bộ bài có lá không tồn tại.","This deck contains an unknown card."),
                            ("Link 3","Liên kết 3","Link 3"),("Công","Công","ATK"),("Thủ","Thủ","DEF"),("Cấp","Cấp","Level"),("LP","Điểm sống","LP")})
                            Verify(DuelLanguage.Display(source)==(code=="vi"?vi:en),code+" • "+source+" => "+DuelLanguage.Display(source));
                        string four="Bộ bài có 4 lá \"Mèo \"Hả?\"\", tối đa 3.";
                        Verify(DuelLanguage.Display(four)==(code=="vi"?four:"Deck: 4 copies of “"+db.Shown(db.Id("MM-01"))+"”. Maximum: 3."),
                            code+" • "+DuelLanguage.Display(four));
                        foreach(var (id,native,english) in new[]{
                            ("BD-E4","phá một quái bằng chiến đấu","destroys a monster in battle"),
                            ("JJ2","chịu sát thương chiến đấu do lá này","takes damage in battle from this card"),
                            ("PK14","vô hiệu lần triệu hồi đó","negate that summon"),
                            ("PJ21","kết thúc Pha Chiến đấu","end the Battle Phase")})
                            Verify(DuelLanguage.Exact(db.cards[db.Id(id)].text).Contains(code=="vi"?native:english),code+" • "+id);
                        foreach(var card in db.cards){
                            string eventLine=DuelLanguage.Display("Triệu hồi • "+(card.former??card.Name));
                            Verify(eventLine.EndsWith(DuelLanguage.CardName(card.Name),StringComparison.Ordinal)&&
                                DuelLanguage.Display(eventLine)==eventLine,code+" • repeated event "+card.original.code);
                        }
                        if(code=="en")foreach(var card in db.cards)if(!card.original.held&&!string.IsNullOrEmpty(card.text))
                            Verify(!oldEnglish.IsMatch(DuelLanguage.Exact(card.text)),"English rules "+card.original.code+" • "+DuelLanguage.Exact(card.text));
                    }
                    // A rule never ends inside a word, "Verteidigungsposition" once became "Chillsposition".
                    Verify(!DuelLanguage.Exact("Thế thủ").Contains("Chills"),"stance in "+code);
                    foreach(string old in new[]{"ATK","DEF","LP"})
                        Verify((DuelLanguage.Exact(old)==old)==(code=="en")&&DuelLanguage.Display(old+" 1800").StartsWith(DuelLanguage.Exact(old)),old+" in "+code);
                    foreach(string old in new[]{"Triệu hồi thường","Gọi đặc biệt","Triệu hồi lật","Hiến tế","Cấp","Hạng","Quái","Bộ phụ","Giao tranh","Chính 1","Chính 2",
                        "Chờ","Chuỗi","Mắt xích","Bẫy phản công","Phép nhanh","Phép sân","Phép liên tục","Phép trang bị","Xuyên thủ","Phong Ấn","Tốc độ","ATK","DEF","LP"})
                        Debug.Log("Name • "+code+" • "+old+" • "+DuelLanguage.Exact(old));
                    Verify(DuelLanguage.DeckName("Xyz Cats")=="Xyz Cats"&&DuelLanguage.DeckName(db.decks[0].name)==DuelLanguage.Exact(db.decks[0].name),"deck names in "+code);
                    // Only names the game ships with are translated, even when a label has the same words.
                    Verify(DuelLanguage.DeckName("Thú cưng")=="Thú cưng"&&DuelLanguage.DeckName("Bạn")==DuelLanguage.Exact("Bạn"),"deck name like a label in "+code);
                    string told=DuelLanguage.Display(DuelLanguage.Keep("Đã chọn bộ Xyz Cats."));
                    Verify(told.Contains("Xyz Cats"),code+" message "+told);
                    // The whole sentence is one row, so each language closes the quote its own way.
                    told=DuelLanguage.Display(DuelLanguage.Keep("Mở bộ khác sẽ bỏ thay đổi chưa lưu trong “Xyz Cats”."));
                    Verify(told.Contains(code=="fr"?"« Xyz Cats »":"Xyz Cats")&&told.StartsWith("Mở bộ")==DuelLanguage.Native,code+" message "+told);
                    foreach(var deck in db.decks){
                        told=DuelLanguage.Display(DuelLanguage.Keep("Đã chọn bộ "+DuelLanguage.DeckName(deck.name)+"."));
                        Verify(told.Contains(DuelLanguage.DeckName(deck.name)),code+" message "+told);
                    }
                    // A sentence quotes a card by its name on the card, "Fusion Dance" once became "Montage Dance".
                    told=DuelLanguage.Exact(fusionGoal);
                    Verify(told.Contains(DuelLanguage.CardName("Điệu Nhảy Hợp Thể"))&&!told.Contains('\u0002'),code+" quotes "+told);
                    // The core still reports a renamed card by its old name.
                    foreach(var card in db.cards)if(card.former!=null)foreach(string verb in new[]{"Triệu hồi • ","Bị phá • "}){
                        told=DuelLanguage.Display(verb+card.former);
                        Verify(told.EndsWith(DuelLanguage.CardName(card.Name),StringComparison.Ordinal),code+" event "+told);
                    }
                    // The print is Vietnamese. The other languages write their own words over its labels.
                    var written=new HashSet<string>(StringComparer.Ordinal);
                    G.Drawn=(source,rendered,area,style)=>{written.Add(rendered);CollectOldNames(source,rendered,area,style);};
                    foreach(string card in new[]{"MM-E1","AE-E4","AH-E3"}){
                        written.Clear();Inspect(db.Id(card));yield return Frames(3);Snap(card+"-"+code);ClosePopup();
                        string style=db.cards[db.Id(card)].style;
                        foreach(string label in new[]{"ATK",style=="link"?"ATK":"DEF",style=="xyz"?"Hạng":"ATK"})
                            Verify(DuelLanguage.Native||written.Contains(DuelLanguage.Exact(label).ToUpperInvariant()),code+" "+card+" label "+label);
                    }
                }
            }finally{G.Drawn=CollectOldNames;DuelLanguage.Select("vi");}
        }
    }

    internal sealed partial class CollectionRoom
    {
        // A card answers to its name on screen and to its Vietnamese one.
        internal void CheckNameSearch()
        {
            if(DuelLanguage.Code is "vi" or "en"){
                foreach(var (style,vi,en) in new[]{("Xyz","Hạng cao","Highest Rank"),("Link","Liên kết cao","Highest Link Rating"),("Dung hợp","Cấp cao","Highest Level")}){
                    int filter=Array.IndexOf(Types,style);
                    string label=DuelLanguage.Display(OrderLabel(4,filter));
                    if(filter<0||label!=(DuelLanguage.Native?vi:en)||OrderLabel(3,filter)!=Orders[3])
                        throw new Exception(DuelLanguage.Code+" • "+style+" • "+label);
                }
                foreach(string key in new[]{"PK13","TG-13","PK5"}){
                    var entry=db.cards[db.Id(key)];
                    string shown=Clans.Line(entry,TypeLabel(entry));
                    string expected=key=="PK5"?DuelLanguage.Exact(Clans.Name(entry))+" • "+DuelLanguage.Exact("Nghi lễ"):
                        DuelLanguage.Native?"Phép Nghi thức":"Ritual Spell";
                    if(shown!=expected)throw new Exception(DuelLanguage.Code+" • "+key+" • "+shown);
                }
            }
            for(int id=0;id<db.cards.Length;id+=9)if(!db.cards[id].original.held)foreach(string name in new[]{db.Shown(id),db.Name(id)}){
                query=name;Filter();
                if(!results.Contains(id))throw new Exception(DuelLanguage.Code+" search "+db.cards[id].original.code+" by "+name);
            }
            query="";Filter();
        }
        internal void CheckSummonNames()
        {
            foreach(var (old,now) in new[]{("dung hợp","cắt ghép"),("đồng bộ","remix"),("xyz","xếp chồng"),("nghi lễ","kịch bản"),
                ("bộ phụ","bộ bài phụ"),("nghi lễ","nghi thức"),("link 3","liên kết 3"),("tuner","điều chỉnh"),("phép nghi lễ","phép nghi thức"),
                ("link","lập group"),("link 3","group 3"),("tuner","dj"),
                ("link 3","group x3"),("lần đầu phải gọi nghi lễ","lần đầu phải gọi kịch bản"),
                ("công 2300","gắt 2300"),("atk 2.300","diss 2300"),("thủ 2000","lì 2000"),("cấp 4","độ hot 4"),("hạng 4","đỉnh 4"),("hạng 4","dinh 4"),
                ("bộ phụ","xưởng chế"),("phép sân","phép phông nền"),("phép nhanh","phép rep ngay"),("bẫy phản công","bẫy chốt hạ"),
                ("phép liên tục","phép 24/7"),("phép trang bị","phép đạo cụ"),("tốc độ 2","mạng 4G"),("quái","meme"),("quái đồng bộ","meme remix"),
                ("tay phải của vũ công người brazil","vẫy tay phải"),("fan","điểm sống"),("LP","điểm sống"),
                ("nối chuỗi","nối luồng rep"),("xuyên thủ","xuyên lì"),("kẻ nhảy múa","phá đảo"),("phong ấn","phá đảo"),
                ("link 2","group x2"),("ritual","script"),("xyz 4","pile-up 4"),("fusion","montage")}){
                query=old;Filter();var before=results.ToArray();
                query=now;Filter();
                if(before.Length==0||!new HashSet<int>(before).SetEquals(results))
                    throw new Exception("Search "+now+" returned "+results.Count+", "+old+" returned "+before.Length);
            }
            var kept=draft;var from=saved;bool editing=isEditor;
            foreach(var deck in db.decks){
                LoadDeck(deck,false);
                if(draft.name!=DuelLanguage.DeckName(deck.name)||dirty)throw new System.InvalidOperationException("Stock deck name "+draft.name);
                Deck picked=null;Choose(d=>picked=d);
                if(picked?.id!=deck.id)throw new System.InvalidOperationException("Stock deck lost its place "+deck.name);
            }
            // Both a stock title and an older user copy keep their exact spelling.
            foreach(string name in new[]{"Phong Ấn","Phá Đảo"}){
                var seal=db.decks[0].Copy();seal.id="audit-copy";seal.name=name;
                LoadDeck(seal,false);
                if(draft.name!=name||dirty)throw new System.InvalidOperationException("Old copy opened as "+draft.name);
                slots.Add(seal);string fresh=FreshName(name);slots.Remove(seal);
                if(fresh!=name+" (2)")throw new System.InvalidOperationException("Second copy named "+fresh);
            }
            LoadDeck(from,editing);draft=kept;Changed();
            query="biến";Filter();
            if(results.Count>40)throw new Exception("An ordinary word found the bound cards");
            query="";Filter();
        }
    }
}
