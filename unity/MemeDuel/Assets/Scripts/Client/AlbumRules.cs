using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;

namespace MemeDuel
{
    // Power is album data, not PrintInfo.rarity (the older decorative foil). DuelClient.GradeOf shows it.
    // Codes are used only to author the catalogue. The journal stores stable card IDs.
#pragma warning disable CS0649
    [Serializable] internal sealed class AlbumPolicy
    {
        public int schema,price,win,craft,size,box;
        public string table,note,currency,dust;
        public string[] finish;
        public int[] salvage,ordinary,last,final,guarantee;
        public AlbumGroup[] groups;
        public AlbumPack[] packs;
        public AlbumPrize[] prizes;
    }
    [Serializable] internal sealed class AlbumPrize
    {
        public int episode;
        public string deck;
    }
    [Serializable] internal sealed class AlbumGroup
    {
        public string power;
        public int[] coat;
        public string[] codes;
    }
    [Serializable] internal sealed class AlbumPack
    {
        public string key,label;
        public int common;
        public string[] featured;
    }
#pragma warning restore CS0649

    internal sealed class AlbumRules
    {
        internal const int Unit=10000;
        public readonly AlbumPolicy Policy;
        readonly Dictionary<string,int> grades=new Dictionary<string,int>(StringComparer.Ordinal);
        readonly Dictionary<string,string[]> members=new Dictionary<string,string[]>(StringComparer.Ordinal);
        readonly Dictionary<string,string[][]> choices=new Dictionary<string,string[][]>(StringComparer.Ordinal);
        readonly string[][] common;
        internal static readonly string[] Powers={"N","R","SR","UR"};
        internal static bool Key(string s)=>!string.IsNullOrWhiteSpace(s)&&s.Length<=128&&s.Trim()==s&&!s.Any(char.IsControl);
        internal static void Require(bool valid,string detail)
        {
            if(!valid)throw new InvalidDataException("Sổ sưu tầm · "+detail);
        }
        static void Odds(int[] values,int count)
        {
            Require(values!=null&&values.Length==count&&values.All(n=>n>=0&&n<=Unit)&&values.Sum()==Unit,
                "Tỷ lệ thiếu hoặc tổng khác 100%.");
        }
        public AlbumRules(AlbumPolicy data,Func<string,string> eligible)
        {
            Require(data!=null&&data.schema==1&&Key(data.table)&&Key(data.currency)&&Key(data.dust),"Thiếu phiên bản bảng gói.");
            Require(data.price>0&&data.win>0&&data.craft>0&&data.size>=2&&data.size<=32&&data.box>=2&&data.box<=20&&
                data.price<=int.MaxValue/data.box,"Giá hoặc kích thước gói không hợp lệ.");
            Require(data.finish!=null&&data.finish.Length==3&&data.finish.All(Key)&&data.finish.Distinct().Count()==3&&
                data.salvage!=null&&data.salvage.Length==3&&data.salvage.All(x=>x>=0&&x<=data.craft),
                "Cần ba kiểu in và số mực hợp lệ.");
            Require(data.groups?.Length==Powers.Length&&data.packs!=null&&data.packs.Length>0,"Chưa đủ bậc hoặc chưa có gói.");
            foreach(var row in new[]{data.ordinary,data.last,data.final,data.guarantee})Odds(row,Powers.Length);
            Require(data.guarantee[3]==Unit,"Hàng bảo đảm phải cho UR.");
            Require(data.prizes!=null&&data.prizes.All(p=>p!=null&&p.episode>=0&&Key(p.deck))&&
                data.prizes.Select(p=>p.episode).Distinct().Count()==data.prizes.Length,"Phần thưởng chương không hợp lệ.");
            Policy=data;
            common=new string[Powers.Length][];
            var byCode=new Dictionary<string,string>(StringComparer.Ordinal);
            for(int g=0;g<Powers.Length;g++){
                var group=data.groups[g];
                Require(group!=null&&group.power==Powers[g]&&group.codes!=null&&group.codes.Length>0,"Bậc trống hoặc sai thứ tự.");
                Odds(group.coat,data.finish.Length);
                common[g]=new string[group.codes.Length];
                for(int i=0;i<group.codes.Length;i++){
                    string code=group.codes[i];
                    string id=Key(code)?eligible(code):null;
                    Require(Key(id)&&!grades.ContainsKey(id)&&!byCode.ContainsKey(code),"Lá trùng, chưa có ảnh hoặc đã cất. Mã "+code);
                    grades.Add(id,g);byCode.Add(code,id);common[g][i]=id;
                }
            }
            foreach(var pack in data.packs){
                Require(pack!=null&&Key(pack.key)&&Key(pack.label)&&!members.ContainsKey(pack.key)&&
                    pack.common>=0&&pack.common<=data.size&&pack.featured!=null,"Kiểm tra mã gói và số ô chung.");
                var codes=pack.featured;
                Require((pack.common==data.size)==(codes.Length==0)&&codes.All(c=>Key(c)&&byCode.ContainsKey(c))&&
                    codes.Distinct().Count()==codes.Length,"Danh sách riêng bị trùng, thiếu hoặc chứa mã chưa hỗ trợ.");
                var ids=Array.ConvertAll(codes,c=>byCode[c]);
                members.Add(pack.key,ids);
                if(ids.Length==0)continue;
                var local=new string[Powers.Length][];
                for(int g=0;g<local.Length;g++){
                    local[g]=ids.Where(id=>grades[id]==g).ToArray();
                    Require(local[g].Length>0,"Gói "+pack.label+" thiếu bậc "+Powers[g]+".");
                }
                choices.Add(pack.key,local);
            }
        }

        public int Count=>grades.Count;
        public int Grade(string id)=>id!=null&&grades.TryGetValue(id,out int g)?g:-1;
        public bool Featured(string pack,string id)=>members.TryGetValue(pack,out var set)&&Array.IndexOf(set,id)>=0;
        public AlbumPack Find(string key)
        {
            var item=Array.Find(Policy.packs,p=>p.key==key);
            if(item==null)throw new ArgumentException("Gói bài không có trong danh mục.");
            return item;
        }
        static int Roll(int[] weight,Random rng)
        {
            int r=rng.Next(Unit);
            for(int i=0;i<weight.Length;i++){
                if(r<weight[i])return i;
                r-=weight[i];
            }
            throw new InvalidDataException("Không tìm thấy bậc trong bảng tỷ lệ.");
        }

        // The top-tier promise belongs to this pack's next complete box. A single
        // purchase neither consumes nor earns a promise, even on an UR pull.
        public AlbumCard Draw(AlbumPack pack,int slot,bool endOfBox,bool promised,Random rng)
        {
            if(slot<0||slot>=Policy.size)throw new ArgumentOutOfRangeException(nameof(slot));
            var rates=slot!=Policy.size-1?Policy.ordinary:!endOfBox?Policy.last:promised?Policy.guarantee:Policy.final;
            int g=Roll(rates,rng);
            var pool=slot<pack.common?common[g]:choices[pack.key][g];
            return new AlbumCard{id=pool[rng.Next(pool.Length)],power=Powers[g],coat=Roll(Policy.groups[g].coat,rng)};
        }
        public AlbumCard Craft(string id,Random rng)
        {
            int g=Grade(id);
            if(g<0)throw new ArgumentException("Lá này chưa mở để chế.");
            return new AlbumCard{id=id,power=Powers[g],coat=Roll(Policy.groups[g].coat,rng)};
        }
    }
}
