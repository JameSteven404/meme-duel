using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class CollectionRoom
    {
        internal int CurrentReaderScale { get; set; }
    }

    internal sealed partial class DuelClient
    {
        // Measure after localization. A page ends on a complete line and concatenating
        // the pages recovers every character of the rules, including the last clause.
        const float ReaderWidth=230,ReaderHeight=264;
        internal sealed class RulesPages
        {
            readonly float width,height;
            public RulesPages(float width=ReaderWidth,float height=ReaderHeight)
            {
                this.width=width;
                this.height=height;
            }
            public readonly List<string> parts=new List<string>();
            readonly GUIContent measure=new GUIContent();
            public int id=-1,language=-1,at;
            // Where the effects that can be used now, and those with no uses left, stand in the whole text.
            public readonly List<(int from,int to,bool spent)> lit=new List<(int,int,bool)>();
            readonly List<string> sought=new List<string>();
            int usable;
            bool cut;
            public void Rewind(){at=0;sought.Clear();cut=true;}
            // After "Or" the same sentence starts with a small letter.
            public static int Within(string all,string effect)
            {
                if(string.IsNullOrEmpty(effect))return -1;
                int n=all.IndexOf(effect,StringComparison.Ordinal);
                if(n>=0||effect.Length<2)return n;
                return all.IndexOf(char.ToLowerInvariant(effect[0])+effect.Substring(1),StringComparison.Ordinal);
            }
            // A shared once-per-turn restriction prints once after the group.
            // The action sentence is still unique. Never pick between two
            // identical openings or truncate a quoted name or a number.
            public static (int from,int length) Passage(string all,string effect)
            {
                int at=Within(all,effect);
                if(at>=0)return (at,effect.Length);
                if(string.IsNullOrEmpty(effect))return (-1,0);
                bool quoted=false;
                for(int i=0;i<effect.Length-1;i++){
                    char c=effect[i];
                    if(c=='"'||c=='“'||c=='”'||c=='「'||c=='」')quoted=!quoted;
                    if(quoted||Array.IndexOf(Stops,c)<0||Separator(effect,i))continue;
                    string first=effect.Substring(0,i+1);
                    at=all.IndexOf(first,StringComparison.OrdinalIgnoreCase);
                    if(at<0||all.IndexOf(first,at+1,StringComparison.OrdinalIgnoreCase)>=0)break;
                    return (at,first.Length);
                }
                return (-1,0);
            }
            // The page turns to the first usable one once, when they change. Later the player turns it.
            public void Seek(List<string> effects,List<string> spent)
            {
                int use=effects.Count;
                bool same=use+spent.Count==sought.Count&&use==usable;
                for(int i=0;same&&i<sought.Count;i++)same=sought[i]==(i<use?effects[i]:spent[i-use]);
                if(same&&!cut)return;
                cut=false;usable=use;sought.Clear();sought.AddRange(effects);sought.AddRange(spent);lit.Clear();
                string all=string.Concat(parts);
                int first=int.MaxValue;
                for(int i=0;i<sought.Count;i++){
                    var (n,length)=Passage(all,sought[i]);
                    if(n<0)continue;
                    if(i>=use&&lit.Contains((n,n+length,false)))continue;
                    lit.Add((n,n+length,i>=use));
                    if(i<use)first=Math.Min(first,n);
                }
                lit.Sort();
                if(same||first==int.MaxValue)return;
                at=0;
                for(int end=parts[0].Length;end<=first;end+=parts[at].Length)at++;
            }
            // Finding where the pages of a card end measures its text about twelve times. Once is enough for each card
            // and size of the window: another scale can move the last word to a new line.
            static readonly Dictionary<(string text,int language,int size,float width,float height,float zoom),(string[] parts,float high)> read=
                new Dictionary<(string,int,int,float,float,float),(string[],float)>();
            string source;
            float zoom;
            public int Start{get{int n=0;for(int i=0;i<at;i++)n+=parts[i].Length;return n;}}
            public int size {get;private set;}
            public float PageHeight {get;private set;}
            public void Load(int cardId,Entry card,int scale)
            {
                int nextSize=ReaderPointSize(scale);
                bool same=id==cardId&&language==DuelLanguage.Current&&source==card.text;
                if(same&&size==nextSize&&zoom==Scale)return;
                // Keep the first character of the current page in view after resizing.
                int offset=0;
                if(same)for(int n=0;n<at;n++)offset+=parts[n].Length;
                if(!same)sought.Clear();
                cut=true;zoom=Scale;
                language=DuelLanguage.Current;id=cardId;source=card.text;size=nextSize;parts.Clear();at=0;
                var key=(card.text,language,size,width,height,Scale);
                if(read.TryGetValue(key,out var known)){parts.AddRange(known.parts);PageHeight=known.high;}
                else{
                    PageHeight=height;
                    Append(DuelLanguage.Exact(card.text));
                    if(parts.Count==0)parts.Add("");
                    if(read.Count>=1024)read.Clear();
                    read[key]=(parts.ToArray(),PageHeight);
                }
                while(at+1<parts.Count&&offset>=parts[at].Length){
                    offset-=parts[at].Length;
                    at++;
                }
            }
            float TextHeight(string text)
            {
                // Measure precisely what ReadOnBoard will draw. A page may use
                // a different font from the complete localized effect.
                measure.text=text;
                var style=TextStyle(size,Face.Plain,TextAnchor.UpperLeft,true,DuelLanguage.Script(text));
                return style.CalcHeight(measure,width);
            }
            bool Fits(string text)=>TextHeight(text)<=height-2;
            static bool Separator(string s,int i)=>i>0&&i+1<s.Length&&s[i] is '.' or ','&&
                char.IsDigit(s[i-1])&&char.IsDigit(s[i+1]);
            static bool InNumber(string s,int split)=>split>0&&split<s.Length&&
                (char.IsDigit(s[split-1])&&char.IsDigit(s[split])||Separator(s,split)||Separator(s,split-1));
            // Leave room for a complete instruction. Otherwise seeking a short
            // second effect can show its cost on one page and its result on the
            // next, even when the whole sentence would fit on the latter.
            int SentenceBreak(string text,int fit)
            {
                int last=-1;
                bool quoted=false;
                for(int i=0;i<text.Length;i++){
                    char c=text[i];
                    if(c=='"'||c=='“'||c=='”'||c=='「'||c=='」')quoted=!quoted;
                    if(quoted||Array.IndexOf(Stops,c)<0||Separator(text,i))continue;
                    if(i<fit){last=i;continue;}
                    if(last<0||last>=fit*2/3)return last;
                    int start=last+1;
                    while(start<i&&text[start]==' ')start++;
                    return Fits(text.Substring(start,i+1-start))?last:-1;
                }
                return last;
            }
            void Append(string s)
            {
                while(s.Length>0){
                    float used=TextHeight(s);
                    if(used<=height-2){
                        // A short description can leave the companion in view. A
                        // multipage card keeps its targets still on the last page.
                        if(parts.Count==0)PageHeight=Mathf.Min(height,Mathf.Max(68,Mathf.Ceil(used)+8));
                        parts.Add(s);
                        break;
                    }
                    int lo=1,hi=s.Length;
                    while(hi>lo+1){
                        int mid=(lo+hi)/2;
                        if(char.IsHighSurrogate(s[mid-1]))mid=mid+1<hi?mid+1:mid-1;
                        if(mid<=lo)break;
                        if(Fits(s.Substring(0,mid)))lo=mid;else hi=mid;
                    }
                    int fit=lo;
                    int boundary=SentenceBreak(s,lo);
                    if(boundary>=0)lo=boundary+1;
                    else {
                        int word=s.LastIndexOf(' ',lo-1);
                        if(word>=lo*2/3)lo=word+1;
                    }
                    while(lo<fit&&s[lo]==' ')lo++;
                    // Cutting at punctuation or adding a trailing space can
                    // change Unity's wrapping. Validate the final slice too.
                    int min=char.IsSurrogatePair(s,0)?2:1;
                    lo=Math.Max(min,lo);
                    if(lo>min&&char.IsHighSurrogate(s[lo-1]))lo--;
                    while(lo>min&&!Fits(s.Substring(0,lo))){
                        int word=s.LastIndexOf(' ',lo-2);
                        lo=word>=lo*2/3?word+1:lo-1;
                        if(lo>min&&char.IsHighSurrogate(s[lo-1]))lo--;
                    }
                    // In languages without spaces the last fitting glyph may
                    // still be in the middle of 1.700 or 1,700.
                    if(InNumber(s,lo)){
                        int mark=lo;
                        while(InNumber(s,mark))mark--;
                        if(mark>=min&&Fits(s.Substring(0,mark)))lo=mark;
                    }
                    parts.Add(s.Substring(0,lo));s=s.Substring(lo);
                }
            }
            static readonly char[] Stops={'.','!','?','。','！','？','\n'};
        }
        // Inspecting a possible target must not advance or rewind the selected
        // card's page. The two views never share a live command or a click target.
        readonly RulesPages reader=new RulesPages(),previewPages=new RulesPages();
        // Between the menu button and the refusals, left of every pile: a page never hides a place
        // or takes its click.
        // Share the drawn bounds with hover, scroll, inspect and drop handling.
        float readerHeight=ReaderHeight;
        Rect ReaderFrame=>R(12,88,ReaderWidth+24,178+readerHeight);
        Board readerBoard;
        (Zone zone,int side,int index,int id,bool hint,Pick action) readerSelection;
        Pick replyFocus,pointedAction,previewAction;
        (int id,int unit,int side) preview=(-2,-1,0);
        float previewUntil,approachUntil,previousPointerX;
        int pointedUnit=-1,pointedSide;
        Zone pointedZone,previewZone;
        bool ReaderOpen=>selectedId>=0||Board.chain.Length>0&&!DrawerFolded||readerBoard==Board&&shownRules!=null;
        bool OverEffectReader=>!isReview&&(ReaderFrame.Contains(Mouse)&&ReaderOpen||OverGlossary);

        // -2 is empty space, -1 is a concealed card. A concealed card must
        // never inherit the face or live stats of the last visible card.
        int pointedSlot=-1,previewSlot=-1;
        // Two copies of a card differ by their place. Only a monster also has live numbers to read there.
        void PointAtCard(int id,int unit=-1,int side=0,Zone zone=Zone.None,int slot=-1,Pick action=null)
        {
            pointedZone=zone;pointedSlot=slot<0?unit:slot;
            pointedAction=action;
            cardUnderPointer=id;
            pointedUnit=unit;
            pointedSide=side;
        }
        void PointAtStation(Station s)
        {
            // The travelling mesh may still belong to the last observation.
            // Read only the face visible in the current player's projection.
            var owner=Board.sides[s.side];
            int id=s.zone switch{
                Zone.Unit=>owner.units[s.index].id,
                Zone.Back=>owner.supports[s.index].id,
                Zone.Ground=>owner.ground,
                Zone.Grave when owner.grave.Length>0=>owner.grave[owner.grave.Length-1],
                                _=>-1
            };
            if(id<0||id!=s.id||s.side!=0&&s.concealed)PointAtCard(-1);
            else PointAtCard(id,s.zone==Zone.Unit?s.index:-1,s.side,s.zone,
                s.zone==Zone.Back?s.index:s.zone==Zone.Grave?owner.grave.Length-1:-1);
        }
        // The page on screen, for the page keys.
        RulesPages shownRules;
        void TurnRules(int by)
        {
            if(shownRules!=null)shownRules.at=Mathf.Clamp(shownRules.at+by,0,shownRules.parts.Count-1);
        }
        Vector2 pointerAtSelection;
        bool waitingForPointer;
        void PinReply(Pick action)
        {
            replyFocus=action;
            pointerAtSelection=Mouse;waitingForPointer=true;
            preview=(-2,-1,0);approachUntil=0;
        }
        // The core resolves links in reverse order and marks one "done"
        // before it asks for choices inside that effect. Its source may have
        // moved or paid itself as a cost. Never identify a link by name.
        static int ResolvingChoice(Position view)
        {
            // Ritual Summons ask for tributes while resolving their Spell.
            if(view.ask?.kind is not ("pick" or "option" or "material" or "tribute" or "slot" or "stance"))return -1;
            for(int i=0;i<view.chain.Length;i++)if(view.chain[i].state=="done")return i;
            return -1;
        }
        // Visit the current link first, then all the others from newest to oldest.
        // Two different effects can come from exactly the same card and slot.
        static int ReadingLink(int descending,int count,int active)
        {
            if(active<0||descending<active)return descending;
            return descending==count-1?active:descending+1;
        }
        int ReaderLink{
            get{
                int active=ResolvingChoice(packet.view);
                return (uint)active<Board.chain.Length?active:Board.chain.Length-1;
            }
        }
        void ShowBoardRules(int command=-1)
        {
            shownRules=null;
            Pick answer=DrawerOpen&&!DrawerFolded&&Faced&&replyFocus!=null&&Array.IndexOf(Picks,replyFocus)>=0?replyFocus:null;
            // A target stays readable when moving from the field to the column.
            // A hidden target (-1) also takes priority over the previous link,
            // but may never supply a face or numbers to the reader.
            if(DrawerOpen&&!isHint&&packet.view.ask.kind=="target"&&(uint)picked<Picks.Length&&Picks[picked].OnTable)
                answer=Picks[picked];
            Pick action=selectedId<0?answer:methods.Count>0&&(uint)picked<Picks.Length?Picks[picked]:null;
            var selection=(selectedZone,selectedSide,selectedIndex,selectedId,isHint,action);
            if(readerBoard!=Board||readerSelection!=selection){
                if(readerBoard!=Board||readerSelection.zone!=selectedZone||
                   readerSelection.index!=selectedIndex||readerSelection.side!=selectedSide||
                   readerSelection.action!=action)reader.Rewind();
                readerBoard=Board;readerSelection=selection;pointerAtSelection=Mouse;waitingForPointer=true;
                preview=(-2,-1,0);approachUntil=0;
                previewPages.Rewind();
            }
            bool reading=ReaderFrame.Contains(Mouse)||OverGlossary;
            // A card chosen with a key keeps the reader until the mouse moves.
            if(Mouse!=pointerAtSelection)waitingForPointer=false;
            bool resting=waitingForPointer&&(selectedId>=0||answer!=null);
            // Holding a word open pins this exact copy, effect and page.
            // Changing the board or losing the choice still invalidates it.
            if(!glossaryOpen&&!Block&&overlay==Overlay.None&&(selectedId<0||selectedZone!=Zone.None)){
                // Looking at an adjacent command changes only the preview.
                // The last arrow key retains its selection until the mouse moves.
                bool overCommand=!resting&&selectedId>=0&&(uint)command<Picks.Length&&methods.Contains(command);
                if(overCommand)PointAtCard(selectedId,selectedZone==Zone.Unit?selectedIndex:-1,
                    selectedSide,selectedZone,selectedIndex,Picks[command]);
                // A command can refer to a second effect of the same copy.
                // Returning from the tray to its source keeps that command.
                bool selected=pointedAction!=null?pointedAction==action:
                    selectedId>=0?cardUnderPointer==selectedId&&selectedZone==pointedZone&&selectedSide==pointedSide&&
                        (selectedZone==Zone.Ground||selectedIndex==pointedSlot):
                    answer!=null&&answer.id==cardUnderPointer&&answer.Where==pointedZone&&answer.side==pointedSide&&
                        (pointedZone==Zone.Ground||answer.slot==pointedSlot);
                // A path from the commands beside a card to the reader on the
                // left often crosses several other cards. Keep the original page
                // while moving left, then switch as soon as the pointer settles.
                // Paging within the reader is not a new approach. Returning
                // to the board must restore the pinned face on the first frame.
                if(Mouse.x<=ReaderFrame.xMax||Mouse.x>previousPointerX+2f)approachUntil=0;
                else if(preview.id>=0&&Mouse.x<previousPointerX-2f)approachUntil=uiTime+.10f;
                previousPointerX=Mouse.x;
                if(cardUnderPointer==-1||resting||pointedAction!=null&&answer==null&&!overCommand||
                    !reading&&(Consumed||Event.current.type==EventType.MouseDown)){
                    preview=(-2,-1,0);
                }else if(preview.id>=0&&(reading||!overCommand&&uiTime<approachUntil)){
                    previewUntil=uiTime+1f;
                }else if(selected){
                    preview=(-2,-1,0);
                }else if(cardUnderPointer>=0){
                    if(preview.id!=cardUnderPointer||preview.side!=pointedSide||previewZone!=pointedZone||
                       previewSlot!=pointedSlot||previewAction!=pointedAction)previewPages.Rewind();
                    preview=(cardUnderPointer,pointedUnit,pointedSide);previewZone=pointedZone;previewSlot=pointedSlot;
                    previewAction=pointedAction;
                    previewUntil=uiTime+1f;
                }else if(uiTime>=previewUntil||InsideCommands)preview=(-2,-1,0);
            }
            if(preview.id>=0&&previewAction!=null&&Array.IndexOf(Picks,previewAction)<0)preview=(-2,-1,0);
            if(preview.id>=0&&(glossaryOpen||cardUnderPointer!=-1))ReadOnBoard(preview.id,false,preview.unit,preview.side,previewPages,previewZone,previewSlot,previewAction);
            else if(selectedId>=0)ReadOnBoard(selectedId,true,action:action);
            else if(answer!=null&&answer.id>=0)ReadOnBoard(answer.id,false,answer.Where==Zone.Unit?answer.slot:-1,
                Math.Max(0,answer.side),reader,answer.Where,answer.slot,answer);
            else if(answer==null&&Board.chain.Length>0&&!TrayNext&&!DrawerFolded){
                var link=Board.chain[ReaderLink];
                // The source may already have left this slot. Its printed
                // numbers remain public; a replacement's live values do not.
                ReadOnBoard(link.id,false,-1,link.side,reader,link.zone,link.from,chainEffect:link.Said);
            }
        }
        static string RuleTag(Entry c)=>c.kind=="trap"?"Đáp trả khi đủ điều kiện":
            c.kind=="monster"&&c.text=="Quái không có hiệu ứng."?"Quái không có hiệu ứng":"HIỆU ỨNG";
        readonly List<string> usable=new List<string>();
        // The effects of this card that are on the chain, or that the player can use at this moment. Two copies on the table differ by their place.
        List<string> UsableEffects(int id,int side,int slot,Zone zone,Pick action=null,string chainEffect=null)
        {
            usable.Clear();
            if(chainEffect!=null){
                if(chainEffect.Length>0)usable.Add(chainEffect);
                return usable;
            }
            bool Matches(Spot p)=>p.id==id&&p.Where==zone&&(slot<0||p.slot==slot);
            if(action!=null&&action.act=="activate"){
                if(human&&side==0&&action.side==side&&Matches(action)&&!string.IsNullOrEmpty(action.text))
                    usable.Add(DuelLanguage.Sentence(action.text,action.words));
                // A plain flip has no effect text, even if this card can also activate.
                return usable;
            }
            if(zone==Zone.None)return usable;
            int active=ResolvingChoice(packet.view);
            var links=packet.view.chain;
            for(int i=links.Length-1;i>=0;i--){
                var l=links[ReadingLink(i,links.Length,active)];
                if(l.seat!=side||!Matches(l)||string.IsNullOrEmpty(l.text))continue;
                usable.Add(DuelLanguage.Sentence(l.text,l.words));
                return usable;
            }
            if(!human||side!=0)return usable;
            foreach(var p in Picks){
                if(p.act!="activate"||p.side!=side||!Matches(p)||string.IsNullOrEmpty(p.text))continue;
                usable.Add(DuelLanguage.Sentence(p.text,p.words));
                break;
            }
            return usable;
        }
        readonly List<string> spent=new List<string>();
        // The effects of this card with no uses left. A second copy may still have its own, so the place counts.
        List<string> SpentEffects(int id,int side,int slot,Zone zone)
        {
            spent.Clear();
            if(zone==Zone.None||(uint)side>=packet.view.sides.Length)return spent;
            foreach(var p in packet.view.sides[side].spent){
                if(p.id!=id||p.Where!=zone||slot>=0&&p.slot!=slot)continue;
                string words=DuelLanguage.Sentence(p.text,p.words);
                if(!spent.Contains(words))spent.Add(words);
            }
            return spent;
        }
        // Laid out like the card: name on its colour, picture and numbers, kind, then the words.
        void ReadOnBoard(int id,bool pinned,int unitIndex=-1,int owner=0,RulesPages pages=null,Zone zone=Zone.None,int slot=-1,Pick action=null,string chainEffect=null)
        {
            if(id<0)return;
            var c=db.cards[id];
            pages??=reader;shownRules=pages;
            pages.Load(id,c,profile.readerScale);
            int index=pinned?(selectedZone==Zone.Unit?selectedIndex:-1):unitIndex;
            int side=pinned?selectedSide:owner;
            if(pinned){zone=selectedZone;slot=zone is Zone.Unit or Zone.Back or Zone.Hand or Zone.Grave or Zone.Out?selectedIndex:-1;}
            pages.Seek(UsableEffects(id,side,slot,zone,action,chainEffect),
                SpentEffects(id,side,slot,chainEffect==null?zone:Zone.None));
            bool many=pages.parts.Count>1,monster=c.kind=="monster";
            readerHeight=pages.PageHeight;
            var frame=ReaderFrame;
            float x=frame.x,y=frame.y,w=frame.width;
            if(many)pages.at=Scroll(frame,pages.at,pages.parts.Count);
            var tone=C(Prints.BandColor(c));
            float intro=readReveal.Read(id,uiTime,.18f,profile.reduced);
            // Keep the text and every page target still while the colour strip fills.
            Box(R(x-2,y+4,w+5,frame.height+3),C(0x030419,.45f),9);
            Border(Inset(frame,-2),C(0x0b122c),Color.Lerp(Thin,OwnerInk(side),.7f),8,2);
            Box(R(x+1,y+1,w-2,43),Color.Lerp(C(0x111a3c),tone,.18f),5);
            Box(R(x+3,y+1,4,41),tone,2);
            Box(R(x+4,y+44,(w-8)*intro,2),tone,1);
            SummaryText(R(x+12,y,w-(many?76:24),43),c.Name,20,Color.white,Face.Bold,14);
            if(many){
                var turn=R(x+w-60,y+2,56,40);
                Border(turn,Hot(turn)?C(0x263562):Night,Hot(turn)?Ivory:CoolLine,5);
                Mid(R(turn.x+3,turn.y,35,40),(pages.at+1)+"/"+pages.parts.Count,16,Ivory,Face.Bold,11);
                Chevron(new Vector2(turn.xMax-11,turn.center.y),1,BrassLight,5);
                if(Hit(turn,"Sau"))pages.at=(pages.at+1)%pages.parts.Count;
            }
            var thumb=R(x+12,y+52,51,83);
            Box(Inset(thumb,-2),Hot(thumb)?Ivory:Thin,6);
            prints.DrawFace(thumb,id,5);
            if(Hit(thumb,"Phóng to")){Inspect(id);return;}
            float right=x+75,wide=w-83;
            string status=null;
            if(monster){
                int atk=c.atk,def=c.def;
                if((uint)side<Board.sides.Length&&(uint)index<Board.sides[side].units.Length&&Board.sides[side].units[index].id==id){
                    var unit=Board.sides[side].units[index];atk=unit.atk;def=unit.def;
                    status=unit.hidden?"Lá úp":unit.muted?"KHÓA":null;
                }
                bool link=c.style=="link";
                if(link)Text(R(right,y+47,wide,32),"LINK "+c.level,24,Sun,Face.Count);
                else{
                    Picture(R(right-4,y+47,32,32),StoneArt.Flame());
                    Text(R(right+34,y+47,60,32),c.level.ToString(),28,Sun,Face.Count);
                    if(c.style=="xyz")Text(R(right+72,y+47,wide-72,32),"Hạng",17,C(0xa9b4e6),Face.Bold,TextAnchor.MiddleLeft,false,11);
                }
                void Value(float at,string label,int amount,int printed)
                {
                    bool guard=label=="Thủ";
                    StanceIcon(new Vector2(right+7,at+16),guard,6.5f,guard?Sky:BrassLight);
                    Text(R(right+20,at,54,32),label,17,Pale,Face.Bold,TextAnchor.MiddleLeft,false,11);
                    // Raised or lowered on the table, compared with the print.
                    Text(R(right+76,at,wide-76,32),amount.ToString(),28,amount>printed?Mint:amount<printed?RoseText:Color.white,Face.Count);
                }
                Value(y+77,"Công",atk,c.atk);
                if(!link)Value(y+107,"Thủ",def,c.def);
            }else{
                Text(R(right,y+48,wide,86),c.theme,20,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,15);
            }
            var band=R(x,y+141,w,28);
            Box(band,Color.Lerp(C(0x131f44),tone,.1f));
            Box(R(x+4,band.y+6,3,band.height-12),tone,1);
            string note=status??(c.scale>0?"THANG "+c.scale:"");
            float room=note.Length>0?76:0;
            Text(R(x+12,band.y,w-20-room,28),Clans.Line(c,Prints.TypeLabel(c)),17,Color.white,Face.Bold,TextAnchor.MiddleLeft,false,12,true);
            if(room>0)Text(R(band.xMax-room-8,band.y,room,28),note,16,status!=null?RoseText:Sun,Face.Bold,TextAnchor.MiddleRight,false,11);
            var body=R(x+4,band.yMax,w-8,frame.yMax-band.yMax-3);
            if(Hot(body))Box(body,C(0x19244a),4);
            var textArea=R(x+12,band.yMax+6,ReaderWidth,readerHeight);
            Marked(textArea,pages.parts[pages.at],pages.size,Ivory,EffectLight,pages.lit,pages.Start);
            if(EffectGlossary(textArea,pages,id,side,zone,slot,chainOnly:chainEffect!=null))return;
            // Plain text and the margin still open the whole card. Keep the
            // named target in the margin, away from the links on every page.
            if(Hit(R(body.x,body.y,6,body.height),"Đọc toàn bộ")||Hit(body)||Hit(frame,null,true,1))Inspect(id);
        }
    }
}
