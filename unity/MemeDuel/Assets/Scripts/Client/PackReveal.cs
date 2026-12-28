using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Only the receipt is authoritative. Never use a print's decorative rarity,
        // today's roll table, a live balance or a second draw to reconstruct it.
        sealed class PackDisplay
        {
            internal readonly string title;
            internal readonly bool replay;
            internal readonly int size,quantity;
            internal readonly AlbumCard[] cards;
            internal readonly int[] grades,best,opened,order,totals=new int[4];
            internal readonly bool[] shown,unsealed;
            internal int pack,cursor,length,filter=-1;
            internal bool summary,detail;
            internal int turning=-1,accent=-1;
            internal bool all;
            internal float start,land,due;
            internal int Selected=>order[cursor];
            internal bool Sealed=>!summary&&!unsealed[pack];
            internal bool Busy=>turning!=-1;
            internal int Pages=>(length+7)/8;
            internal int Page=>cursor/8;
            internal int NextRare
            {
                get{
                    // A partially opened pack may have only ordinary cards left.
                    for(int p=pack+1;p<quantity;p++){
                        if(best[p]<2||opened[p]==size)continue;
                        for(int i=p*size;i<(p+1)*size;i++)
                            if(!shown[i]&&grades[i]>=2)return p;
                    }
                    return -1;
                }
            }

            internal PackDisplay(AlbumOpening source,string label,bool history)
            {
                size=source.size;quantity=source.quantity;replay=history;title=label;
                cards=source.cards;
                grades=new int[cards.Length];order=new int[cards.Length];shown=new bool[cards.Length];
                best=new int[quantity];opened=new int[quantity];unsealed=new bool[quantity];
                for(int i=0;i<cards.Length;i++){
                    int grade=grades[i]=Array.IndexOf(AlbumRules.Powers,cards[i].power);
                    totals[grade]++;
                    best[i/size]=Math.Max(best[i/size],grade);
                }
                Pick(0);
            }

            internal void Pick(int n,bool again=false)
            {
                pack=n;cursor=0;length=size;summary=detail=false;
                filter=turning=accent=-1;
                for(int i=0;i<size;i++)order[i]=n*size+i;
                if(again){
                    opened[n]=0;unsealed[n]=false;
                    Array.Clear(shown,n*size,size);
                }
                int next=Hidden(false);
                if(next>=0)cursor=next-n*size;
            }

            internal void Results(int rank=-1)
            {
                // Every copy retains its original index, even if its card has
                // since left the catalogue. Skipped packs are included too.
                int previous=Selected;
                if(rank>=0&&totals[rank]==0)return;
                summary=true;detail=false;filter=rank;accent=turning=-1;
                cursor=length=0;
                for(int i=0;i<cards.Length;i++){
                    if(rank>=0&&rank!=grades[i])continue;
                    if(i==previous)cursor=length;
                    order[length++]=i;
                }
            }

            internal int Hidden(bool strongest)
            {
                int chosen=-1;
                for(int offset=0;offset<size;offset++){
                    int i=pack*size+(cursor+offset)%size;
                    if(shown[i])continue;
                    if(!strongest)return i;
                    if(chosen<0||grades[i]>grades[chosen]||
                       grades[i]==grades[chosen]&&cards[i].coat>cards[chosen].coat)chosen=i;
                }
                return chosen;
            }

            internal void Settle(float now)
            {
                if(!Busy||now<due)return;
                unsealed[pack]=true;
                accent=turning;turning=-1;land=now;
                if(accent<0)return; // the seal, before any face is visible
                for(int i=pack*size;i<(pack+1)*size;i++){
                    if((!all&&i!=accent)||shown[i])continue;
                    shown[i]=true;opened[pack]++;
                }
                cursor=accent-pack*size;
            }
        }

        PackDisplay reveal;
        int revealCover=-1;
        bool InPackReveal=>reveal!=null;
        int PackRevealIndex=>reveal?.pack??-1;
        int PackRevealShown=>reveal==null?0:reveal.opened[reveal.pack];
        bool PackRevealSummary=>reveal!=null&&reveal.summary;
        bool PackRevealBusy=>reveal!=null&&reveal.Busy;
        int PackRevealDetail=>reveal!=null&&reveal.detail?reveal.Selected:-1;

        void BeginPackReveal(AlbumOpening opening,bool replay)
        {
            ClosePackReveal();
            if(opening==null||!AlbumRules.Key(opening.pack)||opening.size<2||opening.size>32||opening.quantity<1||opening.quantity>20||
               opening.cards==null||opening.cards.Length!=opening.size*opening.quantity||
               Array.Exists(opening.cards,c=>c==null||!c.Valid)){
                Tell(BookCopy("reveal.invalid"));return;
            }
            reveal=new PackDisplay(opening,BookPackTitle(opening.pack),replay);
            var offer=packShelf==null?null:Array.Find(packShelf,p=>p.pack.key==opening.pack);
            revealCover=offer==null?-1:offer.sample[0];
        }

        void ClosePackReveal(){reveal=null;revealCover=-1;}

        void BackPackReveal()
        {
            var r=reveal;
            if(r==null)return;
            if(r.detail){r.detail=false;return;}
            if(!r.summary){r.Results();return;}
            FinishPackReveal();
        }

        // One cue per action, including keyboard and rapid reveals. These are
        // the attack times of the existing takes, measured at 48 kHz. A small
        // paper sound replaces a second overlapping rare-card accent.
        float nextPackAccent;
        void TurnPack(PackDisplay r,int target,bool all=false)
        {
            if(r.Busy||r.summary||r.detail||target==-1)return;
            r.turning=target;r.start=uiTime;r.all=all;r.accent=-1;
            if(target<0){
                audioBus.Cue("flip");r.due=uiTime+(profile.reduced||profile.shortEffects ? .09f : .22f);
                return;
            }
            int grade=r.grades[target];
            if(grade>=2&&uiTime>=nextPackAccent){
                audioBus.Cue(grade==3?"special":"reveal");
                // The longest SR take still rings past 0.72 s. Arrival is
                // one voice, so use paper until the previous accent fades.
                nextPackAccent=uiTime+(grade==2?.84f:.72f);
                r.due=uiTime+DuelAudio.SummonLead;
            }else{
                // Just below 2/30 s: 0.067 would cost an extra rendered frame.
                audioBus.Cue("draw");r.due=uiTime+.066f;
            }
        }

        void AdvancePack(PackDisplay r)
        {
            if(r.Sealed){TurnPack(r,-2);return;}
            int next=r.Hidden(false);
            if(next>=0){TurnPack(r,next);return;}
            FeedbackTap();
            if(r.pack+1<r.quantity)r.Pick(r.pack+1);
            else r.Results();
        }

        void PackCard(PackDisplay r,int at)
        {
            r.cursor=at;
            if(!r.summary&&!r.shown[r.Selected]){TurnPack(r,r.Selected);return;}
            FeedbackTap();r.detail=true;
        }

        void MovePackCursor(PackDisplay r,int at)
        {
            at=Mathf.Clamp(at,0,r.length-1);
            if(at==r.cursor)return;
            r.cursor=at;r.accent=-1;
            FeedbackFocus();
        }

        void PackRevealKeys()
        {
            foreach(var key in packRevealShortcuts)
                if(Input.GetKeyDown(key)){PackRevealKey(key);return;}
        }

        static readonly KeyCode[] packRevealShortcuts={KeyCode.Return,KeyCode.KeypadEnter,KeyCode.Space,KeyCode.Tab,
            KeyCode.LeftArrow,KeyCode.RightArrow,KeyCode.UpArrow,KeyCode.DownArrow,KeyCode.PageUp,KeyCode.PageDown,
            KeyCode.Home,KeyCode.End,KeyCode.I};

        void PackRevealKey(KeyCode key)
        {
            var r=reveal;
            if(r==null)return;
            if(key==KeyCode.Escape){BackPackReveal();return;}
            if(r.Busy)return;
            bool enter=key==KeyCode.Return||key==KeyCode.KeypadEnter;
            bool forward=key==KeyCode.RightArrow,back=key==KeyCode.LeftArrow;
            if(r.detail){
                if(enter||key==KeyCode.I){FeedbackTap();BackPackReveal();}
                else if(forward||back)StepDetail(r,forward?1:-1);
                return;
            }
            if(enter){
                if(r.summary)PackCard(r,r.cursor);else AdvancePack(r);
            }else if(key==KeyCode.Space&&!r.summary)TurnPack(r,r.Hidden(true),true);
            else if(key==KeyCode.I&&!r.Sealed&&(r.summary||r.shown[r.Selected]))PackCard(r,r.cursor);
            else if(key==KeyCode.Tab){
                if(r.summary){
                    int g=r.filter;
                    do{g=g==3?-1:g+1;}while(g>=0&&r.totals[g]==0);
                    r.Results(g);FeedbackTap();
                }else if(r.NextRare>=0){r.Pick(r.NextRare);FeedbackTap();}
            }else if((r.Sealed&&(forward||back))||(!r.summary&&(key==KeyCode.PageUp||key==KeyCode.PageDown))){
                int next=r.pack+(forward||key==KeyCode.PageDown?1:-1);
                if(next>=0&&next<r.quantity){r.Pick(next);FeedbackFocus();}
            }else if(!r.Sealed){
                int to=key switch{
                    KeyCode.LeftArrow=>r.cursor-1,KeyCode.RightArrow=>r.cursor+1,
                    KeyCode.UpArrow=>r.cursor-4,KeyCode.DownArrow=>r.cursor+4,
                    KeyCode.PageUp=>r.cursor-8,KeyCode.PageDown=>r.cursor+8,
                    KeyCode.Home=>0,KeyCode.End=>r.length-1,_=>r.cursor
                };
                MovePackCursor(r,to);
            }
        }

        static int AdjacentPrint(PackDisplay r,int dir)
        {
            for(int j=r.cursor+dir;j>=0&&j<r.length;j+=dir)
                if(r.summary||r.shown[r.order[j]])return j;
            return -1;
        }

        void StepDetail(PackDisplay r,int dir)
        {
            int at=AdjacentPrint(r,dir);
            if(at>=0)MovePackCursor(r,at);
        }

        // The room owns all pointer sounds, just as it owns the key sounds.
        // Stable, non-translated control IDs let a film follow the same route.
        static bool PackHit(Rect area,string name,bool enabled=true)
        {
            G.Place(area,name);
            return enabled&&Hit(area,name,true);
        }
        static bool PackCommand(Rect area,string name,string label,bool main=false,bool enabled=true)
        {
            bool hot=enabled&&Hot(area);
            Color fill=!enabled?C(0x121830):main?(hot?Color.Lerp(Sun,Ivory,.35f):Sun):hot?Lit:Card;
            Border(area,fill,hot?Ivory:enabled&&main?Sun:Thin,6,2);
            SummaryText(Inset(area,7),label,19,!enabled?Mute:main?Ink:Ivory,Face.Bold,12,TextAnchor.MiddleCenter,true);
            return PackHit(area,name,enabled);
        }
        string PackCoat(int coat)=>BookCopy(coat==2?"album.star":coat==1?"album.thread":"album.paper");

        void PackRevealRoom()
        {
            var r=reveal;
            if(r==null)return;
            if(Event.current.type==EventType.Repaint)r.Settle(uiTime);
            var screen=R(0,0,1600,900);
            Box(screen,C(0x070e25));
            if(Event.current.type==EventType.Repaint)
                Picture(screen,Tile("global-board"),C(0x6c83c1,.18f));
            Box(R(0,0,1600,111),C(0x0a1029,.91f));
            Box(R(0,110,1600,2),Band);
            Racing(48,34,45,r.replay?Sky:Mint,2);
            string heading=r.summary&&!r.detail?BookCopy("reveal.summary"):r.title;
            Text(R(114,13,860,32),BookCopy(r.replay?"reveal.replay":"reveal.saved"),17,
                r.replay?Sky:Mint,Face.Bold,TextAnchor.MiddleLeft,false,12);
            SummaryText(R(112,42,872,56),heading,36,Ivory,Face.Bold,18,TextAnchor.MiddleLeft,true);
            string counter=r.detail?BookCopy("reveal.card")+"  "+(r.Selected%r.size+1)+" / "+r.size:
                r.summary?BookCopy("reveal.cards")+"  "+r.cards.Length:
                BookCopy("reveal.pack")+"  "+(r.pack+1)+" / "+r.quantity;
            Right(R(990,27,261,59),counter,22,Pale,Face.Bold,13);
            string close=r.detail?"back":r.summary?"done":"summary";
            if(PackCommand(R(1279,26,273,60),"reveal/"+close,BookCopy("reveal."+close))){
                FeedbackTap();BackPackReveal();return;
            }
            if(r.detail){InspectPackCard(r);return;}
            if(r.summary?PackFilters(r):PackRail(r))return;
            if(r.Sealed){
                if(PackEnvelope(r))return;
            }else if(PackGallery(r))return;
            PackActions(r);
        }

        bool PackRail(PackDisplay r)
        {
            if(r.quantity==1){
                Text(R(48,124,250,55),BookCopy("reveal.cards"),21,Pale,Face.Bold,TextAnchor.MiddleLeft,false,14);
                float step=1090f/r.size;
                for(int i=0;i<r.size;i++)Box(R(309+i*step,148,step-6,8),r.shown[i]?Mint:Band,3);
                Right(R(1400,124,152,55),r.opened[0]+" / "+r.size,23,Ivory);
                return false;
            }
            float width=1512f/r.quantity;
            for(int i=0;i<r.quantity;i++){
                Rect area=R(48+i*width,124,width-8,57);
                bool current=i==r.pack,rare=r.best[i]>=2;
                Color tint=rare?AlbumTone(r.best[i]):Pale;
                bool hot=Hot(area)&&!r.Busy;
                Border(area,current?Color.Lerp(Panel,tint,.23f):hot?Lit:Panel,
                    current?Ivory:rare?tint:hot?Pale:Thin,5,current?3:1);
                bool small=area.width<97;
                var number=rare?small?R(area.x,area.y+2,area.width,25):R(area.x+6,area.y,area.width*.42f,52):area;
                Mid(number,(i+1).ToString("00"),small?19:22,Ivory,Face.Count);
                if(rare){
                    var tag=small?R(area.x,area.y+24,area.width,24):R(area.center.x-1,area.y,area.width*.46f,52);
                    Mid(tag,AlbumRules.Powers[r.best[i]],small?15:18,tint);
                }
                if(r.opened[i]>0)Box(R(area.x+5,area.yMax-8,(area.width-10)*r.opened[i]/r.size,4),Mint,2);
                if(PackHit(area,"reveal/pack/"+i,!r.Busy&&!current)){
                    FeedbackTap();r.Pick(i);return true;
                }
            }
            return false;
        }

        bool PackFilters(PackDisplay r)
        {
            for(int g=-1;g<4;g++){
                Rect b=R(48+(g+1)*303,124,292,57);
                int count=g<0?r.cards.Length:r.totals[g];
                bool on=g==r.filter;
                var color=g<0?Mint:AlbumTone(g);
                Border(b,on?Color.Lerp(Panel,color,.15f):count!=0&&Hot(b)?Lit:Panel,on?color:Thin,5,on?3:1);
                if(on)Box(R(b.x+8,b.yMax-6,b.width-16,4),color,2);
                Text(R(b.x+23,b.y,175,54),g<0?BookCopy("reveal.all"):AlbumRules.Powers[g],21,
                    count==0?Mute:color,Face.Bold,TextAnchor.MiddleLeft,false,13);
                Right(R(b.xMax-87,b.y,63,54),count.ToString(),24,count>0?Ivory:Mute,Face.Count);
                if(PackHit(b,"reveal/filter/"+(g+1),!on&&count>0)){
                    r.Results(g);FeedbackTap();return true;
                }
            }
            return false;
        }

        static void PackStar(float x,float y,float size,Color color)
        {
            Diamond(x,y,size*.7f,color);
            Line(x-size,y,x+size,y,color,size*.16f);
            Line(x,y-size*1.3f,x,y+size*1.3f,color,size*.16f);
        }

        // Only a real SR/UR gets a halo. The foil and its tear strip are graphic
        // shapes, not transforms applied to a card illustration.
        void PackFoil(Rect box,Color tint,float peel,bool rare)
        {
            float x=box.x,y=box.y,w=box.width,h=box.height;
            Box(R(x+10,y+14,w,h),C(0x04071d,.54f),8);
            if(rare){
                for(int n=3;n>0;--n)Border(Inset(box,-n*9),C(0x0b1631),Alpha(tint,.28f/n),8,2);
            }
            Border(box,Color.Lerp(C(0x101632),tint,.11f),tint,5,2);
            Border(Inset(box,14),C(0x0b1230),Alpha(tint,.65f),5,2);
            Picture(R(x+.12f*w,y+48,w*.76f,w*.128f),Tile("meme-duel"));
            Line(x+22,y+156,x+w-22,y+108,Alpha(tint,.36f),3);
            Line(x+22,y+h-142,x+w-22,y+h-190,Alpha(tint,.36f),3);
            float cx=x+w*.5f,cy=y+h*.477f;
            if(revealCover>=0){
                var picture=R(cx-113,cy-113,226,226);
                Border(Inset(picture,-8),Ink,Alpha(tint,.5f),6,2);
                Box(Inset(picture,-4),tint,5);
                prints.ReferenceArt(picture,revealCover);
                PackStar(cx+115,cy-113,12,Ivory);
                PackStar(cx-115,cy+113,9,Ivory);
            }else{
                Diamond(cx,cy,164,Color.Lerp(Night,tint,.24f));
                Diamond(cx,cy,156,Night);
                Diamond(cx,cy,145,Color.Lerp(Night,tint,.69f));
                Diamond(cx,cy,139,Ink);
                PackStar(cx,cy,40,tint);
            }
            Diamond(x+w*.19f,y+h-87,11,tint);
            Diamond(x+w*.81f,y+h-87,11,tint);
            Mid(R(x+w*.25f,y+h-116,w*.5f,58),"× "+reveal.size,32,Ivory);
            float strip=y-21*peel;
            Box(R(x,strip,w,35),Color.Lerp(Lit,tint,.54f),5);
            Box(R(x,y+h-35,w,35),Color.Lerp(Lit,tint,.54f),5);
            for(int i=0;i<31;i++){
                float sx=x+8+i*(w-16)/30f;
                Box(R(sx,strip+3,3,25),Alpha(Ink,.27f));
                Box(R(sx,y+h-28,3,25),Alpha(Ink,.27f));
            }
            if(peel>0){
                Box(R(x,y+32,w,6),Ink);
                Box(R(x,y+33,w*peel,3),Ivory,2);
                PackStar(x+w*peel,y+33,11,tint);
            }
        }

        bool PackEnvelope(PackDisplay r)
        {
            int grade=r.best[r.pack];
            bool rare=grade>=2;
            Color tint=rare?AlbumTone(grade):Sky;
            float peel=r.Busy&&!profile.reduced?Mathf.Clamp01((uiTime-r.start)/.14f):0;
            var foil=R(275,229,368,474);
            if(Event.current.type==EventType.Repaint)PackFoil(foil,tint,peel,rare);
            if(PackHit(foil,"reveal/seal",!r.Busy)){TurnPack(r,-2);return true;}
            float x=780;
            if(rare){
                Border(R(x,274,105,50),Color.Lerp(Night,tint,.12f),tint,5,2);
                Mid(R(x,274,105,50),AlbumRules.Powers[grade],26,tint);
                Text(R(x+125,274,509,50),BookCopy("reveal.inside"),19,tint,Face.Bold,
                    TextAnchor.MiddleLeft,false,13);
            }else Racing(x+4,280,32,Sky);
            SummaryText(R(x,335,650,128),r.title,46,Ivory,Face.Bold,25,TextAnchor.MiddleLeft,true);
            Text(R(x,467,650,44),BookCopy("reveal.cards")+"   "+r.size,26,Pale,Face.Bold,
                TextAnchor.MiddleLeft,false,15);
            Box(R(x,536,590,2),Band);
            SummaryText(R(x,555,631,106),BookCopy(r.replay?"reveal.historyHint":"reveal.openHint"),
                21,Pale,Face.Plain,15,TextAnchor.UpperLeft);
            return false;
        }

        int PackArt(AlbumCard card)
        {
            int i=BookIndex(card.id);
            return i>=0&&i<db.cards.Length&&!db.cards[i].original.held?i:-1;
        }
        string PackName(AlbumCard card)=>PackArt(card)<0?card.id:BookName(card.id);

        // Without the old foil, which may tell of another grade than the book does.
        void PlainFace(Rect frame,int id,bool still=false)
        {
            if(Event.current.type!=EventType.Repaint)return;
            var moving=still||profile.reduced||profile.stillCards?null:prints.MovingFace(id);
            Picture(frame,still?prints.Reference(id):moving??prints.Get(id),null,6);
            if(moving==null)prints.DrawCardLanguage(frame,id);
        }

        // One full print in view. The eight smaller pictures use the bounded
        // gallery cache. Keep the physical grade and finish of this exact copy
        // separate from the decorative foil printed on the old battle card.
        void PackPrint(Rect frame,AlbumCard card,int grade,bool still=false)
        {
            if(Event.current.type!=EventType.Repaint)return;
            int id=card==null?-1:PackArt(card);
            var tint=grade<0?Thin:AlbumTone(grade);
            Border(Inset(frame,-5),Ink,tint,7,2);
            if(card==null)Picture(frame,prints.Get(-1),null,6);
            else if(id<0){
                Box(frame,Night,5);
                SummaryText(Inset(frame,20),BookCopy("reveal.retired"),23,Pale,Face.Bold,14,TextAnchor.MiddleCenter);
            }else PlainFace(frame,id,still);
            if(card==null||card.coat==0)return;
            Color finish=card.coat==1?Sky:Sun;
            for(int i=0;i<2;i++){
                float distance=6+5*i;
                Line(frame.x-distance,frame.y+53,frame.x-distance,frame.yMax-53,Alpha(finish,.8f),2);
                Line(frame.xMax+distance,frame.y+53,frame.xMax+distance,frame.yMax-53,Alpha(finish,.8f),2);
            }
            if(card.coat==2){
                PackStar(frame.x-6,frame.y-4,13,Ivory);
                PackStar(frame.xMax+6,frame.yMax+4,13,finish);
            }
        }

        void PackTile(PackDisplay r,Rect cell,int at)
        {
            int i=r.order[at],grade=r.grades[i];
            bool visible=r.summary||r.shown[i],rare=grade>=2;
            Color tone=visible||rare?AlbumTone(grade):Steel;
            bool selected=at==r.cursor;
            Border(cell,Hot(cell)&&!r.Busy?Lit:selected?Color.Lerp(Panel,tone,.18f):Panel,
                selected?Ivory:Hot(cell)&&!r.Busy?Pale:rare?tone:Thin,6,selected?3:1);
            var art=R(cell.center.x-92,cell.y+12,184,184);
            var card=r.cards[i];
            if(visible){
                string title=PackName(card);
                bool longName=title.Length>44;
                if(longName)art=R(cell.center.x-81,cell.y+12,162,162);
                int index=PackArt(card);
                if(index<0)SummaryText(art,BookCopy("reveal.retired"),16,Pale,Face.Bold,12,TextAnchor.MiddleCenter);
                else if(prints.TryThumbnail(index,184,out var image))Picture(art,image,null,4);
                else prints.Artwork(art,index);
                if(card.coat>0){
                    var accent=card.coat==1?Sky:Sun;
                    Box(R(cell.xMax-40,art.y+3,34,card.coat==1?34:59),Ink,5);
                    for(int k=0;k<card.coat;k++)PackStar(cell.xMax-23,art.y+20+25*k,9,accent);
                }
                SummaryText(R(cell.x+11,art.yMax+4,cell.width-22,longName?68:46),title,
                    longName?15:17,Ivory,Face.Bold,13,TextAnchor.MiddleCenter,true);
            }else{
                Border(art,C(0x0d1838),Alpha(tone,.47f),6,1);
                Diamond(art.center.x,art.center.y,103,Alpha(tone,.3f));
                Diamond(art.center.x,art.center.y,96,Ink);
                PackStar(art.center.x,art.center.y,rare?27:18,tone);
                Mid(R(cell.x,cell.y+204,cell.width,36),(i%r.size+1).ToString("00"),22,Pale,Face.Count);
            }
            if(visible||rare){
                var badge=R(cell.x+8,cell.y+16,54,30);
                Border(badge,Ink,tone,4,2);Mid(badge,AlbumRules.Powers[grade],17,tone);
            }
            if(r.turning==i&&!profile.reduced){
                float t=Mathf.InverseLerp(r.start,r.due,uiTime);
                Box(R(cell.x+8,cell.yMax-7,(cell.width-16)*t,4),Ivory,2);
            }
        }

        bool PackGallery(PackDisplay r)
        {
            int page=Scroll(R(48,197,1504,550),r.Page,r.Pages);
            if(page!=r.Page&&!r.Busy)MovePackCursor(r,page*8);
            int first=r.Page*8;
            for(int n=0;n<8&&first+n<r.length;n++){
                var cell=R(48+(n%4)*262,202+(n/4)*270,249,255);
                int at=first+n;
                if(Event.current.type==EventType.Repaint)PackTile(r,cell,at);
                if(PackHit(cell,"reveal/card/"+r.order[at],!r.Busy)){
                    PackCard(r,at);return true;
                }
            }
            int i=r.Selected,g=r.grades[i];
            bool visible=r.summary||r.shown[i];
            var tone=visible||g>=2?AlbumTone(g):Pale;
            Rect well=R(1105,202,447,525);
            Border(well,C(0x0c132e),Hot(well)?Ivory:Thin,6,2);
            float progress=(uiTime-r.land)/(profile.shortEffects ? .22f : .52f);
            if(r.accent==i&&!r.summary&&!profile.reduced&&progress>=0&&progress<1){
                var light=Alpha(tone,.9f*(1-progress));
                Box(R(well.x+11,well.y+6,(well.width-22)*progress,3),light,2);
                if(g>=2&&Event.current.type==EventType.Repaint){
                    for(int k=0;k<6;k++){
                        float side=k%2==0?1:-1;
                        float t=1-(1-progress)*(1-progress);
                        PackStar(well.center.x+side*(150+46*t),well.y+125+k/2*121-t*40,
                            (g==3?17:12)*(1-progress)+1,light);
                    }
                }
            }
            string info=visible?AlbumRules.Powers[g]+"   /   "+PackCoat(r.cards[i].coat):
                BookCopy("reveal.card")+"  "+(i%r.size+1)+" / "+r.size;
            Mid(R(1125,211,407,35),info,21,tone,Face.Bold,14);
            const float height=382,width=height*Prints.FaceW/Prints.FaceH;
            PackPrint(R(well.center.x-width/2,257,width,height),visible?r.cards[i]:null,visible||g>=2?g:-1);
            string name=visible?PackName(r.cards[i]):BookCopy("reveal.flip");
            SummaryText(R(1122,652,413,64),name,22,Ivory,Face.Bold,14,TextAnchor.MiddleCenter,true);
            if(PackHit(well,"reveal/focus",!r.Busy)){PackCard(r,r.cursor);return true;}
            return false;
        }

        void PackActions(PackDisplay r)
        {
            Box(R(48,749,1504,2),Band);
            bool ready=!r.Busy;
            if(!r.Sealed&&r.Pages>1){
                Rect bar=R(r.summary?48:439,779,309,62);
                if(ready){
                    int page=G.Page(bar,r.Page,r.Pages);
                    if(page!=r.Page){r.cursor=page*8;r.accent=-1;return;}
                }else{
                    Arrow(R(bar.x,bar.y,62,62),-1,false);
                    Arrow(R(bar.xMax-62,bar.y,62,62),1,false);
                    Mid(bar,(r.Page+1)+" / "+r.Pages,16,Pale);
                }
            }
            if(r.summary){
                if(PackCommand(R(837,779,336,62),"reveal/again",BookCopy("reveal.again"))){
                    r.Pick(r.Selected/r.size,true);FeedbackTap();return;
                }
                if(PackCommand(R(1189,779,363,62),"reveal/inspect",BookCopy("reveal.inspect"),true))
                    PackCard(r,r.cursor);
                return;
            }
            if(r.quantity>1){
                if(PackCommand(R(48,779,375,62),"reveal/skip",BookCopy("reveal.skip"),false,ready&&r.NextRare>=0)){
                    r.Pick(r.NextRare);FeedbackTap();return;
                }
            }
            if(r.Sealed||r.Pages==1){
                float left=r.quantity==1?48:445;
                SummaryText(R(left,774,820-left,72),BookCopy(r.Sealed?"reveal.keys":"reveal.cardKeys"),
                    16,Pale,Face.Plain,12);
            }
            bool more=r.opened[r.pack]<r.size;
            if(PackCommand(R(837,779,336,62),"reveal/fast",BookCopy("reveal.fast"),false,ready&&more)){
                TurnPack(r,r.Hidden(true),true);return;
            }
            string label=r.Sealed?"open":more?"flip":r.pack+1<r.quantity?"next":"summary";
            if(PackCommand(R(1189,779,363,62),r.Sealed?"reveal/open":"reveal/next",BookCopy("reveal."+label),true,ready))
                AdvancePack(r);
        }

        void InspectPackCard(PackDisplay r)
        {
            int at=r.Selected;
            var card=r.cards[at];
            int index=PackArt(card),grade=r.grades[at];
            var tone=AlbumTone(grade);
            const float height=670,width=height*Prints.FaceW/Prints.FaceH;
            PackPrint(R(233,157,width,height),card,grade);
            var tag=R(795,220,102,58);
            Border(tag,Color.Lerp(Night,tone,.12f),tone,6,2);Mid(tag,card.power,29,tone);
            Text(R(920,220,529,58),PackCoat(card.coat),26,tone,Face.Bold,TextAnchor.MiddleLeft,false,14);
            SummaryText(R(795,303,654,140),PackName(card),40,Ivory,Face.Bold,19,TextAnchor.MiddleLeft,true);
            Box(R(795,471,644,2),Band);
            Text(R(795,497,635,50),BookCopy("reveal.pack")+"   "+(at/r.size+1)+" / "+r.quantity,
                23,Pale,Face.Bold,TextAnchor.MiddleLeft,false,14);
            int same=0;
            foreach(var c in r.cards)
                if(c.id==card.id&&c.power==card.power&&c.coat==card.coat)same++;
            Text(R(795,554,635,52),BookCopy("reveal.copies")+"   "+same,
                22,Pale,Face.Bold,TextAnchor.MiddleLeft,false,14);
            if(Arrow(R(100,456,64,75),-1,AdjacentPrint(r,-1)>=0)){r.cursor=AdjacentPrint(r,-1);return;}
            if(Arrow(R(1488,456,64,75),1,AdjacentPrint(r,1)>=0)){r.cursor=AdjacentPrint(r,1);return;}
            if(PackCommand(R(795,678,453,66),"reveal/book",BookCopy("reveal.book"),true,index>=0&&CardAlbum.Rules.Grade(card.id)>=0)){
                FeedbackTap();ClosePackReveal();GoBookCard(card.id);
            }
        }
    }
}
