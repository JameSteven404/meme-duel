using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Offsets are in the complete, already translated print. Never parse a page
        // in isolation: the cost, its target and the result can span three pages.
        static class Gloss
        {
            internal enum Role { Condition, Cost, Target, Effect, Summon, Limit, Material, Rule }
            internal readonly struct Word
            {
                public readonly int start,end;
                public readonly Role role;
                public readonly string meaning;
                public Word(int a,int b,Role r,string m){start=a;end=b;role=r;meaning=m;}
            }
            internal static string Title(Role r,bool en)=>r switch{
                Role.Condition=>en?"Condition":"Điều kiện",
                Role.Cost=>en?"Activation cost":"Phí kích hoạt",
                Role.Target=>en?"Target":"Mục tiêu",
                Role.Effect=>en?"Effect":"Hiệu ứng",
                Role.Summon=>en?"Summoning cost":"Phí triệu hồi",
                Role.Material=>en?"Materials":"Nguyên liệu",
                Role.Limit=>en?"Limit":"Giới hạn",
                _=>en?"Card rule":"Quy định trên lá"
            };
            internal static string Explain(Role r,bool en)=>r switch{
                Role.Condition=>en?"Check this requirement first.":"Kiểm tra điều kiện này trước.",
                Role.Cost=>en?"Pay at activation, even if negated later.":"Trả khi kích hoạt. Bị vô hiệu vẫn mất phí.",
                Role.Target=>en?"Choose at activation. Targeting is not a cost.":"Chọn khi kích hoạt. Đây không phải phí.",
                Role.Effect=>en?"Follow this instruction when the effect applies.":"Làm theo chỉ dẫn này khi hiệu ứng có tác dụng.",
                Role.Summon=>en?"Pay to Summon this way.":"Trả để triệu hồi theo cách này.",
                Role.Material=>en?"Use cards meeting these requirements.":"Dùng các lá đáp ứng yêu cầu này.",
                Role.Limit=>en?"Check how often this is allowed.":"Kiểm tra số lần được phép dùng.",
                _=>en?"Follow this restriction on the card.":"Tuân theo quy định này trên lá."
            };
            // Longer compounds precede their components. Avoid Công in tấn công,
            // Thủ in đối thủ, bỏ in loại bỏ, and chosen words inside quoted names.
            static readonly (string vi,string en,string meaning,string english)[] dictionary={
                ("triệu hồi đặc biệt|gọi đặc biệt","special summon(?:ed|s|ing)?","Không dùng lượt triệu hồi thường.","Does not use your Normal Summon."),
                ("triệu hồi thường|gọi thường","normal summon(?:ed|s|ing)?","Thường chỉ được một lần mỗi lượt, tính cả đặt úp quái.","Normally once per turn, shared with Setting a monster."),
                ("hiến tế","tribut(?:e|es|ed|ing)","Dùng quái làm vật hiến tế. Khác với phá.","Give up a monster. This does not destroy it."),
                ("bộ bài phụ|bộ phụ","extra deck","Nơi chứa quái Dung hợp, Đồng bộ, Xyz và Liên kết.","Holds Fusion, Synchro, Xyz and Link Monsters."),
                ("bộ bài","deck","Rút từ trên cùng trừ khi có chỉ dẫn khác.","Draw from the top unless instructed otherwise."),
                ("loại bỏ","banish(?:ed|es|ing)?","Đưa lá vào khu loại bỏ, tách khỏi Mộ.","Move the card to the banished zone, separate from the Graveyard."),
                ("mộ","graveyard|gy","Nơi thường nhận lá bị phá hoặc bỏ từ tay.","Destroyed or discarded cards usually go here."),
                ("rút","draw(?:s|n|ing)?","Lấy lá trên cùng Bộ bài lên tay.","Take the top card of the Deck into your hand."),
                ("bỏ(?! qua)","discard(?:s|ed|ing)?","Bỏ lá từ tay, thường vào Mộ.","Discard from the hand, usually to the Graveyard."),
                ("trả(?= \\d[\\d.,]* (?:điểm sống|lp))","pay(?= \\d[\\d.,]* lp)","Trừ số Điểm sống ghi trên lá.","Subtract the listed amount from your LP."),
                ("chặn đòn đánh","negate (?:the|that) attack","Dừng đòn đánh đang diễn ra.","Stop the current attack."),
                ("bị chọn để đánh","attack target","Quái này là mục tiêu của đòn đánh.","This monster is the target of the attack."),
                (@"gây \d[\d.,]* sát thương",@"deal(?:s)? \d[\d.,]* damage","Bên chịu sát thương mất từng ấy Điểm sống.","The player taking damage loses this much LP."),
                ("sát thương","damage","Làm giảm Điểm sống bên chịu sát thương.","Reduces the receiving player’s LP."),
                ("được (?:triệu hồi|gọi)(?! thường| đặc biệt)","(?<!normal )(?<!special )summoned","Quái vào sân bằng cách triệu hồi.","The monster enters the field by a Summon."),
                ("xuyên thủ","piercing battle damage","Khi đánh quái thế thủ, phần Công vượt Thủ gây thiệt hại.","Against a defending monster, excess ATK inflicts damage."),
                ("phá(?: hủy| huỷ)?","destroy(?:s|ed|ing)?","Lá bị phá thường vào Mộ.","A destroyed card usually goes to the Graveyard."),
                ("vô hiệu","negat(?:e|es|ed|ing)","Ngăn điều được nêu. Không tự động phá lá.","Stop the specified action. This alone does not destroy the card."),
                ("điểm sống|lp","lp|life points","Về 0 là thua.","At 0 LP you lose the Duel."),
                ("mục tiêu","targets?","Đối tượng được chỉ định cho hành động.","The object chosen for the action."),
                (@"hiệu ứng nhanh|(?<=\()nhanh(?=[,)])","quick effect","Có thể đáp trả khi đủ điều kiện.","Can respond when its requirements are met."),
                ("ngửa","face-up","Cả hai bên đều thấy mặt lá.","Both players can see the card."),
                ("úp","face-down","Mặt lá được che trên sân.","The card face is hidden on the field."),
                ("(?<!tấn )(?<!phản )(?<!thế )công(?! khai)","atk","So với Công hoặc Thủ khi chiến đấu.","Compare with ATK or DEF in battle."),
                ("(?<!đối )(?<!xuyên )(?<!thế )thủ","def","Dùng khi quái ở thế thủ bị tấn công.","Used when a Defense Position monster is attacked."),
                ("cấp","levels?","Quái Xyz và Liên kết không có Cấp.","Xyz and Link Monsters have no Level."),
                ("tay","hands?","Các lá đang cầm, chưa đặt lên sân.","Cards held off the field."),
                ("quái","monsters?","Quái trên sân có thể chiến đấu nếu đủ điều kiện.","Monsters on the field can battle when allowed."),
                ("phép","spells?","Thường kích hoạt từ tay trong Pha Chính.","Usually activated from hand during your Main Phase."),
                ("bẫy","traps?","Thường phải đặt úp từ lượt trước.","Usually must be Set before this turn."),
                ("kích hoạt","activat(?:e|es|ed|ing|ion)","Dùng lá hoặc hiệu ứng để tạo một mắt xích.","Start a Chain Link with a card or effect."),
                ("nếu làm được thì","and if you do","Việc sau cần việc trước thành công.","The second part requires the first to succeed."),
                (@"mỗi lượt(?: \d+ lần)?","(?:once |\\d+ times )?per turn|each turn","Đếm lại khi sang lượt mới.","Count again at the start of each turn."),
                ("mỗi ván","(?:once )?per duel","Tính trong suốt ván đấu.","Count across the entire Duel.")
            };
            static Regex Terms(bool en){
                var forms=Array.ConvertAll(dictionary,d=>"("+(en?d.en:d.vi)+")");
                return new Regex(@"\b(?:"+string.Join("|",forms)+@")\b",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
            }
            static readonly Regex viTerms=Terms(false),enTerms=Terms(true);
            static readonly Regex names=new Regex("\"[^\"]*\"|“[^”]*”");
            static readonly Regex endSentence=new Regex(@"\.(?=\s|$)");
            static readonly Regex whileEnd=new Regex(@", (?!trừ |except |bẫy\b|nếu |if )",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
            static readonly Regex copyLimit=new Regex(@"\b(?:mỗi lượt \d+ lần|(?:once|\d+ times) per turn)\b",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
            static readonly Regex targetVerb=new Regex(@"\b(?:chọn|target)\b",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
            internal static List<Word> Read(string text,string words,bool en)
            {
                var result=new List<Word>();
                if(string.IsNullOrEmpty(words)||string.IsNullOrEmpty(text))return result;
                string masked=names.Replace(text,m=>new string(' ',m.Length));
                void Add(int a,int b,Role role,string limit=null){
                    if(b<=a)return;
                    int before=result.Count;
                    for(var m=(en?enTerms:viTerms).Match(masked,a,b-a);m.Success;m=m.NextMatch()){
                        int i=1;
                        while(!m.Groups[i].Success)i++;
                        var entry=dictionary[i-1];
                        string meaning=en?entry.english:entry.meaning;
                        if(limit!=null&&Regex.IsMatch(m.Value,"lượt|ván|turn|duel",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant))
                            meaning=limit;
                        result.Add(new Word(m.Index,m.Index+m.Length,role,meaning));
                    }
                    if(role==Role.Target){
                        var m=targetVerb.Match(masked,a,b-a);
                        if(m.Success&&(before==result.Count||m.Index+m.Length<=result[before].start))
                            result.Insert(before,new Word(m.Index,m.Index+m.Length,role,en?"Name the target before either player responds.":"Chỉ định mục tiêu trước khi hai bên đáp trả."));
                    }
                }
                // Rust text.rs: each sentence node owns one subtree. Only step
                // has an activation side; choose alone on that side costs nothing.
                int start=0;
                string[] nodes=words.Split('\n');
                if(nodes[0]=="card 2"){
                    int newline=masked.IndexOf('\n');
                    if(newline<0)return result;
                    Add(0,newline,Role.Material);start=newline+1;
                }
                for(int i=0;i<nodes.Length;i++){
                    if(nodes[i]!="sentence 1")continue;
                    var keys=new HashSet<string>();
                    while(i+1<nodes.Length&&nodes[i+1]!="sentence 1"){
                        string s=nodes[++i];
                        if(s.Length>0&&s[0]!='=')keys.Add(s.Split(' ')[0]);
                    }
                    var stop=endSentence.Match(masked,start);
                    if(!stop.Success){result.Clear();return result;}
                    int end=stop.Index;
                    int Find(string token)=>masked.IndexOf(token,start,end-start,StringComparison.OrdinalIgnoreCase);
                    int cut=keys.Contains("colon")?Find(":"):-1;
                    if(cut<0&&keys.Contains("while_so")){
                        var comma=whileEnd.Match(masked,start,end-start);
                        if(comma.Success)cut=comma.Index;
                    }
                    if(cut>=0){
                        if(keys.Contains("per_turn")){
                            var cap=copyLimit.Match(masked,start,cut-start);
                            if(cap.Success){
                                Add(start,cap.Index,Role.Condition);
                                Add(cap.Index,cap.Index+cap.Length,Role.Limit,en?"Count uses on this copy each turn.":"Đếm số lần dùng riêng cho bản này trong lượt.");
                                start=cap.Index+cap.Length;
                            }
                        }
                        Add(start,cut,Role.Condition);start=cut+1;
                    }
                    int step=keys.Contains("step")?Find(";"):-1;
                    if(step>=0){
                        if(keys.Contains("choose")){
                            int target=Find(en?"target ":"chọn ");
                            int join=Find(en?", then target ":", rồi chọn ");
                            if(join>=0&&join<step){
                                Add(start,join,Role.Cost);
                                target=join+(en?7:6);
                            }
                            if(target>=start&&target<step)Add(target,step,Role.Target);
                        }else Add(start,step,Role.Cost);
                        start=step+1;
                    }
                    int by=keys.Contains("own_by")?Find(en?" by ":" bằng cách "):-1;
                    if(by>=0){Add(start,by,Role.Rule);Add(by,end,Role.Summon);}
                    else if(keys.Contains("to_use"))Add(start,end,Role.Cost);
                    else if(keys.Overlaps(new[]{"use_turn","activate_turn","use_duel","summon_once","one_of"})){
                        bool named=!keys.Contains("one_of")||keys.Contains("one_of_name");
                        Add(start,end,Role.Limit,named?
                            (en?"All copies with this name share the limit.":"Các bản cùng tên dùng chung giới hạn này."):
                            (en?"Choose only one of the listed effects.":"Chỉ dùng một trong các hiệu ứng đã nêu."));
                    }
                    else if(keys.Overlaps(new[]{"own_may","own_only","own_rite","act_hand","equip_only","no_normal","no_reply","not_in_damage","in_damage"}))Add(start,end,Role.Rule);
                    else Add(start,end,Role.Effect);
                    start=end+1;
                }
                if(start==0&&Array.Exists(nodes,s=>s.StartsWith("part_",StringComparison.Ordinal)))Add(0,text.Length,Role.Material);
                return result;
            }
        }

        readonly List<(Rect area,Gloss.Word word)> glossLinks=new List<(Rect,Gloss.Word)>();
        string glossText,glossPrint;
        int glossIndex=-1,glossSize,glossLanguage;
        Rect glossArea;
        float glossScale;
        Board glossBoard;
        (int id,int side,Zone zone,int slot,int page) glossSource;
        bool glossDrawn,glossChainOnly,glossIntercepted,glossRightDismissed;
        bool glossaryOpen=>glossIndex>=0;
        // Replace the card header only. The term stays in view at its original
        // position, and the back button lies inside the reader's pointer path.
        // The lower-left column still shows Cancel and the Chain.
        Rect GlossPanel=>R(ReaderFrame.x,ReaderFrame.y,422,172);
        Rect GlossClose=>R(GlossPanel.x+6,GlossPanel.y+4,90,36);
        bool OverGlossary=>glossIntercepted||glossaryOpen;
        void GlossaryInput()
        {
            glossDrawn=glossIntercepted=false;
            if(page!=Place.Arena||overlay!=Overlay.None||passage!=null||RoomInterrupted||carry!=null||
               glossBoard!=Board||showResult||dealing||WithoutPanels||isReview){
                glossIndex=-1;return;
            }
            var e=Event.current;
            bool right=e.type==EventType.MouseDown&&e.button==1;
            if(right&&e.clickCount<=1)glossRightDismissed=false;
            if(!glossaryOpen){
                if(right&&glossRightDismissed){glossIntercepted=true;ConsumeCardEvent();}
                return;
            }
            // Hit consumes a press, but Hot would still move the command cursor
            // underneath the panel. Freeze it until the pointer actually moves.
            glossIntercepted=true;
            if(pendingDrop!=null){
                pendingDrop.pointer=Mouse;
                pendingDrop.followPointer=false;
            }
            // Keep other words clickable. Everywhere else an outside press
            // dismisses just this explanation, even over a command or a cost.
            var screen=R(0,0,Size.x,Size.y);
            if(Hit(screen,null,true,1,true)){
                glossRightDismissed=true;
                glossIndex=-1;
                return;
            }
            if(Hit(GlossClose)){glossIndex=-1;return;}
            if(!GlossPanel.Contains(Mouse)){
                foreach(var link in glossLinks)
                    if(link.area.Contains(Mouse)&&CardEvent is CardPointer.None or CardPointer.Press)return;
                if(Hit(screen,null,true,0,true)){glossIndex=-1;return;}
            }else if(Hit(GlossPanel,null,true))return;
            if(CardEvent!=CardPointer.None)ConsumeCardEvent();
        }
        bool GlossaryKeys()
        {
            if(page!=Place.Arena||overlay!=Overlay.None||passage!=null||RoomInterrupted||carry!=null||isReview||WithoutPanels||
               showResult||dealing||glossBoard!=Board||!glossDrawn||glossLinks.Count==0)return false;
            if(glossaryOpen&&Input.GetKeyDown(KeyCode.Escape)){glossIndex=-1;return true;}
            // The player may be reading a different card from the marked one.
            // Do not forward Enter, a hint or a navigation key to the game.
            if(!Input.GetKeyDown(KeyCode.G))return glossaryOpen;
            int dir=Input.GetKey(KeyCode.LeftShift)||Input.GetKey(KeyCode.RightShift)?-1:1;
            int old=glossIndex;
            do{
                glossIndex=((glossIndex<0&&dir<0?0:glossIndex)+dir+glossLinks.Count)%glossLinks.Count;
            }while(old>=0&&glossIndex!=old&&glossLinks[glossIndex].word.start==glossLinks[old].word.start);
            return true;
        }
        void GlossLayout(Rect area,RulesPages pages,int id)
        {
            glossPrint=string.Concat(pages.parts);
            LocateTerms(area,pages,Gloss.Read(glossPrint,db.cards[id].words,pages.language==1),glossLinks);
        }
        static void LocateTerms(Rect area,RulesPages pages,List<Gloss.Word> terms,List<(Rect area,Gloss.Word word)> links)
        {
            links.Clear();
            string text=pages.parts[pages.at];
            var style=TextStyle(pages.size,Face.Plain,TextAnchor.UpperLeft,true,DuelLanguage.Script(text));
            var content=new GUIContent(text);
            int offset=pages.Start;
            foreach(var word in terms){
                int a=Math.Max(0,word.start-offset),end=Math.Min(text.Length,word.end-offset);
                while(a<end){
                    if(char.IsWhiteSpace(text[a])){a++;continue;}
                    // GetCursorPixelPosition sees the same complete wrapped line as
                    // G.Marked. A prefix measured separately can wrap differently.
                    var first=style.GetCursorPixelPosition(area,content,a);
                    int b=a+1;
                    while(b<end&&!char.IsWhiteSpace(text[b])&&Mathf.Abs(style.GetCursorPixelPosition(area,content,b).y-first.y)<1)b++;
                    var last=style.GetCursorPixelPosition(area,content,b);
                    float right=Mathf.Abs(last.y-first.y)<1?last.x:first.x+Width(text.Substring(a,b-a),pages.size,Face.Plain,true);
                    var hit=Rect.MinMaxRect(Mathf.Max(area.x,first.x),Mathf.Max(area.y,first.y),
                        Mathf.Min(area.xMax,right),Mathf.Min(area.yMax,first.y+style.lineHeight));
                    if(hit.width>0&&hit.height>0){
                        int previous=links.Count-1;
                        if(previous>=0&&links[previous].word.start==word.start&&Mathf.Abs(links[previous].area.y-hit.y)<1){
                            hit.xMin=links[previous].area.xMin;
                            links[previous]=(hit,word);
                        }else links.Add((hit,word));
                    }
                    a=b;
                }
            }
        }
        static bool GlossVisible(Side who,int id,int side,Zone zone,int slot)
        {
            if(id<0)return false;
            return zone switch{
                Zone.Unit=>(uint)slot<who.units.Length&&(side==0||!who.units[slot].hidden)&&who.units[slot].id==id,
                Zone.Back=>(uint)slot<who.supports.Length&&(side==0||!who.supports[slot].hidden)&&who.supports[slot].id==id,
                Zone.Ground=>(side==0||!who.groundHidden)&&who.ground==id,
                Zone.Hand=>side==0&&(slot<0?Array.IndexOf(who.hand,id)>=0:(uint)slot<who.hand.Length&&who.hand[slot]==id),
                Zone.Deck or Zone.Extra=>side==0,
                _=>true // Public piles, current choices and chain links already filtered by the reader.
            };
        }
        bool EffectGlossary(Rect textArea,RulesPages pages,int id,int side,Zone zone,int slot,bool chainOnly=false)
        {
            if(carry!=null||pages.language>1||id<0||pages.id!=id||(uint)side>=Board.sides.Length)return false;
            if(chainOnly){
                // The link being read is public even if its source has paid itself
                // as a cost. Never consult the card now occupying that place.
                if(Board.chain.Length==0)return false;
                var top=Board.chain[ReaderLink];
                if(top.id!=id||top.side!=side||top.zone!=zone||top.from!=slot)return false;
            }else if(!GlossVisible(Board.sides[side],id,side,zone,slot))return false;
            glossDrawn=true;
            var source=(id,side,zone,slot,pages.at);
            string text=pages.parts[pages.at];
            if(glossSource!=source||glossChainOnly!=chainOnly||glossBoard!=Board||glossText!=text||glossSize!=pages.size||
               glossArea!=textArea||glossScale!=Scale||glossLanguage!=pages.language){
                glossSource=source;glossChainOnly=chainOnly;glossBoard=Board;glossIndex=-1;glossText=text;glossSize=pages.size;
                glossLanguage=pages.language;glossArea=textArea;glossScale=Scale;
                GlossLayout(textArea,pages,id);
            }
            for(int i=0;i<glossLinks.Count;i++){
                var (area,word)=glossLinks[i];
                bool active=glossaryOpen&&glossLinks[glossIndex].word.start==word.start;
                bool bright=active||Hot(area);
                // An underline offers a definition, even on a static preview.
                // Reserve the reader's highlight and tick for actual game state.
                Box(R(area.x,area.yMax-2,area.width,bright?2:1),bright?Ivory:Alpha(Pale,.74f));
                if(Hit(area)){
                    glossIndex=active?-1:i;
                    return true;
                }
            }
            return false;
        }
        void FinishGlossary()
        {
            if(!glossDrawn||glossBoard!=Board||overlay!=Overlay.None||page!=Place.Arena||RoomInterrupted||Block||passage!=null){
                glossIndex=-1;return;
            }
            if(!glossaryOpen||Event.current.type!=EventType.Repaint)return;
            var word=glossLinks[glossIndex].word;
            bool en=glossLanguage==1;
            var panel=GlossPanel;
            Border(panel,C(0x0b122c),Sky,7,2);
            float x=panel.x+14,y=panel.y,w=panel.width-28;
            void Label(float top,float height,string value,int size,Color color,Face face=Face.Plain)=>
                Text(R(x,y+top,w,height),value,size,color,face,TextAnchor.MiddleLeft,true,14,true);
            string term=glossPrint.Substring(word.start,word.end-word.start);
            string title=Gloss.Title(word.role,en)+(word.meaning.Length>0?"  ·  "+term:"");
            float titleX=GlossClose.xMax+8;
            Text(R(titleX,y+3,panel.xMax-14-titleX,37),title,18,Sky,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
            Border(GlossClose,Hot(GlossClose)?CoolLine:Night,Sky,4);
            Chevron(new Vector2(GlossClose.x+12,GlossClose.center.y),-1,Ivory,5);
            Text(R(GlossClose.x+20,GlossClose.y,66,36),en?"Back":"Quay lại",15,Ivory,Face.Bold,TextAnchor.MiddleCenter,false,13,true);
            Label(40,52,word.meaning.Length==0?Gloss.Explain(word.role,en):word.meaning,18,Ivory);
            if(word.meaning.Length>0)Label(88,36,Gloss.Explain(word.role,en),16,Pale);
            Label(121,30,GlossContext(word,en,term.ToLowerInvariant()),17,Mint,Face.Bold);
            Label(149,20,en?"G: next   ·   Shift+G: previous   ·   Esc: back":"G: từ sau   ·   Shift+G: từ trước   ·   Esc: quay lại",14,Pale);
        }
        string GlossContext(Gloss.Word word,bool en,string term)
        {
            var (id,side,zone,slot,_)=glossSource;
            bool definite=zone==Zone.Ground||slot>=0&&zone is Zone.Unit or Zone.Back or Zone.Hand or Zone.Grave or Zone.Out;
            bool Matches(string text,string words){
                if(string.IsNullOrEmpty(text))return false;
                var passage=RulesPages.Passage(glossPrint,DuelLanguage.Sentence(text,words));
                return passage.from>=0&&word.start<passage.from+passage.length&&word.end>passage.from;
            }
            // A tick counts uses of this effect. It says nothing about whether
            // it resolved or another effect on the same card can still be used.
            bool spent=false;
            if(definite&&!glossChainOnly){
                foreach(var used in packet.view.sides[side].spent){
                    if(used.id!=id||used.Where!=zone||used.slot!=slot||!Matches(used.text,used.words))continue;
                    spent=true;break;
                }
            }
            if(definite||glossChainOnly){
                var links=packet.view.chain;
                int active=ResolvingChoice(packet.view);
                for(int i=links.Length-1;i>=0&&(!glossChainOnly||i==links.Length-1);i--){
                    int index=ReadingLink(i,links.Length,active);
                    var link=links[index];
                    if(link.id!=id||link.seat!=side||link.Where!=zone||link.slot!=slot||!Matches(link.text,link.words))continue;
                    if(index==active)return en?"Resolving this Chain Link.":"Đang giải quyết mắt xích này.";
                    return link.state switch{
                        "negated"=>en?"This Chain Link was negated.":"Mắt xích này đã bị vô hiệu.",
                        "done"=>en?"This Chain Link has resolved.":"Mắt xích này đã giải quyết xong.",
                        _ when spent=>en?"Limit reached · Still on the Chain.":"Đã hết lượt dùng · Vẫn đang chờ trong Chuỗi.",
                        _=>en?"Waiting on the Chain.":"Đang chờ giải quyết trong Chuỗi."
                    };
                }
            }
            if(glossChainOnly)return en?"Reading a Chain Link.":"Đang đọc một mắt xích trong Chuỗi.";
            if(definite){
                foreach(var lit in shownRules.lit){
                    if(word.start>=lit.to||word.end<=lit.from)continue;
                    if(lit.spent){spent=true;continue;}
                    if(side!=0||!human)continue;
                    foreach(var pick in Picks)
                        if(pick.act=="activate"&&pick.side==side&&pick.id==id&&pick.Where==zone&&pick.slot==slot&&Matches(pick.text,pick.words))
                            return en?"Available now.":"Có thể dùng ngay.";
                }
                if(spent)return en?"This effect has reached its limit.":"Hiệu ứng này đã hết lượt dùng.";
            }
            // The source's controller need not be the subject (Q2). Show both
            // public counts, without inferring the type of a face-down card.
            Side mine=Board.sides[0],other=Board.sides[1];
            string Both(string label,int a,int b)=>en?$"{label} · You: {a} · Opponent: {b}":$"{label} · Bạn: {a} · Đối thủ: {b}";
            if(term is "deck" or "bộ bài" or "rút" or "draw" or "draws" or "drawn")
                return Both(en?"Deck":"Bộ bài",mine.deck,other.deck);
            if(term is "tay" or "hand" or "hands" or "bỏ" or "discard")
                return Both(en?"Hand":"Trên tay",mine.hand.Length,other.hand.Length);
            if(term is "mộ" or "graveyard" or "gy")
                return Both(en?"Graveyard":"Mộ",mine.grave.Length,other.grave.Length);
            if(term is "lp" or "life points" or "điểm sống" or "pay" or "trả"||term.Contains("damage")||term.Contains("sát thương"))
                return Both(en?"LP":"Điểm sống",mine.lp,other.lp);
            int FaceUp(Side s,bool back){
                int n=0;
                if(back){
                    foreach(var card in s.supports)if(!card.hidden&&card.id>=0)n++;
                    if(!s.groundHidden&&s.ground>=0)n++;
                }else foreach(var unit in s.units)if(!unit.hidden&&unit.id>=0)n++;
                return n;
            }
            if(term is "phép" or "bẫy" or "spell" or "spells" or "trap" or "traps")
                return Both(en?"Face-up Spells/Traps":"Phép/Bẫy ngửa",FaceUp(mine,true),FaceUp(other,true));
            return Both(en?"Face-up monsters":"Quái ngửa",FaceUp(mine,false),FaceUp(other,false));
        }
    }
}
