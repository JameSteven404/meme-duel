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
        const float ReaderWidth=212,ReaderHeight=190;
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
                int n=all.IndexOf(effect,StringComparison.Ordinal);
                if(n>=0||effect.Length<2)return n;
                return all.IndexOf(char.ToLowerInvariant(effect[0])+effect.Substring(1),StringComparison.Ordinal);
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
                    string s=sought[i];
                    int n=Within(all,s);
                    if(n<0&&i>=use){
                        // Effects that share one limit print it once, after the last of them. The first sentence is still theirs.
                        s=s.Substring(0,s.IndexOfAny(Stops)+1);
                        n=s.Length>0?Within(all,s):-1;
                    }
                    if(n<0)continue;
                    lit.Add((n,n+s.Length,i>=use));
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
            public int Start{get{int n=0;for(int i=0;i<at;i++)n+=parts[i].Length;return n;}}
            public int size {get;private set;}
            public float PageHeight {get;private set;}
            public void Load(int cardId,Entry card,int scale)
            {
                int nextSize=ReaderPointSize(scale);
                bool same=id==cardId&&language==DuelLanguage.Current&&source==card.text;
                if(same&&size==nextSize)return;
                // Keep the first character of the current page in view after resizing.
                int offset=0;
                if(same)for(int n=0;n<at;n++)offset+=parts[n].Length;
                if(!same)sought.Clear();
                cut=true;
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
                    int boundary=s.LastIndexOfAny(Stops,lo-1);
                    // A thousands separator belongs to its number (e.g. 1.700 ATK).
                    while(boundary>0&&s[boundary]=='.'&&char.IsDigit(s[boundary-1])&&
                          boundary+1<s.Length&&char.IsDigit(s[boundary+1]))
                        boundary=s.LastIndexOfAny(Stops,boundary-1);
                    if(boundary>=lo*2/3)lo=boundary+1;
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
        Rect ReaderFrame=>R(12,88,232,178+readerHeight);
        Board readerBoard;
        (Zone zone,int side,int index,int id,bool hint) readerSelection;
        (int id,int unit,int side) preview=(-2,-1,0);
        float previewUntil,approachUntil,previousPointerX;
        int pointedUnit=-1,pointedSide;
        Zone pointedZone,previewZone;
        bool ReaderOpen=>selectedId>=0||Board.chain.Length>0||readerBoard==Board&&preview.id>=0;
        bool OverEffectReader=>!isReview&&ReaderFrame.Contains(Mouse)&&ReaderOpen;

        // -2 is empty space, -1 is a concealed card. A concealed card must
        // never inherit the face or live stats of the last visible card.
        int pointedSlot=-1,previewSlot=-1;
        // Two copies of a card differ by their place. Only a monster also has live numbers to read there.
        void PointAtCard(int id,int unit=-1,int side=0,Zone zone=Zone.None,int slot=-1)
        {
            pointedZone=zone;pointedSlot=slot<0?unit:slot;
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
            else PointAtCard(id,s.zone==Zone.Unit?s.index:-1,s.side,s.zone,s.zone==Zone.Back?s.index:-1);
        }
        // The page on screen, for the page keys.
        RulesPages shownRules;
        void TurnRules(int by)
        {
            if(shownRules!=null)shownRules.at=Mathf.Clamp(shownRules.at+by,0,shownRules.parts.Count-1);
        }
        Vector2 pointerAtSelection;
        void ShowBoardRules()
        {
            shownRules=null;
            var selection=(selectedZone,selectedSide,selectedIndex,selectedId,isHint);
            if(readerBoard!=Board||readerSelection!=selection){
                if(readerBoard!=Board||readerSelection.zone!=selectedZone||
                   readerSelection.index!=selectedIndex||readerSelection.side!=selectedSide)reader.Rewind();
                readerBoard=Board;readerSelection=selection;pointerAtSelection=Mouse;
                preview=(-2,-1,0);approachUntil=0;
                previewPages.Rewind();
            }
            bool reading=ReaderFrame.Contains(Mouse);
            // A card chosen with a key keeps the reader until the mouse moves.
            bool resting=selectedId>=0&&Mouse==pointerAtSelection;
            if(!Block&&overlay==Overlay.None&&(selectedId<0||selectedZone!=Zone.None)){
                bool selected=cardUnderPointer==selectedId&&selectedId>=0&&
                    (pointedSlot<0?selectedZone!=Zone.Unit:selectedZone==pointedZone&&selectedIndex==pointedSlot&&selectedSide==pointedSide);
                // A path from the commands beside a card to the reader on the
                // left often crosses several other cards. Keep the original page
                // while moving left, then switch as soon as the pointer settles.
                // Paging within the reader is not a new approach. Returning
                // to the board must restore the pinned face on the first frame.
                if(Mouse.x<=ReaderFrame.xMax||Mouse.x>previousPointerX+2f)approachUntil=0;
                else if(preview.id>=0&&Mouse.x<previousPointerX-2f)approachUntil=uiTime+.10f;
                previousPointerX=Mouse.x;
                if(!reading&&(Consumed||Event.current.type==EventType.MouseDown)){
                    preview=(-2,-1,0);
                }else if(preview.id>=0&&(reading||uiTime<approachUntil)){
                    previewUntil=uiTime+1f;
                }else if(cardUnderPointer==-1||selected||resting){
                    preview=(-2,-1,0);
                }else if(cardUnderPointer>=0){
                    preview=(cardUnderPointer,pointedUnit,pointedSide);previewZone=pointedZone;previewSlot=pointedSlot;
                    previewUntil=uiTime+1f;
                }else if(uiTime>=previewUntil||InsideCommands)preview=(-2,-1,0);
            }
            if(preview.id>=0&&cardUnderPointer!=-1)ReadOnBoard(preview.id,false,preview.unit,preview.side,previewPages,previewZone,previewSlot);
            else if(selectedId>=0)ReadOnBoard(selectedId,true);
            // The tray tells the own card that would answer. What it answers to is worth more here.
            else if(DrawerOpen&&!DrawerFolded&&!(Board.chain.Length>0&&Board.chain[Board.chain.Length-1].side==1)&&reply<faces.Count&&Picks[faces[reply]].id>=0)ReadOnBoard(Picks[faces[reply]].id,false);
            else if(Board.chain.Length>0&&!TrayNext){
                var link=Board.chain[Board.chain.Length-1];
                ReadOnBoard(link.id,false,-1,link.side);
            }
        }
        static string RuleTag(Entry c)=>c.kind=="trap"?"Đáp trả khi đủ điều kiện":
            c.kind=="monster"&&c.text=="Quái không có hiệu ứng."?"Quái không có hiệu ứng":"HIỆU ỨNG";
        readonly List<string> usable=new List<string>();
        // The effects of this card that are on the chain, or that the player can use at this moment. Two copies on the table differ by their place.
        List<string> UsableEffects(int id,int side,int slot,Zone zone)
        {
            usable.Clear();
            foreach(var l in packet.view.chain)
                if(l.id==id&&l.seat==side&&l.text.Length>0&&(zone==Zone.None||l.Where==zone&&(slot<0||l.slot==slot)))usable.Add(DuelLanguage.Sentence(l.text,l.words));
            if(!human||side!=0)return usable;
            int asked=DrawerOpen&&Faced&&Picks[faces[reply]].id==id?faces[reply]:-1;
            for(int i=0;i<Picks.Length;i++){
                var p=Picks[i];
                if(p.act!="activate"||p.id!=id||p.side!=0||p.text.Length==0||asked>=0&&i!=asked||
                   zone!=Zone.None&&(p.Where!=zone||slot>=0&&p.slot!=slot))continue;
                string words=DuelLanguage.Sentence(p.text,p.words);
                if(!usable.Contains(words))usable.Add(words);
            }
            return usable;
        }
        readonly List<string> spent=new List<string>();
        // The effects of this card with no uses left. A second copy may still have its own, so the place counts.
        List<string> SpentEffects(int id,int side,int slot,Zone zone)
        {
            spent.Clear();
            foreach(var p in packet.view.sides[side].spent){
                if(p.id!=id||zone!=Zone.None&&(p.Where!=zone||slot>=0&&p.slot!=slot))continue;
                string words=DuelLanguage.Sentence(p.text,p.words);
                if(!spent.Contains(words))spent.Add(words);
            }
            return spent;
        }
        // Laid out like the card: name on its colour, picture and numbers, kind, then the words.
        void ReadOnBoard(int id,bool pinned,int unitIndex=-1,int owner=0,RulesPages pages=null,Zone zone=Zone.None,int slot=-1)
        {
            if(id<0)return;
            var c=db.cards[id];
            pages??=reader;shownRules=pages;
            pages.Load(id,c,profile.readerScale);
            int index=pinned?(selectedZone==Zone.Unit?selectedIndex:-1):unitIndex;
            int side=pinned?selectedSide:owner;
            if(pinned){zone=selectedZone;slot=zone is Zone.Unit or Zone.Back or Zone.Hand?selectedIndex:-1;}
            pages.Seek(UsableEffects(id,side,slot,zone),SpentEffects(id,side,slot,zone));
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
                Text(R(right,y+48,wide,34),c.Net,19,Sun,Face.Bold,TextAnchor.MiddleLeft,false,12,true);
                Text(R(right,y+82,wide,56),c.role,18,Ivory,Face.Bold,TextAnchor.UpperLeft,true,13);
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
            Marked(R(x+12,band.yMax+6,ReaderWidth,readerHeight),pages.parts[pages.at],pages.size,Ivory,EffectLight,pages.lit,pages.Start);
            // The words open the whole card, as the picture does.
            if(Hit(body,"Đọc toàn bộ")||Hit(frame,null,true,1))Inspect(id);
        }
    }
}
