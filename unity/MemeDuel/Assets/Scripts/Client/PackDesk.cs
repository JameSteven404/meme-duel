using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // The covers only advertise cards in this pool. Nothing is drawn,
        // reserved or spent until an explicit confirmation reaches AlbumBank.
        enum PackSheet { None, Contents, Rates, Confirm }
        sealed class PackOffer
        {
            public AlbumPack pack;
            public int[] sample;
            public int[][] byGrade;
            public int[] all;
        }
        readonly struct PackQuote
        {
            public readonly string Key;
            public readonly int Quantity,Total,Left;
            public readonly (int revision,string stamp) Version;
            public PackQuote(AlbumLedger snapshot,AlbumPolicy policy,string key,bool box)
            {
                Key=key;Version=snapshot.Version;Quantity=box?policy.box:1;
                Total=checked(Quantity*policy.price);
                Left=snapshot.balance-Total;
            }
        }
        PackOffer[] packShelf;
        PackOffer PackNow=>packShelf[packPick];
        AlbumPolicy PackRules=>CardAlbum.Rules.Policy;
        int packPick,poolGrade,poolPick;
        bool chooseBox;
        PackSheet packSheet;
        PackQuote? packOrder;
        bool PackOverlay=>packSheet!=PackSheet.None;
        int[] PackList=>poolGrade<0?PackNow.all:PackNow.byGrade[poolGrade];
        const int PoolPage=12;
        static Color WrapperTone(int index)=>index switch{
            0=>Mint,1=>C(0xffb45b),2=>Sky,3=>C(0xff82a9),_=>Violet
        };
        void ResetPackDesk()
        {
            packShelf=null;packPick=poolPick=0;poolGrade=-1;packOrder=null;
            chooseBox=false;packSheet=PackSheet.None;
        }
        void PreparePacks()
        {
            int[] all=bookProgress.All.Cards.Select(c=>BookIndex(c.id)).ToArray();
            var coverIds=PackRules.packs.Where(p=>p.featured.Length>0).Select(p=>db.Id(p.featured[0])).ToArray();
            packShelf=Array.ConvertAll(PackRules.packs,pack=>{
                var pool=pack.featured.Length==0?all:Array.ConvertAll(pack.featured,code=>db.Id(code));
                var groups=new int[AlbumRules.Powers.Length][];
                for(int g=0;g<groups.Length;g++)
                    groups[g]=pool.Where(i=>CardAlbum.Rules.Grade(db.cards[i].original.id)==g).ToArray();
                var ranked=groups.Reverse().SelectMany(group=>group).ToArray();
                // Use three different prints where available. A common pack
                // borrows one face from each grade for its sample.
                var sample=new[]{ranked[0],ranked[1],ranked[2]};
                if(pack.featured.Length==0){
                    for(int i=0;i<3;i++)sample[i]=groups[3-i][0];
                    int distinct=Array.FindIndex(groups[3],i=>!coverIds.Contains(i));
                    if(distinct>=0)sample[0]=groups[3][distinct];
                }else{
                    sample[0]=pool[0];
                    for(int i=1;i<3;i++)sample[i]=ranked.First(id=>id!=sample[0]&&(i==1||id!=sample[1]));
                }
                return new PackOffer{pack=pack,sample=sample,byGrade=groups,all=ranked};
            });
        }
        void SelectPack(int index)
        {
            if(index==packPick)return;
            packPick=index;poolPick=0;poolGrade=-1;chooseBox=false;
            if(localNotice)toastEnd=0;
        }
        void SetPackSheet(PackSheet sheet)
        {
            if(sheet==PackSheet.Contents){poolPick=0;poolGrade=-1;}
            packSheet=sheet;
            if(localNotice)toastEnd=0;
        }
        void BackPackDesk()
        {
            packOrder=null;
            packSheet=PackSheet.None;
        }
        void RequestPack()
        {
            if(!BookWritable||PackOverlay||InPackReveal)return;
            var order=new PackQuote(bookView,PackRules,PackNow.pack.key,chooseBox);
            if(order.Left<0)return;
            packOrder=order;SetPackSheet(PackSheet.Confirm);
        }
        void ConfirmPack()
        {
            if(!packOrder.HasValue||packSheet!=PackSheet.Confirm||InPackReveal)return;
            var order=packOrder.Value;
            BackPackDesk();
            AlbumOpening opened=null;
            if(CommitBook(()=>opened=CardAlbum.Open(order.Key,order.Quantity,order.Version))){
                chooseBox=false;
                BeginPackReveal(opened,false);
            }
        }
        void PackDeskKeys()
        {
            foreach(var key in packDeskKeys)if(Input.GetKeyDown(key)){PackDeskKey(key);return;}
        }
        static readonly KeyCode[] packDeskKeys={KeyCode.Return,KeyCode.KeypadEnter,KeyCode.LeftArrow,
            KeyCode.RightArrow,KeyCode.UpArrow,KeyCode.DownArrow,KeyCode.PageUp,KeyCode.PageDown,
            KeyCode.R,KeyCode.I,KeyCode.Alpha1,KeyCode.B,KeyCode.Space};
        void PackDeskKey(KeyCode key)
        {
            bool enter=key==KeyCode.Return||key==KeyCode.KeypadEnter;
            int dx=key==KeyCode.RightArrow?1:key==KeyCode.LeftArrow?-1:0;
            int dy=key==KeyCode.DownArrow?1:key==KeyCode.UpArrow?-1:0;
            if(packSheet==PackSheet.Confirm){
                if(enter){FeedbackTap();ConfirmPack();}
                return;
            }
            if(packSheet==PackSheet.Rates){
                if(enter||key==KeyCode.R){FeedbackTap();BackPackDesk();}
                return;
            }
            if(packSheet==PackSheet.Contents){
                if(enter){FeedbackTap();ChoosePoolCard(poolPick);return;}
                if(key==KeyCode.I){FeedbackTap();BackPackDesk();return;}
                if(key==KeyCode.R){poolGrade=(poolGrade+2)%5-1;poolPick=0;FeedbackFocus();return;}
                int change=key==KeyCode.PageUp?-PoolPage:key==KeyCode.PageDown?PoolPage:6*dy+dx;
                if(change!=0){poolPick=Mathf.Clamp(poolPick+change,0,PackList.Length-1);FeedbackFocus();}
                return;
            }
            if(dy!=0)SelectPack((packPick+dy+packShelf.Length)%packShelf.Length);
            else if(dx!=0||key==KeyCode.B||key==KeyCode.Alpha1)chooseBox=key==KeyCode.B||dx==1;
            else if(key==KeyCode.I)SetPackSheet(PackSheet.Contents);
            else if(key==KeyCode.R)SetPackSheet(PackSheet.Rates);
            else if(enter){
                FeedbackTap();
                if(!BookWritable){if(!ViewingOnly())OpenBook();}
                else if(bookView.balance<PackRules.price*(chooseBox?PackRules.box:1))OpenRoute(Route.Free);
                else RequestPack();
                return;
            }else return;
            FeedbackFocus();
        }

        // Static art and a real configuration-driven sleeve. No simulated
        // rarity, glowing seals or phantom drop previews on the offer screen.
        void PackWrapper(float x,float y,float width,PackOffer offer,Color tone)
        {
            if(Event.current.type!=EventType.Repaint)return;
            float h=width*1.47f;
            Color shell=Color.Lerp(Ink,tone,.16f);
            Box(R(x+6,y+7,width,h),C(0x010420,.52f),4);
            Border(R(x,y,width,h),shell,tone,3,2);
            float seam=h*.072f;
            for(int edge=0;edge<2;edge++){
                var sy=y+(edge==0?0:h-seam);
                Box(R(x,sy,width,seam),tone,2);
                for(int i=1;i<24;i++)
                    Box(R(x+i*width/24f,sy+1,Mathf.Max(1,width/128f),seam-2),Alpha(Ink,.38f));
            }
            float side=width*.12f;
            Box(R(x+side*.5f,y+seam,1.5f,h-2*seam),Alpha(tone,.55f));
            Box(R(x+width-side*.5f,y+seam,1.5f,h-2*seam),Alpha(tone,.55f));
            var square=R(x+side,y+h*.255f,width-2*side,width-2*side);
            Box(Inset(square,-4),tone,3);
            prints.ReferenceArt(square,offer.sample[0]);
            if(width>=128){
                Picture(R(x+.12f*width,y+h*.123f,width*.76f,width*.128f),Tile("meme-duel"));
                float cy=y+h*.85f;
                Diamond(x+.18f*width,cy,10,tone);
                Diamond(x+.82f*width,cy,10,tone);
                Mid(R(x+width*.23f,cy-21,width*.54f,42),"× "+PackRules.size,25,Ivory,Face.Bold,16);
            }else{
                Box(R(x+width*.22f,y+.145f*h,width*.56f,3),tone,1);
                Diamond(x+.5f*width,y+.85f*h,7,tone);
            }
        }
        bool PickPackRow(int i)
        {
            int count=packShelf.Length;
            float span=650f/count;
            var r=R(48,206+i*span,322,span-10);
            var offer=packShelf[i];
            var tone=WrapperTone(i);
            bool on=packPick==i;
            var bg=on?Color.Lerp(Card,tone,.14f):Hot(r)?Lit:Panel;
            Border(r,bg,on?tone:Thin,5,on?2:1);
            if(on)Box(R(r.x+3,r.y+11,5,r.height-22),tone,3);
            float w=Math.Min(59,(r.height-16)/1.47f);
            PackWrapper(r.x+24,r.center.y-w*.735f,w,offer,tone);
            Text(R(r.x+102,r.y+10,r.width-122,r.height-51),BookPackTitle(offer.pack.key),21,on?Ivory:Pale,
                Face.Bold,TextAnchor.MiddleLeft,true,14,true);
            Text(R(r.x+102,r.yMax-45,r.width-119,32),BookCopy(offer.pack.featured.Length>0?"book.featured":"book.shared"),16,
                on?Ivory:tone,Face.Bold,TextAnchor.MiddleLeft,false,12,true);
            var label="book/pack/"+i;
            G.Place(r,label);
            if(!Hit(r,label))return false;
            SelectPack(i);return true;
        }
        void PackPoster(PackOffer offer,Color tone)
        {
            var bg=Color.Lerp(Ink,tone,.07f);
            Border(R(390,206,636,640),bg,Alpha(tone,.64f),6);
            float cx=708,cy=490;
            if(Event.current.type==EventType.Repaint){
                for(int i=4;i>=0;i--){
                    float d=296+i*35;
                    Box(R(cx-d*.5f,cy-d*.5f,d,d),Alpha(tone,.042f),d*.5f);
                }
                for(int a=-1;a<=1;a+=2){
                    int id=offer.sample[a<0?1:2];
                    var origin=new Vector2(cx+a*143,cy+5);
                    var m=GUI.matrix;
                    try{
                        G.Rotate(a*14,origin);
                        var card=R(origin.x-92,origin.y-130,184,260);
                        Box(Inset(card,-4),Ink,8);
                        Picture(card,prints.Reference(id),null,6);
                    }finally{GUI.matrix=m;}
                    Diamond(cx+a*254,cy-140,13,tone);
                    Diamond(cx+a*231,cy+166,8,tone);
                }
                PackWrapper(cx-107,cy-157,214,offer,tone);
            }
            Text(R(420,226,576,64),BookPackTitle(offer.pack.key),34,Ivory,Face.Bold,TextAnchor.MiddleCenter,false,19,true);
            bool featured=offer.pack.featured.Length>0;
            int total=offer.all.Length;
            Mid(R(410,675,596,48),BookCopy(featured?"book.inPool":"book.allPool")+"  ·  "+total,19,tone,Face.Bold,14);
            if(Button(R(422,756,280,62),BookCopy("book.contents"),tone,true,18))SetPackSheet(PackSheet.Contents);
            if(Button(R(714,756,280,62),BookCopy("book.rates"),null,true,18))SetPackSheet(PackSheet.Rates);
        }
        bool AmountOption(float x,int amount,bool selected)
        {
            Rect r=R(x,312,216,103);
            Border(r,selected?Band:Hot(r)?Lit:Ink,selected?Mint:Thin,5,selected?2:1);
            string label=amount==1?BookCopy("book.one"):string.Format(BookCopy("book.box"),amount);
            Mid(R(x+9,r.y+9,198,35),label,18,selected?Ivory:Pale,Face.Bold,13);
            CostTag(R(x+34,359,148,46),amount*PackRules.price);
            if(selected)Diamond(r.x+12,r.y+13,8,Mint);
            string mark=amount==1?"book/single":"book/box";
            G.Place(r,mark);
            if(!Hit(r,mark))return false;
            chooseBox=amount>1;return true;
        }
        void PackCounter()
        {
            var policy=PackRules;
            var pack=PackNow.pack;
            var quote=new PackQuote(bookView,policy,pack.key,chooseBox);
            bool promised=bookView.promises.Contains(pack.key);
            Box(R(1046,206,506,640),Panel,4);
            Text(R(1074,224,450,60),BookCopy("book.quantity"),26,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,16,true);
            if(AmountOption(1074,1,!chooseBox)||AmountOption(1308,policy.box,chooseBox))return;
            string slots=pack.common==policy.size?string.Format(BookCopy("book.any"),policy.size):
                string.Format(BookCopy("book.split"),pack.common,policy.size-pack.common);
            Text(R(1074,430,450,71),slots,18,Ivory,Face.Plain,TextAnchor.MiddleLeft,true,14,true);
            string detail=promised?(chooseBox?"book.owed":"book.keep"):chooseBox?"book.boxInfo":"book.singleInfo";
            Text(R(1074,500,450,79),BookCopy(detail),17,promised?Sun:Pale,Face.Bold,TextAnchor.MiddleLeft,true,13,true);
            Box(R(1074,591,450,1),Thin);
            bool afford=quote.Left>=0;
            Text(R(1074,605,264,46),BookCopy(afford?"book.remains":"book.short"),18,Pale,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
            CostTag(R(1354,605,170,46),Math.Abs(quote.Left),afford);
            if(!BookWritable){
                if(Journal.ViewOnly)return;
                if(Button(R(1074,738,450,76),BookCopy("book.retry"),Mint,true,19))OpenBook();
                return;
            }
            if(!afford){
                Text(R(1074,655,450,75),string.Format(BookCopy("book.earn"),policy.win),17,Ivory,Face.Plain,TextAnchor.MiddleLeft,true,13,true);
                if(Button(R(1074,738,450,76),BookCopy("book.play"),Mint,true,20,true))OpenRoute(Route.Free);
            }else{
                Text(R(1074,655,450,75),BookCopy("book.noGate"),17,Pale,Face.Plain,TextAnchor.MiddleLeft,true,13,true);
                if(Button(R(1074,738,450,76),BookCopy("book.open"),Sun,true,21,true))RequestPack();
            }
        }
        void PackDeskRoom()
        {
            bool blocked=Block;
            try{
                bool modal=PackOverlay;
                Block=blocked||modal;
                for(int i=0;i<packShelf.Length;i++)if(PickPackRow(i))return;
                PackPoster(PackNow,WrapperTone(packPick));
                PackCounter();
                if(!modal||page!=Place.Book)return;
                Block=blocked;
                Box(R(0,0,1600,900),C(0x03081b,.88f));
                if(packSheet==PackSheet.Rates)PackRates();
                else if(packSheet==PackSheet.Contents)PackContents();
                else if(packSheet==PackSheet.Confirm&&packOrder.HasValue)ReviewPack(packOrder.Value);
            }finally{Block=blocked;}
        }
    }
}
