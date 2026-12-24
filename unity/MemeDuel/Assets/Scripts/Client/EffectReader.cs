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
            public int id=-1,language=-1,recipeStart=0,at;
            string source;
            public int size {get;private set;}
            public void Load(int cardId,Entry card,int scale)
            {
                int nextSize=ReaderPointSize(scale);
                bool same=id==cardId&&language==DuelLanguage.Current&&source==card.text;
                if(same&&size==nextSize)return;
                // Keep the first character of the current page in view after resizing.
                int offset=0;
                if(same)for(int n=0;n<at;n++)offset+=parts[n].Length;
                language=DuelLanguage.Current;id=cardId;source=card.text;size=nextSize;parts.Clear();at=0;
                Append(DuelLanguage.Exact(card.text));
                recipeStart=parts.Count;
                if(!string.IsNullOrWhiteSpace(card.recipe))Append(DuelLanguage.Exact(card.recipe));
                if(parts.Count==0)parts.Add("");
                while(at+1<parts.Count&&offset>=parts[at].Length){
                    offset-=parts[at].Length;
                    at++;
                }
            }
            bool Fits(string text)
            {
                // Measure precisely what ReadOnBoard will draw. A page may use
                // a different font from the complete localized effect.
                measure.text=text;
                var style=TextStyle(size,Face.Plain,TextAnchor.UpperLeft,true,DuelLanguage.Script(text));
                return style.CalcHeight(measure,width)<=height-2;
            }
            void Append(string s)
            {
                while(s.Length>0){
                    if(Fits(s)){parts.Add(s);break;}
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
        static readonly Rect ReaderFrame=R(12,88,232,368);
        Board readerBoard;
        (Zone zone,int side,int index,int id,bool aiming,bool hint) readerSelection;
        (int id,int unit,int side) preview=(-2,-1,0);
        float previewUntil,approachUntil,previousPointerX;
        int pointedUnit=-1,pointedSide;
        bool ReaderOpen=>selectedId>=0||Board.chain.Length>0||readerBoard==Board&&preview.id>=0;
        bool OverEffectReader=>!isReview&&ReaderFrame.Contains(Mouse)&&ReaderOpen;

        // -2 is empty space, -1 is a concealed card. A concealed card must
        // never inherit the face or live stats of the last visible card.
        void PointAtCard(int id,int unit=-1,int side=0)
        {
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
                Zone.Extra when owner.high.Length>0=>owner.high[owner.high.Length-1],
                _=>-1
            };
            if(id<0||id!=s.id||s.side!=0&&s.concealed&&!s.shown)PointAtCard(-1);
            else PointAtCard(id,s.zone==Zone.Unit?s.index:-1,s.side);
        }
        void PointAtTarget(int action)
        {
            var a=Board.actions[action];
            var owner=Board.sides[a.side];
            switch(Aim(action)){
                case Target.Unit:
                    var unit=owner.units[a.to];
                    PointAtCard(a.side!=0&&unit.hidden?-1:unit.id,a.to,a.side);
                    break;
                case Target.Hand:PointAtCard(a.side==0?owner.hand[a.to]:-1);break;
                case Target.Grave:PointAtCard(owner.grave[a.to]);break;
                case Target.Support:
                    var support=owner.supports[a.to];
                    PointAtCard(a.side!=0&&support.hidden&&!support.exposed?-1:support.id);
                    break;
                case Target.Ground:PointAtCard(owner.ground);break;
                case Target.Overlay:PointAtCard(owner.units[a.from].overlay[a.to]);break;
            }
        }
        void ShowBoardRules()
        {
            var selection=(selectedZone,selectedSide,selectedIndex,selectedId,choosingTarget,isHint);
            if(readerBoard!=Board||readerSelection!=selection){
                if(readerBoard!=Board||readerSelection.zone!=selectedZone||
                   readerSelection.index!=selectedIndex||readerSelection.side!=selectedSide)reader.at=0;
                readerBoard=Board;readerSelection=selection;
                preview=(-2,-1,0);approachUntil=0;
                previewPages.at=0;
            }
            bool reading=ReaderFrame.Contains(Mouse);
            if(!Block&&overlay==Overlay.None&&(selectedId<0||selectedZone!=Zone.None)){
                bool selected=cardUnderPointer==selectedId&&selectedId>=0&&
                    (selectedZone==Zone.Unit?selectedIndex==pointedUnit&&selectedSide==pointedSide:pointedUnit<0);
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
                }else if(cardUnderPointer==-1||selected){
                    preview=(-2,-1,0);
                }else if(cardUnderPointer>=0){
                    preview=(cardUnderPointer,pointedUnit,pointedSide);
                    previewUntil=uiTime+1f;
                }else if(uiTime>=previewUntil||InsideCommands)preview=(-2,-1,0);
            }
            if(preview.id>=0&&cardUnderPointer!=-1)ReadOnBoard(preview.id,false,preview.unit,preview.side,previewPages);
            else if(selectedId>=0)ReadOnBoard(selectedId,true);
            // While a reply is asked for, the card that would answer matters most.
            else if(DrawerOpen&&!DrawerFolded&&reply<activations.Count&&At(activations[reply].zone,0,activations[reply].index)>=0)
                ReadOnBoard(At(activations[reply].zone,0,activations[reply].index),false);
            else if(DrawerOpen&&!DrawerFolded&&Fresh&&reply<faces.Count&&Picks[faces[reply]].id>=0)ReadOnBoard(Picks[faces[reply]].id,false);
            else if(Board.chain.Length>0&&!TrayNext){
                var link=Board.chain[Board.chain.Length-1];
                ReadOnBoard(link.id,false,link.verb=="attack"?link.from:-1,link.side);
            }
        }
        static string RuleTag(Entry c)
        {
            if(c.kind=="trap")return "Đáp trả khi đủ điều kiện";
            if(c.kind!="monster")return "HIỆU ỨNG";
            if(Engine.Worded)return c.text.Length>0?"HIỆU ỨNG":"Quái không có hiệu ứng";
            if(c.skill=="Plain")return "Quái không có hiệu ứng";
            return c.route=="Relay"||c.route=="Chase"||c.route=="Returnee"||c.style=="xyz"?
                "HIỆU ỨNG":"Tự áp dụng";
        }
        // Laid out like the card: name on its colour, picture and numbers, kind, then the words.
        void ReadOnBoard(int id,bool pinned,int unitIndex=-1,int owner=0,RulesPages pages=null)
        {
            if(id<0)return;
            var c=db.cards[id];
            pages??=reader;
            pages.Load(id,c,profile.readerScale);
            bool many=pages.parts.Count>1,monster=c.kind=="monster";
            var frame=ReaderFrame;
            float x=frame.x,y=frame.y,w=frame.width;
            if(many)pages.at=Scroll(frame,pages.at,pages.parts.Count);
            var tone=C(Prints.BandColor(c));
            float intro=readReveal.Read(id,uiTime,.18f,profile.reduced);
            // Keep the text and every page target still while the colour strip fills.
            Box(R(x-2,y+4,w+5,frame.height+3),C(0x030419,.45f),9);
            Border(Inset(frame,-2),C(0x0b122c),Color.Lerp(Thin,tone,.32f),8,2);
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
                int index=pinned?(selectedZone==Zone.Unit?selectedIndex:-1):unitIndex;
                int side=pinned?selectedSide:owner;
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
            bool condition=pages.at>=pages.recipeStart;
            var band=R(x,y+141,w,28);
            Box(band,Color.Lerp(C(0x131f44),tone,.1f));
            Box(R(x+4,band.y+6,3,band.height-12),tone,1);
            string note=status??(c.scale>0?"THANG "+c.scale:"");
            float room=note.Length>0?76:0;
            Text(R(x+12,band.y,w-20-room,28),condition?DuelLanguage.Exact("Triệu hồi và quy tắc"):Clans.Line(c,Prints.TypeLabel(c)),17,condition?Sun:Color.white,Face.Bold,TextAnchor.MiddleLeft,false,12,true);
            if(room>0)Text(R(band.xMax-room-8,band.y,room,28),note,16,status!=null?RoseText:Sun,Face.Bold,TextAnchor.MiddleRight,false,11);
            var body=R(x+4,band.yMax,w-8,frame.yMax-band.yMax-3);
            if(Hot(body))Box(body,C(0x19244a),4);
            Text(R(x+12,band.yMax+6,ReaderWidth,ReaderHeight),pages.parts[pages.at],pages.size,Ivory,
                Face.Plain,TextAnchor.UpperLeft,true,0,true);
            // The words open the whole card, as the picture does.
            if(Hit(body,"Đọc toàn bộ")||Hit(frame,null,true,1))Inspect(id);
        }
    }
}
