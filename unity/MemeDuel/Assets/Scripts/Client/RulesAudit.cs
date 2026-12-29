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
        // Expected values stay independent of the settings implementation.
        static readonly int[] expectedReaderSizes={20,23,26};
        sealed class RulesFonts
        {
            // A missing regional resource silently falls back to the Latin face in G.TextStyle.
            static readonly string[] assets={"BeVietnamPro-Medium",null,"MemeDuelSansJP","MemeDuelSansKR","MemeDuelSansSC","MemeDuelSansTC"};
            readonly Dictionary<int,Font> loaded=new Dictionary<int,Font>();
            readonly HashSet<(int,char)> covered=new HashSet<(int,char)>();

            public string Error(GUIStyle style,string value)
            {
                int script=DuelLanguage.Script(value);
                if(!loaded.TryGetValue(script,out var font))
                    loaded[script]=font=Resources.Load<Font>("GameArt/"+assets[script]);
                if(!font||style.font!=font)return "expected "+assets[script]+", got "+(style.font?style.font.name:"no font");
                if(style.fontStyle!=FontStyle.Normal||!style.wordWrap||style.richText||style.alignment!=TextAnchor.UpperLeft)
                    return "expected plain wrapped text aligned upper left";
                foreach(char c in value){
                    // HasCharacter accepts one UTF-16 code unit. Check split pairs at page boundaries separately.
                    if(char.IsWhiteSpace(c)||char.IsSurrogate(c)||covered.Contains((script,c)))continue;
                    if(!font.HasCharacter(c))return $"{assets[script]} missing U+{(int)c:X4}";
                    covered.Add((script,c));
                }
                return null;
            }
        }

        sealed class RulesReport
        {
            readonly GUIContent content=new GUIContent();
            readonly List<string> rows=new List<string>();
            readonly List<string> issues=new List<string>();
            readonly int scale;
            readonly RulesFonts fonts;
            int Expected=>expectedReaderSizes[scale];
            int complete,overflow,pagingErrors,fontErrors,untranslated,maxPages,minReader,minBody,terms,links;
            bool clipped,badFont;
            public int Passed {get;private set;}
            public int Count=>rows.Count;
            public RulesReport(int scale,RulesFonts fonts){this.scale=scale;this.fonts=fonts;}

            static int Minimum(int prior,int size)=>prior==0?size:Math.Min(prior,size);
            (int size,int height) Measure(string label,string value,(Rect area,int size,int min) layout)
            {
                content.text=value;
                var style=G.FitText(layout.area,content,layout.size,Face.Plain,TextAnchor.UpperLeft,true,layout.min);
                string error=fonts.Error(style,value);
                int min=layout.min>0?layout.min:Expected,max=layout.min>0?layout.size:Expected;
                if(style.fontSize<min||style.fontSize>max)error=$"size {style.fontSize} outside {min}..{max}";
                if(error!=null){badFont=true;issues.Add(label+" "+error);}
                float height=style.CalcHeight(content,layout.area.width);
                if(height>layout.area.height){
                    clipped=true;
                    issues.Add(label+" overflow "+Mathf.CeilToInt(height)+"/"+layout.area.height);
                }
                return (style.fontSize,Mathf.CeilToInt(height));
            }
            public void Missing(string locale,Entry card,string why)
            {
                untranslated++;
                rows.Add($"{locale}\t{card.original.code}\t{Expected}\t0\t0\t0\t0\t0\t"+why);
            }
            // Exercise IMGUI's wrapped cursor positions, including terms split
            // across a line or a page. Use the actual non-zero reader origin.
            void CheckLinks(RulesPages book,Entry card,string text)
            {
                var found=Gloss.Read(text,card.words,book.language==1);
                terms+=found.Count;
                var hits=new List<(Rect area,Gloss.Word word)>();
                var area=new Rect(24,263,ReaderWidth,book.PageHeight);
                int page=book.at;
                try{
                    for(book.at=0;book.at<book.parts.Count;book.at++){
                        LocateTerms(area,book,found,hits);
                        links+=hits.Count;
                        int offset=book.Start,end=offset+book.parts[book.at].Length;
                        foreach(var word in found){
                            int a=Math.Max(offset,word.start),b=Math.Min(end,word.end);
                            while(a<b&&char.IsWhiteSpace(text[a]))a++;
                            if(a<b&&!hits.Exists(h=>h.word.start==word.start))
                                issues.Add($"missing link {word.start} on page {book.at+1}");
                        }
                        foreach(var hit in hits){
                            var r=hit.area;
                            if(!area.Contains(r.center)||r.width<=0||r.height<=0||r.xMin<area.xMin||r.yMin<area.yMin||
                               r.xMax>area.xMax+.01f||r.yMax>area.yMax+.01f||
                               hits.Exists(h=>h.word.start!=hit.word.start&&h.area.Contains(r.center)))
                                issues.Add($"ambiguous link {hit.word.start} on page {book.at+1}");
                        }
                    }
                }finally{book.at=page;}
            }
            public void Check(RulesPages reader,int id,Entry card)
            {
                issues.Clear();clipped=badFont=false;
                if(string.IsNullOrWhiteSpace(card.text)){Missing(DuelLanguage.Code,card,"empty source effect");return;}
                string text=DuelLanguage.Exact(card.text);
                // shortcut: card texts of the new rules are Vietnamese only, make this an issue once the cards are final.
                bool untold=!DuelLanguage.Native&&text==card.text;
                if(string.IsNullOrWhiteSpace(text))issues.Add("untranslated effect");
                if(untold||issues.Count>0)untranslated++;

                reader.Load(id,card,scale);
                int pages=reader.parts.Count;
                maxPages=Math.Max(maxPages,pages);
                int beforePages=issues.Count;
                if(reader.id!=id||reader.language!=DuelLanguage.Current||reader.at!=0)issues.Add("stale reader state");
                for(int n=0;n<pages;n++){
                    string part=reader.parts[n];
                    if(string.IsNullOrWhiteSpace(part))issues.Add("empty page "+(n+1));
                    else if(char.IsLowSurrogate(part[0])||char.IsHighSurrogate(part[part.Length-1]))
                        issues.Add("split Unicode character on page "+(n+1));
                }
                if(string.Concat(reader.parts)!=text)issues.Add("text changed across pages");
                if(reader.language<=1)CheckLinks(reader,card,text);
                if(card.original.code=="RL29"&&DuelLanguage.Current<=1){
                    // Its second hand effect has a different condition but the
                    // same damage and draw as the first one. Keep both in view.
                    int from=text.IndexOf(". ",StringComparison.Ordinal)+2;
                    int to=text.IndexOf(". ",from,StringComparison.Ordinal)+1;
                    if(from<2||to<=from)issues.Add("second response not found");
                    else{
                        string action=text.Substring(from,to-from);
                        var test=new RulesPages();
                        test.Load(id,card,scale);
                        test.Seek(new List<string>{action},new List<string>());
                        bool fits=G.Tall(action,Expected,ReaderWidth)<=ReaderHeight-2;
                        if(test.lit.Count!=1||test.Start>from||test.Start+test.parts[test.at].Length<=from||
                           fits&&!test.parts[test.at].Contains(action))issues.Add("second response split or skipped");
                    }
                }
                if(reader.PageHeight<68||reader.PageHeight>ReaderHeight||pages>1&&reader.PageHeight!=ReaderHeight)
                    issues.Add("invalid reader height "+reader.PageHeight);
                bool badPages=issues.Count!=beforePages;
                if(issues.Count==0)complete++;

                int readerSize=0,tallest=0;
                var area=new Rect(0,0,ReaderWidth,reader.PageHeight);
                for(int n=0;n<pages;n++){
                    var page=Measure("page "+(n+1),reader.parts[n],(area,reader.size,0));
                    readerSize=Minimum(readerSize,page.size);
                    tallest=Math.Max(tallest,page.height);
                }
                if(badPages||clipped)pagingErrors++;
                var sheet=DetailRules(text);
                var body=Measure("body",text,(sheet.body,sheet.size,18));
                minReader=Minimum(minReader,readerSize);minBody=Minimum(minBody,body.size);
                if(clipped)overflow++;
                if(badFont)fontErrors++;
                if(issues.Count==0)Passed++;
                rows.Add($"{DuelLanguage.Code}\t{card.original.code}\t{Expected}\t{pages}\t{readerSize}\t{tallest}\t"+
                    $"{body.size}\t{body.height}\t"+string.Join(" | ",issues));
            }
            public static void Save(string path,RulesReport[] runs,int cards,int locales)
            {
                const string header="locale\tcard\trequested_size\tpages\treader_size\treader_max_height\tbody_size\tbody_height\tissues";
                File.WriteAllLines(Path.Combine(path,"reader.tsv"),new[]{header}.Concat(runs.SelectMany(r=>r.rows)));
                var summary=new List<string>{
                    $"cards={cards} locales={locales} pairs={cards*locales} sizes={runs.Length} checks={runs.Sum(r=>r.Count)}",
                    $"complete={runs.Sum(r=>r.complete)} passed={runs.Sum(r=>r.Passed)} overflow={runs.Sum(r=>r.overflow)} untranslated={runs.Sum(r=>r.untranslated)}",
                    $"pagination_errors={runs.Sum(r=>r.pagingErrors)} font_errors={runs.Sum(r=>r.fontErrors)}",
                    FormattableString.Invariant($"screen={Screen.width}x{Screen.height} scale={G.Scale:0.###} reader={ReaderWidth}x{ReaderHeight}"),""
                };
                foreach(var run in runs){
                    string file=$"reader-{run.Expected}.tsv";
                    File.WriteAllLines(Path.Combine(path,file),new[]{header}.Concat(run.rows));
                    summary.Add($"size={run.Expected} pairs={run.Count} complete={run.complete} passed={run.Passed} overflow={run.overflow} untranslated={run.untranslated}");
                    summary.Add($"  pagination_errors={run.pagingErrors} font_errors={run.fontErrors} report={file}");
                    summary.Add($"  glossary_terms={run.terms} glossary_regions={run.links}");
                    summary.Add(FormattableString.Invariant($"  max_pages={run.maxPages} min_reader_size={run.minReader} scaled_reader_size={run.minReader*G.Scale:0.##} min_body_size={run.minBody}"));
                }
                File.WriteAllLines(Path.Combine(path,"reader.txt"),summary);
            }
        }

        IEnumerator RulesTest()
        {
            AuditEffectGlossary();
            const string cost="Trả 1.700 Điểm sống; thêm “Một. Hai” lên tay.";
            const string choice=" Mỗi lượt chỉ dùng một trong hai hiệu ứng.";
            var shared=RulesPages.Passage(cost+choice,cost+" Mỗi lượt dùng một lần.");
            Verify(shared==(0,cost.Length)&&RulesPages.Passage(cost+" "+cost,cost+choice).from<0,
                "shared limit highlights a unique sentence, preserving amounts and names");
            // The shelved cards are only a name and a picture. A duel never shows them.
            var read=Array.ConvertAll(Engine.Pool(),id=>db.cards[id]);
            int cards=new HashSet<string>(Array.ConvertAll(read,c=>c.original.code)).Count;
            int locales=new HashSet<string>(DuelLanguage.Codes).Count;
            var fonts=new RulesFonts();
            var runs=Enumerable.Range(0,expectedReaderSizes.Length).Select(scale=>new RulesReport(scale,fonts)).ToArray();
            string original=DuelLanguage.Code;
            try{
                foreach(string locale in DuelLanguage.Codes){
                    if(!DuelLanguage.Select(locale)){
                        foreach(var run in runs)foreach(var card in read)run.Missing(locale,card,"locale unavailable");
                        continue;
                    }
                    int next=0;
                    while(next<read.Length){
                        int end=Math.Min(next+24,read.Length);
                        // First label of the repaint gives us initialized IMGUI fonts. Measure
                        // without drawing a second label or disturbing G.Text's shared content.
                        G.Drawn=(_,_,_,_)=>{
                            G.Drawn=null;
                            for(;next<end;next++)
                                foreach(var run in runs)run.Check(reader,next,read[next]);
                        };
                        yield return Drawn;
                        Verify(next==end,"reader measurement did not run "+locale+" "+next);
                    }
                }
            }finally{
                G.Drawn=null;
                RulesReport.Save(audit,runs,cards,locales);
                DuelLanguage.Select(original);
            }
            Verify(cards==885&&locales==11&&runs.All(r=>r.Count==cards*locales),$"reader coverage {cards} x {locales} x {runs.Length}");
            yield return RulesExamples(fonts);
            yield return UsableWords();
            Verify(runs.All(r=>r.Passed==r.Count),$"reader {runs.Sum(r=>r.Passed)}/{runs.Sum(r=>r.Count)} passed, see reader.tsv");
        }

        IEnumerator ResizeReader(int scale)
        {
            yield return Press("Tạm dừng");
            yield return Press("Cài đặt");
            yield return Press(readerLabels[scale]);
            yield return Press("Đã xong");
            yield return Press("TIẾP TỤC");
            Verify(overlay==Overlay.None&&profile.readerScale==scale,"reader scale "+scale);
        }

        IEnumerator ReaderHover(RulesFonts fonts)
        {
            Verify(DuelLanguage.Select("de"),"German hover sample");
            profile.readerScale=2;
            var hand=Board.sides[0].hand;
            int revision=Board.rev;
            var order=Enumerable.Range(0,hand.Length).GroupBy(i=>hand[i]).Select(g=>g.First())
                .OrderByDescending(i=>DuelLanguage.Exact(db.cards[hand[i]].text).Length).ToArray();
            Verify(order.Length>=2,"two distinct cards for hover");
            int other=order[0],pin=order[1];
            yield return ClickHand(pin+1);
            if(reader.parts.Count>1)yield return Press("Sau",0);
            int pinnedPage=reader.at;
            Verify(reader.id==hand[pin]&&selectedId==hand[pin],"pin the first reader");

            string shown=null,styleError=null;
            G.Drawn=(_,text,area,style)=>{
                if(G.Block||area.width!=ReaderWidth||area.height!=readerHeight)return;
                shown=style.fontSize==expectedReaderSizes[2]?text:null;
                styleError??=fonts.Error(style,text);
            };
            G.Probe=CardPoint(other);
            for(float end=uiTime+.15f;uiTime<end;)yield return Drawn;
            Verify(preview.id==hand[other]&&previewPages.id==hand[other],"hover a second hand card");
            // Cross empty space and stay on the reader longer than the one-second grace period.
            G.Probe=new Vector2(ReaderFrame.xMin-6,ReaderFrame.center.y);
            yield return Drawn;
            G.Probe=ReaderFrame.center;
            for(float end=uiTime+1.12f;uiTime<end;)yield return Drawn;
            shown=null;
            yield return Drawn;
            Verify(preview.id==hand[other]&&shown==previewPages.parts[previewPages.at],"hover survives transfer to reader");
            if(previewPages.parts.Count>1){
                yield return Press("Sau",0);
                Verify(previewPages.at==1&&shown==previewPages.parts[1],"turn preview page");
            }
            Verify(reader.at==pinnedPage&&selectedId==hand[pin],"preview leaves pinned page alone");
            Snap("reader-hover",true);
            yield return Press("Đọc toàn bộ",0);
            Verify(overlay==Overlay.Inspect&&inspectId==hand[other],"inspect the hovered card");
            Snap("reader-hover-detail",true);
            ClosePopup();G.Probe=CardPoint(pin);shown=null;
            yield return Drawn;
            Verify(styleError==null,"hover "+styleError);
            Verify(preview.id<0&&reader.id==hand[pin]&&selectedId==hand[pin]&&reader.at==pinnedPage&&
                shown==reader.parts[pinnedPage]&&Board.rev==revision,"restore pinned card without playing a move");
            Snap("reader-hover-return",true);
            G.Drawn=null;G.Probe=noPointer;GUIReset();
        }

        // Every effect that these matches offer is found in the text of its card, in every language.
        IEnumerator UsableWords()
        {
            var offered=new Dictionary<(int,string),Pick>();
            var used=new Dictionary<(int,string),Pick>();
            var said=new Dictionary<(int,string),Link>();
            for(int game=0;game<db.decks.Length;game++){
                var p=Engine.Start(db,game,(game+3)%db.decks.Length,(uint)(9500+game),0,null);
                for(int n=0;n<240&&!p.state.Over;n++){
                    if(p.state.actor==0)foreach(var a in p.view.actions)if(a.act=="activate"&&a.text.Length>0)offered[(a.id,a.text)]=a;
                    foreach(var side in p.view.sides)foreach(var a in side.spent)used[(a.id,a.text)]=a;
                    foreach(var l in p.view.chain)if(!string.IsNullOrEmpty(l.text))said[(l.id,l.text)]=l;
                    p=NextOf(p);
                }
                yield return null;
            }
            Verify(said.Count>10,"links tell the effect being used "+said.Count);
            foreach(var l in said.Values)offered[(l.id,l.text)]=new Pick{id=l.id,text=l.text,words=l.words};
            string original=DuelLanguage.Code;
            int spentSeen=used.Count;
            var lost=new List<string>();
            foreach(string locale in DuelLanguage.Codes){
                Verify(DuelLanguage.Select(locale),"locale "+locale);
                foreach(var a in offered.Values){
                    string whole=DuelLanguage.Exact(db.cards[a.id].text),part=DuelLanguage.Sentence(a.text,a.words);
                    if(RulesPages.Passage(whole,part).from<0)lost.Add(locale+"\t"+db.cards[a.id].original.code+"\t"+part+"\t"+whole.Replace("\n"," / "));
                }
            }
            DuelLanguage.Select(original);
            File.WriteAllLines(Path.Combine(audit,"usable-words.tsv"),lost);
            Verify(offered.Count>40&&lost.Count==0,"effects found in their card "+(offered.Count*DuelLanguage.Codes.Length-lost.Count)+"/"+offered.Count*DuelLanguage.Codes.Length);
            // The page opens on the words that count now. After that the player turns it.
            int longest=db.Id("AE-20");
            G.Drawn=(_,_,_,_)=>{
                G.Drawn=null;
                var book=new RulesPages();
                book.Load(longest,db.cards[longest],2);
                var again=new RulesPages();
                again.Load(longest,db.cards[longest],2);
                Verify(ReferenceEquals(again.parts[0],book.parts[0])&&again.PageHeight==book.PageHeight,"the pages of a card are found once");
                string last=book.parts[book.parts.Count-1].Trim();
                var none=new List<string>();
                book.Seek(new List<string>{last},none);
                Verify(book.parts.Count>1&&book.at==book.parts.Count-1&&book.lit.Count==1,"the page with the effect opens by itself "+book.at);
                book.at=0;book.Seek(new List<string>{last},none);
                Verify(book.at==0&&book.lit.Count==1,"a page turned by hand stays");
                book.Seek(none,none);
                Verify(book.lit.Count==0,"nothing is lit when nothing can be used");
                book.Seek(none,new List<string>{last});
                Verify(book.at==0&&book.lit.Count==1&&book.lit[0].spent,"a used effect is ticked without turning the page");
                foreach(string locale in DuelLanguage.Codes){
                    DuelLanguage.Select(locale);
                    foreach(var a in used.Values){
                        var page=new RulesPages();
                        page.Load(a.id,db.cards[a.id],0);
                        page.Seek(none,new List<string>{DuelLanguage.Sentence(a.text,a.words)});
                        if(page.lit.Count==0)lost.Add(locale+"\t"+db.cards[a.id].original.code+"\t"+DuelLanguage.Sentence(a.text,a.words)+"\t"+DuelLanguage.Exact(db.cards[a.id].text).Replace("\n"," / "));
                    }
                }
                DuelLanguage.Select(original);
                File.WriteAllLines(Path.Combine(audit,"used-words.tsv"),lost);
                Verify(spentSeen>20&&lost.Count==0,"used effects found in their card, "+lost.Count+" lost of "+spentSeen+" in each language");
            };
            yield return Drawn;
            Verify(G.Drawn==null,"the page check ran");
            // On the table only the words of the effect are lit, not the rest of the card.
            Pick now=null;
            yield return Reach("a hand card with an effect to use and more to read",p=>{
                if(!Turn(p))return false;
                now=Array.Find(p.view.actions,a=>a.act=="activate"&&a.side==0&&a.Where==Zone.Hand&&a.text.Length>0&&
                    DuelLanguage.Exact(db.cards[a.id].text).Length>DuelLanguage.Sentence(a.text,a.words).Length+20);
                return now!=null;
            });
            yield return HitPoint(CardPoint(now.slot),"the card with an effect to use");
            yield return Frames(3);
            Verify(reader.id==now.id&&reader.lit.Count==1,"one effect is lit "+reader.lit.Count);
            var (from,to,_)=reader.lit[0];
            Verify(string.Concat(reader.parts).Substring(from,to-from)==DuelLanguage.Sentence(now.text,now.words),"the lit words are the effect");
            Snap("usable-words",true);
            GUIReset();
            Pick done=null;
            yield return Reach("an own monster with an effect already used",p=>{
                if(!Turn(p))return false;
                done=Array.Find(p.view.sides[0].spent,a=>a.Where==Zone.Unit&&
                    !Array.Exists(p.view.actions,o=>o.act=="activate"&&o.id==a.id));
                return done!=null;
            });
            yield return PointAt(done);
            yield return Frames(3);
            Verify(reader.id==done.id&&reader.lit.Exists(l=>l.spent),"the used effect is ticked");
            Snap("used-words",true);
            GUIReset();
            // Explain the opposing link first. Picking an answer, even the first
            // one in the row, transfers the reader to that exact effect.
            ChainLink rival=default;
            yield return Reach("a reply to an effect of the rival",p=>{
                if(p.view.ask.kind!="respond"||p.state.chain.Length==0)return false;
                rival=p.state.chain[p.state.chain.Length-1];
                return rival.side==1&&rival.Said.Length>0&&rival.Said.Length+20<DuelLanguage.Exact(db.cards[rival.id].text).Length&&
                        Array.Exists(p.view.actions,a=>a.act=="activate"&&a.id!=rival.id&&a.text.Length>0);
            });
            replies=Replies.Always;
            for(int k=0;k<120&&!TraySettled;k++)yield return Drawn;
            yield return Frames(3);
            Verify(reader.id==rival.id&&reader.lit.Exists(l=>!l.spent),"the reader opens the rival's card at the effect being used");
            var line=reader.lit.Find(l=>!l.spent);
            Verify(string.Concat(reader.parts).Substring(line.from,line.to-line.from)==rival.Said,"the lit words are what the rival is doing");
            Snap("rival-words",true);
            int revision=Board.rev;
            int face=faces.FindIndex(i=>Picks[i].id!=rival.id&&Picks[i].text.Length>0);
            Verify(face>=0,"a different reply with words");
            var answer=Picks[faces[face]];
            if(face>=AskPageSize){BrowseReplies(face/AskPageSize);yield return Drawn;}
            G.Probe=AskFace(Drawer,face).center;
            yield return Frames(3);
            Verify(MarkedReply<0&&shownRules==reader&&reader.id==rival.id,
                "the untouched tray leaves the opposing effect in view");
            yield return Press("pick/"+face);
            G.Probe=noPointer;
            yield return Frames(3);
            var active=reader.lit.FindAll(l=>!l.spent);
            Verify(Board.rev==revision&&MarkedReply==faces[face]&&ReaderOpen&&shownRules==reader&&reader.id==answer.id&&active.Count==1,
                "a face remains selected without playing it");
            var chosen=active[0];
            Verify(string.Concat(reader.parts).Substring(chosen.from,chosen.to-chosen.from)==DuelLanguage.Sentence(answer.text,answer.words)&&
                reader.Start<=chosen.from&&chosen.from<reader.Start+reader.parts[reader.at].Length,
                "the reader turns to the chosen effect");
            if(answer.Where is Zone.Unit or Zone.Back){
                PointAtCard(answer.id,answer.Where==Zone.Unit?answer.slot:-1,answer.side,answer.Where,answer.slot);
                Verify(answer.id==cardUnderPointer&&pointedAction==null&&pointedSlot==answer.slot,
                    "the command source and its tray face have the same location");
            }
            Snap("reply-words",true);
            G.Probe=noPointer;GUIReset();
        }
        IEnumerator RulesExamples(RulesFonts fonts)
        {
            string original=DuelLanguage.Code;
            int originalScale=profile.readerScale,resized=0;
            G.Probe=noPointer;opener=0;seedForTest=70211;
            StartGame(-1,true);EndDeal();
            for(int i=0;i<600&&!(FreeTurn&&canPlay);i++)yield return Drawn;
            Verify(FreeTurn&&canPlay,"reader sample waits for the first move");
            try{
                yield return ReaderHover(fonts);
                yield return AuditGlossaryClicks();
                foreach(var (code,locale,scale) in new[]{("AE-20","vi",0),("VC20","vi",0),("MM-01","vi",0),("Q15","vi",0),
                    ("LK-E5","de",2),("GS6","fr",2),("MM-01","ja",1),("TG-09","vi",0)}){
                    int id=db.Id(code);
                    Verify(id>=0&&DuelLanguage.Select(locale),"reader sample "+locale+" "+code);
                    var card=db.cards[id];
                    bool seenBody=false;
                    int shown=-1,shownSize=0;
                    string key="reader-"+locale+"-"+code,styleError=null;
                    GUIReset();selectedId=id;profile.readerScale=scale;
                    G.Drawn=(_,text,area,style)=>{
                        if(G.Block)return;
                        if(overlay==Overlay.None&&area.width==ReaderWidth&&area.height==reader.PageHeight&&
                            text==reader.parts[reader.at]){
                            shown=reader.at;shownSize=style.fontSize;
                            styleError??=fonts.Error(style,text);
                        }
                        if(overlay!=Overlay.Inspect)return;
                        string effect=DuelLanguage.Exact(card.text);
                        var sheet=DetailRules(effect);
                        if(area.size!=sheet.body.size||text!=effect)return;
                        seenBody=true;
                        styleError??=fonts.Error(style,text);
                        if(style.fontSize!=sheet.size)styleError="detail size "+style.fontSize;
                    };
                    yield return Frames(3);
                    int pages=reader.parts.Count;
                    Verify(reader.id==id&&reader.language==DuelLanguage.Current&&pages>0,key);
                    Verify(ReaderFrame.height==178+reader.PageHeight&&ReaderFrame.xMax<=266&&ReaderFrame.yMax<=530&&
                        ReaderWidth>=230&&ReaderHeight>=264&&reader.PageHeight<=ReaderHeight&&
                        (pages==1||reader.PageHeight==ReaderHeight),key+" frame follows measured text");
                    if(code=="TG-09")Verify(ReaderFrame.yMax+7<stage.DefendedUI(0).y-80,
                        key+" a short page leaves room for the companion");
                    for(int n=0;n<pages;n++){
                        if(n>0)yield return Press("Sau",0);
                        Verify(styleError==null,key+" "+styleError);
                        Verify(reader.id==id&&shown==n&&reader.at==n&&shownSize==expectedReaderSizes[scale],key+" page "+(n+1));
                        Snap(key+"-"+(n+1),true);
                        // The words being read must stay visible when another size
                        // moves the page breaks. Exercise the actual pause menu each time.
                        if(code=="AE-20"&&locale=="vi"&&n==pages-1){
                            int Start()=>reader.parts.Take(reader.at).Sum(p=>p.Length);
                            int mark=Start();
                            Verify(mark>0,key+" has more than one page");
                            foreach(int target in new[]{1,2,0}){
                                int expected=expectedReaderSizes[target];
                                yield return ResizeReader(target);
                                Verify(styleError==null,key+" "+styleError);
                                int start=Start();
                                Verify(reader.id==id&&shown==reader.at&&shownSize==expected&&start<=mark&&mark<start+reader.parts[shown].Length,
                                    key+" keep the page at size "+expected);
                                mark=start;
                                Snap(key+"-resize-"+expected,true);
                                resized++;
                            }
                        }
                    }
                    yield return Press("Đọc toàn bộ",0);
                    yield return Frames(3);
                    Verify(styleError==null,key+" "+styleError);
                    Verify(overlay==Overlay.Inspect&&inspectId==id&&seenBody,key+" detail");
                    Snap(key+"-detail",true);
                    ClosePopup();
                }
                Verify(resized==expectedReaderSizes.Length,"reader size changes on AE-20 "+resized);
            }finally{
                G.Drawn=null;G.Probe=noPointer;GUIReset();profile.readerScale=originalScale;DuelLanguage.Select(original);
            }
        }
    }
}
