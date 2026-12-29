using System.Collections.Generic;
using System.Text.RegularExpressions;
using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // The only place that holds the names the game shows and the colours of the summon types.
    // Rule text, commands, saves, replays and card codes keep the original key.
    // Translate shows the new name as its last step.
    internal static class SummonNames
    {
        // Fusion, synchro, xyz, ritual, link, pendulum, tribute. Ink and Pair paint the
        // backdrop, Title paints the captions. The motion reads none of these.
        public static readonly Color[] Ink={C(0x36e08c),C(0xf24fd0),C(0x35cfff),C(0xff4a6a),C(0xa85cff),C(0xff9130),Sun};
        public static readonly Color[] Pair={C(0xfff06a),C(0x5b7dff),C(0x4a6bff),C(0xffdca0),C(0xffc24d),C(0x3fd2ff),Rose};
        public static readonly Color[] Title={C(0x5cf0a6),C(0xff86de),C(0x7fe0ff),C(0xff8296),C(0xc79bff),C(0xffb066),Sun};

        // The first six on the printed frame: light letters and the dark strip under them. arena/print/card.css has them too.
        public static readonly int[] Band={0xa9cf78,0xdba6ee,0x86c2ea,0xee9282,0xb3a7f5,0xf0b877},Strip={0x1a2e0b,0x33173d,0x0a2439,0x3b0e09,0x1c1640,0x0b3a35};

        // Extra words for the album search, in the format of GameArt/search. Longer ones first.
        public const string Search="extra|bộ bài phụ\nmain|bộ bài chính\nlink|liên kết\nritual|nghi thức\ntuner|điều chỉnh\n"+
            "quickplay|phép rep ngay|clapback spell\nfield|phép phông nền|phông nền|backdrop spell\nequip|phép đạo cụ|đạo cụ|prop spell\n"+
            "counter|bẫy chốt hạ|chốt hạ|final say trap\ncontinuous|24/7\nextra|xưởng chế|workshop\nmonster|meme\nspeed|mạng|net speed\n"+
            "level|độ hot|hype\nrank|đỉnh|peak\natk|gắt|diss\ndef|lì|guts\n"+
            "fusion|cắt ghép|montage\nsynchro|remix\nxyz|xếp chồng|pile-up\nritual|kịch bản|script\nlink|lập group|group\ntuner|dj";

        // Lesson lines that only say "summon" in Vietnamese but name the type in the other languages.
        const string lesson="^(?:Kết lượt với hai bẫy|Gọi Boy and Girl Texting|Cộng đủ cấp vẫn|Dùng Tiến Hoá gọi|Đúng\\. Tư thế thủ vẫn|Quái úp không dùng|"+
            "Gọi Nằm Thẳng đầu|Ghép hai quái cấp 3|Trộn quái trên tay|Dùng Frigo Camelo|Dùng Bảy Câu Prompt ghép|trước khi ghép quái|"+
            "Ghép cả hai vào ô chung|Phép Tiến Hoá cần|Bạn đã có bốn quái ngửa|trên sân\\.$)";
        static readonly Regex borrowed=new Regex(@"[Dd]ung [Hh]ợp|DUNG HỢP|Đồng bộ|[Qq]uái đồng bộ|ĐỒNG BỘ|Xyz|XYZ|[Nn]ghi lễ|NGHI LỄ|[Cc]on lắc|CON LẮC|Pendulum|PENDULUM|Tuner|TUNER|\b[Tt]hang\b|\bTHANG\b|\bLink\b|\bLINK\b|"+lesson,RegexOptions.CultureInvariant);

        // Token | source label | Vietnamese | English. names.mjs reads these same
        // rows for the offline prints and the gallery. Keep source labels stable:
        // they are also used by recorded events and language files.
        const string Vocabulary=@"atk|Công|Công|ATK
def|Thủ|Thủ|DEF
life|LP|Điểm sống|LP
level|Cấp|Cấp|Level
rank|Hạng|Hạng|Rank
scale|Thang|Thang|Scale
speed|Tốc độ|Tốc độ|Spell Speed
deck|Bộ bài|Bộ bài|Deck
main|Bộ chính|Bộ bài chính|Main Deck
extra|Bộ phụ|Bộ bài phụ|Extra Deck
grave|Mộ|Mộ|Graveyard
first|Chính 1|Pha Chính 1|Main Phase 1
battle|Giao tranh|Pha Chiến đấu|Battle Phase
second|Chính 2|Pha Chính 2|Main Phase 2
draw|Rút bài|Pha Rút|Draw Phase
standby|Chờ|Pha Chờ|Standby Phase
end|Kết thúc|Pha Kết thúc|End Phase
monster|Quái|Quái|Monster
gif|Meme GIF|Quái GIF|GIF Monster
still|Meme tĩnh|Quái tĩnh|Still Monster
spell|Phép|Phép|Spell
trap|Bẫy|Bẫy|Trap
normal|Thường|Thường|Normal
effect|Hiệu ứng|Hiệu ứng|Effect
counter|Bẫy phản công|Bẫy phản công|Counter Trap
quickplay|Phép nhanh|Phép nhanh|Quick-Play Spell
equip|Phép trang bị|Phép trang bị|Equip Spell
field|Phép sân|Phép sân|Field Spell
continuous|Liên tục|Liên tục|Continuous
fusion|Dung hợp|Dung hợp|Fusion
synchro|Đồng bộ|Đồng bộ|Synchro
xyz|Xyz|Xyz|Xyz
ritual|Nghi lễ|Nghi thức|Ritual
link|Link|Liên kết|Link
pendulum|Con lắc|Con lắc|Pendulum
tuner|Tuner|Điều chỉnh|Tuner
ordinary|Triệu hồi thường|Triệu hồi thường|Normal Summon
special|Triệu hồi đặc biệt|Triệu hồi đặc biệt|Special Summon
flip|Triệu hồi lật|Triệu hồi lật|Flip Summon
advance|Triệu hồi hiến tế|Triệu hồi hiến tế|Tribute Summon
tribute|Hiến tế|Hiến tế|Tribute
chain|Chuỗi|Chuỗi|Chain
step|Mắt xích|Mắt xích|Chain Link";

        // Printed names are independent of terminology. Only these seven titles
        // differ from the originals returned by the core (including shelved X6).
        const string Titles=@"X2|Tay Phải của Vũ Công Người Brazil|Vẫy Tay Phải
X3|Tay Trái của Vũ Công Người Brazil|Vẫy Tay Trái
X4|Chân Phải của Vũ Công Người Brazil|Đá Chân Phải
X5|Chân Trái của Vũ Công Người Brazil|Đá Chân Trái
X6|Phần Giữa của Vũ Công Người Brazil|Lắc Hông
BR-14|Frigo Camelo (Phép Sân)|Frigo Camelo (Phông Nền)
BR-E5|Chimpanzini Bananini (Dung Hợp)|Chimpanzini Bananini (Cắt Ghép)";
        static readonly Dictionary<string,string[]> labels=new Dictionary<string,string[]>();
        static readonly Dictionary<string,string[]> terms=new Dictionary<string,string[]>();
        static readonly Dictionary<string,string[]> titles=new Dictionary<string,string[]>();
        internal static readonly string[] HighRank,HighLink;
        static SummonNames()
        {
            foreach(string row in Vocabulary.Split('\n')){
                var cells=row.TrimEnd('\r').Split('|');
                terms.Add(cells[0],cells);
                labels.Add(cells[1],cells);
            }
            HighRank=new[]{Expand("~rank cao",0),Expand("Highest ~rank",1)};
            HighLink=new[]{Expand("~link cao",0),Expand("Highest ~link Rating",1)};
            foreach(string row in Titles.Split('\n')){
                var cells=row.TrimEnd('\r').Split('|');
                titles.Add(cells[0],cells);
            }
        }
        public static string CardTitle(string code,string original)=>titles.TryGetValue(code,out var row)?row[2]:original;
        // Replace a token only in the replacement half of a rule, once per
        // language. The prose keeps control of spacing and grammatical case.
        static string Expand(string put,int language)=>Regex.Replace(put,@"~([a-zA-Z]+)",m=>{
            string id=m.Groups[1].Value;
            string value=terms[id.ToLowerInvariant()][2+language];
            return id==id.ToUpperInvariant()?value.ToUpperInvariant():value;
        });

        // One rule per line, applied from top to bottom, in the order of DuelLanguage.Codes.
        // "@pattern" limits the rules after it to lines whose Vietnamese key matches, "@" ends that.
        // "|=>|" separates the two sides when the pattern itself needs a bar, "␠" is a space at the end.
        static readonly string[] rules={
            // vi
@"(?<!Vẫy )\bTay (Phải|Trái)\b|=>|Vẫy Tay $1
(?<!Cái )(?<!Đá )\bChân (Phải|Trái)\b|=>|Đá Chân $1
\bMeme GIF\b|~gif
\bMeme tĩnh\b|~still
[Đđ]iểm gốc \(LP\)|~life
[Đđ]iểm gốc|~life
ĐIỂM GỐC|~LIFE
\bLP\b|~life
\bATK\b|~atk
\bDEF\b|~def
\b([Tt])ừ thủ sang công|$1ừ thế thủ sang thế công
[Ss]ức công\b|~atk
(?<=\d )công\b|~atk
(?<=\d )thủ\b(?! công| tục)|=>|~def
\b([Tt]ăng|[Gg]iảm|[Đđ]ổi|[Nn]ửa|[Bb]ằng|[Gg]ấp đôi|[Tt]ổng|[Ss]ố|[Ss]o|[Cc]ó|[Dd]ùng|[Hh]ơn) công\b(?! khai| thức)|=>|$1 ~atk
\b([Tt]ăng|[Gg]iảm|[Đđ]ổi|[Nn]ửa|[Bb]ằng|[Gg]ấp đôi|[Tt]ổng|[Ss]ố|[Ss]o|[Cc]ó|[Dd]ùng) thủ\b(?! công| tục)|=>|$1 ~def
\b(Công|Thủ) (và|với) công\b(?! khai| thức)|=>|$1 $2 ~atk
\b(Công|Thủ) (và|với) thủ\b(?! công| tục)|=>|$1 $2 ~def
^công$|~atk
^thủ$|~def
Gọi thường|~ordinary
Gọi đặc biệt|~special
Gọi lật|~flip
Gọi (Dung hợp|Đồng bộ|Nghi lễ|Link|Xyz|Con lắc)|=>|Triệu hồi $1
gọi (thường|đặc biệt|lật|Dung hợp|Đồng bộ|Nghi lễ|Link|Xyz|Con lắc)|=>|triệu hồi $1
\b([Đđ]ược|[Đđ]ang|[Ss]ắp|[Vv]ừa) gọi\b(?! là)|=>|$1 triệu hồi
\b([Vv]ô hiệu) lượt gọi đó\b|$1 lần triệu hồi đó
Triệu hồi (Cao cấp|tế)\b|=>|~advance
TRIỆU HỒI CAO CẤP|~ADVANCE
^CAO CẤP(?= +/|$)|=>|~TRIBUTE
^Cao cấp$|~tribute
Quái cấp 5 và 6 cần một quái trên sân nhường chỗ\. Cấp 7 trở lên cần hai\. Gọi kiểu này vẫn tính là lần triệu hồi thường của lượt\.|Để triệu hồi quái cấp 5 hoặc 6, hãy hiến tế 1 quái trên sân. Từ cấp 7 trở lên cần 2 quái. Triệu hồi hiến tế dùng lượt triệu hồi thường của bạn.
cần một quái nhường chỗ|cần hiến tế một quái
quái nhường chỗ đủ tổng cấp|quái để hiến tế có đủ tổng cấp
Quái nhường chỗ lấy từ tay hoặc từ sân|Hiến tế quái từ tay hoặc sân
Quái đã chọn sẽ rời sân để nhường chỗ cho quái mới\.|Quái bạn chọn sẽ rời sân để hiến tế.
, còn gọi là Pendulum|
\b[Dd]ung [Hh]ợp\b|~fusion
\bDUNG HỢP\b|~FUSION
\bĐồng bộ\b(?! lại| phòng| khung| hoá| hóa)|=>|~synchro
(?<=[Qq]uái )đồng bộ\b|~synchro
(?<=triệu hồi )đồng bộ\b|~synchro
ĐỒNG BỘ(?! LẠI| PHÒNG| KHUNG)|=>|~SYNCHRO
\b[Nn]ghi lễ\b|~ritual
NGHI LỄ|~RITUAL
\b(?:[Cc]on lắc|Pendulum)\b|=>|~pendulum
CON LẮC|~PENDULUM
\bTuner\b|~tuner
\bTUNER\b|~TUNER
\bLink\b|~link
\bLINK\b|~LINK
(?:[Pp]ha )?[Cc]hính 1\b|~first
(?:[Pp]ha )?[Cc]hính 2\b|~second
(?:PHA )?CHÍNH 1\b|~FIRST
(?:PHA )?CHÍNH 2\b|~SECOND
[Pp]ha [Cc]hính\b|Pha Chính
\b(phá (?:một )?quái) trong giao tranh(?=[,:]|$)|=>|$1 bằng chiến đấu
\bsát thương trong giao tranh(?= do lá này\b)|sát thương chiến đấu
\bthắng giao tranh$|hạ quái đối thủ
^Giao tranh và đáp trả$|Chiến đấu và đáp trả
(?:[Pp]ha )?[Gg]iao tranh\b|~battle
(?:PHA )?GIAO TRANH\b|~BATTLE
[Pp]ha [Cc]hiến đấu\b|~battle
[Pp]ha [Rr]út(?: bài)?\b|~draw
[Pp]ha [Cc]hờ\b|~standby
[Pp]ha [Kk]ết thúc\b|~end
^CHỜ$|~STANDBY
^RÚT BÀI$|~DRAW
^KẾT THÚC$|~END
(?<=• )Rút bài$|~draw
(?<=• )Chờ$|~standby
(?<=• )Kết thúc$|~end
^Main Deck(?= có \d+ lá, phải từ 40 tới 60\.$)|~main
^Extra Deck(?= có \d+ lá, tối đa 15\.$)|~extra
^(\x22.+\x22) không nằm trong Main Deck được\.$|Không thể xếp $1 vào ~main.
^(\x22.+\x22) không nằm trong Extra Deck được\.$|Không thể xếp $1 vào ~extra.
\b[Bb]ộ chính\b|~main
BỘ CHÍNH|~MAIN
\b[Bb]ộ phụ\b|~extra
BỘ PHỤ|~EXTRA
(^|/ +)(\d+|\{\d+\}) (?:lá )?chính +/ +(\d+|\{\d+\}) (?:lá )?phụ$|=>|$1~main: $2 / ~extra: $3
\blá phụ\b|lá trong ~extra
(?<=[\d}]) phụ$| ~extra
^BỘ(?= +\d|$)|=>|~DECK
^PHỤ(?= |$)|=>|~EXTRA",
            // en
@"Main 1\b|~first
Main 2\b|~second
MAIN 1\b|~FIRST
MAIN 2\b|~SECOND
^EXTRA$|~EXTRA
^DECK$|~DECK
^Main \{0\} +/ +Extra \{1\}$|~main {0} / ~extra {1}
^Extra(?= \{|$)|=>|~extra
([Ee])nter [Bb]attle(?! Phase)\b|$1nter ~battle
Count both legs|Count both kicks
the right leg, X4|the Right Leg Kick, X4
the left arm, X3|the Left Hand Wave, X3",
            // ja
@"@summon
^をフィールドで融合|をフィールドで行う
リンク先|矢印の先
リンク数|グループ値
リンク(?=を除|以外)|=>|グループモンスター
儀式(?=を除)|台本モンスター
儀式(?=には|を行|用に)|=>|台本召喚
エクシーズ(?=の[攻守]|で、|を召喚)|=>|スタックモンスター
スケールの数値は範囲の境目|境界の数値は範囲の両端
両スケール|両方の境界
Pスケール|スパムの境界
チューナー([0-9A-Za-zÀ-ỹ])|DJ $1
(\d)チューナー|$1のDJ
融合|モンタージュ
シンクロ|リミックス
エクシーズ|スタック
儀式|台本
リンク(?=\d)|グループx
リンク|グループ
ペンデュラム|スパム
チューナー|DJ
スケール|境界
@
Swole Dogeの攻撃力（ATK）|Swole Dogeのあおり力
共有ゾーンか自分のグループが指すゾーンに出す。このカードの矢印の先の仲間は攻撃力|共有ゾーンか自分のグループ内に出す。グループ内の仲間はあおり力
グループ召喚するゾーンを選ぶ|グループ内のゾーンを選ぶ
メインモンスターゾーン|メインゾーン
(スタック)?素材を取り除く|=>|レイヤーを外す
素材(を1つ|1つを)取り除く|=>|レイヤーを1枚外す
素材(を1つ|1つを)取り除[きい]|=>|レイヤーを1枚外し
素材(は攻撃できるターンまで|は両方残|を両方残|がすべて残)|=>|レイヤー$1
重ねた素材はスタックモンスターの下|重ねた素材はレイヤーとしてスタックモンスターの下
^スタック素材の使い方|レイヤーの使い方
アドバンス召喚|枠ゆずり召喚
リリースしてセット|枠をゆずって裏ポスト
レベルを持つモンスターを、|レベルを持つモンスターの枠を、
なるようにリリースする|なるようにゆずる
なるようリリースする|なるよう枠をゆずる
モンスターはリリースできない|モンスターの枠はゆずれない
Magikarpを1体、CharizardにはEeveeかDittoを1体リリース|Magikarp1体、CharizardにはEeveeかDitto1体の枠をリリース
Magikarpもそのままリリースできます|Magikarpの枠もそのままゆずれます
を1体リリースする|1体の枠をゆずる
の枠をリリースする|の枠をゆずる
をリリース。|の枠をゆずります。
をリリースし(て|、)|=>|の枠をゆず$1
枠をゆずて|枠をゆずって
枠をゆず、|枠をゆずり、
をリリースします|の枠をゆずります
をリリースする|の枠をゆずる
リリースします|枠をゆずります
リリースできます|枠をゆずれます
リリースした|枠をゆずった
リリースして|枠をゆずって
リリースする|枠をゆずる
リリース|枠ゆずり
モンスターを1体、通常召喚するか裏側でセットできます|ミームを1体、ポストか裏ポストできます
通常召喚またはセット|ポストまたは裏ポスト
通常召喚・セット|ポスト・裏ポスト
裏側守備表示でセット|スルーモードで裏ポスト
通常召喚|ポスト
特殊召喚|タグ召喚
反転召喚|顔出し
スタンバイ • ターン開始時の処理|ターン開始 • 開始時の処理
スタンバイ|ターン開始
@[Cc]hính [12]
メイン(フェイズ)?1|仕込み
メイン(フェイズ)?2|反省会
@
メインフェイズ|ポストタイム
バトルフェイズ|レスバ
@[Gg]iao tranh|pha đánh
バトル|レスバ
戦闘(?=を終え|に戻)|=>|レスバ
@
チェーンは最後の効果から|スレは最後のレスから
最後につないだ効果から|最後のレスから
最後に組んだチェーンから|最後のレスから
3枚目でお互いにチェーンを止めた|3つ目のレスでお互いに止めた
チェーンの3枚目|3つ目のレス
チェーンを1つ処理|レスを1件処理
新たなチェーン|新着レス
4連チェーン|4連レス
チェーン(?=ごとに|発動|\{0\})|=>|レス
(?<=·  )チェーン|レス
@^Mắt xích$
チェーン|レス
@
チェーン構築中|スレ進行中
チェーン開始|スレ立て
チェーン|スレ
@^Tốc độ$
スピード|回線
@
カウンター罠|ロンパ罠
^カウンター$|ロンパ
速攻魔法|即レス魔法
^速攻$|即レス
永続(?=魔法|罠)|=>|24/7
^永続$|24/7
装備魔法|小道具魔法
フィールド魔法|背景魔法
@^PHÉP SÂN$
フィールド|背景
@
EXデッキ|ラボ
@phụ|PHỤ
(?<![A-Za-z])EX(?![A-Za-z])|ラボ
@
Frigo Camelo \(Phép Sân\)|Frigo Camelo (Phông Nền)
Tay Trái của Vũ Công Người Brazil|Vẫy Tay Trái
Chân Phải của Vũ Công Người Brazil|Đá Chân Phải
(?<!Cái )(?<!Đá )Chân (Phải|Trái)|=>|Đá Chân $1
右脚のX4|右キックのX4
左腕のX3|左手ふりのX3
両脚のコード|左右キックのコード
@[Pp]hong [Ấấ]n|PHONG ẤN|[Mm]ảnh|MẢNH
封印が完成します|サバ落ち達成です
封印が完成して勝利|サバ落ちで勝利
封印の完成まで|サバ落ちまで
封印の一部|サバ落ちパーツ
封印の6枚|サバ落ちパーツ6枚
異なる封印6種|異なるサバ落ちパーツ6種
封印の(かけら|パーツ)|=>|サバ落ちパーツ
封印を解く演出|サバ落ち演出
封印を解く|サバ落ち
封印|サバ落ち
ピース|パーツ
@
かけら|パーツ
ライフポイント（LP）|LP
LPのすぐ下|ファン数のすぐ下
LPの下にいる|ファン数の下にいる
の召喚にLPはかからないので、(\d+)の|を召喚してもファンは減らないので、$1人の
すでに(\d+) LPあるため|すでにファンが$1人いるため
LPがまだ(\d+)ある|ファンがまだ$1人いる
(\d+)あった相手のLP|$1人いた相手のLP
使うには(\d+) LPより|使うにはファンが$1人より
差分の(\d+) LPを|差分でファンを$1人
残り(\d+) LPを削り(?!切)|残り$1人のファンをすべて減らし
残り(\d+) LPを削れ|残り$1人のファンをすべて減らせ
LPにダメージを与えるたび|ファンを減らすたび
LPにダメージ|ファンも減る
あと(\d+) LPなので、ちょうど(\d+)回復して(\d+) LPに|=>|あとファン$1人なので、ちょうど$2人回復して$3人に
([\d,]+) LP回復して(\d+)に|=>|ファンを$1人回復して$2人に
LP失ってから\{3\} LP回復|LP失ってから{3}人回復
LPを(\d+)から(\d+)に|=>|ファンを$1人から$2人に
LPは(\d+)から(\d+)に|=>|ファンは$1人から$2人に
LPは(\d+)、相手は(\d+)|=>|ファンは$1人、相手は$2人
−(\d+) LP|=>|ファン−$1人
最大([\d,]+) LP|=>|ファンを最大$1人
残っていた(\d+) LP|=>|残っていた$1人のファン
、残り(\d+) LPです|=>|、残り$1人です
残り(\d+) LPを|=>|残り$1人のファンを
([\d,]+|\{\d\}) LPを?(?=回復|失|削|払|支払)|=>|ファンを$1人
([\d,]+|\{\d\}) LP|=>|ファン$1人
LP(を残り|が残り|がさらに|は残り|がまだ|を|が|は)([\d,]+)|=>|ファン$1$2人
LPはいくつ|ファンは何人
(?<![A-Za-z])LP(?![A-Za-z])|ファン
(\d)削ると|$1人減らすと
ファンを削り切り|ファンをすべて減らし
ファンを削り切れ|ファンをすべて減らせ
(人|ファンを)削り|=>|$1減らし
(人|ファンを)削ると|=>|$1減らすと
(人|ファンを)削れ|=>|$1減らせ
@(^| )Công$
攻撃$|あおり
@
• 攻撃」|• あおり」
攻撃、守備、セット|あおり、スルー、セット
貫通|スルー不可
(攻撃|守備|表側)表示モンスター|=>|$1表示のモンスター
(?<!直接)攻撃モンスター|攻撃中のミーム
守備モンスター|守備表示のモンスター
裏側守備表示|裏側のスルーモード
裏側守備|裏側 • スルー
裏守備|裏 • スルー
攻撃表示|あおりモード
守備表示|スルーモード
表示形式|モード
攻撃力|あおり力
守備|スルー
ATK|あおり
DEF|スルー
モンスター|ミーム
ミームミーム|ミーム
レベル|バズ度
ランク|神度",
            // ko
@"@summon
^필드에서 융합|필드에서 진행
링크(?=를 제외|가 아니)|=>|그룹 몬스터
의식을(?= 제외)|대본 몬스터를
의식(?=에는|에 쓸)|=>|대본 소환
엑시즈(?=를 소환|의 |로 )|=>|스택 몬스터
범위의 경계예요|범위의 양 끝이에요
스케일 먼저|경계부터 놓기
융합|합성
싱크로|리메이크
엑시즈|스택
의식|대본
링크 (?=\d)|그룹 x
링크|그룹
펜듈럼|도배
튜너|DJ
스케일|경계
(도배|경계)을|=>|$1를
(도배|경계)이(?= )|=>|$1가
(도배|경계)은|=>|$1는
(도배|경계)과|=>|$1와
(도배|경계)으로|=>|$1로
(스택|그룹)를|=>|$1을
(스택|그룹)가(?= )|=>|$1이
(스택|그룹)는|=>|$1은
(스택|그룹)와|=>|$1과
(스택|그룹)로|=>|$1으로
@
(?<!Cái )Chân (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Đá Chân $1
Tay (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Vẫy Tay $1
(Phải\(X4\)|Trái\(X3\))을|=>|$1를
필드의 두 다리와|필드의 두 발차기와
오른쪽 다리인|오른발 차기인
왼팔인|왼손 흔들기인
Frigo Camelo \(Phép Sân\)|Frigo Camelo (Phông Nền)
봉인 해제|서버 폭발
봉인을 완성해|서버를 폭발시켜
서로 다른 봉인 6종|서로 다른 서버 폭발 파트 6종
봉인|서버 폭발
조각을|파트를
조각이|파트가
조각은|파트는
조각으로|파트로
(?<!케이크 )조각|파트
스택 소재 제거|레이어 빼기
소재 1개 제거|레이어 1개 빼기
소재 제거|레이어 빼기
소재 1장을 제거해|레이어 1장을 빼서
소재 하나를 제거해|레이어 하나를 빼서
소재 한 장을 제거하면|레이어 한 장을 빼면
소재(?=는 공격할 수 있는 턴까지|는 스택 몬스터 아래|를 둘 다 아끼|도 모두 남길)|=>|레이어
올리도록 소재 둘을|올리도록 레이어 둘을
내 그룹이 가리키는 칸에 놓는다|내 그룹 칸에 놓는다
이 카드가 가리키는 아군의|그룹 칸에 있는 아군의
그룹 소환할 칸 선택|그룹 칸 선택
그룹이 가리키는 칸에|그룹 칸에
그룹이 둘 다 가리켜서|둘 다 그룹 칸에 있어서
일반 소환 또는 세트 •|앞면·뒷면 업로드 •
일반 소환 또는 세트|업로드
일반 소환하거나 세트|업로드
일반 소환하거나 뒷면으로 세트|앞면이나 뒷면으로 업로드
^뒷면 수비 표시로 세트|뒷면 업로드
뒷면 수비 표시로 세트|뒷면 근성 모드로 업로드
릴리스 후 세트|양보 후 뒷면 업로드
일반 소환(’?)을|업로드$1를
일반 소환(’?)으로|업로드$1로
일반 소환은|업로드는
일반 소환이|업로드가
일반 소환|업로드
@nhãn
태그|꼬리표
@
특수 소환은|태그는
특수 소환|태그
반전 소환|얼공
^릴리스$|자리 양보
릴리스할 몬스터|자리를 양보할 몬스터
어드밴스 소환|양보 소환
릴리스|양보
스탠바이 • 턴 시작 처리|턴 시작 • 처리
스탠바이|턴 시작
메인(?: 페이즈)? 2|뒤풀이
메인 1|워밍업
메인 페이즈|업로드 타임
배틀 페이즈 진입|키배 시작
배틀 페이즈|키배
배틀과|키배와
배틀(?=로|에)|=>|키배
전투(?! 데미지)|키배
@[Mm]ắt xích thứ ba
세 번째 카드가|세 번째 답글이
세 번째 카드|세 번째 답글
@^M(ắt xích|ẮT XÍCH)$
체인|답글
@
마지막 카드부터(?= 처음| 거꾸로)|=>|마지막 답글부터
마지막에 발동한 효과부터|마지막 답글부터
체인 단계마다|답글마다
체인 \{0\} 발동|답글 {0} 작성
(새 |4단 |·  )체인|=>|$1답글
체인(?= 1개|부터| \{0\}| 발동)|=>|답글
대응 체인|답글 타래
체인을|타래를
체인은|타래는
체인|타래
카운터|반박 불가
속공|즉답
지속|24/7
장착 마법|소품 마법
필드 마법|배경 마법
@^PHÉP SÂN$
필드|배경
@
엑스트라( 덱)?|짤공장
@^Tốc độ$
스피드|데이터
@
라이프 포인트\(LP\)|LP
소환에는 LP가 들지 않아|소환으로는 팔로워를 잃지 않아
LP가 들지 않아 8,000|팔로워를 잃지 않아 8,000명
상대 LP에 데미지를 줄 때|상대 팔로워를 줄일 때
상대 LP에 피해를 주면|상대 팔로워를 줄이면
LP에 피해를 줘요|상대 팔로워를 줄여요
내 LP \{0\}과 상대 LP \{1\}을|내 팔로워 {0}명과 상대 팔로워 {1}명을
([−]?(?:\d[\d,]*\d|\d|\{\d\})) LP|=>|팔로워 $1명
LP (\d[\d,]*)|팔로워 $1명
([\d}]명)를|=>|$1을
([\d}]명)가|=>|$1이
([\d}]명)로|=>|$1으로
([\d}]명)와|=>|$1과
([\d}]명)라서|=>|$1이라서
LP\(나\)와|팔로워(나)와
LP 남지 않음|남은 팔로워 없음
LP를|팔로워를
LP가|팔로워가
LP는|팔로워는
LP와|팔로워와
LP|팔로워
(팔로워[가를는도] (?:그대로 |딱 |아직 )?\d(?:[\d,]*\d)?)(?![\d,]*\d|명)|=>|$1명
(명에서 \d[\d,]*)으로|$1명으로
회복해 6450이|회복해 6450명이
딱 100을|딱 100명을
2,900이던|2,900명이던
1400을 더 깎아|피해를 1400 더 줘
깎으|줄이
깎아|줄여
깎을|줄일
깎(?=고|기)|=>|줄이
공격, 수비, 세트|디스, 근성, 세트
@• (Công|Thủ)
• 공격’을|• 디스’를
• 공격(?!력)|• 디스
• 수비(?!력)|• 근성
@^Công$
공격|디스
@^Thủ$
수비|근성
@
공격 표시|디스 모드
수비 표시|근성 모드
수비 몬스터|근성 모드 몬스터
뒷면 수비|뒷면 근성
표시 형식을|모드를
표시 형식|모드
\(ATK\)|
공격력|디스력
수비력|근성
ATK|디스
DEF|근성
관통|근성 파괴
레벨|화제성
랭크가|고점이
랭크|고점
^마리로 소환|장으로 소환
마리의 (내 앞면 |내 )?몬스터|=>|장의 $1몬스터
(몬스터 [한두세]|근성 모드 한) 마리를|=>|$1 장을
(몬스터 [한두세]|근성 모드 한) 마리와|=>|$1 장과
(몬스터 [한두세]|근성 모드 한) 마리|=>|$1 장
몬스터를|밈을
몬스터가|밈이
몬스터는|밈은
몬스터와|밈과
몬스터로|밈으로
몬스터예요|밈이에요
몬스터(?=라|면|지만|나 )|=>|밈이
몬스터|밈
밈 밈|밈",
            // zh-Hans
