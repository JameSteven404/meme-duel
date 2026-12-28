using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;
using static MemeDuel.DuelStage;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        static readonly string[] pieceLabels={"Sân","Bọc bài","Linh thú","Bệ linh thú","Mộ","Khu loại","Ảnh sảnh"};
        static Color ThemeInk(int id)=>id switch{
            0=>Mint,1=>C(0xffb574),2=>C(0xb7c3ff),3=>C(0x79efbd),_=>C(0xff93ad)
        };
        string PieceTitle(int i,int style)=>i switch{
            0=>StoneArt.Name(style),2=>Names[style],3=>StandName(style),
            4=>RingName(style),5=>style==0?"Kẹo xoáy":RingName(style),
            _=>Sets.sets[style].title
        };
        void ThemeBackdrop(Rect r,int style)
        {
            // Poster views use static, bundled prints. A moving card is not a
            // video wallpaper. Never pick art from a player's local replacement.
            if(style<2){Picture(r,Tile(style==1?"menu":"global-menu"));return;}
            if(Event.current.type!=EventType.Repaint)return;
            var set=Sets.sets[style];
            int index=db.PlayIndex(set.deck);
            var deck=db.PlayDeck(index);
            var ink=ThemeInk(style);
            Picture(r,Tile(style==2?"board":"global-board"));
            Box(r,style==2?C(0x0c1032,.42f):style==StoneArt.Meme?C(0x431344,.44f):C(0x052521,.36f));
            float z=r.width/1600;
            // The three featured prints stay within the poster including rotation.
            for(int i=0;i<3;i++){
                float at=i==0?888:i==1?1330:1110;
                float high=(i==2?536:436)*z,wide=high*.706f;
                float x=r.x+at*z,y=r.y+(i==2?432:452)*z;
                int id=i==2?CoverCard(index,deck):db.Id(deck.main[i==0?3:deck.main.Length-2]);
                var matrix=GUI.matrix;
                G.Rotate(i==0?-18:i==1?17:-4,new Vector2(x,y));
                Box(R(x-wide*.5f+11*z,y-high*.5f+14*z,wide,high),C(0x040817,.76f),11*z);
                Border(R(x-wide*.5f-4*z,y-high*.5f-4*z,wide+8*z,high+8*z),Ink,i==2?ink:Ivory,10*z,3*z);
                Picture(R(x-wide*.5f,y-high*.5f,wide,high),prints.Reference(id),null,8*z);
                GUI.matrix=matrix;
            }
        }

        static void Fish(float x,float y,Color fill,Color dark)
        {
            Box(R(x-15,y-9,24,18),fill,9);
            Line(x+5,y,x+14,y-7,fill,5);Line(x+5,y,x+14,y+7,fill,5);
            Box(R(x-10,y-3,4,4),dark,2);
            Line(x-3,y-5,x-3,y+5,Alpha(dark,.5f),1.6f);
        }
        static void CostTag(Rect r,int price,bool enabled=true)
        {
            var c=enabled?Sun:Rose;
            Fish(r.x+18,r.center.y,c,Ink);
            Right(R(r.x+40,r.y,r.width-40,r.height),price.ToString(),22,c,Face.Bold,15);
        }
        void ThemeSample(Rect box,int part,int style)
        {
            if(Event.current.type!=EventType.Repaint)return;
            Border(box,Ink,C(0x344360),4);
            var r=Inset(box,2);
            switch((ThemePart)part){
                case ThemePart.Pet:
                    Picture(R(r.center.x-r.height*.5f,r.y,r.height,r.height),stage.ThemeBadge(style));
                    break;
                case ThemePart.Sleeve:
                    var sleeve=prints.Sleeve(style);
                    float w=r.height*.71f;
                    Picture(R(r.center.x-w*.5f,r.y,w,r.height),sleeve,null,2);
                    break;
                case ThemePart.Home:
                    ThemeBackdrop(r,style);
                    break;
                case ThemePart.Grave:
                case ThemePart.Banish:
                    // The thumbnail is a view of both openings, with the grave below.
                    var image=stage.ThemePhoto(Rings,style);
                    Rect crop=R(.330f,part==(int)ThemePart.Grave?.02f:.468f,.385f,.51f);
                    GUI.DrawTextureWithTexCoords(r,image,crop,false);
                    break;
                default:
                    var photo=stage.ThemePhoto(part==0?Tables:Stands,style);
                    float span=Mathf.Min(1,r.width*photo.height/(r.height*photo.width));
                    GUI.DrawTextureWithTexCoords(r,photo,R((1-span)*.5f,0,span,1),false);
                    break;
            }
        }
        string ChapterLock(int level)=>DuelLanguage.Display("Thắng tập")+" "+level;
        string EpisodeTerms(ThemeOrder order)=>order.episodes.Count<2?ChapterLock(order.requires):
            DuelLanguage.Display("Thắng tập")+" "+string.Join(" + ",order.episodes);
        void ThemeRoom()
        {
            bool blocked=Block;
            bool confirm=pendingOutfit!=null;
            Block=blocked||confirm;
            Header("Bộ chủ đề");
            if(page!=Place.Themes){Block=blocked;return;}
            var list=Sets.sets;
            var set=list[themePick];
            Color accent=ThemeInk(themePick);
            var wallet=R(940,32,282,48);
            Border(wallet,C(0x0b1127),C(0x47445e),6,1);
            Text(R(958,32,104,48),CardAlbum.Rules.Policy.currency,16,Pale,Face.Bold,TextAnchor.MiddleLeft,false,12);
            CostTag(R(1068,32,134,48),themeLedger.balance);
            const float wide=760;
            float step=(wide+10)/list.Length;
            for(int i=0;i<list.Length;i++){
                Rect t=R(48+i*step,140,step-10,56);
                var tone=ThemeInk(i);bool on=themePick==i;
                Border(t,on?Color.Lerp(Card,tone,.19f):Hot(t)?Lit:Card,on?tone:Thin,6,2);
                Diamond(t.x+18,t.center.y,9,tone);
                Text(R(t.x+31,t.y+1,t.width-39,54),list[i].title,18,on?tone:Ivory,Face.Bold,TextAnchor.MiddleLeft,true,13);
                if(Hit(t,list[i].title)){PickOutfit(i);Block=blocked;return;}
            }
            // Full-bleed static art and a tangible sample of the bundle.
            Border(R(46,214,764,432),Ink,accent,5,2);
            ThemeBackdrop(R(48,216,760,428),themePick);
            Box(R(48,216,300,428),C(0x070d21,.85f));
            Racing(76,253,17,accent);
            Text(R(119,231,214,44),"BỘ BÀI GỢI Ý",15,accent,Face.Bold,TextAnchor.MiddleLeft,false,12);
            var paired=db.PlayDeck(db.PlayIndex(set.deck));
            SummaryText(R(76,280,254,64),DuelLanguage.DeckName(paired.name),29,Ivory,Face.Bold,17,TextAnchor.MiddleLeft,true);
            if(Event.current.type==EventType.Repaint){
                var saved=GUI.matrix;
                G.Rotate(-8,new Vector2(159,476));
                Box(R(90,367,151,216),C(0x000418,.85f),6);
                Picture(R(84,361,151,216),prints.Sleeve(themePick),null,7);
                GUI.matrix=saved;
                Picture(R(194,466,137,134),stage.ThemeBadge(themePick));
            }
            Text(R(75,592,255,36),Names[themePick],19,accent,Face.Bold,TextAnchor.MiddleLeft,false,12);
            PriceOutfit();
            var deck=DuelLanguage.DeckName(dressingFor.name);
            Text(R(850,139,220,30),"ĐANG PHỐI CHO",16,Mint,Face.Bold,TextAnchor.MiddleLeft,false,12);
            SummaryText(R(1066,134,486,41),deck,21,Ivory,Face.Bold,13,TextAnchor.MiddleRight,true);
            Box(R(850,186,702,2),Thin);
            for(int i=0;i<pieceLabels.Length;i++){
                var row=R(850,200+i*75,702,68);
                bool active=themePiece==i&&!chooseWhole;
                bool wornNow=worn[i]==themePick;
                bool has=Sets.Has(themePick,i,themeLedger,themeProgress);
                Border(row,active?Lit:Hot(row)?Band:Card,active?accent:Thin,6,active?2:1);
                if(active)Box(R(row.x+1,row.y+10,4,48),accent,2);
                ThemeSample(R(row.x+14,row.y+8,96,52),i,themePick);
                Text(R(row.x+129,row.y+5,280,24),pieceLabels[i],15,active?accent:Pale,Face.Bold,TextAnchor.MiddleLeft,false,12);
                Text(R(row.x+129,row.y+27,280,35),PieceTitle(i,themePick),21,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,14);
                var where=R(row.x+412,row.y+4,248,60);
                if(wornNow&&has)Right(where,"Đang dùng",17,Mint,Face.Bold,12);
                else if(has)Right(where,"Đã có",16,Pale,Face.Bold,12);
                else if(set.chapter[i]!=0)Right(where,ChapterLock(set.chapter[i]),16,Sun,Face.Bold,12);
                else CostTag(R(row.x+556,row.y,104,68),set.price[i],set.price[i]<=themeLedger.balance);
                Chevron(new Vector2(row.xMax-19,row.center.y),1,active?accent:Steel,6);
                if(Hit(row,pieceLabels[i])){PickOutfit(themePick,i);Block=blocked;return;}
            }
            Text(R(48,662,748,33),"Chỉ đổi trang trí, giữ nguyên bộ bài.",19,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,14);
            Text(R(48,698,762,35),"Thắng máy để kiếm Cá khô. Chỉ tính món còn thiếu.",16,Pale,Face.Plain,TextAnchor.MiddleLeft,true,12);
            ThemeAction(R(48,754,760,80),wholeOrder,chooseWhole,accent);
            ThemeAction(R(850,754,702,80),pieceOrder,!chooseWhole,accent);
            Block=blocked;
            if(confirm&&!blocked)ConfirmOutfit();
        }
        void ThemeAction(Rect row,ThemeOrder order,bool active,Color tone)
        {
            bool bundle=order.part==ThemeSets.All;
            bool ready=bundle||active;
            bool enabled=ready&&order.CanUse(themeLedger.balance);
            string key=bundle?"Dùng trọn bộ":"Dùng riêng món";
            string info=!ready?"Chọn một món ở trên":order.requires>0?EpisodeTerms(order):
                order.Cost>0?(order.Cost>themeLedger.balance?"Chưa đủ Cá khô":"Mở và dùng"):
                order.ApplyOnly?"Dùng cho bộ đang chọn":order.changes==0?"Đang dùng":bundle?"Đã có đủ":"Đã có";
            Border(row,active?C(0x23304c):C(0x10192f),active?tone:Thin,6,active?2:1);
            Rect available=R(row.x+20,row.y+9,row.width-365,62);
            Text(available,info,18,ready&&order.requires>0?Sun:Ivory,Face.Bold,TextAnchor.MiddleLeft,true,12);
            if(ready&&order.Cost>0)CostTag(R(row.xMax-348,row.y+5,95,70),order.Cost,order.Cost<=themeLedger.balance);
            if(Button(R(row.xMax-232,row.y+10,220,60),key,bundle?Sun:tone,enabled,19,true))PrepareOutfit(order.part);
        }
        ThemeOrder shownOutfit;
        void ConfirmOutfit()
        {
            var order=pendingOutfit;
            // The price has to be seen before a press can accept it.
            if(Event.current.type==EventType.Repaint)shownOutfit=order;
            Box(R(0,0,1600,900),C(0x020615,.82f));
            Border(R(500,210,600,460),Card,Thin,8,2);
            Text(R(536,230,528,46),"Mở trang trí",29,Sun,Face.Bold);
            // The suggestion on the poster is independent of the target deck.
            var target=DuelLanguage.DeckName(dressingFor.name);
            Text(R(536,284,200,34),"ĐANG PHỐI CHO",15,Mint,Face.Bold,TextAnchor.MiddleLeft,false,11);
            SummaryText(R(738,279,326,44),target,20,Ivory,Face.Bold,13,TextAnchor.MiddleRight,true);
            string title=order.part==ThemeSets.All?Sets.sets[order.style].title:PieceTitle(order.part,order.style);
            Text(R(536,334,528,48),order.part==ThemeSets.All?title:DuelLanguage.Display(pieceLabels[order.part])+"   ·   "+DuelLanguage.Display(title),23,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,15);
            Box(R(536,394,528,2),Thin);
            Text(R(536,410,300,44),DuelLanguage.Display("Món còn thiếu")+"   × "+order.prices.Count,17,Pale,Face.Bold);
            CostTag(R(936,409,122,44),order.Cost);
            Text(R(536,463,300,44),"Cá khô còn lại",17,Pale,Face.Bold);
            CostTag(R(936,461,122,44),themeLedger.balance-order.Cost);
            if(Button(R(536,548,222,62),"Hủy",null,true,19)){pendingOutfit=null;return;}
            if(Button(R(774,548,290,62),"Xác nhận mở",Sun,shownOutfit==order,19,true))CompleteOutfit(order);
        }
    }
}
