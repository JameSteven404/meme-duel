using System;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class DuelClient
    {
        void ReviewPack(PackQuote order)
        {
            Border(R(416,202,768,496),Panel,Sun,7,2);
            Text(R(460,226,680,58),BookCopy("book.confirm"),28,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,17,true);
            var tone=WrapperTone(packPick);
            PackWrapper(462,318,146,PackNow,tone);
            Text(R(650,305,488,44),BookPackTitle(order.Key),24,tone,Face.Bold,TextAnchor.MiddleLeft,false,16,true);
            Text(R(650,357,488,40),string.Format(BookCopy("book.order"),order.Quantity,order.Quantity*PackRules.size),
                18,Pale,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
            Box(R(650,409,488,1),Thin);
            Text(R(650,422,280,48),BookCopy("book.cost"),19,Pale,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
            CostTag(R(966,422,172,48),order.Total);
            Text(R(650,477,280,48),BookCopy("book.remains"),19,Pale,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
            CostTag(R(966,477,172,48),order.Left);
            Text(R(460,544,678,48),BookCopy("book.final"),16,Pale,Face.Plain,TextAnchor.MiddleLeft,true,13,true);
            if(Button(R(460,608,246,60),BookCopy("book.cancel"),null,true,19)){BackPackDesk();return;}
            if(Button(R(724,608,414,60),BookCopy("book.pay"),Sun,BookWritable,19,true))ConfirmPack();
        }
        void ChoosePoolCard(int index)
        {
            string id=db.cards[PackList[index]].original.id;
            BackPackDesk();GoBookCard(id);
        }
        void PackContents()
        {
            Border(R(132,52,1336,796),Panel,Thin,6,2);
            Text(R(170,74,970,56),BookPackTitle(PackNow.pack.key),32,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,19,true);
            if(Button(R(1234,76,198,52),BookCopy("book.close"),null,true,18)){BackPackDesk();return;}
            var cards=PackList;
            int first=poolPick/PoolPage*PoolPage,pages=(cards.Length+PoolPage-1)/PoolPage;
            int turn=Scroll(R(132,52,1336,796),first/PoolPage,pages)*PoolPage;
            if(turn!=first){poolPick=turn;return;}
            for(int g=-1;g<4;g++){
                int n=g<0?PackNow.all.Length:PackNow.byGrade[g].Length;
                string title=(g<0?BookCopy("book.all"):AlbumRules.Powers[g])+"  ·  "+n;
                if(Tab(R(168+(g+1)*155,144,144,50),title,poolGrade==g,17)){
                    poolGrade=g;poolPick=0;return;
                }
            }
            Text(R(950,137,480,62),BookCopy(PackNow.pack.featured.Length==0?"book.allPool":"book.inPool"),
                17,Pale,Face.Bold,TextAnchor.MiddleRight,true,13,true);
            for(int i=first;i<Math.Min(cards.Length,first+PoolPage);i++){
                float x=168+(i-first)%6*213,y=212+(i-first)/6*268;
                int id=cards[i];
                var entry=db.cards[id].original;
                int grade=CardAlbum.Rules.Grade(entry.id);
                var r=R(x,y,198,254);
                var tone=AlbumTone(grade);
                bool on=i==poolPick||Hot(r);
                Border(r,on?Lit:Card,on?Ivory:Alpha(tone,.62f),5,on?2:1);
                prints.ReferenceArt(R(x+16,y+11,166,166),id);
                Box(R(x+16,y+11,48,32),Ink,3);
                Mid(R(x+16,y+11,48,32),AlbumRules.Powers[grade],16,tone);
                if(bookView.Owned(entry.id)>0){
                    Box(R(x+146,y+11,36,32),Ink,3);
                    Line(x+155,y+28,x+162,y+34,Mint,3);
                    Line(x+161,y+34,x+174,y+20,Mint,3);
                }
                Text(R(x+7,y+182,184,64),db.Shown(id),17,Ivory,Face.Bold,TextAnchor.MiddleCenter,true,12,true);
                string tag="book/pool/"+entry.code;
                G.Place(r,tag);
                if(Hit(r,tag)){ChoosePoolCard(i);return;}
            }
            Text(R(168,764,902,56),BookCopy("book.into"),17,Pale,Face.Plain,TextAnchor.MiddleLeft,true,13,true);
            if(Arrow(R(1160,764,56,56),-1,first>0))poolPick=first-PoolPage;
            Mid(R(1220,764,146,56),(1+first/PoolPage)+" / "+pages,20,Ivory);
            if(Arrow(R(1376,764,56,56),1,first+PoolPage<cards.Length))poolPick=first+PoolPage;
        }
        static string BookPercent(int weight)
        {
            var pct=(100m*weight/AlbumRules.Unit).ToString("0.##",System.Globalization.CultureInfo.InvariantCulture);
            int lang=DuelLanguage.Current;
            if(lang==0||lang>=7)pct=pct.Replace('.',',');
            return pct+"%";
        }
        void PackRates()
        {
            Border(R(184,52,1232,796),Panel,Thin,6,2);
            Text(R(228,73,900,60),BookCopy("book.rates"),29,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,19,true);
            if(Button(R(1176,77,194,54),BookCopy("book.close"),null,true,18)){BackPackDesk();return;}
            var policy=PackRules;
            Text(R(228,142,490,44),BookCopy("book.slot"),17,Pale,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
            for(int g=0;g<4;g++)
                Mid(R(728+g*160,142,154,44),AlbumRules.Powers[g],19,AlbumTone(g),Face.Bold);
            void Row(int index,string label,int[] values)
            {
                float y=190+index*54;
                Box(R(222,y,1152,50),index%2==0?Card:Ink,4);
                Text(R(237,y+2,484,46),label,18,Ivory,Face.Bold,TextAnchor.MiddleLeft,true,13,true);
                for(int g=0;g<4;g++)
                    Mid(R(728+g*160,y,154,50),BookPercent(values[g]),19,values[g]==0?Mute:AlbumTone(g));
            }
            Row(0,string.Format(BookCopy("book.ordinary"),policy.size-1),policy.ordinary);
            Row(1,string.Format(BookCopy("book.last"),policy.size),policy.last);
            Row(2,string.Format(BookCopy("book.lastBox"),policy.box),policy.final);
            Row(3,BookCopy("book.promiseSlot"),policy.guarantee);
            Text(R(228,410,1144,74),string.Format(BookCopy("book.promise"),policy.box),17,Pale,Face.Plain,TextAnchor.MiddleLeft,true,13,true);
            // Finish probabilities are independent of the card's power tier.
            Text(R(228,492,490,46),BookCopy("book.finish"),18,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,14,true);
            for(int g=0;g<4;g++)
                Mid(R(728+g*160,492,154,46),AlbumRules.Powers[g],19,AlbumTone(g));
            for(int i=0;i<3;i++){
                float y=544+i*52;
                Box(R(222,y,1152,48),i%2==0?Card:Ink,4);
                Text(R(237,y,476,48),BookCopy(i==0?"album.paper":i==1?"album.thread":"album.star"),17,Ivory,Face.Bold,TextAnchor.MiddleLeft,false,13,true);
                for(int g=0;g<4;g++){
                    int weight=policy.groups[g].coat[i];
                    Mid(R(728+g*160,y,154,48),BookPercent(weight),18,weight==0?Mute:AlbumTone(g));
                }
            }
            Text(R(228,715,1144,86),BookCopy("book.how"),17,Pale,Face.Plain,TextAnchor.MiddleLeft,true,13,true);
        }
    }
}