@"@summon
四只怪兽一起融合|把四只怪兽剪辑到一起
两个刻度是边界|两个边界就是上下限
两张刻度|两张边界卡
两刻度|两个边界
两边(的?)刻度|两侧$1边界
连接召唤连接(?=\d)|召唤群组x
在那里连接召唤|在那里进行群组召唤
就能连接1|就能召唤群组x1
连接值为(\d)的怪兽|群组x$1怪兽
(留给|完成)仪式|=>|$1剧本召唤
融合|剪辑
同调|重制
超量|叠楼
仪式|剧本
灵摆|刷屏
刻度|边界
调整([A-Za-zÀ-ỹ])|DJ $1
调整|DJ
连接(?=\d)|群组x
连接|群组
@
^专业人员以上职类$|粉丝      /
^/ 0 普通基金$|/    0 粉丝
^LP 音乐。$|粉丝。
只有一次机会，可以通常召唤一只怪兽或将它盖放|只能发图一次，表侧发或盖着发都行
通常召唤或盖放1只怪兽|发图1次
次通常召唤或盖放怪兽的机会|次发图机会
通常召唤或盖放 •|表侧发图或盖着发 •
盖放为里侧守备|盖着发 • 硬扛
将1只怪兽以里侧守备表示盖放|盖着发1张梗图，进入硬扛模式
选择攻击、守备、|选择开火、硬扛、
自己群组怪兽指向的区域。此卡指向的同伴|自己群组内的区域。群内同伴
选择群组召唤区域|选择群组内的区域
后发动的效果先处理|最后的回复先处理
连招衔接|继续接龙
解放并盖放|让位并盖着发
需要解放(\d)只怪兽|需要$1张梗图让位
以上需要2只|以上需要2张
选择1只怪兽解放|选择1张梗图让位
• 解放(\d)只怪兽|• $1张梗图让位
必须解放哪只怪兽|必须请哪张梗图让位
不能额外解放不需要的怪兽|不能多请梗图让位
不能多解放|不能多请
当作素材或解放时|用作素材或让位时
解放有等级的怪兽|请有人气值的梗图让位
解放合计至少(\d)星的怪兽|请合计人气至少$1的梗图让位
解放等级之和至少为(\d)的怪兽|请人气之和至少为$1的梗图让位
解放Khai Phá Giả|请Khai Phá Giả让位，
解放“Magikarp Dùng Splash!”|请“Magikarp Dùng Splash!”让位，
要求解放Magikarp|要求Magikarp让位
解放(素材|它|手牌里的Magikarp|Magikarp Dùng Splash!)|=>|请$1让位
解放(1只 \w+ 或 Ditto|1只 Magikarp)|=>|请$1 让位
解放(?=Eevee或Ditto来)|用
Eevee或Ditto来召唤|Eevee或Ditto让位来召唤
上级召唤|让位召唤
解放|让位
没有 LP 留下|粉丝掉光了
失去等于攻击力差值的LP|按火力差值掉粉
吸取对手的LP来回复自己的LP|吸走对手的粉丝，给自己涨粉
使对手LP受到伤害后|让对手掉粉后
造成LP伤害|让对手掉粉
失去生命值（LP）|掉粉
点生命值（LP）|粉丝
不消耗LP，仍有(\d+)点|不花粉丝，还有$1粉丝
(?:损失|失去)(了?)(\d[\d,]*|\{\d\})点? ?LP|=>|掉$1$2粉
(?:回复|恢复)(\d[\d,]*|\{\d\})点? ?LP|=>|涨$1粉
支付(了?)(\d[\d,]*|\{\d\})点? ?LP|=>|花$1$2粉丝
最多(?:回复|恢复)至|=>|最多涨到
正好回复(\d+)|正好涨$1粉
无法再回复|无法再涨粉
^LP，你回复$|粉丝，你涨
未损失LP|没掉粉
(?:损失|失去)(过|多少|的)LP|=>|掉$1粉
(?:损失|失去)LP|=>|掉粉
(?:回复|恢复)LP|=>|涨粉
[将把]对手的LP(?:降至|降到)0|=>|让对手的粉丝掉到0
LP(?:降至|降到)0|=>|粉丝掉到0
LP低于|粉丝少于
LP较低|粉丝较少
LP必须高于|粉丝必须多于
还剩(\d[\d,]*)点(?=。)|还剩$1粉丝
(\d|\}) ?点?LP|=>|$1粉丝
(?<![A-Za-z])LP(?![A-Za-z])|粉丝
@ LP$
^(−?\d[\d,]*)点$|$1粉丝
@
取除(1|一)个素材|=>|拆$1层
取除(叠楼)?素材|拆层
不消耗任何素材|一层不拆
保留两个素材|保留两层
素材(?=留到|会留在叠楼)|=>|叠层
只(?=\dDJ|\d星DJ|DJ)|=>|个
(?<=[\d一两三四五六每这那哪另几])只(?=[^，。；：只张猫]{0,24}(?:怪兽|小怪))|=>|张
^只(?=怪兽|己方|表侧)|=>|张
两只都是(?=\d星|表侧)|=>|两张都是
两只都是DJ|两个都是DJ
哪一只是DJ|哪一个是DJ
叠两只|叠两张
再补一只|再补一张
多召唤一只|多召唤一张
最高的那只|最高的那张
只有它一只|只有它一张
你一只也没有|你一张也没有
两只3星(?=。)|两张3星
两只(?=剪辑素材)|两张
凑齐三只|凑齐三张
等三只都|等三张都
其中一只是|其中一张是
至少([1一])只(?=与|关联)|=>|至少$1张
逐只|逐张
三只2星|三张2星
阶级|顶流
(\d)阶叠楼|顶流$1的叠楼
怪兽的等级相加|怪兽相加，
星，等级在|星，在
同等级怪兽|同人气的怪兽
有等级的|有人气值的
等级|人气
(\d+)星?([至到–])(\d+)星(?=关联)|=>|人气$1$2$3的
(\d+)星?([至到–])(\d+)星|=>|人气$1$2$3
至少(\d+)星|人气至少$1
(\d+)星和(\d+)星的(?=猫)|=>|人气$1和$2的
(\d+)星(?=DJ|猫|学生|球员|关联|Chipi)|=>|人气$1的
(\d+)星|人气$1
通常召唤次数|发图次数
通常召唤机会|发图机会
额外的通常召唤|额外的发图机会
次通常召唤|次发图机会
进行通常召唤|发图
用通常召唤叫出|用发图机会叫出
用过通常召唤|发过图
通常召唤了|发出了
通常召唤到|发到
通常召唤(?=[\dA-ZÀ-ỹ“人])|发出
通常召唤|发图
特殊召唤到|艾特到
特殊召唤出来|艾特入场
特殊召唤此卡|艾特此卡入场
特殊召唤(?=[\dA-ZÀ-ỹ“第人])|艾特
特殊召唤|艾特入场
反转召唤|现身
@^Công$
攻击|开火
@
• 攻击(?!力)|• 开火
攻击表示|开火模式
守备表示|硬扛模式
战斗表示|模式
表示形式|模式
攻击守备怪兽|攻击硬扛的怪兽
(?<=的)守备怪兽|硬扛怪兽
攻击力（ATK）|火力
攻击怪兽的攻击力|进攻的梗图火力
攻击力|(?<![A-Za-z])ATK(?![A-Za-z])|=>|火力
守备力|(?<![A-Za-z])DEF(?![A-Za-z])|=>|脸皮
守备|硬扛
贯穿|破防
准备阶段 •|回合初 •
@^Chờ$
准备|回合初
@
主要阶段2|收尾阶段
主要 1|暖场
主要 2|收尾
主要阶段|发图阶段
(?<=.)战斗|战斗(?=.)|=>|对线
@^Tốc độ$
速度|网速
@
^连锁发动 •|回应 •
四段连锁|四条回复
个连锁环节|条回复
连锁环节|回复
第(\d)环|第$1条回复
最后一环|最后一条回复
发动了连锁(?=\{)|发了回复
发动  ·  连锁|发动  ·  回复
连锁(?=\{)|回复
回应连锁|回复接龙
连锁|接龙
反击陷阱|闭麦陷阱
速攻魔法|秒回魔法
\(Phép Sân\)|(Phông Nền)
场地魔法|背景魔法
@^PHÉP SÂN$
场地|背景
@
永续|挂机
装备魔法|道具魔法
额外卡组|工作室
额外卡|工作室卡
额外(?=\{)|工作室
@^PHỤ$
额外|工作室
@
(?<!Cái )(?<!Đá )Chân (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Đá Chân $1
(?<!Vẫy )Tay (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Vẫy Tay $1
(?<!踢)右腿X4|踢右腿X4
左臂X3|挥左手X3
(?:解除|完成)封印|=>|火出圈
编号的封印|编号的出圈拼图
封印的六枚碎片|出圈的六块拼图
[枚张]封印碎片|块出圈拼图
[枚张]碎片|块拼图
另一枚|另一块
封印|出圈
碎片|拼图
通常怪兽|普通梗图
攻击怪兽|进攻的梗图
大怪兽?|大梗图
小怪|小梗图
怪兽|梗图",
            // zh-Hant
@"@summon
四隻怪獸一起融合|把四隻怪獸剪輯在一起
兩個刻度是範圍的界線|兩個邊界就是範圍的上下限
兩張刻度|兩張邊界牌
兩刻度|兩個邊界
(等級\d)協調|$1的DJ
([左右兩])邊(的?)刻度|$1側$2邊界
就能連結1|就能召喚群組x1
在那裡連結召喚|在那裡進行群組召喚
連結值為(\d)的怪獸|群組x$1怪獸
(留給|完成)儀式|=>|$1劇本召喚
融合|剪輯
同步|重製
超量|疊樓
儀式|劇本
靈擺|刷版
擺盪|刷版
刻度|邊界
協調([A-Za-zÀ-ỹ])|DJ $1
協調|DJ
連結(?=\d)|群組x
連結|群組
@
^專業人員以上職類$|粉絲      /
^/ 0 普通基金$|/    0 粉絲
^LP 音樂。$|粉絲。
可以通常召喚一隻怪獸或將牠覆蓋在場上|可以表側PO圖，也可以蓋著發
可額外通常召喚或覆蓋1隻怪獸|可額外PO圖1次
次通常召喚或覆蓋怪獸的機會|次PO圖機會
通常召喚或覆蓋 •|表側PO圖或蓋著發 •
覆蓋為裏側守備|蓋著發 • 硬撐
將1隻怪獸以裡側守備表示覆蓋|蓋著發1張梗圖，進入硬撐模式
選擇攻擊、守備、|選擇開嘴、硬撐、
自己群組怪獸指向的區域。此卡指向的同伴|自己群組內的區域。群內同伴
選擇群組召喚區域|選擇群組內的區域
後發動的效果先處理|最後的留言先處理
連段銜接|繼續留言
解放並覆蓋|讓位並蓋著發
需要解放(\d)隻怪獸|需要$1張梗圖讓位
以上需要2隻|以上需要2張
選擇(\d)隻怪獸解放|選擇$1張梗圖讓位
• 解放(\d)隻怪獸|• $1張梗圖讓位
必須解放哪隻怪獸|必須請哪張梗圖讓位
不可解放多餘的怪獸|不可多請梗圖讓位
不可多解放|不可多請
當作素材或解放時|用作素材或讓位時
解放有等級的怪獸|請有人氣值的梗圖讓位
解放合計至少(\d)星的怪獸|請合計人氣至少$1的梗圖讓位
解放等級總和至少為(\d)的怪獸|請人氣總和至少為$1的梗圖讓位
解放Khai Phá Giả|請Khai Phá Giả讓位，
解放「Magikarp Dùng Splash!」|請「Magikarp Dùng Splash!」讓位，
要解放Magikarp|要Magikarp讓位
解放(素材|牠|手牌裡的Magikarp|Magikarp Dùng Splash!)|=>|請$1讓位
解放(1隻 \w+ 或 Ditto|1隻 Magikarp)|=>|請$1 讓位
解放Eevee或Ditto來|用Eevee或Ditto讓位來
上級|讓位
解放|讓位
沒有 LP 留下|粉絲掉光了
等於攻擊力差值的LP|等於嘴力差值的粉絲
吸取對手的LP來回復自己的LP|吸走對手的粉絲，給自己漲粉
使對手LP受到傷害後|讓對手掉粉後
造成LP傷害|讓對手掉粉
失去生命值（LP）|掉粉
點生命值（LP）|粉絲
不用支付LP，所以還是(\d[\d,]*)點|不用花粉絲，所以還是$1粉絲
(?:損失|失去)(了?)(\d[\d,]*|\{\d\})點? ?LP|=>|掉$1$2粉
(?:回復|恢復)(\d[\d,]*|\{\d\})點? ?LP|=>|漲$1粉
支付(了?)(\d[\d,]*|\{\d\})點? ?LP|=>|花$1$2粉絲
支付LP|花粉絲
最多回復至|最多漲到
正好回復(\d+)|正好漲$1粉
無法再回復|無法再漲粉
^LP，你回復$|粉絲，你漲
未損失LP|沒掉粉
(?:損失|失去)(過|多少|的)LP|=>|掉$1粉
(?:損失|失去)LP|=>|掉粉
(?:回復|恢復)LP|=>|漲粉
[將把讓]對手的LP(?:降至|降到)0|=>|讓對手的粉絲掉到0
LP(?:降至|降到)0|=>|粉絲掉到0
LP低於|粉絲少於
LP較低|粉絲較少
LP必須高於|粉絲必須多於
還剩(\d[\d,]*)點(?=。)|還剩$1粉絲
(\d|\}) ?點?LP|=>|$1粉絲
(?<![A-Za-z])LP(?![A-Za-z])|粉絲
@ LP$
^(−?\d[\d,]*)點$|$1粉絲
@
[取移]除(1|一)個素材|=>|拆$1層
取除(疊樓)?素材|拆層
保留兩個素材|保留兩層
素材(?=留到|會留在疊樓)|=>|疊層
隻(?=\d星DJ|等級\d的DJ|DJ)|=>|個
(?<=[\d一兩三四五六每這那哪另幾])隻(?=[^，。；：隻張貓]{0,24}(?:怪獸|小怪))|=>|張
^隻(?=怪獸|己方|表側)|=>|張
兩隻都是(?=\d星|表側|攻擊)|=>|兩張都是
兩隻都是DJ|兩個都是DJ
哪一隻是DJ|哪一個是DJ
疊兩隻|疊兩張
再補一隻|再補一張
多召喚一隻|多召喚一張
召喚一隻，完成|召喚一張，完成
最高的那隻|最高的那張
只有牠一隻|只有牠一張
你一隻也沒有|你一張也沒有
兩隻(?=3星。|剪輯素材)|=>|兩張
湊齊三隻|湊齊三張
等三隻都|等三張都
其中一隻是|其中一張是
至少([1一])隻(?=與|相關)|=>|至少$1張
三隻2星|三張2星
階級|頂流
(\d)階疊樓|頂流$1的疊樓
怪獸的等級相加剛好|怪獸相加，剛好
星，等級介於|星，介於
同等級怪獸|同人氣的怪獸
有等級的|有人氣值的
等級|人氣
(\d+)星?([至到–])(\d+)星(?=相關)|=>|人氣$1$2$3的
(\d+)星?([至到–])(\d+)星|=>|人氣$1$2$3
至少(\d+)星|人氣至少$1
(\d+)星(?=DJ|貓|學生|球員|相關|Chipi)|=>|人氣$1的
(\d+)星|人氣$1
進行通常召喚|PO圖
用通常召喚叫出|用PO圖機會叫出
用過通常召喚|PO過圖
次通常召喚機會|次PO圖機會
次通常召喚|次PO圖機會
額外的通常召喚(?!機會)|=>|額外的PO圖機會
通常召喚了|PO出了
通常召喚到|PO到
通常召喚(?=[\dA-ZÀ-ỹ「人])|PO出
通常召喚|PO圖
(?<=[A-Za-zÀ-ỹ!?.])特殊召喚到|=>| Tag到
特殊召喚到|Tag到
特殊召喚出來|Tag進場
特殊召喚此卡|Tag此卡進場
特殊召喚([\dA-ZÀ-ỹ])|=>|Tag $1
特殊召喚(?=[「第人])|Tag
特殊召喚|Tag進場
反轉召喚|現身
@^Công$
攻擊|開嘴
@
• 攻擊(?!力)|• 開嘴
攻擊表示|開嘴模式
守備表示|硬撐模式
戰鬥表示|模式
表示形式|模式
攻擊守備怪獸|攻擊硬撐的怪獸
守備怪獸|硬撐怪獸
攻擊力（ATK）|嘴力
攻擊怪獸(的?)攻擊力|=>|進攻梗圖$1嘴力
攻擊力|(?<![A-Za-z])ATK(?![A-Za-z])|=>|嘴力
守備力|(?<![A-Za-z])DEF(?![A-Za-z])|=>|臉皮
守備|硬撐
貫穿|破防
準備階段 •|回合初 •
@^Chờ$
準備|回合初
@
主要階段2|收尾階段
主要 1|暖場
主要 2|收尾
主要階段|PO圖階段
(?<=.)戰鬥|戰鬥(?=.)|=>|筆戰
@^Tốc độ$
速度|網速
@
^連鎖發動 •|留言 •
四段連鎖|四則留言
個連鎖環節|則留言
連鎖環節|留言
連鎖的第(\d)環|第$1則留言
連鎖第(\d)環|第$1則留言
最後一環|最後一則留言
發動了連鎖(?=\{)|發了留言
發動  ·  連鎖|發動  ·  留言
連鎖(?=\{|回應)|=>|留言
連鎖|留言串
反擊陷阱|句點陷阱
速攻魔法|秒回魔法
\(Phép Sân\)|(Phông Nền)
場地魔法|背景魔法
@^PHÉP SÂN$
場地|背景
@
永續|掛機
裝備魔法|道具魔法
額外[牌卡]組|工作室
額外牌|工作室牌
額外(?=\{)|工作室
@^PHỤ$
額外|工作室
@
(?<!Cái )(?<!Đá )Chân (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Đá Chân $1
(?<!Vẫy )Tay (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Vẫy Tay $1
(?<!踢)右腿X4|踢右腿X4
左手?臂X3|揮左手X3
(?:解除|完成)封印|=>|全網爆紅
編號的封印|編號的爆紅拼圖
六張(封印)?碎片|=>|六塊$1碎片
封印|爆紅
碎片|拼圖
通常怪獸|普通梗圖
攻擊怪獸|進攻的梗圖
大怪獸?|大梗圖
小怪|小梗圖
怪獸|梗圖",
            // es-419
@"@summon
fusionar los dos monstruos en el Campo con|hacer un Montaje con los dos monstruos del Campo y
fusiona tres de|haz un Montaje con tres de
antes de que se fusionen los monstruos|antes del Montaje
los grupos de materiales|las combinaciones de materiales
y al gato de la laptop|y el gato de la laptop
Fusiónalos|Haz un Montaje con ellos
\bFusiona( a)?\b|Haz un Montaje con
\bLa Fusión directa|El Montaje directo
\besta Fusión directa|este Montaje directo
\bla Fusión|el Montaje
Fusión|Montaje
(?<!La )Sincronía exige|La Remezcla exige
([Pp]ara) Sincronía|$1 la Remezcla
Sincronía|Remezcla
Invocación Xyz|Invocación por Apilado
(material|materiales|carta) Xyz|=>|$1 de Apilado
([Pp]ara) Xyz|$1 un Apilado
\ba Xyz|al Apilado
Monstruos Xyz|Monstruos Apilados
Xyz|Apilado
Ritual|Guion
flecha para Enlace|flecha para el Grupo
\bEnlace (?=\d)|Grupo x
\bEnlace|Grupo
Péndulo|Spam
Cantantes?|DJ
CANTANTE|DJ
\bEscala|Frontera
\bescala|frontera
^Usar (Mágica de Montaje)(?= •)|$1
@
^Colocar en defensa$|Postear boca abajo
^1 monstruo colocado boca abajo en Defensa|1 meme posteado boca abajo en Modo Tanque
^Extensor de combo$|Alarga el Hilo
una Invocación Normal o Colocar 1 monstruo adicional|1 Post adicional
puedes invocar de Modo Normal o colocar un monstruo boca abajo|puedes postear un meme, boca arriba o boca abajo
Invocaciones Normales o colocaciones de monstruos|Posts
Invocación Normal o Colocación •|Postea boca arriba o boca abajo •
o a la que apunte tu Grupo\. Los aliados que señale esta carta|o una zona de tu Grupo. Los aliados en el Grupo
Elige una zona de Grupo|Elige una zona del Grupo
Usa una etiqueta común|Usa una marca común
([Ll])a etiqueta DJ|$1a marca DJ
^Espera •(.*) de inicio del turno$|Inicio de turno •$1
^Espera$|Inicio
daña los LP del rival|le quita Fans al rival
inflige daño a los LP|le quita Fans al rival
el poder de ataque \(ATK\)|el Roast
Invoca solo Niveles entre|Invoca solo memes con Hype entre
(pierdes|\d) puntos de vida \(LP\)|=>|$1 Fans
Sacrifica monstruos con Nivel de tu mano o Campo\. Sus Niveles deben sumar al menos el Nivel del monstruo|Haz lugar con memes de tu mano o Campo que tengan Hype. Su Hype debe sumar al menos el Hype del meme
No sacrifiques monstruos innecesarios|No uses memes de más
Sacrifica de tu mano o Campo 1 Magikarp para Gyarados, o 1|Haz lugar con 1 Magikarp de tu mano o Campo para Gyarados, o con 1
Sin sacrificios de más|Sin memes de más
como material o la sacrificas|como material o para hacer lugar
sacrifica al menos (\d) Niveles|haz lugar con al menos $1 de Hype
Los Niveles 5 y 6 suelen exigir 1 Sacrificio y del 7 en adelante, 2|Con Hype 5 y 6 sueles hacer lugar con 1 meme y del 7 en adelante, con 2
Elige los Sacrificios|Elige quién hace lugar
Elige (\d) Sacrificios?|Elige $1 para hacer lugar
Elige qué monstruos Sacrificar|Elige con qué memes hacer lugar
Tiến Hoá también puede sacrificar a|Con Tiến Hoá también puedes hacer lugar con
¿Qué monstruo debes sacrificar con Tiến Hoá|¿Con qué meme debes hacer lugar al usar Tiến Hoá
y sacrifícalo desde|y haz lugar con él desde
Puedes sacrificarlo desde|Puedes hacer lugar con él desde
lo sacrificarás desde|harás lugar con él desde
pide sacrificar específicamente a|pide hacer lugar justo con
antes del Sacrificio|antes de hacer lugar
^Invocación por Sacrificio$|Post haciendo lugar
\bSacrifica (a )?|=>|Haz lugar con␠
\bsacrifica (a )?|=>|haz lugar con␠
\bSacrificar (?=[ey] )|Hacer lugar␠
\bSacrificar (?=\d)|hacer lugar con␠
^Sacrificio$|Hacer lugar
@^Triệu hồi thường$
^Invocación Normal$|Postear meme
@^Tìm Mèo “Hả\?” và gọi thường
e invócalo en|y postéalo en
@
«Invocación Normal»|«Postear meme»
Al invocar de Modo Normal o por Volteo|Al postear o dar la cara
Invocación por Volteo|Dar la cara
Invoca de Modo Normal a |Postea a␠
Invoca (a [^.]*?|un Nivel 4) de Modo Normal|=>|Postea $1
invocar (a [^.]*?) de Modo Normal|postear $1
Haz una Invocación Normal para|Postea un meme para
@^Gọi thường (?=[\p{Lu}“])
^Invoca a |Postea a␠
@
tu primera Invocación Normal|tu primer Post
una sola Invocación Normal|un solo Post
([Uu])na Invocación Normal|$1n Post
otra Invocación Normal|otro Post
la Invocación Normal|el Post
Invocación Normal usada|Post usado
todas tus Invocaciones Normales|todos tus Posts
Invocaciones Normales|Posts
Invocación Normal|Post
y luego a (Mèo Lịch Sự) de Modo Especial|y luego etiqueta a $1
e invoca (a [^.]*?) de Modo Especial|y etiqueta $1
Invoca (al? [^.]*?) de Modo Especial|Etiqueta $1
invoca (a [^.]*?) de Modo Especial|etiqueta $1
Invocar (a [^.]*?) de Modo Especial|etiquetar $1
invocar (a [^.]*?|esta carta) de Modo Especial|=>|etiquetar $1
Invoca de Modo Especial (?=a )|Etiqueta␠
[Ii]nvocar de Modo Especial|etiquetar
haga una Invocación Especial de$|etiquete a
([Pp]uedes) hacer una Invocación Especial|$1 etiquetar
para una Invocación Especial\.|para etiquetar.
^Invocación Especial(?=$| •)|=>|Etiquetar
«Invocación Especial(?= •)|«Etiquetar
Invocación Especial|Etiqueta
Desacoplar material( de Apilado)?|=>|Quitar capa
desacoplar material|quitar una capa
Desacoplar 1 material|Quitar 1 capa
desacopla 1 material|quita 1 capa
desacopla un material|quita una capa
puedes desacoplar uno|puedes quitar una capa
1 material desacoplado|1 capa menos
([Gg])uarda los (dos )?materiales|$1uarda las $2capas
sin gastar materiales|sin gastar capas
Los materiales quedan bajo|Las capas quedan bajo
@[Tt]hế
la posición de batalla|el modo
su posición de batalla|su modo
cambiar de posición|cambiar de modo
cambia de posición al|cambia de modo al
cambiar posiciones|cambiar de modo
@
Posición de Ataque|Modo Roast
Posición de Defensa|Modo Tanque
de Defensa a Ataque|de Modo Tanque a Modo Roast
Cambiar a ataque|Cambiar a Roast
Cambiar a defensa|Cambiar a Tanque
\b(en|a) [Aa]taque\b|=>|$1 Modo Roast
\b(en|a) [Dd]efensa\b|=>|$1 Modo Tanque
• Ataque(?! directo)|• Roast
• Defensa|• Tanque
^Ataque$|Roast
^Defensa$|Tanque
Elige Ataque, Defensa,|Elige Roast, Tanque,
Si vence a un defensor|Si vence a un meme en Modo Tanque
al defensor central|al meme central en Modo Tanque
defensores de (\d+ y \d+) DEF|defensores con $1 de Tanque
«Ir a la Fase de Batalla»|«Ir al Beef»
([Ee])ntra(r?) en la Fase de Batalla|$1ntra$2 al Beef
\ba la Fase de Batalla|al Beef
\bla Fase de Batalla|el Beef
La Fase de Batalla|El Beef
Fase de Batalla|Beef
@[Gg]iao tranh|[Pp]ha đánh
Entra en batalla|Entra al Beef
Pasa a Batalla|Pasa al Beef
Empieza la batalla|Empieza el Beef
\bde la batalla|del Beef
\ba la batalla|al Beef
([Ee])n batalla|$1n el Beef
^Batalla y|Beef y
@
^Fase Principal 2$|Ir al After
«Fase Principal 2»|«Ir al After»
\ba la Fase Principal 2|al After
\ba Principal 2|al After
\bla Fase Principal 2|el After
Principal 1|Previa
Principal 2|After
Fase Principal|Fase de Posteo
@[Cc]huỗi|CHUỖI|[Mm]ắt xích
tras el tercer eslabón de la Cadena|tras la tercera respuesta del Hilo
del último eslabón al primero|de la última respuesta a la primera
[Dd]el tercer eslabón|de la tercera respuesta
se resuelve antes que el segundo|se resuelve antes que la segunda
\bEl tercer eslabón|La tercera respuesta
\bel tercer eslabón|la tercera respuesta
\bEl último eslabón|La última respuesta
\bel último eslabón|la última respuesta
el eslabón|la respuesta
1 eslabón resuelto|1 respuesta resuelta
Nuevo eslabón|Nueva respuesta
Eslabón|Respuesta
eslabones|respuestas
eslabón|respuesta
Cadena resuelta|Hilo resuelto
Cadena cerrada|Hilo cerrado
CADENA CERRADA|HILO CERRADO
DE LA CADENA|DEL HILO
CADENA|HILO
Inicio de cadena|Inicio del Hilo
\b[Dd]e la Cadena|del Hilo
\b([Uu])na Cadena|$1n Hilo
\besta Cadena|este Hilo
\bLa Cadena|El Hilo
\bla Cadena|el Hilo
Cadena|Hilo
@
Trampa de Contraefecto|Trampa Punto Final
Mágica de Juego Rápido|Mágica Contestona
Phép Sân|Phông Nền
Mágica de Campo|Mágica de Fondo
@^PHÉP SÂN$
^CAMPO$|FONDO
@
(Mágica|Trampa) Continua|=>|$1 24/7
@^Liên tục$
^Continua$|24/7
@
Mágica de Equipo|Mágica de Utilería
Deck Extra|Taller
DECK EXTRA|TALLER
^EXTRA$|TALLER
^Principal \{0\} / Extra|Principal {0} / Taller
@^phụ$
^Extra$|Taller
@
@^Tốc độ$
^Velocidad$|Red
@
Chân (Phải|Trái) của Vũ Công Người Brazil|=>|Đá Chân $1
Tay (Phải|Trái) của Vũ Công Người Brazil|=>|Vẫy Tay $1
(?<!Cái )(?<!Đá )Chân (?=Phải|Trái)|=>|Đá Chân␠
las dos piernas|las dos Patadas
la pierna derecha|la Patada Derecha
el brazo izquierdo|el Saludo Izquierdo
Rompe el sello|Rompe internet
\b([Ss])ello\b|Rompeinternet
SELLO|ROMPEINTERNET
\b([Pp])ieza(?!\w* clave)|$1arte
\bPIEZA|PARTE
daño de (perforación|penetración)|=>|daño Rompetanque
Perforación|Rompetanque
ATK y DEF|ATK y Tanque
(gato|monstruo|City boy) de ([\d.,]+) ATK|=>|$1 con $2 de Roast
(\d|\}) ATK|=>|$1 de Roast
([+−])(\S+) de Roast|$1$2 Roast
(\d|\}) DEF|=>|$1 de Tanque
^SIN ATK$|NO ATACA
^NO LP LEFT$|SIN FANS
^ATK más alto|Roast más alto
^ATK(?= |\)|\.|,)|=>|de Roast
^ATK$|ROAST
los ATK|el Roast
ATK|Roast
^DEF\.|de Tanque.
^DEF$|TANQUE
DEF OCULTA|TANQUE OCULTO
DEF • OCULTA|TANQUE • OCULTO
\bla DEF|el Tanque
DEF|Tanque
\bLP\b|Fans
\b([Ll])os niveles (?=\d)|$1os Hypes␠
([Uu])n Nivel (?=\d)|$1n Hype␠
Sus Niveles suman|Su Hype suma
Los Niveles suman|El Hype suma
Los Niveles deben sumar|El Hype debe sumar
Los Niveles se suman|El Hype se suma
Los Niveles de los materiales boca arriba deben|El Hype de los materiales boca arriba debe
cuyos Niveles sumen|cuyo Hype sume
Si los Niveles difieren|Si el Hype no coincide
Si te faltan Niveles|Si te falta Hype
de Niveles distintos|de Hype distinto
tienen Niveles distintos|tienen Hype distinto
¿Qué Niveles|¿Qué Hype
Elige Niveles que estén|Elige un Hype que esté
los (\d) Niveles necesarios|los $1 de Hype necesarios
los (\d) Niveles que|los $1 de Hype que
sumas (\d) Niveles|sumas $1 de Hype
([Ll])os Niveles|$1os Hypes
con niveles entre|con Hype entre
de Niveles|de Hype
Niveles|Hype
NIVEL|HYPE
(?<!Alto )\b[Nn]ivel\b|Hype
\bRango\b|Peak
M(?:onstruo)(?=s?\b)|Meme
monstruo|meme",
            // pt-BR
@"@summon
fundir os dois monstros do campo com|fazer a Montagem dos dois monstros do campo com
Combine um monstro da mão com|Faça a Montagem de um monstro da mão com
antes que os monstros se fundam|antes da Montagem
os grupos de materiais|as combinações de materiais
Faça a Invocação Xyz de|Invoque por Pilha
(Invocação|Invocações|Inv\.)[- ](Sincro|Xyz|Link|Pêndulo)|=>|$1 por $2
Monstros Xyz|Monstros Empilhados
Monstro Xyz|Monstro Empilhado
carta Xyz|carta Empilhada
([Mm]onstros?|matérias?|zona|valor|seta) (Sincro|Xyz|Link)|=>|$1 de $2
(ignorando os|se for) Link|=>|$1 de Link
(exceto|Não vale para) Link|=>|$1 os de Link
\. (Sincro exige|Link usa)|=>|. O $1
Fusão|Montagem
\bA Sincro|O Remix
\ba Sincro|o Remix
\bna Sincro|no Remix
\buma Sincro|um Remix
\bduas Sincros|dois Remixes
Sincro|Remix
\bum Xyz|uma Pilha
\bo Xyz|a Pilha
\bdo Xyz|da Pilha
\bEste Xyz|Esta Pilha
([Pp]ara) Xyz|$1 uma Pilha
Xyz|Pilha
Ritual|Roteiro
\bLink (?=\d)|Grupo x
\bLink|Grupo
Pêndulo|Spam
Reguladores|DJs
Regulador|DJ
REGULADOR|DJ
\bEscala|Fronteira
\bescala|fronteira
^Usar (Magia de Montagem)(?= •)|$1
@
^Baixar em Defesa$|Postar virado p/ baixo
^1 monstro baixado em Defesa|1 meme postado virado para baixo em Modo Tank
^Extensor de combo$|Estica a Thread
mais uma Invocação Normal ou baixar mais 1 monstro|mais 1 Post
fazer uma Invocação Normal ou baixar um monstro por turno|postar um meme por turno, virado para cima ou para baixo
Invocações Normais ou colocações de monstros|Posts
Invocação Normal ou Baixar •|Poste virado para cima ou para baixo •
ou indicada por um Grupo seu\. Aliados indicados por esta carta|ou uma zona do seu Grupo. Aliados no Grupo
Escolha uma zona de Grupo|Escolha uma zona do Grupo
^Espera •(.*) de início do turno$|Início do turno •$1
^Espera$|Início
pontos de vida \(LP\)|Fãs
causa dano aos LP( do oponente)?|=>|tira Fãs do oponente
o poder de ataque \(ATK\)|a Zoeira
O ATK inteiro será descontado dos LP|A Zoeira inteira será descontada dos Fãs
se o ATK desta carta for menor que o maior ATK dos (.*), iguale-o|se a Zoeira desta carta for menor que a maior Zoeira dos $1, iguale-a
e o de Hoàng Thượng|e a de Hoàng Thượng
o ATK com o de|a Zoeira com a de
igual ao do monstro|igual à do meme
aumenta a DEF em 500 e ela|aumenta o Tank em 500 e ele
Invoque apenas Níveis entre|Invoque apenas memes com Hype entre
\bMarque (?=os )|Selecione␠
Ofereça como Tributo monstros com Nível da mão ou do campo\. A soma dos Níveis deve ser pelo menos o Nível do monstro|Abra vaga com memes da mão ou do campo que tenham Hype. A soma do Hype deve ser pelo menos o Hype do meme
Não ofereça monstros desnecessários como Tributo|Não use memes a mais
Ofereça da mão ou do campo 1 Magikarp como Tributo para Gyarados, ou 1|Abra vaga com 1 Magikarp da mão ou do campo para Gyarados, ou com 1
Ofereça da mão ou do campo monstros cuja soma dos Níveis seja no mínimo|Abra vaga com memes da mão ou do campo com soma de Hype de no mínimo
Sem Tributos em excesso|Sem memes a mais
como matéria ou Tributo|como matéria ou para abrir vaga
ofereça como Tributo pelo menos (\d) Níveis|abra vaga com pelo menos $1 de Hype
Níveis 5 e 6 costumam exigir 1 Tributo e, a partir do 7, são 2|Com Hype 5 e 6, você costuma abrir vaga com 1 meme e, a partir do 7, com 2
Escolha os Tributos|Escolha quem abre vaga
Escolha (\d) Tributos?|Escolha $1 para abrir vaga
Escolha os monstros para oferecer como Tributo|Escolha com que memes abrir vaga
Que monstro Tiến Hoá exige como Tributo|Com que meme Tiến Hoá abre vaga
pede especificamente Magikarp como Tributo|só abre vaga com Magikarp
oferecê-lo como Tributo|abrir vaga com ele
oferecer da mão como Tributo|abrir vaga com ele da mão
Oferecer Tributo e|Abrir vaga e
Ofereça ([^.]*?) como Tributo|Abra vaga com $1
ofereça ([^.]*?) como Tributo|abra vaga com $1
oferecer ([^.]*?) como Tributo|abrir vaga com $1
antes do Tributo|antes de abrir vaga
^Invocação-Tributo$|Post abrindo vaga
^Tributo$|Abrir vaga
@^Triệu hồi thường$
^Invocação Normal$|Postar meme
@
“Invocação Normal”|“Postar meme”
Na Invocação Normal ou por Virar|Ao postar ou dar as caras
Invocação por Virar|Dar as caras
([Ff])aça a Invocação Normal d[eo] |$1aça o Post de␠
Faça o Post de |Poste␠
faça sua Invocação Normal no centro|poste no centro
Faça uma Invocação Normal para|Poste um meme para
Invoque normalmente |Poste␠
Invoque ([^.]*?) normalmente|Poste $1
invocar ([^.]*?) normalmente|postar $1
@^Gọi thường (?=[\p{Lu}“])
^Invoque (?=[\p{Lu}])|Poste␠
@
já fez a Invocação Normal|já fez seu Post
([Uu])ma só Invocação Normal|$1m só Post
([Uu])ma Invocação[- ]Normal|$1m Post
\boutra Invocação Normal|outro Post
\b([Ss])ua Invocação Normal|$1eu Post
\ba primeira Invocação Normal|o primeiro Post
\bA Invocação Normal|O Post
\ba Invocação Normal|o Post
Invocação Normal usada|Post usado
todas as Invocações Normais|todos os Posts
\bas Invocações Normais|os Posts
Invocações Normais|Posts
Invocação Normal|Post
aça a Invocação-Especial|aça a Invocação Especial
Faça a Invocação Especial de |Marque␠
Faça a Invocação Especial do |Marque o␠
faça a Invocação Especial de |marque␠
fazer a Invocação[- ]Especial de |=>|marcar␠
fazer a Invocação Especial desta carta|marcar esta carta
fazer a Invocação Especial de$|marcar
permite a Invocação[- ]Especial de |permite marcar␠
e depois (Mèo Lịch Sự) por Invocação-Especial|e depois marque $1
Invoque ([^.]*?) por Invocação Especial|Marque $1
para Invocar por Invocação-Especial|para marcar
Faça uma Invocação Especial da sua mão|Marque um meme da sua mão
para uma Invocação Especial\.|para marcar.
^Invocação Especial(?=$| •)|=>|Marcar
“Invocação Especial(?= •)|“Marcar
Invocação Especial|Marcação
Desassociar matéria( de Pilha)?|Tirar camada
desassociar matéria|tirar uma camada
Desassociar 1 matéria|Tirar 1 camada
desassocie (1|uma) matéria|=>|tire $1 camada
desassociar uma\b|tirar uma camada
1 matéria desassociada|1 camada a menos
([Gg])uarde as (duas )?matérias|$1uarde as $2camadas
sem gastar as matérias|sem gastar as camadas
As matérias ficam sob|As camadas ficam sob
posição de batalha d|modo d
sua posição de batalha|seu modo
\ba modo d|o modo d
@[Tt]hế
mudar de posição|mudar de modo
muda a posição do|muda o modo do
avaliar posições|avaliar modos
@
da Posição de Defesa para a de Ataque|do Modo Tank para o Modo Zoeira
de Defesa para Ataque|do Modo Tank para o Modo Zoeira
Mudar para Defesa|Mudar para Tank
Mudar para Ataque|Mudar para Zoeira
para (Posição de )?Defesa|para o Modo Tank
para Ataque|para o Modo Zoeira
Posição de Ataque|Modo Zoeira
Posição de Defesa|Modo Tank
\bao Ataque\b|ao Modo Zoeira
\bem [Aa]taque\b|em Modo Zoeira
\bem [Dd]efesa\b|em Modo Tank
A Defesa é válida|O Modo Tank é válido
• Ataque(?! diret)|• Zoeira
• Defesa|• Tank
^Ataque$|Zoeira
^Defesa$|Tank
Escolha Ataque, Defesa,|Escolha Zoeira, Tank,
Ao vencer um defensor|Ao vencer um meme em Modo Tank
o defensor do centro|o meme do centro em Modo Tank
defensores de ([\d.]+ e [\d.]+) DEF|defensores com $1 de Tank
@[Gg]iao tranh|[Pp]ha đánh
\b[Bb]atalha e respostas|Treta e respostas
([Nn]a|[Dd]a|[Àà]|[Aa]) [Bb]atalha|=>|$1 Treta
\bem batalha|na Treta
@
Fase de Batalha|Treta
^Fase Principal 2$|Ir ao After
“Fase Principal 2”|“Ir ao After”
para a (Fase )?Principal 2|para o After
\ba Fase Principal 2|o After
\bna Fase Principal 2|no After
Principal 1|Esquenta
Principal 2|After
Fase Principal|Fase de Posts
@[Cc]huỗi|CHUỖI|[Mm]ắt xích
\b([Dd])o último elo ao primeiro|$1a última resposta à primeira
\bO último elo é resolvido primeiro|A última resposta é resolvida primeiro
\bo último elo|a última resposta
elo resolve antes do segundo|elo resolve antes da segunda
\b([Dd])o terceiro elo|$1a terceira resposta
\bO terceiro elo|A terceira resposta
\bo terceiro elo|a terceira resposta
\bo elo\b|a resposta
1 elo resolvido|1 resposta resolvida
Novo elo|Nova resposta
\bElo\b|Resposta
\belo(?=s?\b)|resposta
Corrente|Thread
corrente|Thread
CORRENTE|THREAD
@
Armadilha de Resposta|Armadilha Ponto Final
Magia Rápida|Magia na Lata
Phép Sân|Phông Nền
Magia de Campo|Magia de Fundo
@^PHÉP SÂN$
^CAMPO$|FUNDO
@
(Magia|Armadilha) Contínua|=>|$1 24/7
@^Liên tục$
^Contínua$|24/7
@
Magia de Equipamento|Magia de Adereço
Deck Adicional|Estúdio
DECK ADICIONAL|ESTÚDIO
^ADIC\.$|ESTÚDIO
@^phụ$
^Adicional$|Estúdio
@
^Principal \{0\} / Extra|Principal {0} / Estúdio
@^Tốc độ$
^Velocidade$|Rede
@
Chân (Phải|Trái) của Vũ Công Người Brazil|=>|Đá Chân $1
Tay (Phải|Trái) của Vũ Công Người Brazil|=>|Vẫy Tay $1
(?<!Cái )(?<!Đá )Chân (?=Phải|Trái)|=>|Đá Chân␠
as duas pernas|os dois Chutes
a perna direita|o Chute Direito
o braço esquerdo|o Aceno Esquerdo
Quebrar o Selo|Quebrar a Internet
\bSelo\b|Quebra-Internet
\bSELO\b|QUEBRA-INTERNET
\bos seis fragmentos|as seis partes
\bOs seis fragmentos|As seis partes
\b([Oo])s 6 fragmentos (.*)reunidos|$1s 6 partes $2reunidas
\bOs (?=6 partes)|As␠
\bos 6 fragmentos|as 6 partes
\bOs 6 fragmentos|As 6 partes
(6 partes .*ou) virados|$1 viradas
um fragmento do Quebra-Internet para buscar outro|uma parte do Quebra-Internet para buscar outra
OS SEIS FRAGMENTOS|AS SEIS PARTES
SEIS FRAGMENTOS REUNIDOS|SEIS PARTES REUNIDAS
SEIS FRAGMENTOS(.*)INCLUÍDOS|SEIS PARTES$1INCLUÍDAS
Fragmento|Parte
as seis peças|as seis partes
@[Mm]ảnh
([Pp])eça(?=s?\b)(?! decisiva)|$1arte
@
([Dd])ano perfurante|$1ano Fura-Tank
^Perfuração$|Fura-Tank
ATK e DEF|ATK e Tank
(gato|monstro|boy|X6|Magikarp|um|é) de ([\d.]+) ATK|=>|$1 com $2 de Zoeira
é com (?=[\d.]+ de Zoeira)|é de␠
(\d|\}) ATK|=>|$1 de Zoeira
([+−])(\S+) de Zoeira|$1$2 Zoeira
(\d|\}) DEF|=>|$1 de Tank
^ATK(?= |\)|\.|,)|=>|de Zoeira
^Nenhum LP deixado$|SEM FÃS
^SEM ATK$|NÃO ATACA
^ATK$|ZOEIRA
compare os ATK|compare a Zoeira
\bO ATK|A Zoeira
\bo ATK|a Zoeira
\bdo ATK|da Zoeira
\bseu ATK|sua Zoeira
ATK|Zoeira
^DEF\.|de Tank.
^DEF$|TANK
DEF BAIXADA|TANK BAIXADO
DEF • BAIXA|TANK • BAIXADO
\ba DEF|o Tank
DEF|Tank
\bLP\b|Fãs
Os Níveis (?=\d)|Os Hypes␠
os Níveis (?=\d)|os Hypes␠
Os Níveis dos dois somam|O Hype dos dois soma
Os Níveis somam|O Hype soma
cujos Níveis somam|cujo Hype soma
Os Níveis (.*?)devem|O Hype $1deve
soma dos Níveis|soma do Hype
Que Níveis você|Que Hype você
Escolha Níveis entre|Escolha um Hype entre
Se os Níveis forem todos diferentes|Se cada um tiver um Hype diferente
Se os Níveis forem diferentes|Se o Hype for diferente
Os Níveis (?=maiores)|Os Hypes␠
Se faltarem Níveis|Se faltar Hype
Níveis diferentes|Hype diferente
os (\d) Níveis|os $1 de Hype
(\d) Níveis|$1 de Hype
\bos Níveis|o Hype
dupla de Níveis|dupla de Hypes
Níveis|Hype
\bNÍVEL\b|HYPE
Nível|Hype
@\b[Hh]ạng\b
\bClasse\b|Peak
@
Monstro|Meme
monstro|meme",
            // fr
@"@summon
fusionnez les deux monstres sur le Terrain avec|faites un Montage avec les deux monstres sur le Terrain et
fusionnez trois|faites un Montage avec trois
avant la fusion des monstres|avant le Montage
cette [Ff]usion directe|ce Montage direct
après la [Ff]usion|après le Montage
(Matériels?|zone|flèches) (Fusion|Synchro|Xyz|Lien)|=>|$1 de $2
Fusionnez-les|Faites-en un Montage
Fusionnez|Faites un Montage avec
\bLa Fusion directe|Le Montage direct
\bune Fusion|un Montage
Fusion|Montage
\bà la Synchro|au Remix
\bLa Synchro|Le Remix
\bla Synchro|le Remix
\bune Synchro|un Remix
Synchros?|Remix
\bEn Xyz|Pour une Pile
\bun Xyz|une Pile
\ble Xyz|la Pile
\bdu Xyz|de la Pile
\bCe Xyz|Cette Pile
Xyz|Pile
Rituel(le)?|Script
\bLien (?=\d)|Groupe x
\bLien|Groupe
Pendule|Spam
Syntoniseurs?|DJ
SYNTONISEUR|DJ
\b([Ll])[’']Échelle|$1a Borne
\bd[’']Échelle|de Borne
Échelle|Borne
échelle|borne
@
Utilisez une zone partagée ou indiquée par votre Groupe|Utilisez une zone partagée ou une zone de votre Groupe
Les alliés pointés par cette carte gagnent|Les alliés du Groupe gagnent
Toute votre ATK sera déduite|Tout votre Clash sera déduit
augmentez-la à cette valeur|augmentez-le à cette valeur
inférieure à la plus haute ATK|inférieur au plus haut Clash
son ATK est inférieure|son Clash est inférieur
Son ATK élevée|Son Clash élevé
ATK décroissante|Clash décroissant
celle de Hoàng Thượng à|celui de Hoàng Thượng à
l’ATK à celle de|le Clash à celui de
Choisissez Attaque, Défense,|Choisissez Clash, Cran,
inflige des dégâts aux LP|fait perdre des Fans à l’adversaire
points de vie \(LP\)|Fans
la valeur d’attaque \(ATK\)|le Clash
NO LP LEFT|PLUS DE FANS
ATK BLOQ\.|ATT. BLOQ.
donc pas de soin|donc rien à récupérer
le défenseur central|le mème central en mode Cran
Magikarp de 0 ATK en|Magikarp (0 de Clash) en
troisième Maillon passe avant le deuxième|troisième Maillon passe avant la deuxième
@^Gọi thường
^Invoquez (?![Nn]ormalement)|Postez␠
@
Faites une Invocation Normale pour|Postez un mème pour
À l’Invocation Normale ou Flip|Au Post ou au Face Reveal
Invocation Normale ou Pose|Post face recto ou verso
invoquer normalement ou poser un monstre une|poster un mème, face recto ou verso, une
invoquer normalement ou poser|poster
Invocations Normales ou poses de monstres|Posts de mèmes
Invocations Normales restantes|Posts restants
Invocations Normales|Posts
^Invocation Normale$|Poster un mème
« Invocation Normale »|« Poster un mème »
Invocation Normale utilisée|Post utilisé
Invoquez [Nn]ormalement|Postez
invoquer normalement|poster
une Invocation Normale|un Post
Une seule Invocation Normale|Un seul Post
une seule Invocation Normale|un seul Post
une autre Invocation Normale|un autre Post
première Invocation Normale|premier Post
l’Invocation Normale restante|le Post restant
l’Invocation Normale offerte|le Post offert
de l’Invocation Normale|du Post
d’Invocation Normale|de Post
l’Invocation Normale|le Post
L’Invocation Normale|Le Post
Invocation Normale|Post
Poser en Défense|Poster face verso
1 monstre posé face verso|1 mème posté face verso
Invocation Flip|Face Reveal
pouvez faire une Invocation Spéciale depuis|pouvez taguer un mème depuis
Cimetière pour une Invocation Spéciale\.|Cimetière pour un Tag.
pour Invoquer Spécialement\.|pour un Tag.
^Invocation Spéciale(?= •|$)|=>|Taguer
« Invocation Spéciale|« Taguer
Faites une Invocation Spéciale de|Taguez
faites l’Invocation Spéciale de|taguez
faire une Invocation Spéciale de|taguer
permet l’Invocation Spéciale de|permet de taguer
d’Invoquer Spécialement|de taguer
Invoquer Spécialement|taguer
(?<=, )Invoquez Spécialement|taguez
Invoquez Spécialement|Taguez
puis Spécialement (?=\p{Lu})|puis taguez␠
Toute Invocation Spéciale|Tout Tag
d’Invocation Spéciale|de Tag
l’Invocation Spéciale|le Tag
L’Invocation Spéciale|Le Tag
Invocation Spéciale directe|Tag direct
Invocation Spéciale|Tag
Si vous utilisez cette carte face recto comme Matériel ou Sacrifice|Si cette carte face recto sert de Matériel ou est dégagée
Aucun Sacrifice superflu|Ne dégagez aucun mème superflu
Magikarp comme Sacrifice|de dégager Magikarp
le Sacrifice se fera|dégagez-le
avant le Sacrifice|avant qu’un mème soit dégagé
1 Sacrifice aux Niveaux 5 et 6|dégager 1 mème aux Buzz 5 et 6
exige des Sacrifices totalisant|exige de dégager des mèmes totalisant
Choisissez les Sacrifices|Choisissez les mèmes à dégager
Choisissez (\d) Sacrifices?|Choisissez $1 mème à dégager
Invocation Sacrifice|Dégager et poster
Sacrifier et Poser|Dégager et poster verso
Sacrifice|Dégager
Sacrifie|Dégage
sacrifie|dégage
pour détacher un Matériel|pour dépiler une carte
Détacher un Matériel( de Pile)?|=>|Dépiler une carte
Détacher (\d) Matériel|Dépiler $1 carte
(\d) Matériel détaché|$1 carte dépilée
détachez (\d) Matériel|dépilez $1 carte
détachez un Matériel|dépilez une carte
détachez-en un|dépilez-en une
Les Matériels restent sous|Les cartes de Pile restent sous
@(Để dành|Dành|[Gg]iữ|[Gg]iữ hai|giữ cả hai) nguyên liệu( cho| để tăng|\.)
(Gardez les|gardant les) (deux )?Matériels|=>|$1 $2cartes de Pile
@
^Phase Principale 2$|Passer au Débrief
« Phase Principale 2 »|« Passer au Débrief »
la Phase Principale 2|le Débrief
à le (Débrief|Remix)|=>|au $1
en (Phase )?Principale 2|=>|au Débrief
Principale 1|Échauffement
Principale 2|Débrief
Phase Principale|Phase de Post
^Attente •|Début •
^Attente$|Début
^Passer au combat$|Guerre des Coms
« Passer au combat »|« Guerre des Coms »
Passez au [Cc]ombat|Lancez la Guerre des Coms
@[Gg]iao tranh
Combat et ripostes|Coms et ripostes
Pas de combat|Pas de Guerre des Coms
[Ll]e combat est fini|la Guerre des Coms est finie
en combat|pendant la Guerre des Coms
Le combat|La Guerre des Coms
le combat|la Guerre des Coms
@
[Pp]hase de [Cc]ombat|Guerre des Coms
La Chaîne se résout du dernier maillon au premier|Le Thread se résout de la dernière Réponse à la première
Chaîne de quatre maillons|Thread de quatre Réponses
[Ff]ormation de la Chaîne|Formation du Thread
FORMATION DE LA CHAÎNE|FORMATION DU THREAD
RÉSOLUTION DE LA CHAÎNE|RÉSOLUTION DU THREAD
DÉBUT DE LA CHAÎNE|DÉBUT DU THREAD
CHAÎNE FERMÉE|THREAD FERMÉ
CHAÎNE|THREAD
Début de chaîne|Début du Thread
de la Chaîne|du Thread
la Chaîne résolue|le Thread résolu
Chaîne (résolu|terminé)e|=>|Thread $1
une Chaîne|un Thread
cette Chaîne|ce Thread
La Chaîne|Le Thread
la Chaîne|le Thread
Chaîne|Thread
([Ll])e dernier maillon|$1a dernière Réponse
([Ll])e troisième Maillon|$1a troisième Réponse
du troisième Maillon|de la troisième Réponse
1 maillon résolu|1 Réponse résolue
Nouveau maillon|Nouvelle Réponse
le maillon|la Réponse
[Mm]aillon|Réponse
^Vitesse$|Réseau
Magie Jeu-Rapide|Magie Tac au Tac
Contre-Piège|Piège Dernier Mot
Magie de Terrain|Magie Décor
@^PHÉP SÂN
TERRAIN|DÉCOR
@
(Magie|Piège) Continue?|=>|$1 24/7
@^Liên tục$
Continue|24/7
@
Magie d’Équipement|Magie Accessoire
Extra Deck|Atelier
EXTRA( DECK)?|=>|ATELIER
\bExtra\b|Atelier
(?<!Cái )Chân (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Đá Chân $1
Tay (Phải|Trái) của Vũ Công Người Brazil|=>|Vẫy Tay $1
la jambe droite, X4|Đá Chân Phải, X4
le bras gauche, X3|Vẫy Tay Trái, X3
les deux jambes|les deux morceaux
Frigo Camelo \(Phép Sân\)|Frigo Camelo (Phông Nền)
Briser le [Ss]ceau|Casser le Net
[Ss]ceau\b|Casse-Net
SCEAU|CASSE-NET
FRAGMENTS|MORCEAUX
([Ff])ragments|=>|morceaux
Fragment|Morceau
fragment|morceau
@\b[Mm]ảnh\b
une autre pièce|un autre morceau
[Uu]ne pièce|un morceau
les pièces face recto pour chercher les suivantes|les morceaux face recto pour chercher les suivants
@
([Dd]égâts|[Dd]ommages) perçants|=>|$1 Perce-Cran
Perçant|Perce-Cran
de la Défense à l’Attaque|du mode Cran au mode Clash
La Défense convient|Le mode Cran convient
deux défenseurs|deux mèmes en mode Cran
un défenseur|un mème en mode Cran
en ([Pp]osition d’)?Attaque|=>|en mode Clash
en attaque(?! directe)|en mode Clash
en Position de Défense|en mode Cran
en [Dd]éfense|en mode Cran
sa position de combat|son mode
la position de combat|le mode
(change|Changez) la position d(u|e)\b|=>|$1 le mode d$2
[Cc]hanger de position|changer de mode
(^|• )Attaque(?= »|$)|=>|$1Clash
(^|• )Défense(?= »|$)|=>|$1Cran
DÉF CACHÉE|CRAN CACHÉ
DÉF\b|CRAN
([+−]\d+|\+\{1\}|^\{0\} • \{1\}|bonus de \d+) ATK|=>|$1 Clash
(\d|\}) ATK et DEF|=>|$1 de Clash et de Cran
(\d|\}) ATK\b|=>|$1 de Clash
(\d|\}) DEF\b|=>|$1 de Cran
^( *)ATK(?=[.,)]| et)|=>|$1de Clash
^( *)DEF\.|$1de Cran.
ATK actuelle|ATK actuel
à la plus haute ATK|au plus haut Clash
à la plus faible ATK|au plus faible Clash
de l’ATK|du Clash
d’ATK|de Clash
à l’ATK|au Clash
l’ATK|le Clash
L’ATK|Le Clash
une ATK|un Clash
ATK|Clash
la DEF|le Cran
sa DEF|son Cran
DEF\b|Cran
([Aa])ucun LP|$1ucun Fan
(?<!\d)0 LP|0 Fan
\bLP\b|Fans
(\d) Niveaux|$1 de Buzz
(?<=eux |ois )Niveaux (?=\d)|=>|mèmes de Buzz␠
([Uu]n|autre) Niveau (?=\d)|=>|$1 mème de Buzz␠
Niveaux?|Buzz
Niv\.|Buzz
NIVEAU|BUZZ
Rang\b|Peak
Monstre|Mème
monstre|mème",
            // de
@"@summon
fusionierst du|montierst du
Skalenwerte setzen die Grenzen|Grenzwerte legen den Bereich fest
Für Fusion\b|Für eine Montage
Synchro(?= benötigt| erfordert)|=>|Ein Remix
(für|auf) Synchro\b|=>|$1 einen Remix
für Xyz(?= BD)|für das Stapelmonster
([Ff])ür Xyz|$1ür einen Stapel
([kd]ein) Link\b|$1e Gruppe
([Dd])er Link(?= )|$1ie Gruppe
Ist Link\b|Ist eine Gruppe
Link nutzt|Eine Gruppe nutzt
außer Link\b|außer einem Gruppenmonster
Link und\b|Gruppen und
Linkzahl|Gruppengröße
Mit Link (\d)|Mit der Gruppe x$1
(für|eschwöre) Link (\d)(?= \p{Lu})|=>|$1 die Gruppe x$2
(für|eschwöre) Link (\d)|=>|$1 eine Gruppe x$2
Fusioniere|Montiere
Fusions?|Montage
Synchro|Remix
Xyz-M|Stapelm
Xyz-K|Stapelk
Xyz-B|Stapelb
Xyz|Stapel
Ritual|Skript
Link-(\d)|Gruppe-x$1
Link (\d)|Gruppe x$1
Link(?!s\b|e)(?=[a-z])|=>|Gruppen
\bLink\b|Gruppe
Pendelm|Spam-M
Pendel|Spam
Empfängers|DJs
(zwei|beide|sind) Empfänger|=>|$1 DJs
Empfänger|EMPFÄNGER|=>|DJ
Skalenwert|Grenzwert
Skal[ae]|Grenze
skal[ae]|grenze
@
500 zusätzliche (ATK|DEF)|=>|500 $1 mehr
mit 600 zusätzlichen ATK|mit 600 ATK mehr
Beschwöre Cheems als Spezialbeschwörung neben Không Gì Mạnh Hơn Gia Đình|Tagge Cheems neben Không Gì Mạnh Hơn Gia Đình rein
Nutze eine gemeinsame Zone oder eine, auf die deine Gruppe zeigt\. Verbündete, auf die diese Karte zeigt,|Nutze eine gemeinsame Zone oder deine Gruppenzone. Verbündete in der Gruppe
dorthin, wo die Gruppe hinzeigt|in die Gruppenzone
haben einen Rang statt einer Stufe|haben Peak statt Hype
Drei auf Stufe 2|Dreimal Hype 2
Bei LP-Schaden am Gegner erhältst|Kostet es den Gegner Fans, erhältst
erleidet der Gegner LP-Schaden|verliert der Gegner Fans
zur LP-Heilung|zum Fan-Zuwachs
Welches Monster musst du für Tiến Hoá als Tribut anbieten, um|Welches Meme lässt du für Tiến Hoá Platz machen, um
Du musst 1 Monster als Tribut anbieten|1 Meme muss Platz machen
Du musst 2 Monster als Tribut anbieten|2 Memes müssen Platz machen
• Biete 1 Monster als Tribut an|• 1 Meme macht Platz
• Biete 2 Monster als Tribut an|• 2 Memes machen Platz
die du beim Auflösen des Skriptzaubers als Tribut anbietest|die beim Auflösen des Skriptzaubers Platz machen
Diesmal bietest du es vom Feld als Tribut an|Diesmal macht es vom Feld aus Platz
Biete ([^.]+?) als Tribut (für [^.]+?) an\.|Lass $1 $2 Platz machen.
Biete ([^.]+?) als Tribut an|Lass $1 Platz machen
biete ([^.]+?) als Tribut an|lass $1 Platz machen
als Tribut anbieten|Platz machen lassen
Tribut anbieten und|Platz machen und
vor dem Tribut|vor dem Platzmachen
Tributbeschwörung|Platzmacher-Post
^Tribut$|Platz machen
Tribute?\b|Platzmacher
eine Normalbeschwörung oder kannst ein Monster verdeckt setzen|einen Post, offen oder verdeckt
Normalbeschwörung oder Setzen|Offen oder verdeckt posten
Normalbeschwörungen oder Möglichkeiten zum Setzen|Posts
normalbeschwören oder setzen|posten
Bei Normal- oder Flippbeschwörung und freier Zone|Beim Posten oder Aufploppen mit freier Zone
Bei Normal- oder Flippbeschwörung|Beim Posten oder Aufploppen
Flippbeschwörung|Aufploppen
normalbeschworen|gepostet
„Normalbeschwörung“|„Posten“
Beschwöre Stufe 4 normal|Poste ein Meme mit Hype 4
Beschwöre normal,|Poste ein Meme,
Beschwöre ([^.]+?) als Normalbeschwörung|Poste $1
Beschwöre ([^.]+?) normal(?=[ .,])|Poste $1
Verdeckt verteidigen|Verdeckt posten
1 Monster verdeckt in Verteidigungsposition gesetzt|1 Meme verdeckt im Chill-Modus gepostet
@^(Tìm Mèo “Hả\?” và g|G)ọi thường
^Beschwöre\b|Poste
@^Gọi đặc biệt Sì Trét
^Beschwöre|Tagge
@^Triệu hồi thường$
Normalbeschwörung|Posten
@
Deine erste Normalbeschwörung hast|Deinen ersten Post hast
Mit nur einer Normalbeschwörung|Mit nur einem Post
Keine Normalbeschwörung mehr|Kein Post mehr
Deine Normalbeschwörung|Dein Post
Die Normalbeschwörung|Der Post
Eine Normalbeschwörung|Ein Post
ohne weitere Normalbeschwörung|ohne weiteren Post
eine (weitere|zusätzliche) Normalbeschwörung|=>|einen $1n Post
die (zusätzliche|letzte) Normalbeschwörung|=>|den $1n Post
eine Normalbeschwörung|einen Post
die Normalbeschwörung|den Post
Normalbeschwörungen|Posts
Normalbeschwörung|Post
, dann Mèo Lịch Sự als Spezialbeschwörung| und tagge Mèo Lịch Sự rein
als Spezialbeschwörung (von der Hand holen|rufen)|=>|$1
von der Hand holen(?=\. Es erreicht)|von der Hand reintaggen
So kannst du Cheems rufen|So kannst du Cheems reintaggen
per Spezialbeschwörung aus der Hand rufen|aus der Hand reintaggen
per Spezialbeschwörung aus der Hand zu rufen|aus der Hand reinzutaggen
als Spezialbeschwörung in Zone 4 zu holen|in Zone 4 reinzutaggen
als Spezialbeschwörung zu holen|reinzutaggen
Hol Cheems per Spezialbeschwörung|Tagge Cheems
Beschwöre ([^.]+?) als Spezialbeschwörung (links von A|direkt links von RL12|links|rechts)(?=\.)|=>|Tagge $1 $2 rein
Beschwöre ([^.]+?) als Spezialbeschwörung(?= in | neben )|=>|Tagge $1
beschwöre ([^.]+?) als Spezialbeschwörung(?= in )|tagge $1
und dann ([^.]+?) als Spezialbeschwörung von der Hand(?=\.)|und tagge dann $1 von der Hand rein
Beschwöre ([^.]+?) als Spezialbeschwörung|Tagge $1 rein
beschwöre ([^.]+?) als Spezialbeschwörung|tagge $1 rein
spezialbeschwören|reintaggen
1 direkte Spezialbeschwörung|1 direktes Reintaggen
für (die|eine) Spezialbeschwörung(?=\.)|=>|zum Reintaggen
für die Spezialbeschwörung|fürs Reintaggen
Du kannst eine Spezialbeschwörung von der Hand durchführen|Du kannst von der Hand reintaggen
dir eine Spezialbeschwörung|dir das Reintaggen
die gegnerische Spezialbeschwörung|das gegnerische Reintaggen
die Spezialbeschwörung|das Reintaggen
Die Spezialbeschwörung|Das Reintaggen
Jede Spezialbeschwörung|Jedes Reintaggen
Spezialbeschwörung dank|Reingetaggt dank
Spezialbeschwörung|Reintaggen
1 Material abgehängt|1 Schicht abgeworfen
1 Material abhängen|1 Schicht abwerfen
ein Material abhängen|eine Schicht abwerfen
Hänge ein Material ab|Wirf eine Schicht ab
(Stapelm|M)aterial abhängen|=>|Schicht abwerfen
zum Abhängen von Material|zum Abwerfen einer Schicht
beide Materialien(?= zu behalten| auf, um)|=>|beide Schichten
(Hebe|Spare) das Material|=>|$1 die Schichten
Das Material bleibt|Die Schichten bleiben
Standby • Effekte zu Beginn des Zugs auflösen|Zugstart • Effekte auflösen
Standby|Zugstart
@^Sang Chính 2$
Hauptphase 2|Zum Cooldown
@
„Hauptphase 2“|„Zum Cooldown“
zur Hauptphase 2|zum Cooldown
In Hauptphase 2|Im Cooldown
bist in Hauptphase 2|bist im Cooldown
in Hauptphase 2|in den Cooldown
Hauptphase 2|Cooldown
^Hauptphase 1$|Warm-up
Hauptphase|Posting-Phase
Sobald du eine Kampfphase hast|Sobald du in den Beef darfst
Die Kampfphase gibt es|Den Beef gibt es
Die Kampfphase|Der Beef
keine Kampfphase|keinen Beef
die gegnerische Kampfphase|den gegnerischen Beef
die Kampfphase|den Beef
[Zz]ur Kampfphase|Zum Beef
Kampfphase|Beef
in den Kampf(?=[ .])|in den Beef
([Ii])m Kampf(?=[ ,])|$1m Beef
Kampf und Reaktion|Beef und Reaktion
Reaktionskette|Kette
REAKTIONSKETTE|REPLY-THREAD
KETTENAUFBAU|THREAD-AUFBAU
KETTE BEGINNEN|THREAD STARTEN
KETTE|THREAD
Kombo-Verlängerung|Thread-Verlängerung
Kettenstart|Thread-Start
Konterkette|Konter-Thread
Kettenglieder|Replys
Kettenglied|Reply
letzten Glied|letzten Reply
Das dritte Glied|Das dritte Reply
Aufgelöste Kette|Aufgelösten Thread
Ende der Kette|Ende des Threads
mit der die Kette|mit der der Thread
in der Kette|im Thread
in einer Kette|in einem Thread
diese Kette|diesen Thread
Die Kette|Der Thread
die Kette|den Thread
\bKette\b|Thread
Konterfalle|Basta-Falle
Schnellzauber|Clapback-Zauber
@^PHÉP SÂN$
FELD|KULISSE
@
(Spielfeld|Feld)zauber|=>|Kulissenzauber
Frigo Camelo \(Phép Sân\)|Frigo Camelo (Phông Nền)
[Pp]ermanente[rn]? (?=Zauber|Falle)|=>|24/7-
@^Tốc độ$
Tempo|Netz
@
@^Liên tục$
Permanent|24/7
@
Ausrüstungszauber|Requisitenzauber
Extra-Deck|Studio
EXTRA DECK|STUDIO
Das Extra Deck braucht|Memes aus dem Studio brauchen
Extra Deck|Studio
/ Extra \{|/ Studio {
@^PHỤ$
EXTRA|STUDIO
@
Siegelteil|Crash-Teil
Siegel brechen|Internet-Crash
Teile des Siegels|Teile des Internet-Crashs
für das Siegel|für den Internet-Crash
Für das Siegel|Für den Internet-Crash
durch das vollständige Siegel|durch den vollständigen Internet-Crash
Auch das Siegel|Auch der Internet-Crash
DAS SIEGEL|DER CRASH
SIEGELTEILE|CRASH-TEILE
SIEGEL|CRASH
Siegelcode|Crash-Code
Siegeldeck|Crash-Deck
Siegelmonster|Crash-Monster
Siegel|Crash
das rechte Bein X4|Đá Chân Phải (X4)
den linken Arm X3|Vẫy Tay Trái (X3)
beide Beine auf dem Feld|beide Kicks auf dem Feld
(?<!Cái )(?<!Đá )\bChân (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Đá Chân $1
(?<!Vẫy )\bTay (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Vẫy Tay $1
aus der Verteidigungsposition in die Angriffsposition|aus dem Chill-Modus in den Diss-Modus
von Verteidigung zu Angriff|vom Chill-Modus in den Diss-Modus
In Verteidigung wechseln|In den Chill-Modus
In Angriff wechseln|In den Diss-Modus
in verdeckte Verteidigungsposition|verdeckt in den Chill-Modus
auch die Verteidigungsposition|auch der Chill-Modus
Richtig! Verteidigungsposition|Richtig! Der Chill-Modus
verteidigt in Zone 1|geht in Zone 1 in den Chill-Modus
ein verteidigendes Monster|ein Meme im Chill-Modus
([Zz]winge|[Zz]wingt|zwang|[Bb]ringe?|wechsle|wurde)( [^.]*?)? in Verteidigung(sposition)?|=>|$1$2 in den Chill-Modus
in Verteidigung zu zwingen|in den Chill-Modus zu zwingen
@^về thế thủ\.$
in Verteidigungsposition|in den Chill-Modus
@
in Verteidigung(sposition)?|im Chill-Modus
trotz Verteidigung|trotz Chill-Modus
(Wechsle mit Mèo Chất Lỏng|automatisch) in Angriffsposition|=>|$1 in den Diss-Modus
wechselt zurück in Angriff|wechselt zurück in den Diss-Modus
in Angriffsposition|im Diss-Modus
Wähle Angriff, Verteidigung|Wähle Diss, Chill
die Kampfposition|den Modus
seine Kampfposition|seinen Modus
die Position(?= wechseln| des stärksten)|=>|den Modus
Positionen und Kombinationen|Modus und Kombinationen
^Verteidigungsposition$|Chill-Modus
^Angriffsposition$|Diss-Modus
Verteidigung(?!\p{L})|Chill
@Công|công
• Angriff|• Diss
^Angriff$|Diss
@
die Angriffsstärke \(ATK\)|der Diss
Deine volle ATK|Dein voller Diss
Liegen die ATK beim|Liegt der Diss beim
erhöhe sie auf diesen Wert|erhöhe ihn auf diesen Wert
Die ATK steigen von 2\.400 auf 2\.700 und erreichen die von|Der Diss steigt von 2.400 auf 2.700 und erreicht den von
Die ATK von ([^.]+?) steigen|Der Diss von $1 steigt
die ATK auf 1\.800 und die von|den Diss auf 1.800 und den von
steigen die (ATK|DEF)|=>|steigt der $1
sinken die (ATK|DEF)|=>|sinkt der $1
^ATK steigen|Diss steigt
800 sind die ATK|800 ist der Diss
300 sind die überschüssigen ATK|300 ist der überschüssige Diss
verursacht die überschüssige ATK|verursacht der überschüssige Diss
die Hälfte der ATK|die Hälfte vom Diss
die Differenz der ATK|die Differenz beim Diss
(mit|unter) den (höchsten|niedrigsten) ATK|=>|$1 dem $2 Diss
mit den ATK deiner|mit dem Diss deiner
die ATK mit denen von|den Diss mit dem von
seine hohen ATK|seinen hohen Diss
(sein|ihr|dein)e ATK|=>|$1en Diss
seiner DEF|seinem Chill
Höchste ATK|Höchster Diss
höhere ATK|höheren Diss
die ursprünglichen ATK|den ursprünglichen Diss
die Grund-ATK|Grund-ATK
die ATK und DEF|Diss und Chill
die ATK(?!-)|den Diss
die DEF|den Chill
durchschlagende[mn] Schaden|Chill-Killer-Schaden
Durchschlag|Chill-Killer
ATK|Diss
DEF|Chill
Deine LP sind voll|Deine Fans sind vollzählig
Lebenspunkten? \(LP\)|Fans
KEINE LP|KEINE FANS
\bLP-|Fan-
\bLP\b|Fans
Die Stufen 2 und 4 deiner|Hype 2 und 4 deiner
(Stapelmonster) (des Rangs|mit Rang) (\d)|=>|$1 mit Peak $3
Rang\b|Peak
der Stufe (1–4) mit anderem Code|mit Hype $1 und anderem Code
der Stufe (1–4) mit anderer ID|mit Hype $1 und anderer ID
Stufe 4 oder niedriger|Stufe 4 oder weniger
Monstern der Stufen? (\d)(?! bis)|Hype-$1-Memes
Monstern der Stufen (?=\d bis)|Memes von Hype␠
derselben Stufe|mit demselben Hype
gleicher Stufe|mit gleichem Hype
dieselbe Stufe|denselben Hype
mit einer Stufe|mit einem Hype
mit Stufen? (?=\d)|mit Hype␠
auf Stufe (?=\d)|mit Hype␠
Stufensumme|Hype-Summe
Zielstufe|Ziel-Hype
Monsterstufe|Meme-Hype
von der Meme-Hype|vom Meme-Hype
muss der Stufe des|muss dem Hype des
Die Stufen des Materials müssen|Der Hype des Materials muss
Die Stufen der offenen Monster müssen die|Der Hype der offenen Monster muss den
Die Stufen der beschworenen Monster müssen|Der Hype der beschworenen Monster muss
Ihre Stufen ergeben|Ihr Hype ergibt
Die Stufen sind verschieden|Der Hype ist verschieden
Sind die Stufen verschieden|Ist der Hype verschieden
Bei lauter verschiedenen Stufen|Bei lauter verschiedenem Hype
zwei verschiedene Stufen|zwei Memes mit verschiedenem Hype
Fehlen Stufen|Fehlt Hype
genau die fehlenden Stufen|genau den fehlenden Hype
genau die 2 fehlenden Stufen|genau den fehlenden Hype 2
genau die 6 Stufen|genau Hype 6
den 4 Stufen auf|Hype 4 auf
nun 7 Stufen|nun Hype 7
mindestens 6 Stufen|mindestens Hype 6
addierst du Stufen|addierst du Hype
Welche Stufen|Welchen Hype
sind die Stufen (?=\d)|ist Hype␠
[Dd]ie Stufen? (?=\d)|Hype␠
Die Stufe passt|Der Hype passt
die Stufe des|den Hype des
Höchste Stufe|Höchster Hype
Beschwöre nur Stufen zwischen|Beschwöre nur Memes mit Hype zwischen
der Stufen?(?= [\d{]|$)|=>|mit Hype
STUFE|HYPE
(?<!Hohe )Stufen?\b|Hype
Hauptmonsterzonen|Haupt-Meme-Zonen
Monster(zone|reihe)|Meme-$1
Meme-zone|Meme-Zone
Meme-reihe|Meme-Reihe
Monsterbeschwörung|Meme-Beschwörung
(Montage|Remix|Stapel|Skript|Gruppen|Effekt)monster|=>|$1-Monster
^((?:[A-Z][a-z]+-)?)Monster(?=$| betritt| kommt| ohne| wählen| auf dem| in$| in geteilter)|=>|$1Meme
([^ ]es) ((?:[A-Z][A-Za-z0-9-]*-)?)Monster\b|$1 $2Meme
\b([Dd]as|[Ee]in|[Kk]ein|[Dd]ein|[Dd]em|[Ee]inem|[Bb]eim|jedes)((?: [a-zäöüß]+en?)*) ((?:[A-Z][A-Za-z0-9-]*-)?)Monster\b|$1$2 $3Meme
(\b1|gelegte|gelegte passende) ((?:Main-Deck-)?)Monster\b|=>|$1 $2Meme
Monster[ns]?\b|Memes",
            // it
@"@summon
Fondi un mostro in mano con|Fai un Montaggio con un mostro in mano e
fondere i due mostri sul Terreno con|fare un Montaggio con i due mostri sul Terreno e
fondi tre mostri|fai un Montaggio con tre mostri
prima che i mostri si fondano|prima del Montaggio
questa Fusione diretta|questo Montaggio diretto
Synchro richiede|Un Remix richiede
Link usa una zona|Un Gruppo usa una zona
Link e zone|Gruppi e zone
([Mm]aterial[ei]) Xyz|$1 della Pila
\b([Pp]er) Xyz|$1 una Pila
\bper Link (?=\d)|per un Gruppo x
([Ee]voca|[Ee]vocare) (Synchro|Pendulum)|=>|$1 tramite $2
\bin LC1\b|per evocare LC1
\bFondili\b|Fai un Montaggio con entrambi
\bFondi\b|Fai un Montaggio con
i gruppi di materiali|le combinazioni di materiali
\bla Fusione|il Montaggio
\bLa Fusione|Il Montaggio
\bla Synchro|il Remix
\buna Synchro|un Remix
\buno? Xyz|una Pila
\bl’Xyz|la Pila
\bQuesto Xyz|Questa Pila
\b(i|altri) Link\b|=>|$1 Gruppi
Fusione|Montaggio
Montaggio diretta|Montaggio diretto
Synchro|Remix
Xyz|Pila
Rituali\b|Copioni
Rituale|Copione
Pendulum|Spam
Tuner|DJ
TUNER|DJ
Scala\b|Soglia
\b[Ss]cale\b|Soglie
\bLink (?=\d)|Gruppo x
\bLink\b|Gruppo
@
Frigo Camelo \(Phép Sân\)|Frigo Camelo (Phông Nền)
(?<!Cái )\bChân (Phải|Trái)( của Vũ Công Người Brazil)?|=>|Đá Chân $1
\bTay Trái của Vũ Công Người Brazil|Vẫy Tay Trái
la gamba destra, X4|Đá Chân Phải, X4
il braccio sinistro, X3|Vẫy Tay Trái, X3
le due gambe sul|i due calci sul
^Tributo$|Fai spazio
^Evocazione tramite Tributo$|Posta facendo spazio
Scegli i Tributi|Scegli chi fa spazio
Scegli (\d) Tribut[oi]|Fai spazio con $1 meme
Offri Tributo ed Evoca|Fai spazio ed evoca
Offri Tributo e Posiziona|Fai spazio e posta coperto
prima di offrire Tributi|prima di fare spazio
Materiale o Tributo|Materiale o per fare spazio
Evocazione Normale o Posizionamento|Posta scoperto o coperto
(Offri|Devi offrire) (\d) mostr[io] come Tributo|=>|$1 con $2 meme
Offri con|Fai spazio con
Devi offrire con|Devi fare spazio con
Offri come Tributo mostri con Livello dalla|Fai spazio con meme che hanno Hype, dalla
Offri come Tributo dalla mano o dal Terreno|Fai spazio dalla mano o dal Terreno con
Offri dalla mano o dal Terreno mostri con una somma di Livelli di almeno|Fai spazio dalla mano o dal Terreno con meme per un Hype totale di almeno
Niente Tributi superflui|Niente meme di troppo
Non offrire mostri superflui come Tributo|Non usare meme di troppo per fare spazio
Scegli i mostri da offrire come Tributo|Scegli i meme che fanno spazio
Quale mostro devi offrire come Tributo con|Quale meme deve fare spazio con
Puoi offrirlo come Tributo|Può fare spazio
lo offrirai come Tributo|farà spazio
offrilo come Tributo|usalo per fare spazio
proprio Magikarp come Tributo|proprio Magikarp per fare spazio
permette di offrire Magikarp|permette di fare spazio con Magikarp
serve 1 Tributo ai Livelli 5 e 6, poi 2 dal|fai spazio con 1 meme per gli Hype 5 e 6, con 2 dal
Offri come Tributo|Fai spazio con
offri come Tributo|fai spazio con
\bOffri (.+?) come Tributo|Fai spazio con $1
\boffri (.+?) come Tributo|fai spazio con $1
@^Triệu hồi thường$
Evocazione Normale|Posta meme
@
“Evocazione Normale”|“Posta meme”
^Posiziona in Difesa$|Posta coperto
Posizionato 1 mostro coperto|Postato 1 meme coperto
All’Evocazione Normale o per Scoperta|Al Post o al Face Reveal
^Evocazione per Scoperta$|Face Reveal
fare un’Evocazione Normale o posizionare un mostro coperto|postare un meme, scoperto o coperto,
evocare normalmente o posizionare 1 mostro|postare 1 meme
Evocazioni Normali o Posizionamenti di mostri|Post
([Uu]n)a sola Evocazione Normale è bastata|$1 solo Post è bastato
([Uu]n)a sola Evocazione Normale|$1 solo Post
un’altra Evocazione Normale|un altro Post
la tua prima Evocazione Normale|il tuo primo Post
Evocazione Normale (già usat|rimast|dat|aggiuntiv)a|=>|Post $1o
Evocazioni Normali (esaurit|rimast)e|=>|Post $1i
le Evocazioni Normali|i Post
Evocazion(e Normale|i Normali)|=>|Post
Evoca Normalmente un Livello 4|Posta un meme di Hype 4
Evoca Normalmente|Posta
Evocare Normalmente|postare
@^Gọi thường [\p{Lu}“]
^Evoca |Posta␠
@[Tt]ìm Mèo “Hả\?” và gọi thường
ed evocalo|e postalo
@
effettuare l’Evocazione Speciale di questa carta|taggare questa carta
evocare questa carta dalla mano con un’Evocazione Speciale|taggare questa carta dalla mano
Evoca Cheems tramite Evocazione Speciale|Tagga Cheems
condizione di Evocazione Speciale|condizione per il Tag
^Evocazione [Ss]peciale$|Tagga
Evocazione Speciale •|Tagga •
Evocazione Speciale diretta|Tag diretto
Evocazione Speciale|Tag
Evocare Specialmente|taggare
(?<=, |i )Evoca Specialmente|=>|tagga
Evoca Specialmente|Tagga
@^Gọi đặc biệt [\p{Lu}“]
^Evoca |Tagga␠
@
[Ss]pezza il sigillo|Spaccaweb
SEI FRAMMENTI DEL SIGILLO|SEI PARTI DELLO SPACCAWEB
TUTTI E SEI I FRAMMENTI|TUTTE E SEI LE PARTI
I SEI FRAMMENTI|LE SEI PARTI
IL SIGILLO|LO SPACCAWEB
SIGILLO|SPACCAWEB
\bdel Sigillo|dello Spaccaweb
\bil Sigillo|lo Spaccaweb
Sigillo|Spaccaweb
\bun altro (frammento|pezzo)|=>|un’altra parte
Un frammento coperto|Una parte coperta
un frammento decisivo|una parte decisiva
\b([Uu])n (frammento|pezzo)|=>|$1na parte
l’ultimo pezzo|l’ultima parte
l’unico frammento scoperto|l’unica parte scoperta
([Tt])utti e (6|sei) i frammenti|=>|$1utte e $2 le parti
i pezzi scoperti per cercare i successivi|le parti scoperte per cercare le successive
Ogni frammento evocato|Ogni parte evocata
quest[oi] frammento|questa parte
quali altri frammenti|quali altre parti
\bi (sei )?frammenti|le $1parti
\bI sei frammenti|Le sei parti
\bil frammento|la parte
\bIl frammento|La parte
Frammento|Parte
frammenti|parti
@[Mm]ảnh|MẢNH
parti diversi|parti diverse
(in mano o|parti dello Spaccaweb|si trova) scopert[oi]|=>|$1 scoperte
trova scoperte|trova scoperta
nella tua mano o scoperto sul|nella tua mano o scoperta sul
arne un altro|arne un’altra
@
punti vita \(LP\)|Fan
danneggia i LP avversari|toglie Fan al rivale
^ATK$|DISS
^DEF$|SCORZA
\bATK\b|Diss
\bDEF\b|Scorza
LP ESAURITI|FAN ESAURITI
\bLP\b|Fan
[Pp]erforant[ei]|Bucascorza
“Passa in Attacco”|“Passa a Diss”
^Passa in Attacco$|Passa a Diss
^Passa in Difesa$|Passa a Scorza
da Difesa ad Attacco|da Scorza a Diss
dalla Posizione di Difesa a quella di Attacco|dal Mood Scorza al Mood Diss
in (Posizione di )?Attacco\b|in Mood Diss
in (Posizione di )?Difesa\b|in Mood Scorza
alla Difesa\b|al Mood Scorza
Scegli Attacco, Difesa|Scegli Diss, Scorza
^Attacco$|Diss
^Difesa$|Scorza
• Attacco(?! )|• Diss
• Difesa|• Scorza
DIF COPERTA|SCORZA COP.
DIF •|SCORZA •
@[Tt]hế công|[Qq]uái thủ|sang thủ
in attacco|in Mood Diss
in difesa|in Mood Scorza
batte un difensore|batte un meme in Mood Scorza
@
Mood Scorza coperta|Mood Scorza coperto
@[Tt]háo (1 |một |)nguyên liệu|Tháo Xyz|([Gg]iữ|[Dd]ành) (đủ |hai |cả hai |)nguyên liệu
Stacca Materiale|Togli strato
Stacca materiale della Pila|Togli strato
Staccato 1 Materiale|Tolto 1 strato
Stacca 1 materiale|Togli 1 strato
stacca 1 Materiale|togli 1 strato
stacca un materiale|togli uno strato
staccare il materiale|togliere uno strato
puoi staccarne uno|puoi toglierne uno
\bI Materiali restano|Gli strati restano
\bi materiali|gli strati
@
Attesa(?= •|$)|=>|Avvio
Principale 1|Riscaldamento
(Fase )?Principale 2|Dopo-Flame
Fase Principale|Fase dei Post
Comincia la battaglia|Comincia il Flame
[Ff]ase di [Bb]attaglia (avversari|terminat)a|=>|Flame $1o
[Ff]ase di [Bb]attaglia|Flame
([Aa]|[Dd]a|[Dd]e)lla [Bb]attaglia|=>|$1l Flame
(^|\. )In battaglia|=>|$1Nel Flame
\bin battaglia|nel Flame
La battaglia|Il Flame
la battaglia|il Flame
Battaglia(?= e)|Flame
@^Tốc độ$
Velocità|Rete
@
FORMAZIONE CATENA|THREAD IN CORSO
CATENA CHIUSA|THREAD CHIUSO
CATENA|THREAD
[Cc]atena in formazione|Thread in corso
[Cc]atena (risolt|conclus)a|Thread $1o
Anello della catena (?=\{)|Commento␠
Quattro anelli della catena|Quattro commenti nel Thread
[Cc]atena|Thread
\bl’anello|il commento
\banell(?=[oi]\b)|comment
Anello|Commento
Contro-Trappola|Trappola Mic Drop
Magia Rapida|Magia Blast
Magia Terreno|Magia Sfondo
(Magia|Trappola) Continua|=>|$1 24/7
Magia Equipaggiamento|Magia Accessorio
@^Liên tục$
Continua|24/7
@^PHÉP SÂN$
TERRENO|SFONDO
@
zona condivisa o indicata da un tuo Gruppo|zona condivisa o una tua Zona Gruppo
Gli alleati indicati da questa carta|Gli alleati nel gruppo
una zona Gruppo|una Zona Gruppo
EXTRA DECK|OFFICINA
^EXTRA$|OFFICINA
Aprilo a destra|Aprila a destra
\b([Dd]e|[Nn]e|[Aa]|[Dd]a|)l tuo Extra Deck|=>|$1lla tua Officina
Extra Deck avversario|Officina avversaria
L’Extra Deck dell’avversario è coperto|L’Officina dell’avversario è coperta
Extra(?= \{)|Officina
Extra Deck|Officina
Evoca Liv\.|Evoca Hype
Dal Livello (\d) al Livello (\d)|Da Hype $1 a Hype $2
dal Livello (\d) al (\d)|di Hype da $1 a $2
(\d) Livelli(?= e | già| mancanti| necessari| per)|=>|$1 di Hype
mancano Livelli|manca Hype
LIVELLO|HYPE
Livell[oi]\b(?! alto)|Hype
Rango|Picco
Mostr[oi]\b|Meme
mostr[oi]\b|meme
\b([Aa]|[Dd]a|[Dd]e|[Nn]e|[Ss]u)ll[ae] (?=(Thread|Flame|Dopo-Flame)\b)|=>|$1l␠
\bla (?=(Thread|Flame|Dopo-Flame)\b)|=>|il␠
\bLa (?=(Thread|Flame|Dopo-Flame)\b)|=>|Il␠
\b([Uu])na (?=(Thread|Flame)\b)|=>|$1n␠
\bquesta (?=Thread\b)|questo␠
\b([Aa]|[Dd]a|[Dd]e|[Nn]e|[Ss]u)ll[’'](?=(Post|Tag|Diss)\b)|=>|$1l␠
\bl[’'](?=(Post|Tag|Diss)\b)|=>|il␠
\bL[’'](?=(Post|Tag|Diss)\b)|=>|Il␠
\b([Uu])n[’'](?=(Post|Tag)\b)|=>|$1n␠
\b([Aa]|[Dd]a|[Dd]e|[Nn]e|[Ss]u)l (?=Hype\b)|=>|$1ll’
\bil (?=Hype\b)|=>|l’
\bIl (?=Hype\b)|=>|L’
\b([Aa]|[Dd]a|[Dd]e|[Nn]e|[Ss]u)i (?=Hype\b)|=>|$1gli␠
\bi (?=Hype\b)|=>|gli␠
\bI (?=Hype\b)|=>|Gli␠
\b([Aa]|[Dd]a|[Dd]e|[Nn]e|[Ss]u|)gli (?=(Fan|Diss)\b)|=>|$1i␠",
        };
        static readonly Regex quoted=new Regex("\u0002([^\u0002]*)\u0002",RegexOptions.CultureInvariant);
        static readonly (Regex gate,Regex find,string put)[][] ready=new (Regex,Regex,string)[rules.Length][];

        // The Vietnamese key decides which rules see a line. A translated line that only says
        // "connect", "adjust" or "attack" is never touched.
        public static string Apply(int language,string key,string text)
        {
            if(string.IsNullOrEmpty(text))return text;
            if(language<2&&labels.TryGetValue(key,out var label)&&(language==1||key==text))return label[2+language];
            // Old event strings can still quote the original title. Replace
            // the entire title before interpreting any part as a rule word.
            if(language==0)foreach(var row in titles.Values)text=text.Replace(row[1],row[2]);
            // languages.mjs marks the cards a line quotes. Each is one capital letter to the rules, so none reads the words of a name.
            List<string> names=null;
            if(text.IndexOf('\u0002')>=0){
                names=new List<string>();
                text=quoted.Replace(text,m=>{names.Add(m.Groups[1].Value);return ((char)('А'+names.Count-1)).ToString();});
            }
            Regex last=null;bool open=true;
            foreach(var (gate,find,put) in ready[language]??=Read(language)){
                if(gate!=last){last=gate;open=gate==null||gate.IsMatch(key);}
                // Almost every pattern misses a particular caption. On Mono an
                // unsuccessful Replace still prepares replacement bookkeeping.
                if(open&&find.IsMatch(text))text=find.Replace(text,put);
            }
            if(names!=null)for(int i=0;i<names.Count;i++)text=text.Replace(((char)('А'+i)).ToString(),names[i]);
            return text;
        }
        static (Regex,Regex,string)[] Read(int language)
        {
            var list=new List<(Regex,Regex,string)>();
            Regex gate=null;
            foreach(string row in rules[language].Split('\n')){
                string line=row.TrimEnd('\r').Replace('␠',' ');
                if(line.Length==0)continue;
                if(line[0]=='@'){
                    gate=line=="@"?null:line=="@summon"?borrowed:new Regex(line.Substring(1),RegexOptions.CultureInvariant);
                    continue;
                }
                int cut=line.IndexOf("|=>|",System.StringComparison.Ordinal),skip=4;
                if(cut<0){cut=line.LastIndexOf('|');skip=1;}
                string put=line.Substring(cut+skip);
                list.Add((gate,new Regex(line.Substring(0,cut),RegexOptions.CultureInvariant),language<2?Expand(put,language):put));
            }
            return list.ToArray();
        }
    }
}
