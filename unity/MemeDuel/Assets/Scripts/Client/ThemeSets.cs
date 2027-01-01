using System;
using System.Collections.Generic;
using System.IO;

namespace MemeDuel
{
    internal enum ThemePart { Field, Sleeve, Pet, Stand, Grave, Banish, Home }
#pragma warning disable CS0649
    [Serializable] internal sealed class ThemeSet
    {
        public string code,title,deck;
        public int style;
        public int[] price,chapter;
        [NonSerialized] string[] goods;
        internal void IndexGoods()
        {
            goods=Array.ConvertAll(ThemeSets.Keys,key=>"set/"+code+"/"+key);
        }
        public string Good(int part)=>goods[part];
    }
    [Serializable] internal sealed class ThemeSets
    {
        public int version;
        public string note;
        public ThemeSet[] sets;
        public static readonly string[] Keys={"field","sleeve","pet","stand","grave","banish","home"};
        public const int All=-1;
        internal void Validate(Func<string,bool> knownDeck,int styles,int chapters)
        {
            if(version!=1||sets==null||sets.Length<1||sets.Length>styles)throw new InvalidDataException("Thiếu bộ chủ đề.");
            var codes=new HashSet<string>(StringComparer.Ordinal);
            for(int i=0;i<sets.Length;i++){
                var s=sets[i];
                if(s==null||!AlbumRules.Key(s.code)||s.code.Length>96||s.code.Contains("/")||!codes.Add(s.code)||!AlbumRules.Key(s.title)||
                    !AlbumRules.Key(s.deck)||!knownDeck(s.deck)||s.style!=i||
                    s.price?.Length!=Keys.Length||s.chapter?.Length!=Keys.Length)
                    throw new InvalidDataException("Kiểm tra bộ chủ đề số "+(i+1)+".");
                long total=0;
                for(int j=0;j<Keys.Length;j++){
                    int p=s.price[j],c=s.chapter[j];
                    if(p<0||c<0||c>chapters||c>32||(i==0?p!=0||c!=0:(p>0)==(c>0)))
                        throw new InvalidDataException("Mỗi món cần đúng một cách mở.");
                    total+=p;
                }
                if(total>int.MaxValue)throw new InvalidDataException("Giá bộ quá lớn.");
                s.IndexGoods();
            }
        }
        public bool Has(int style,int part,AlbumLedger book,int chapters)
        {
            if((uint)part>=Keys.Length)return false;
            if(style==0)return true;
            if(style<0||style>=sets.Length)return false;
            var item=sets[style];
            int level=item.chapter[part];
            return level>0?(chapters&(1<<(level-1)))!=0:book!=null&&book.goods.Contains(item.Good(part));
        }
        // A style outside the shop can be an old companion, never a paid
        // table, sleeve or rim. Keep that identity when changing another slot.
        public int[] Wearable(int[] look,AlbumLedger book,int chapters,int petCount)
        {
            if(look?.Length!=Keys.Length)throw new InvalidDataException("Cách phối phải có đủ bảy món.");
            var result=(int[])look.Clone();
            for(int i=0;i<result.Length;i++){
                int style=result[i];
                if(i==(int)ThemePart.Pet&&style>=sets.Length&&style<petCount)continue;
                if(!Has(style,i,book,chapters))result[i]=0;
            }
            return result;
        }
        public ThemeOrder Quote(int style,int part,AlbumLedger book,int chapters,int[] wearing)
        {
            if(style<0||style>=sets.Length||part<All||part>=Keys.Length||wearing.Length!=Keys.Length)
                throw new ArgumentOutOfRangeException(nameof(style));
            var order=new ThemeOrder{version=book.Version,after=(int[])wearing.Clone(),style=style,part=part};
            var item=sets[style];
            for(int j=0;j<Keys.Length;j++){
                if(part!=All&&part!=j)continue;
                if(!Has(style,j,book,chapters)){
                    int level=item.chapter[j];
                    if(level!=0)order.episodes.Add(level);
                    else{order.prices.Add(item.Good(j),item.price[j]);order.Cost+=item.price[j];}
                }
                if(wearing[j]!=style)order.changes++;
                order.after[j]=style;
            }
            return order;
        }
    }
#pragma warning restore CS0649
    internal sealed class ThemeOrder
    {
        public (int revision,string stamp) version;
        public int style,part,changes;
        public readonly SortedSet<int> episodes=new SortedSet<int>();
        public int requires=>episodes.Count==0?0:episodes.Min;
        public bool ApplyOnly {get;internal set;}
        public int[] after;
        public readonly Dictionary<string,int> prices=new Dictionary<string,int>();
        public int Cost {get;internal set;}
        public bool CanUse(int balance)=>requires==0&&Cost<=balance&&(changes>0||Cost>0||ApplyOnly);
    }

    // Copy the ordered choices, never the game deck. An unconfigured deck leaves
    // the current outfit alone. A saved deck restores all seven pieces together.
    [Serializable] internal sealed class DeckLooks
    {
        [Serializable] public sealed class Look
        {
            public string deck;
            public int[] parts;
        }
        public List<Look> records=new List<Look>();
        public int[] For(string deck)=>records?.Find(r=>r!=null&&r.deck==deck)?.parts;
        public void Save(string deck,int[] parts)
        {
            if(!AlbumRules.Key(deck)||parts==null||parts.Length!=ThemeSets.Keys.Length)
                throw new InvalidDataException("Chưa xác định bộ bài.");
            records.RemoveAll(r=>r==null||r.deck==deck);
            records.Add(new Look{deck=deck,parts=(int[])parts.Clone()});
        }
        public bool Valid(int count,int petCount=0)
        {
            if(records==null||records.Count>256)return false;
            var used=new HashSet<string>(StringComparer.Ordinal);
            foreach(var r in records){
                if(r==null||!AlbumRules.Key(r.deck)||!used.Add(r.deck)||r.parts?.Length!=ThemeSets.Keys.Length)return false;
                for(int i=0;i<r.parts.Length;i++){
                    int limit=i==(int)ThemePart.Pet?Math.Max(count,petCount):count;
                    if((uint)r.parts[i]>=limit)return false;
                }
            }
            return true;
        }
    }
}
