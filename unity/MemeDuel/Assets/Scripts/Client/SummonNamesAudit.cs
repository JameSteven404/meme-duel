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
            @"[Dd]ung [Hh]ợp|DUNG HỢP|Đồng bộ|ĐỒNG BỘ|Xyz|XYZ|[Nn]ghi lễ|NGHI LỄ|[Cc]on lắc|CON LẮC|Pendulum|Tuner|TUNER|\b[Tt]hang\b|\bTHANG\b|\bLink\b|\bLINK\b|"+
            @"\bLP\b|\bATK\b|\bDEF\b|điểm gốc|(?<!Kì |Kỳ |Yêu )\b[Qq]uái\b|\bQUÁI\b|[Hh]iến tế|HIẾN TẾ|[Gg]ọi thường|[Tt]riệu hồi thường|TRIỆU HỒI THƯỜNG|"+
            @"[Gg]ọi đặc biệt|[Tt]riệu hồi đặc biệt|TRIỆU HỒI ĐẶC BIỆT|[Tt]riệu hồi lật|[Gg]ọi lật|[Pp]ha Chờ|[Bb]ộ phụ|BỘ PHỤ|[Gg]iao tranh|GIAO TRANH|\b[Cc]hính [12]\b|\bCHÍNH [12]\b|[Pp]ha [Cc]hính|"+
            @"[Mm]ắt xích|MẮT XÍCH|[Pp]hong [Ấấ]n|PHONG ẤN|[Xx]uyên thủ|\b[Tt]hế (?:công|thủ)\b|\d (?:công|thủ)\b(?! công)|\b(?:Công|Thủ) \d|(?<!Cao |Max )\b[Cc]ấp \d|\bCẤP +\d|"+
            @"(?<!phân )\b[Hh]ạng \d|\bHẠNG +\d|Tốc độ \d|TỐC ĐỘ \d|[Bb]ẫy phản công|[Pp]hép nhanh|[Pp]hép [Ss]ân|PHÉP SÂN|(?:[Pp]hép|[Bb]ẫy) liên tục|[Pp]hép trang bị|"+
            @"[Nn]guyên liệu Xyz|[Tt]háo (?:1 |một )?nguyên liệu|(?:Tay|Chân) (?:Phải|Trái) của Vũ Công");

        readonly SortedSet<string> oldNames=new SortedSet<string>(StringComparer.Ordinal);
        void CollectOldNames(string source,string rendered,Rect area,GUIStyle style)
        {
            // A room code keeps its letters, even "XYZ". The LAN scenario checks that line.
            // The source panel says which old print a card replaces.
            if(DuelLanguage.Native&&!rendered.StartsWith("7XYZ-",StringComparison.Ordinal)&&!rendered.StartsWith("Tên cũ · ",StringComparison.Ordinal)&&borrowedNames.IsMatch(rendered))oldNames.Add(rendered);
        }
        // Names and colours of the six summon types. The motion itself has no part here.
        IEnumerator SummonNamesTest()
        {
            Verify(DuelLanguage.Native,"starts in Vietnamese");
            foreach(var (old,now) in new[]{
                ("Dung hợp","Cắt ghép"),("Đồng bộ","Remix"),("Xyz","Xếp chồng"),("Nghi lễ","Kịch bản"),("Link","Lập group"),
                ("Con lắc","Spam"),("Pendulum","Spam"),("Tuner","DJ"),("Thang","Biên"),("Quái Link","Meme Group"),
                ("Quái đồng bộ","Meme Remix"),("Quái nghi lễ","Meme Kịch bản"),("TRIỆU HỒI LINK","TRIỆU HỒI LẬP GROUP"),
                ("TRIỆU HỒI ĐỒNG BỘ","TRIỆU HỒI REMIX"),("LINK   2","GROUP   x2"),("TUNER  •  CẤP 4","DJ  •  ĐỘ HOT 4"),("THANG   8","BIÊN   8"),
                ("Đồng bộ • Công","Remix • Gắt"),("Link 2     Công 1800","Group x2     Gắt 1800"),
                ("LP","Fan"),("ATK 1800   DEF 1200","GẮT 1800   LÌ 1200"),("Trả 600 LP","Trả 600 Fan"),("CẤP 4","ĐỘ HOT 4"),("HẠNG 4","ĐỈNH 4"),
                ("Triệu hồi thường","Đăng meme"),("Gọi đặc biệt","Tag vào"),("Triệu hồi lật","Hiện hình"),("Thế công","Thế gắt"),("Hiến tế","Nhường chỗ"),
                ("Úp quái ở thế thủ","Đăng úp ở thế lì"),("Chuyển sang công","Chuyển sang thế gắt"),("Tháo 1 nguyên liệu","Gỡ 1 lớp"),
                ("Bẫy phản công","Bẫy chốt hạ"),("Phép nhanh","Phép rep ngay"),("Phép sân","Phép phông nền"),("Phép liên tục","Phép 24/7"),
                ("Phép trang bị","Phép đạo cụ"),("Bộ phụ","Xưởng chế"),("Chờ","Đầu lượt"),("Chính 1","Khởi động"),("Giao tranh","Khẩu chiến"),
                ("Chính 2","Hậu chiến"),("CHỜ","ĐẦU LƯỢT"),("Mắt xích 2","Rep 2"),("Đủ 5 mảnh Phong Ấn","Đủ 5 phần Phá Đảo"),("Ô quái 3","Ô meme 3"),
                ("Bạn đánh trực tiếp từ ô quái 2 với 2200 công.","Bạn đánh trực tiếp từ ô meme 2 với 2200 Gắt."),
                ("Nếu lá này được gọi thường hoặc gọi lật: rút 1 lá.","Nếu lá này được đăng hoặc hiện hình: rút 1 lá."),
                ("Trong pha Chờ của bạn: gọi đặc biệt mục tiêu đó ở thế thủ.","Trong pha Đầu lượt của bạn: tag mục tiêu đó vào sân ở thế lì."),
                ("Khi đối thủ sắp gọi đặc biệt quái: hiến tế quái trên tay.","Khi đối thủ sắp tag meme vào sân: nhường chỗ bằng meme trên tay."),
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
                    Verify(string.IsNullOrEmpty(line)||!borrowedNames.IsMatch(shown),"rule text "+card.original.code);
                    // A label is often composed from parts that already went through.
                    Verify(DuelLanguage.Exact(shown)==shown,"second pass changes "+card.original.code+" "+shown);
                }
            }
            foreach(var (code,name) in new[]{("X1","Vũ Công Người Brazil"),("X2","Vẫy Tay Phải"),("X3","Vẫy Tay Trái"),("X4","Đá Chân Phải"),("X5","Đá Chân Trái"),("X6","Lắc Hông")})
                Verify(db.cards[db.Id(code)].Name==name&&DuelLanguage.Exact("X, "+name+".")=="X, "+name+".","dancer "+code);
            Verify(db.cards[db.Id("DD24")].Name.StartsWith("Sát Thủ")&&db.cards[db.Id("RL30")].Name.Contains("Công Khai"),"ordinary words in card names");
            foreach(var (speed,name) in new[]{(1,"Mạng 3G"),(2,"Mạng 4G"),(3,"Mạng 5G")})
                Verify(Array.Find(db.cards,c=>c.kind!="monster"&&c.speed==speed).Net==name,"speed "+speed);
            // The player's own deck name stays as typed and never brings an old label back.
            foreach(string deck in new[]{"Link","Đồng bộ Xyz của tôi"}){
                string told=DuelLanguage.Keep("Đã chọn bộ "+deck+".");
                Verify(DuelLanguage.DeckName(deck)==deck&&DuelLanguage.Display(told)==told,"deck name "+deck);
            }
            Verify(DuelLanguage.Display("Link")=="Lập group"&&DuelLanguage.Display("Xyz")=="Xếp chồng","labels beside a deck called Link");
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
                foreach(string code in DuelLanguage.Codes){
                    Verify(DuelLanguage.Select(code),"language "+code);
                    foreach(string old in new[]{"Đồng bộ","Xyz","Con lắc","Tuner","Thang","Nghi lễ","Link","Dung hợp"})
                        Debug.Log("Name • "+code+" • "+old+" • "+DuelLanguage.Exact(old));
                    // The caption of a summon is one row in each language, never two words put side by side.
                    foreach(string style in DuelStage.Styles)
                        Verify(DuelLanguage.Native||DuelLanguage.Exact("Triệu hồi "+style)!="Triệu hồi "+style,style+" caption in "+code);
                    Verify(DuelLanguage.Native||DuelLanguage.Exact("CỔNG")!="CỔNG","the gate of the story has a name in "+code);
                    libraryRoom.CheckNameSearch();
                    Verify(DuelLanguage.Exact("Tuner")=="DJ","one word for the tuner in "+code);
                    // A rule never ends inside a word, "Verteidigungsposition" once became "Chillsposition".
                    Verify(!DuelLanguage.Exact("Thế thủ").Contains("Chills"),"stance in "+code);
                    foreach(string old in new[]{"ATK","DEF","LP"})
                        Verify(DuelLanguage.Exact(old)!=old&&DuelLanguage.Display(old+" 1800").StartsWith(DuelLanguage.Exact(old)),old+" in "+code);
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
                    told=DuelLanguage.Exact("Dùng Điệu Nhảy Hợp Thể để gọi lá trong bộ phụ.");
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
            for(int id=0;id<db.cards.Length;id+=9)if(!db.cards[id].original.held)foreach(string name in new[]{db.Shown(id),db.Name(id)}){
                query=name;Filter();
                if(!results.Contains(id))throw new Exception(DuelLanguage.Code+" search "+db.cards[id].original.code+" by "+name);
            }
            query="";Filter();
        }
        internal void CheckSummonNames()
        {
            foreach(var (old,now) in new[]{("dung hợp","cắt ghép"),("đồng bộ","remix"),("xyz","xếp chồng"),("nghi lễ","kịch bản"),
                ("link","lập group"),("link 3","group 3"),("tuner","dj"),
                ("link 3","group x3"),("lần đầu phải gọi nghi lễ","lần đầu phải gọi kịch bản"),
                ("công 2300","gắt 2300"),("atk 2.300","diss 2300"),("thủ 2000","lì 2000"),("cấp 4","độ hot 4"),("hạng 4","đỉnh 4"),("hạng 4","dinh 4"),
                ("bộ phụ","xưởng chế"),("phép sân","phép phông nền"),("phép nhanh","phép rep ngay"),("bẫy phản công","bẫy chốt hạ"),
                ("phép liên tục","phép 24/7"),("phép trang bị","phép đạo cụ"),("tốc độ 2","mạng 4G"),("quái","meme"),("quái đồng bộ","meme remix"),
                ("tay phải của vũ công người brazil","vẫy tay phải"),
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
            // A copy saved under the old stock name opens, and is found again, under the new one.
            var seal=db.decks[0].Copy();seal.id="audit-copy";seal.name="Phong Ấn";
            LoadDeck(seal,false);
            if(draft.name!="Phá Đảo"||dirty)throw new System.InvalidOperationException("Old copy opened as "+draft.name);
            slots.Add(seal);string fresh=FreshName("Phá Đảo");slots.Remove(seal);
            if(fresh!="Phá Đảo (2)")throw new System.InvalidOperationException("Second copy named "+fresh);
            LoadDeck(from,editing);draft=kept;Changed();
            query="biến";Filter();
            if(results.Count>40)throw new Exception("An ordinary word found the bound cards");
            query="";Filter();
        }
    }
}
