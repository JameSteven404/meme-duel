using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        // Freeze the exact edition, balance and ledger version the player saw.
        // Refreshing the wallet under a confirmation must never reprice that order.
        sealed class BookTrade
        {
            public BookLeaf leaf;
            public (int revision,string stamp) version;
            public int grade,coat,available,price,ink,quantity=1;
            public bool Salvage=>coat>=0;
            public string Power=>AlbumRules.Powers[grade];
            public long Change=>(Salvage?1L:-1L)*price*quantity;
            public long Copies=>leaf.count+(Salvage?-quantity:1);
        }
        BookTrade bookTrade;
        bool BookCardsModal=>bookTrade!=null;
        string BookFinishName(int coat)=>BookCopy(coat==0?"album.paper":coat==1?"album.thread":"album.star");

        bool OfferBookTrade(bool salvage)
        {
            if(!BookWritable||bookTrade!=null||bookLeaves.Count==0)return false;
            var leaf=bookLeaves[bookCursor];
            var stack=BookLayer;
            var policy=CardAlbum.Rules.Policy;
            if(salvage&&(stack==null||stack.Free==0))return false;
            int grade=salvage?Array.IndexOf(AlbumRules.Powers,stack.power):leaf.grade;
            if(!salvage&&bookView.ink[grade]<policy.craft)return false;
            if(localNotice)toastEnd=0;
            bookTrade=new BookTrade{
                leaf=leaf,version=bookView.Version,grade=grade,coat=salvage?stack.coat:-1,
                available=salvage?stack.Free:1,price=salvage?policy.salvage[stack.coat]:policy.craft,
                ink=bookView.ink[grade]
            };
            return true;
        }
        bool StepBookQuantity(int change)
        {
            var sale=bookTrade;
            if(sale==null||!sale.Salvage)return false;
            int next=(int)Math.Max(1L,Math.Min(sale.available,(long)sale.quantity+change));
            if(next==sale.quantity)return false;
            sale.quantity=next;
            return true;
        }
        float nextTradeCue;
        void CommitBookTrade()
        {
            var order=bookTrade;
            if(order==null)return;
            bookTrade=null;
            if(!BookWritable){FeedbackTap();Tell(BookLocked("book.cards.readOnly"),5,local:true);return;}
            AlbumCard made=null;
            if(!CommitBook(()=>{
                if(order.Salvage)CardAlbum.Salvage(order.leaf.id,order.Power,order.coat,order.quantity,order.version);
                else made=CardAlbum.Craft(order.leaf.id,order.version);
            })){FeedbackTap();return;}
            // Sound only the saved result. Neither a second click nor a
            // stale confirmation can play the crafting chime.
            listen=false;quietUntil=uiTime+FocusGap;
            if(uiTime>=nextTradeCue){
                audioBus.Cue(order.Salvage?"linkup":"succeed");
                nextTradeCue=uiTime+.52f;
            }else FeedbackTap();
            string receipt=order.Salvage?BookCopy("book.cards.salvaged")+" ×"+order.quantity:
                BookCopy("book.cards.crafted")+"   ·   "+BookFinishName(made.coat);
            Tell(receipt+"   /   "+db.cards[order.leaf.index].original.code+"   /   "+BookCopy("album.ink")+" "+order.Power+"  "+(order.Change>=0?"+":"")+order.Change,local:true);
        }
        void BookTradeOptions(BookLeaf leaf)
        {
            var policy=CardAlbum.Rules.Policy;
            if(bookLayers.Count>1){
                if(Arrow(R(1016,586,48,48),-1))bookLayer=(bookLayer+bookLayers.Count-1)%bookLayers.Count;
                if(Arrow(R(1480,586,48,48),1))bookLayer=(bookLayer+1)%bookLayers.Count;
            }
            var stack=BookLayer;
            if(stack==null){
                string pack="";
                foreach(var source in policy.packs)
                    if(CardAlbum.Rules.Featured(source.key,leaf.id))
                        pack+=(pack.Length==0?"":"   ·   ")+DuelLanguage.Exact(source.label);
                Mid(R(1016,579,512,32),BookCopy("book.cards.obtain"),17,Ivory,Face.Bold,12);
                Mid(R(1016,610,512,32),pack,17,Mint,Face.Bold,12);
            }else{
                string where=bookLayers.Count>1?"    ["+(bookLayer+1)+"/"+bookLayers.Count+"]":"";
                Mid(R(1072,575,400,34),BookFinishName(stack.coat)+"   ·   "+stack.power+where,18,Ivory,Face.Bold,13);
                Mid(R(1072,609,400,32),BookCopy("book.cards.earned")+" ×"+stack.Free+"     "+BookCopy("book.cards.gifts")+" ×"+stack.bound,16,Pale,Face.Plain,12);
            }
            string power=AlbumRules.Powers[leaf.grade];
            bool make=bookView.ink[leaf.grade]>=policy.craft;
            bool take=stack!=null&&stack.Free>0;
            string ink=BookCopy("album.ink");
            Mid(R(1016,656,248,42),"-"+policy.craft+"   "+ink+" "+power,19,AlbumTone(leaf.grade),Face.Bold,14);
            if(take)
                Mid(R(1280,656,248,42),"+"+policy.salvage[stack.coat]+"   "+ink+" "+stack.power,19,Mint,Face.Bold,14);
            if(Button(R(1016,702,248,56),BookCopy("book.cards.craft")+"    [C]",Sun,BookWritable&&make,19))OfferBookTrade(false);
            if(Button(R(1280,702,248,56),BookCopy("book.cards.salvage")+"    [D]",Mint,BookWritable&&take,19))OfferBookTrade(true);
            if(!BookWritable){
                Text(R(1016,768,512,64),BookLocked("book.cards.readOnly"),17,Sun,Face.Plain,TextAnchor.MiddleCenter,true,13,true);
                return;
            }
            string cost=make?BookCopy("book.cards.random"):
                BookCopy("book.cards.short")+"   "+(policy.craft-bookView.ink[leaf.grade])+" "+ink+" "+power;
            string reason=stack==null?BookCopy("book.cards.none"):
                !take?BookCopy("book.cards.protected"):leaf.count==1?BookCopy("book.cards.last"):BookCopy("book.cards.exchange");
            Text(R(1016,768,248,64),cost,16,Pale,Face.Plain,TextAnchor.MiddleCenter,true,13,true);
            Text(R(1280,768,248,64),reason,16,take&&leaf.count==1?Sun:Pale,Face.Plain,TextAnchor.MiddleCenter,true,13,true);
        }
        void BookTradeBalance(float y,string label,long before,long after,Color tone)
        {
            Text(R(624,y,236,44),label,18,Pale,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
            Right(R(866,y,146,44),before.ToString(),23,Ivory,Face.Bold,14);
            Chevron(new Vector2(1038,y+22),1,Mute);
            Right(R(1064,y,160,44),after.ToString(),24,tone,Face.Bold,14);
        }
        void BookTradePanel()
        {
            var order=bookTrade;
            bool take=order.Salvage;
            var tone=take?C(0xff98a8):Mint;
            string title=BookCopy(take?"book.cards.breakAsk":"book.cards.makeAsk");
            Box(R(0,0,1600,900),C(0x030718,.84f));
            Border(R(336,208,928,640),Panel,Thin,8,2);
            Text(R(376,232,644,56),title,29,tone,Face.Smash,TextAnchor.MiddleLeft,false,19,true);
            Right(R(1024,232,200,56),db.cards[order.leaf.index].original.code+"    /    "+order.Power,19,AlbumTone(order.grade));
            Box(R(376,298,848,1),Thin);
            var face=R(376,324,212,212f*Prints.FaceH/Prints.FaceW);
            Border(Inset(face,-4),Ink,AlbumTone(order.grade),8,2);
            prints.DrawFace(face,order.leaf.index,6);
            SummaryText(R(624,316,600,78),BookName(order.leaf.id),26,Ivory,Face.Bold,16,TextAnchor.MiddleLeft,true);
            string finish=take?BookFinishName(order.coat)+"   ·   "+BookCopy("book.cards.earned")+" ×"+order.available:
                BookCopy("book.cards.random");
            Text(R(624,397,600,40),finish,18,Pale,Face.Plain,TextAnchor.MiddleLeft,false,14,true);
            if(take){
                Text(R(624,448,296,48),BookCopy("book.cards.quantity"),18,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
                if(Button(R(928,448,56,48),"-",null,order.quantity>1,24))StepBookQuantity(-1);
                Mid(R(992,448,168,48),order.quantity.ToString(),24,Ivory,Face.Bold,14);
                if(Button(R(1168,448,56,48),"+",null,order.quantity<order.available,24))StepBookQuantity(1);
            }else{
                var odds=CardAlbum.Rules.Policy.groups[order.grade].coat;
                string rates="";
                for(int i=0;i<odds.Length;i++)if(odds[i]>0)
                    rates+=(rates.Length==0?"":"   ·   ")+BookFinishName(i)+" "+BookPercent(odds[i]);
                Text(R(624,448,600,48),rates,18,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,13,true);
            }
            Box(R(624,511,600,1),Thin);
            BookTradeBalance(523,BookCopy("book.cards.copies"),order.leaf.count,order.Copies,order.Copies==0?Sun:Mint);
            string change=BookCopy("album.ink")+"  "+order.Power+"  ("+(take?"+":"")+order.Change+")";
            BookTradeBalance(576,change,order.ink,order.ink+order.Change,AlbumTone(order.grade));
            bool last=order.Copies==0;
            string note=last?BookCopy("book.cards.lastConfirm"):take?BookCopy("book.cards.keepGifts"):BookCopy("book.cards.craftRule");
            Text(R(376,651,848,78),note,19,last?Sun:Ivory,Face.Plain,TextAnchor.MiddleCenter,true,15,true);
            // Deliberately below both opening buttons: a double-click on an
            // action must not confirm it on the next frame.
            if(Button(R(376,768,332,56),BookCopy("book.cards.cancel")+"    [Esc]")){BackBookCards();return;}
            if(Button(R(724,768,500,56),BookCopy(take?"book.cards.breakOk":"book.cards.makeOk")+"    [Enter]",take?tone:Sun,true,19,quiet:true))CommitBookTrade();
        }
    }
}
