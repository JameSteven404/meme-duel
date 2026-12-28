using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using UnityEngine;
using static MemeDuel.G;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        void VerifyMessageLanguage(string code,SortedSet<string> log)
        {
            if(DuelLanguage.Current>=2&&DuelLanguage.Current<=5)
                Verify(DuelLanguage.Script("Bit？")==DuelLanguage.Current&&DuelLanguage.Script("Bit?")==0,
                    "standalone full-width punctuation "+code);
            if(!DuelLanguage.Native){
                foreach(string text in new[]{"BẠN THẮNG!","THUA RỒI","HÒA","Xoay 360°","Dừng xoay","Dùng trọn bộ","Theo bộ","Bệ của bạn","Bộ sân",
                    "Đang dùng trọn bộ","Thử bệ","Dùng riêng linh thú","Trang trí","Góc trên sân","Góc mặc định","Ban đầu"})
                    Verify(DuelLanguage.Exact(text)!=text,code+" • wardrobe "+text);
                foreach(string category in decorNames)Verify(DuelLanguage.Exact(category)!=category,code+" • decoration "+category);
                for(int i=0;i<StoneArt.Count;i++)foreach(string name in new[]{StoneArt.Name(i),DuelStage.RingName(i),DuelStage.StandName(i)})
                    Verify(DuelLanguage.Exact(name)!=name||name=="Popcat",code+" • decoration "+name);
                foreach(string name in DuelStage.Names){
                    string pick="CHỌN "+name.ToUpperInvariant(),saved="Đã chọn "+name+".";
                    Verify(DuelLanguage.Exact(pick)!=pick&&DuelLanguage.Exact(saved)!=saved,code+" • mate "+name);
                }
            }
            int stored=DuelLanguage.ComposedCount;
            foreach(string number in new[]{"7350","+1200","−800","3 / 8","1:05"})Verify(DuelLanguage.Display(number)==number,code+" • number "+number);
            Verify(DuelLanguage.ComposedCount==stored,code+" • numbers are not kept");
            var named=new HashSet<string>(StringComparer.Ordinal);
            foreach(var item in db.cards){
                string name=item.Name,shown=DuelLanguage.CardName(name);
                Verify(DuelLanguage.Display(name)==shown&&(DuelLanguage.Native?shown==name:DuelLanguage.Named(name)&&named.Add(shown)),code+" • card name "+item.original.code+" => "+shown);
                foreach(var raw in new[]{"Triệu hồi • "+name,name+" • 1800 công","Bị phá • "+name}){
                    string value=DuelLanguage.Display(raw);
                    Verify(value.Contains(shown)&&(DuelLanguage.Native?!borrowedNames.IsMatch(value.Replace(shown,"")):value!=raw),
                           code+" • "+raw+" => "+value);
                }
                string told=DuelLanguage.Exact(item.text);
                Verify(DuelLanguage.Native||string.IsNullOrEmpty(item.text)||item.original.held||told!=item.text&&told.IndexOfAny(new[]{'{','}','[',']'})<0,
                       code+" • card text "+item.original.code+" => "+told);
            }
            const string custom="Đồng bộ {0} • Test";
            DuelLanguage.Keep("Mở bộ khác sẽ bỏ thay đổi chưa lưu trong “"+custom+"”.");
            foreach(string source in new[]{
                "Đáp lại #8","Mở chuỗi","Chọn 3 lá làm nguyên liệu.","Cần chọn thêm 2 lá.","Chọn thêm 1 lá.","Enter để chọn nguyên liệu",
                "Trả 800 LP","Đã dùng 2 nguyên liệu.","Loại Mèo Cau Có khỏi mộ để gọi đặc biệt.",
                "Lượt 23 • Rút bài","Chọn lá bỏ xuống mộ để còn 6 lá trên tay","Úp 1 quái ở thế thủ",
                "Mắt xích 2   /   Bị vô hiệu","Bạn đánh trực tiếp từ ô quái 2 với 2200 công.",
                "Đối thủ đánh trực tiếp từ ô chung phải với 2400 công.","Thang 3 • Mèo Cau Có",
                "Triệu hồi • Mèo Cau Có","Mèo Cau Có • 1800 công","Mèo Cau Có đã về tay địch.",
                "Có 1.800 công. Bị phá lần đầu sẽ về bộ phụ.","Có 1.800 công. Khi đánh, tung 3 xu để tăng công.",
                "Vào sân với 2.000 công, 1.800 thủ. Rút 2 lá.","So 7.800 LP của bạn với 6.500 LP của địch.",
                "Mặt sấp. Rút 2 lá và mất 500 LP.","Xúc xắc • 5","3 mặt ngửa • +900 công","Xúc xắc ra 4, rút 1 lá.",
                "Nước 7     /     Mã bàn  A113 52F0","Bước 8 • Nước đi không còn hợp lệ.",
                "Mèo Cau Có tấn công","1–8  /  885 lá","Xem 885 lá","Bộ chính     /     Đang có 2 trên 3 bản cho phép","Bộ chính   ·   Đã có 2 bản",
                "Có ảnh 40 / 50 lá","Có ảnh 40 / 50  ·  3 ảnh riêng","40 lá chính    /    15 lá phụ","Sang 35 bộ mẫu","Đã trở lại lượt 3.",
                "Đã khóa mép. 35% ảnh nằm ngoài khung. Kéo để căn lại hoặc chọn Trọn ảnh nếu thiếu chữ.","Không phát được ván. Bản ghi hỏng ở nước 12.",
                "Mở bộ khác sẽ bỏ thay đổi chưa lưu trong “"+custom+"”."
            }){
                string value=DuelLanguage.Display(source);
                log.Add(code+"\t"+source+"\t"+value);
                Verify(DuelLanguage.Native?!borrowedNames.IsMatch(value.Replace(custom,"")):source!=value,code+" • "+source+" => "+value);
                foreach(string raw in new[]{"Mèo Cau Có","A113 52F0",custom})
                    Verify(!source.Contains(raw)||value.Contains(DuelLanguage.CardName(raw)),code+" • verbatim "+value);
                if(!DuelLanguage.Native){
                    foreach(string token in new[]{"ô chung","ô quái","hàng sau","công.","Vào sân","công,","thủ.","Bị vô hiệu","Nước đi","Mặt sấp","Đối thủ","Mã bàn","tấn công"," lá","bản ","bộ mẫu"," trên ","trở lại","khung","Bản ghi"})
                        Verify(!value.Contains(token),code+" • "+value);
                }
                if(code=="en"&&source.StartsWith("Nước 7"))Verify(value.StartsWith("Move 7"),"water vs. move");
            }
        }

        // Called from a repaint, where the same skin and fonts as StudyPanel are active.
        int CheckStudyText(SortedSet<string> overflows)
        {
            int count=0;
            void Check(string key,string source,Rect area,int size,Face face,int minimum)
            {
                var label=new GUIContent(DuelLanguage.Display(source));
                var style=FitText(area,label,size,face,TextAnchor.UpperLeft,true,minimum);
                float height=style.CalcHeight(label,area.width);
                if(height>area.height+1.5f)
                    overflows.Add(DuelLanguage.Code+"\t"+key+"\t"+label.text+"\t"+height+" / "+area.height);
            }
            foreach(var lesson in book.lessons)
                for(int i=0;i<lesson.turns.Length;i++){
                    var task=lesson.turns[i];
                    var boxes=StudyText(task);
                    string key=lesson.key+" / "+(i+1);
                    Check(key+" / goal",task.goal,boxes.goal,boxes.size,Face.Bold,15);
                    Check(key+" / why",task.why,boxes.why,17,Face.Plain,14);
                    count++;
                }
            var description=CollectionRoom.ReviewedPlan(R(0,0,608,268));
            foreach(var item in db.curated)
                Check(item.deck.id+" / plan",item.plan.plan,description,18,Face.Plain,14);
            return count;
        }

        IEnumerator LanguageTest()
        {
            Verify(page==Place.Home,"language landing");
            Verify(!DuelLanguage.Select("../unknown")&&DuelLanguage.Native,"invalid locale fallback");
            yield return Press("Ngôn ngữ");
            Snap("languages");
            yield return Press("Quay lại");
            Verify(overlay==Overlay.None&&DuelLanguage.Native,"cancel language choice");
            var messages=new SortedSet<string>(StringComparer.Ordinal);
            var results=new SortedSet<string>(StringComparer.Ordinal);
            var seenText=new SortedSet<string>(StringComparer.Ordinal);
            var measurement=new GUIContent();
            string context="",measured=null;
            int studyLayouts=0;
            var asks=Array.ConvertAll(new[]{"tribute","material","target","respond"},kind=>(kind,tape:Search("a question "+kind,(_,p)=>!p.state.Over&&p.state.actor==0&&
                (kind=="respond"?Reply(p)&&p.state.chain.Length>0:p.view.ask.kind==kind))));
            var marked=Search("a monster under an effect",(_,p)=>!p.state.Over&&p.state.actor==0&&Turn(p)&&Array.Exists(p.state.sides[0].units,u=>u.id>=0&&!u.hidden&&u.marks.Length>0));
            G.Drawn=(source,rendered,area,style)=>{
                if(context=="academy"&&studying&&source==Exercise.goal&&measured!=DuelLanguage.Code){
                    studyLayouts+=CheckStudyText(results);
                    measured=DuelLanguage.Code;
                }
                if(area.yMax<=0||area.yMin>=900||area.xMax<=0||area.xMin>=1600||string.IsNullOrWhiteSpace(source))return;
                string row=DuelLanguage.Code+"\t"+context+"\t"+source.Replace("\n"," ")+"\t"+rendered.Replace("\n"," ");
                if(source.Length>1)seenText.Add(row);
                measurement.text=rendered;
                bool wrap=style.wordWrap;
                float available=wrap?area.height:area.width;
                float needed=wrap?style.CalcHeight(measurement,area.width):style.CalcSize(measurement).x;
                if(needed>available+1.5f)results.Add(row+"\t"+style.fontSize+"\t"+Mathf.CeilToInt(needed)+" / "+Mathf.FloorToInt(available));
            };
            try{
                for(int i=1;i<=DuelLanguage.Codes.Length;i++){
                    string code=DuelLanguage.Codes[i%DuelLanguage.Codes.Length];
                    context="home";
                    yield return Press("Ngôn ngữ");
                    yield return Press("locale/"+code);
                    Verify(DuelLanguage.Code==code&&profile.language==code&&overlay==Overlay.None,"changed "+code);
                    Verify(ReadProfile().language==code,"persisted "+code);
                    if(!DuelLanguage.Native)Verify(DuelLanguage.LabelCount>450&&DuelLanguage.Display("Ngôn ngữ")!="Ngôn ngữ","loaded "+code);
                    VerifyMessageLanguage(code,messages);
                    Snap("home-"+code,true);
                    if(!DuelStage.AllDecor){
                        context="themes";
                        yield return Press("Bộ chủ đề");
                        Verify(page==Place.Themes&&pendingOutfit==null,"enter themes "+code);
                        yield return Press(Sets.sets[StoneArt.Meme].title);
                        yield return Frames(2);Snap("themes-"+code,true);
                        yield return Press(Sets.sets[3].title);
                        yield return Press("Linh thú");
                        yield return Frames(2);Snap("theme-chapter-"+code,true);
                        Back();yield return Drawn;
                        Verify(page==Place.Home&&pendingOutfit==null,"leave themes "+code);
                    }
                    context="options";
                    yield return Press("Cài đặt");
                    Snap("options-"+code,true);
                    yield return Press("Ngôn ngữ");
                    yield return Press("Quay lại");
                    Verify(overlay==Overlay.Options,"options return "+code);
                    yield return Press("Đã xong");
                    context="dress";
                    yield return Press("Linh thú");
                    if(DuelStage.AllDecor){
                        yield return Press("Xem thử sân");
                        foreach(string category in decorNames){
                            yield return Press(category);
                            yield return TrialStyle(Stone?StoneArt.Name(3):FieldName(3),false);
                            yield return Frames(5);Snap("fields-"+decor+"-"+code,true);
                        }
                        context="diorama";
                        yield return Press("Xem gần");
                        yield return Frames(2);Snap("diorama-"+code,true);
                        yield return Press("Trở về sân");
                        yield return Press("Quay lại");
                    }
                    Home();yield return Drawn;
                    context="academy";
                    yield return Press("HƯỚNG DẪN CHƠI");
                    Verify(book.lessons.Length==15&&studying,"academy "+code);
                    yield return StudyReady();
                    Snap("lesson-"+code,true);
                    Verify(measured==code,"all study prompts measured in "+code);
                    LeaveStudy(false);yield return Drawn;
                    Verify(page==Place.Academy,"lesson list "+code);
                    Snap("academy-"+code,true);
                    yield return Press("Về sảnh");
                    context="chain";
                    yield return TranslatedChain(code);
                    context="table";
                    yield return OpeningHand();
                    context="roster";
                    ViewStartingList();
                    yield return Frames(3);
                    Verify(overlay==Overlay.Roster&&members.Count>0,"translated initial deck "+code);
                    Snap("roster-"+code,true);
                    ClosePopup();yield return Drawn;
                    context="reader";
                    Inspect(db.Id("MM-E1"));
                    yield return Frames(3);
                    Snap("reader-"+code,true);
                    ClosePopup();
                    yield return Drawn;
                    context="table";
                    var start=CardPoint(0);
                    var dst=stage.Bounds(stage.Find(Zone.Unit,0,1)).center;
                    yield return DragEvent(CardPointer.Press,start);
                    yield return DragEvent(CardPointer.Release,dst);
                    context="drop";
                    Verify(Board.rev==0&&Offered("set")>=0,"guard option in "+code);
                    Snap("drop-"+code,true);
                    yield return DragEvent(CardPointer.Cancel,dst);
                    context="table";
                    yield return DragEvent(CardPointer.Press,start);
                    yield return DragEvent(CardPointer.Release,start);
                    Verify(hasChoice&&picked>=0&&Board.rev==0,"tap in "+code);
                    Snap("tap-"+code,true);
                    GUIReset();yield return Drawn;
                    yield return Drop(start,dst,"drag-"+code);
                    yield return ConfirmDrop("set");
                    yield return Decided();
                    int begun=Board.rev;
                    Verify(Board.sides[0].units[1].hidden,"mixed input in "+code);
                    stage.CancelScene();Probe=noPointer;
                    yield return Drawn;
                    context="pause";
                    Pop(Overlay.Pause);
                    yield return Drawn;
                    yield return Press("Cài đặt");
                    yield return Press("Ngôn ngữ");
                    yield return Press("locale/"+code);
                    yield return Press("Đã xong");
                    Verify(overlay==Overlay.Pause&&Board.rev==begun,"pause history "+code);
                    ClosePopup();Home();
                    yield return Drawn;
                    foreach(var (kind,tape) in asks){
                        context=kind;
                        yield return InPosition(tape);
                        Verify(Asks&&packet.view.ask.kind==kind,kind+" in "+code);
                        yield return Frames(20);Snap("ask-"+kind+"-"+code,true);
                    }
                    int waiting=Board.rev;
                    OpenChain();yield return Drawn;
                    Verify(overlay==Overlay.Chain,"pending response list in "+code);
                    Snap("pending-"+code,true);
                    yield return Press("Về bàn đấu");
                    Verify(Board.rev==waiting,"inspect without spending in "+code);
                    Home();yield return Drawn;
                    context="status";
                    yield return InPosition(marked);
                    OpenStatus();
                    yield return Frames(3);
                    Verify(overlay==Overlay.Status&&statusUnits.Count>0,"translated field status "+code);
                    Snap("status-"+code,true);
                    ClosePopup();
                    context="journal";
                    OpenLog();
                    yield return Frames(3);
                    Snap("journal-"+code,true);
                    ClosePopup();Home();
                    yield return Drawn;
                }
                Debug.Log("Lesson layouts • "+studyLayouts+" steps across "+DuelLanguage.Codes.Length+" languages");
                Verify(results.Count==0,"text overflow in "+results.Count+" labels, see overflow.tsv");
            }finally{
                G.Drawn=null;
                File.WriteAllLines(Path.Combine(audit,"messages.tsv"),messages);
                File.WriteAllLines(Path.Combine(audit,"labels.tsv"),seenText);
                File.WriteAllLines(Path.Combine(audit,"overflow.tsv"),results);
            }
        }
    }
}
