# Lõi luật mới của Meme Duel

Bản chốt sau khi so hai thiết kế `A-evolve.md` (sửa dần lõi cũ) và `B-new-kernel.md` (lõi mới đặt cạnh lõi cũ).

Mã luật như FET-10, TRG-6 và mã tình huống T001 đến T163 nằm trong [LUAT-DAC-TA.md](LUAT-DAC-TA.md). Các đường dẫn `judge/`, `critic/`, `B-sketch/` là bản phác dùng lúc thiết kế, không nằm trong kho; những dòng dữ liệu và phép thử cần dùng được chép vào `arena/core/src/duel/tests/`.

Nhãn dùng trong tệp:

- **[đã chạy]**: tôi đã chạy và thấy kết quả.
- **[thiết kế]**: mới viết ra, chưa có mã.
- **[ước lượng]**: tôi đoán, có nói dựa vào đâu.

---

## 1. Quyết định và lý do

**Chọn B: viết module mới `arena/core/src/duel/` trong crate `meme-duel-core`, để lõi cũ chạy nguyên cho tới ngày chuyển. Ghép vào đó tám phần tốt hơn của A.** Đây vẫn là nuôi lõi Rust đang có: cùng crate, cùng C ABI, giữ bộ sinh số ngẫu nhiên, hình học vùng Link, danh mục lá, phòng đấu và LAN.

Lý do:

1. Chuỗi bài cũ không sửa từng cửa sổ được. `resolve.rs` trộn trả phí, di chuyển lá, kích trigger và giải hiệu ứng trong cùng một dòng chảy. Lượt gọi quái nằm trong chuỗi như một mắt xích giả, và "vô hiệu kích hoạt" với "vô hiệu hiệu ứng" dùng chung một cờ. A cũng phải thay gần hết phần này, nên "sửa tại chỗ" chỉ còn là cái tên.
2. B không làm hỏng game đang chạy. Theo kế hoạch của A, học viện, album, luyện tập và cảnh mẫu tắt từ bước 3 tới bước 12. Theo B, chúng vẫn chạy bằng lõi cũ tới lúc chuyển, với hai điều kiện: dữ liệu mới nằm ở tệp riêng, và Unity đọc được cả hai dạng gói tin trong lúc chuyển (bước 19 và 23).
3. B ít đụng Codex. Mười sáu bước đầu chỉ thêm tệp mới và một dòng `pub mod duel;`.
4. B chứng minh được nhiều luật hơn bằng mã chạy thật: đáp trả đúng một chuỗi sau sự kiện (FET-10), trận đánh và Damage Step, sự kiện gom theo loạt.

| Tiêu chí | A | B | Hơn |
| --- | --- | --- | --- |
| Đúng luật | 17 phép thử đạt, chưa có đánh và đáp trả sự kiện. Sai T050 | 18 phép thử đạt, có đánh. Sai TURN-12, TRG-6 (khi CL1 không làm gì), TRG-9, NEG-7 | B, sau khi sửa |
| Rủi ro cho game đang chạy | nội dung tắt suốt 9 bước | game cũ nguyên vẹn tới lúc chuyển | B |
| Ít mã | xoá cùng số tệp cũ, thêm lớp nối tạm `Body { Old, Data }` | hai lõi song song một thời gian, xoá một lần | ngang nhau |
| Sức diễn đạt | nhiều mục tiêu, "do ai gây ra", lệnh `if`, dữ liệu lá đã rời sân | từ vựng gọn, giới hạn có số lần, chữ sinh chặt hơn | A |
| Tốc độ **[đã chạy]** | 27,7 µs mỗi câu trả lời, câu chậm nhất 4,5 ms | 18,4 µs mỗi câu, 4,1 ms mỗi ván ngẫu nhiên | B |

Bốn luật B làm sai và một luật A làm sai ở bảng trên không phải suy đoán. Tôi viết phép thử riêng trong bản sao (`judge/A`, `judge/B`) và chúng hỏng **[đã chạy]**. Mục 3 ghi cách sửa từng lỗi. Hai số tốc độ đo trên bộ bài khác nhau, và bản phác A chưa có đánh, nên chỉ nên đọc là "cùng cỡ".

**Tám phần lấy từ A**

1. Mỗi lần chọn trigger là một bước riêng, nên chạy lại ngắn và đối thủ thấy trigger đã lên chuỗi.
2. Loạt sự kiện tăng ở **mỗi** mắt xích được giải, kể cả mắt xích không làm gì.
3. Liều lượng có người nhận: `{"n":1000,"who":"both"}`. Thiếu nó thì không viết được lá gây sát thương cho cả hai.
4. Tối đa hai mục tiêu, sự kiện ghi "do ai gây ra", lệnh `if`, dữ liệu cuối cùng của lá đã trả phí, và "đối thủ không được đáp lại".
5. Số của hiệu ứng đã giải được đóng băng ngay lúc giải.
6. Câu hỏi mồi (`decoy`) trong LAN cho cả hai ghế, thay cho cờ `pace` của B. Lý do ở mục 5.4.
7. `Back` ghi vào băng như mọi câu trả lời, tối đa ba lần mỗi bước.
8. Phép thử rò tin: hai trạng thái chỉ khác ở lá kín phải cho đối thủ hai gói tin giống nhau từng byte.

---

## 2. Kiểu dữ liệu của ván đấu

Khối dưới đây đã qua trình biên dịch cùng khối ở mục 4 **[đã chạy]**. Phần thân hàm là [thiết kế].

```rust state
use crate::data::*;
use serde::{Deserialize, Serialize};

pub type Seat = u8;
/// Một lá bài vật lý, giữ nguyên cả ván. Không bao giờ gửi ra khỏi lõi.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash, Serialize, Deserialize)]
pub struct Uid(pub u16);
/// Lá đó trong một lần ở yên một chỗ. Rời chỗ là `visit` tăng, nên mục tiêu cũ tự mất hiệu lực.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash, Serialize, Deserialize)]
pub struct Obj { pub uid: Uid, pub visit: u16 }

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Inst {
    pub print: Print, pub owner: Seat, pub ctrl: Seat,
    /// Ô quái 0-4 là vùng chính, 5-6 là Extra Monster Zone.
    pub zone: Zone, pub slot: u8, pub visit: u16,
    pub up: bool, pub guard: bool,
    /// Đã từng được gọi đúng cách (REV-3).
    pub proper: bool,
    pub how: Option<How>,
    /// Được gọi đặc biệt từ vùng nào. Mất khi bị úp, còn khi chỉ bị trục xuất tạm (POS-9, POS-10).
    pub came: Option<Zone>,
    pub placed: u16, pub attacks: u8, pub turned: bool,
    /// Mỗi hiệu ứng một bit: "mỗi lượt" và "khi còn ngửa".
    pub used: u8, pub used_up: u8,
    /// Lượt này đã dùng "lần đầu bị diệt thì không bị diệt" của một hiệu ứng duy trì.
    pub saved: bool,
    /// Quái đang mang trang bị này, hoặc quái Xyz đang giữ nguyên liệu này. Là `Obj`: quái rời rồi trở lại thì là quái khác.
    pub host: Option<Obj>,
    /// Thua đòn đánh, chờ rời sân ở nhịp cuối Damage Step. Giữ chỉ số lúc tính sát thương (DMG-17).
    pub marked: Option<Seen>,
}
/// Dữ liệu cuối cùng của một lá trước khi rời chỗ.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Seen { pub obj: Obj, pub print: Print, pub ctrl: Seat, pub zone: Zone, pub up: bool, pub guard: bool, pub atk: i32, pub def: i32, pub level: i32 }

#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Player {
    /// `normal` là số lần gọi thường còn lại. `called` là tên đã gọi đặc biệt thành công trong lượt (OPT-7).
    pub lp: i32, pub normal: u8, pub called: Vec<Print>,
    pub deck: Vec<Uid>, pub hand: Vec<Uid>, pub grave: Vec<Uid>, pub out: Vec<Uid>, pub extra: Vec<Uid>,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Stage {
    Draw, Standby, Main1,
    BattleStart, BattleStep, DmgStart, DmgBefore, DmgCalc, DmgAfter, DmgEnd, BattleEnd,
    Main2, End, HandLimit, TurnEnd,
}
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Win {
    /// Việc cố định khi vào chặng: rút, tính sát thương, bỏ bài.
    Enter,
    /// Người đang lượt được làm mọi việc.
    Open,
    /// Gom trigger, bỏ cái đã hết hợp lệ.
    Check,
    /// Nhóm SEGOC 0 đến 3. Mỗi bước xếp một lá.
    Order(u8),
    Fast(Seat),
    /// Người đang lượt muốn rời chặng, đối thủ được chen.
    Closing,
    /// Cả hai đã bỏ qua mà chặng còn việc bắt buộc chưa làm (TURN-6).
    Forced,
    /// Một lượt gọi không qua chuỗi đang treo.
    Negation(Seat),
    Chain { seat: Seat, passes: u8 },
    /// Mỗi bước giải một mắt xích, từ cuối về đầu.
    Resolve,
    /// Lượt gọi đang treo hoàn tất hoặc bị huỷ.
    Land,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Why { Rule, Cost, Effect, Tribute, Material, ByBattle, ByEffect }
#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Fact {
    Moved { from: Zone, to: Zone, why: Why }, Used(Why), Summoned(How), SetDown, Flipped, Turned,
    Attack(Option<Obj>), Aimed, Beat, Fight(FightAt), Lp { seat: Seat, n: i32, battle: bool },
    Activated { link: u8 }, Resolved { link: u8, ok: bool }, Enter(Stage), Shuffled(Seat), Shown, Tossed(bool),
}
#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Event {
    /// Những việc xảy ra cùng lúc có cùng số loạt.
    pub batch: u32,
    pub card: Option<Obj>,
    /// Lá đó ngay trước khi rời chỗ. `mv()` điền, vì sau khi rời thì chủ, vùng và chỉ số đã khác.
    pub was: Option<Seen>,
    /// Lá ở đầu kia: quái đang giao chiến với nó, hoặc quái vừa được gọi bằng nó.
    pub partner: Option<Obj>,
    /// Ai gây ra: chủ mắt xích đang giải, hoặc người đánh.
    pub by: Option<Seat>,
    pub fact: Fact,
}

/// Không ghi ghế: ai đang điều khiển lá lúc `Check` thì người đó được kích hoạt (TRG-15).
#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Pending { pub src: Obj, pub effect: u8, pub batch: u32, pub cause: Vec<Obj>, pub partner: Option<Obj> }
#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Link {
    pub seat: Seat, pub src: Obj, pub print: Print, pub effect: u8, pub from: Zone,
    pub targets: [Vec<Obj>; 2], pub cause: Vec<Obj>, pub partner: Option<Obj>, pub paid: Vec<Seen>,
    /// Hai cách vô hiệu có hậu quả khác nhau (NEG-1 đến NEG-4).
    pub no_act: bool, pub no_fx: bool, pub done: bool,
    /// Nguồn đã dính vô hiệu kéo dài khi mắt xích còn chờ. Nguồn rời sân cũng không gỡ được (NEG-6).
    pub muted: bool,
}
/// Lượt gọi còn vô hiệu được. Quái chưa lên sân nằm ở `Zone::Void`; Flip Summon thì quái đã ở trên sân.
#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Try { pub card: Obj, pub seat: Seat, pub slot: u8, pub how: How, pub negated: bool }
#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Fight {
    pub from: Obj, pub to: Option<Obj>,
    /// Lúc tuyên bố: mọi quái đối thủ, các mục tiêu hợp lệ, và có được đánh trực tiếp không.
    /// Một trong ba đổi thì chọn lại mục tiêu (BAT-7, BAT-8).
    pub foes: Vec<Obj>, pub aims: Vec<Obj>, pub direct: bool,
    /// Quái đánh đã bị đổi sang thủ, bị úp hoặc đổi chủ. Quay lại như cũ cũng không cứu được đòn (BAT-12).
    pub over: bool,
}
/// Thay đổi do hiệu ứng đã giải. `give` ở đây chỉ còn số cụ thể.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
pub struct Mod {
    pub to: Obj, pub give: Give, pub until: Until, pub turn: u16, pub stamp: u32,
    /// Quái chỉ tự tăng cho chính nó: hết tác dụng khi nó bị vô hiệu (ATK-14).
    pub own: bool,
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
pub struct Bar { pub seat: Seat, pub no: No, pub from: Obj, pub until: Until, pub turn: u16 }
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
pub struct Due { pub seat: Seat, pub src: Obj, pub at: PhaseIs, pub turn: u16, pub run: Vec<Item>, pub it: Vec<Obj> }
#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Spent { pub seat: Seat, pub print: Print, pub effect: u8, pub limit: Limit }
/// splitmix64 lấy từ `lib.rs`. Nằm trong State nên chạy lại vẫn ra cùng kết quả.
#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Rng(pub u64);
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Reason { Lp, Deck, WinCard, Surrender, Aborted }

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
pub struct State {
    pub rng: Rng, pub turn: u16, pub active: Seat, pub stage: Stage, pub win: Win,
    pub p: [Player; 2], pub cards: Vec<Inst>,
    pub batch: u32, pub stamp: u32,
    /// Loạt mới nhất đã được đem ra hỏi, và các sự kiện chưa ai được hỏi (FET-10).
    pub offered: u32, pub fresh: Vec<Event>,
    pub log: Vec<Event>, pub pending: Vec<Pending>,
    /// Trigger "khi bị lật" sinh ra ở `DmgBefore`, đợi tới `DmgAfter` (DMG-8).
    pub held: Vec<Pending>,
    /// Hiệu ứng `on: phase` đã dùng trong chặng này. Sang chặng khác thì xoá.
    pub phased: Vec<(Obj, u8)>,
    pub chain: Vec<Link>, pub summon: Option<Try>, pub fight: Option<Fight>, pub fought: bool,
    pub mods: Vec<Mod>, pub bars: Vec<Bar>, pub due: Vec<Due>, pub spent: Vec<Spent>,
    pub counters: Vec<(Obj, String, u8)>,
    /// 0, 1, hoặc -1 là không ai thắng, kèm lý do. `None` là chưa xong.
    pub over: Option<(i8, Reason)>,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Ask { Act, Respond, Trigger, Order, Target, Cost, Pick, Tribute, Material, Slot, Stance, Victim, Replay, Discard, Option }
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Act {
    Pass, Back, Done, Go(Stage),
    Summon, Set, Flip, Turn, OwnWay, Synchro, Xyz, Link, Attack, Fight,
    Activate, Card, Slot, Number,
}
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Opt { pub act: Act, pub card: Option<Uid>, pub n: u8 }
#[derive(Clone, PartialEq, Eq, Debug, Serialize, Deserialize)]
pub struct Prompt { pub seat: Seat, pub ask: Ask, pub source: Option<Uid>, pub effect: u8, pub min: u8, pub max: u8, pub opts: Vec<Opt> }
pub enum Halt { Ask(Prompt), Over }
pub type Go<T = ()> = Result<T, Halt>;

/// Thứ duy nhất ghi ra đĩa và đi giữa phòng đấu với lõi.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Tape {
    pub version: u32,
    /// Mã băm hiệu ứng của riêng các lá trong hai bộ. Cách tính ở mục 9.
    pub data: String,
    pub seed: u64, pub first: Seat, pub decks: [crate::Deck; 2],
    /// Chỉ bật khi có người thứ hai ngồi máy khác.
    #[serde(default)] pub decoy: bool,
    pub moves: Vec<u16>,
}
pub struct Duel {
    pub base: State, pub live: State,
    /// Trạng thái lúc ghế đó được hỏi gần nhất trong bước đang chạy. Xong bước thì xoá (mục 5.2).
    pub mid: [Option<Box<State>>; 2],
    /// Sự kiện của các bước xong gần nhất, và số sự kiện của bước đang chạy mà mỗi ghế đã thấy.
    pub news: Vec<Event>, pub shown: [u16; 2],
    pub answers: Vec<u16>, pub backs: u8,
    /// `idle` đếm số bước từ câu trả lời gần nhất.
    pub steps: u32, pub idle: u32, pub own: [u32; 2],
    pub tape: Tape, pub ask: Option<Prompt>,
}
```

### Cách chạy: hỏi rồi chạy lại từ đầu bước

`State::step()` làm đúng một chuyển động của máy trạng thái. Khi cần người chơi chọn mà chưa có câu trả lời, nó trả về `Halt::Ask`. `Duel` giữ trạng thái đầu bước (`base`) và các câu đã trả lời. Có câu mới thì chép lại `base` và chạy lại bước đó.

```rust
pub fn play(&mut self, index: usize) -> Result<(), Refused> {
    let ask = self.ask.take().ok_or(Refused::Over)?;
    let Some(opt) = ask.opts.get(index).copied() else { self.ask = Some(ask); return Err(Refused::Index) };
    self.tape.moves.push(index as u16);
    self.own[ask.seat as usize] += 1;
    if opt.act == Act::Back { self.answers.clear(); self.backs += 1 } else { self.answers.push(index as u16) }
    self.idle = 0;
    self.run();     // lặp: live = base; live.step(); xong bước thì base = live, xoá answers, backs, mid; steps += 1; idle += 1
                    // idle quá 10.000 thì base.over = Some((-1, Aborted)) và dừng
    Ok(())
}
```

Nhờ vậy hiệu ứng hỏi giữa chừng là mã Rust bình thường có dấu `?`, và LP về 0 trả `Err(Halt::Over)` nên phần còn lại của hiệu ứng không bao giờ chạy (WIN-3).

**Bất biến.** Mỗi điều có phép thử riêng.

1. `step()` chỉ đọc `State`, câu trả lời và dữ liệu lá. Không đọc đồng hồ, biến toàn cục hay thứ tự `HashMap`.
2. `mv()` là cửa duy nhất đổi vùng, `emit()` là cửa duy nhất ghi sự kiện, `lp()` là cửa duy nhất đổi LP.
3. Mỗi lá ở đúng một chỗ. Tổng số lá không đổi, trừ token.
4. Không lưu ATK, DEF hay hiệu ứng duy trì lên lá. Tính khi cần.
5. `lp()` nhận thay đổi của cả hai bên cùng lúc rồi mới xét thua, nên lá đốt cả hai cho kết quả hoà (T013).
6. Câu hỏi chỉ có một đáp án thì không hỏi và không ghi vào băng. Ngoại lệ duy nhất là câu mồi ở mục 5.4.
7. `run()` luôn trả về. Vòng trigger bắt buộc không có gì để chọn thì không sinh câu trả lời nào, nên đếm câu trả lời không chặn được. Hai cái chặn cùng tồn tại: 10.000 bước liền không có câu trả lời, và 20.000 câu trả lời cả ván. Chạm cái nào cũng kết thúc bằng `aborted`, không ai thắng. Cả hai chỉ đếm số nên phát lại vẫn dừng đúng chỗ đó (T141). Một ván thường tốn khoảng 10 bước mỗi câu **[đã chạy]**, nên ván thật không chạm trần.
8. Hàm tìm ô trống coi `summon.slot` là đã có người ngồi khi một lượt gọi còn treo, nên chuỗi chen vào lúc đó không chiếm mất ô (T157).

### Rời chỗ, úp xuống, đổi chủ: xoá gì

| Việc | `visit` | Mất | Giữ |
| --- | --- | --- | --- |
| Rời chỗ | tăng | lượt dùng, `Mod`, dấu, trang bị; quái Xyz thì nguyên liệu xuống Mộ | `proper` ở Mộ và vùng trục xuất. `how`, `came` khi trục xuất tạm rồi về sân (POS-10) |
| Bị úp (POS-8, OPT-1) | giữ | `used`, `used_up`, `Mod`, dấu, trang bị, `came`, mốc trong `began` | quyền điều khiển, nguyên liệu Xyz, `how`, mục tiêu đang nhắm vào nó vẫn là lá đó |
| Đổi chủ (CTRL-4) | giữ | không mất gì | tất cả, kể cả số lần đã đánh |

`State.began` giữ mốc bắt đầu của **từng hiệu ứng duy trì** (lá, số thứ tự hiệu ứng, mốc), cùng bộ đếm với `Mod.stamp`. `settle()` cập nhật sau mỗi lệnh: hiệu ứng vừa có tác dụng (lá vừa ngửa, vừa được trang bị, vừa hết bị vô hiệu, điều kiện `if` vừa đúng) thì nhận mốc mới; vừa ngừng tác dụng thì bị bỏ khỏi danh sách. Nhờ nó, trang bị gắn **sau** khi ATK bị chia đôi được cộng thêm, còn gắn **trước** thì đã nằm trong số bị chia (ATK-4, T152). Riêng hiệu ứng duy trì của chính con quái thì không dùng mốc này: nó luôn tính là có trước mọi "trở thành" đã giải.

---

## 3. Máy trạng thái

### 3.1 Cửa sổ trong một chặng

Đây là bảng Fast Effect Timing của Konami. Mỗi mũi tên là một bước.

```mermaid
stateDiagram-v2
    [*] --> Enter
    Enter --> Check: chặng có việc cố định
    Enter --> Open: chặng không có việc gì
    Open --> Negation: gọi quái không qua chuỗi
    Open --> Chain: kích hoạt lá hoặc hiệu ứng
    Open --> Check: úp bài, đổi thế, tuyên bố đánh
    Open --> Closing: xin rời chặng
    Negation --> Chain: có người vô hiệu lượt gọi
    Negation --> Land: cả hai bỏ qua
    Land --> Check: gọi thành công hoặc bị huỷ
    Check --> Order: nhóm 0
    Order --> Order: xếp một lá hoặc sang nhóm sau
    Order --> Chain: hết nhóm và đã có mắt xích
    Order --> Fast: hết nhóm và chuỗi trống
    Fast --> Chain: dùng hiệu ứng nhanh
    Fast --> Open: cả hai bỏ qua
    Fast --> Leave: cả hai bỏ qua trong Damage Step
    Closing --> Chain: đối thủ chen
    Closing --> Leave: đối thủ bỏ qua, không còn việc bắt buộc
    Closing --> Forced: còn việc bắt buộc của chặng
    Forced --> Chain: việc đó là hiệu ứng
    Forced --> Check: việc đó không tạo chuỗi
    Chain --> Chain: thêm mắt xích hoặc bỏ qua lần một
    Chain --> Resolve: hai lần bỏ qua liền nhau
    Resolve --> Resolve: mắt xích kế tiếp
    Resolve --> Land: hết chuỗi và còn lượt gọi treo
    Resolve --> Check: hết chuỗi
    Leave --> [*]: sang chặng sau
```

`Leave` là hàm chọn chặng kế tiếp, không phải trạng thái phải lưu. Ba chỗ không đi đúng sơ đồ chung:

- **`HandLimit`** không có `Fast` và `Open`. `Order` ra chuỗi trống thì sang `Leave`; có chuỗi thì giải xong cũng sang `Leave` (TURN-13).
- **Damage Step thoát sớm.** Ở `DmgStart`, `DmgBefore`, `DmgCalc`, nếu quái đánh hoặc mục tiêu đã rời sân, hoặc quái đánh không còn đánh được (`fight.over`, hay mất quyền đánh ở thế thủ), `Leave` nhảy thẳng tới `DmgEnd`. Không cửa sổ nào của các nhịp bị bỏ qua được mở (DMG-12, T091). Chỉ mất quyền **đánh trực tiếp** thì đòn vẫn tiếp tục (T154).
- **Đòn đánh hỏng ở Battle Step.** `fight.over` bật ngay trong lệnh đổi thế, úp hoặc đổi chủ. Lần `Check` kế tiếp xoá `fight` (T155).

### 3.2 Các chặng của một lượt

```mermaid
stateDiagram-v2
    [*] --> Draw
    Draw --> Standby
    Standby --> Main1
    Main1 --> BattleStart: từ lượt 2
    Main1 --> End: không đánh
    BattleStart --> BattleStep
    BattleStep --> DmgStart: có đòn đánh đang treo
    DmgStart --> DmgBefore
    DmgBefore --> DmgCalc
    DmgCalc --> DmgAfter: tính sát thương
    DmgStart --> DmgEnd: trận đánh hỏng
    DmgBefore --> DmgEnd: trận đánh hỏng
    DmgCalc --> DmgEnd: trận đánh hỏng
    DmgAfter --> DmgEnd
    DmgEnd --> BattleStep
    BattleStep --> BattleEnd: thôi đánh
    BattleEnd --> Main2
    Main2 --> End
    End --> HandLimit
    HandLimit --> TurnEnd
    TurnEnd --> Draw: đổi lượt
```

### 3.3 Luật dễ làm sai, và cách chốt

| Luật | Cách làm | Vì sao phải ghi ra |
| --- | --- | --- |
| Lỡ thời điểm (TRG-6) | `batch` tăng khi bắt đầu giải **mỗi** mắt xích, khi gặp từ nối `then`, và ở mỗi hành động mới. Hiệu ứng "Khi" chỉ sống nếu `pending.batch == state.batch` lúc vào `Check`. Dọn lá phép đã dùng xong không tăng loạt. Trigger trong `held` được miễn điều kiện này | B không tăng khi mắt xích không làm gì, nên quái bị diệt ở CL2 vẫn kích được. Phép thử `j_timing_monsters_only` hỏng **[đã chạy]** |
| Một lần quét là một sự kiện (TRG-10) | Gom trigger theo loạt. Mỗi hiệu ứng có tối đa một `Pending` mỗi loạt, `cause` chứa mọi lá liên quan. Trigger bắt đầu ở loạt khác nhau trong cùng một lần giải thì tính riêng | A ghi từng lá, nên quét ba quái ra ba trigger. Phép thử `j_one_wipe_is_one_event_for_a_watcher` hỏng **[đã chạy]** |
| Lá úp không nghe sự kiện (TRG-9) | Hiệu ứng trên sân chỉ nghe khi `up == true` lúc sự kiện xảy ra. Lá úp chỉ được kích hoạt như lá bẫy trong cửa sổ đáp trả | B cho bẫy duy trì đang úp tự kích. Phép thử `j_face_down_card_must_not_trigger` hỏng **[đã chạy]** |
| Bài trên tay (TURN-12, 13, 15) | Ba chặng riêng. `End` có cửa sổ bình thường. `HandLimit` bỏ xuống 6 lá, cho đúng một chuỗi trigger. `TurnEnd` bỏ tiếp cho đủ 6 mà không kích gì, rồi mới hết hạn "tới cuối lượt" | B bỏ bài ngay khi vào End Phase, nên rút ở End Phase giữ được 7 lá. Phép thử `j_hand_limit_after_end_phase_chain` hỏng **[đã chạy]** |
| Lá bị vô hiệu không ban gì (NEG-7) | Tính theo thứ tự cố định: ai bị vô hiệu, rồi chỉ số, rồi lệnh cấm. Một hàm `live_statics()` trả danh sách hiệu ứng duy trì còn sống, mọi nơi khác chỉ đọc danh sách đó | B chỉ xét vô hiệu do hiệu ứng đã giải, bỏ sót vô hiệu do lá duy trì. Phép thử `j_negated_source_stops_giving` và `j_negated_source_stops_banning_summons` hỏng **[đã chạy]** |
| Đáp trả đúng một chuỗi (FET-10) | Khi `Check` xong, sự kiện mới hơn `offered` vào `fresh`. Hết chuỗi thì xoá `fresh` | T024, T026 đã đạt trong bản phác B **[đã chạy]** |
| Chi phí sinh trigger khi đang xếp nhóm (SS-3, SS-5) | `Check` đặt `offered = batch` rồi mới sang `Order`. Mỗi lần kích hoạt mở loạt mới trước khi trả phí. `Order` chỉ đưa ra `Pending` có `batch <= offered`; cái mới hơn đợi `Check` sau chuỗi | Mỗi lần chọn là một bước riêng và cùng đọc `State.pending`, nên thiếu điều kiện này thì lá vừa bị bỏ làm phí chen được vào chính chuỗi đó (T143) |
| Việc trong Standby và End Phase (TURN-6, 11, 16) | Vào chặng **không** sinh `Pending`. Hiệu ứng `on: phase` và việc hẹn giờ (`Due`) là lựa chọn ở `Open` của người đang lượt và ở `Closing` của đối thủ, mỗi cái một chuỗi riêng, luôn là CL1. Cả hai bỏ qua mà còn việc bắt buộc thì vào `Forced`: người đang lượt làm của mình trước, xong một việc thì về `Open` theo đường thường. `phased` ghi cái đã dùng, tính cả khi bị vô hiệu | Nếu gom thành trigger thì chúng dính vào một chuỗi và chỉ được hỏi một lần. DB 11533 cho phép bỏ qua, chờ đối thủ bị buộc làm, rồi vẫn dùng (T142) |
| Một lá tự gọi từ tay mỗi chuỗi (TRG-14) | Không đưa ra trigger nếu chuỗi đã có mắt xích của cùng người chơi mà hiệu ứng là `trigger`, có `hand` trong `from` và có `summon this` trong `do`, và lá đang xét cũng vậy | Hai `HANDWATCH` trên tay sẽ được mời hai lần (T144) |
| Ai kích trigger khi quái đổi chủ (TRG-15) | Đọc `ctrl` lúc `Check`, không lưu trong `Pending`. Lá ngoài sân thì `ctrl` là chủ sở hữu | Lưu ghế từ lúc sự kiện xảy ra thì trigger mất luôn (T163) |
| Trigger ở chỗ kín (TRG-4, 5) | Trigger trên tay không nằm trong bốn nhóm. Chúng vào cửa sổ `Chain` hoặc `Fast` sau đó, hỏi luân phiên | Nếu xếp chung thì lộ tay trước lượt của đối thủ |
| Quái bị vô hiệu vẫn kích hoạt được (NEG-5, 6, 7) | Kiểm tính hợp lệ không bao giờ xét `Negated`. Lúc giải, mắt xích kích từ sân hỏng nếu `muted`, hoặc nếu nguồn còn ngửa trên sân và đang bị vô hiệu. `muted` bật khi kích hoạt lúc nguồn đang dính `Mod` vô hiệu, và khi một `Mod` vô hiệu gắn vào nguồn của mắt xích còn chờ. Vô hiệu do lá duy trì không bật `muted` | B cấm kích hoạt trong `can()`. T070 không lộ lỗi vì DRAIN vào sau. Hiến tế chính nó làm phí thì thoát DRAIN nhưng không thoát VEIL (T145, T146) |
| Mục tiêu phải còn đúng mô tả (TGT-4) | Ngay đầu lúc giải, lọc `targets` một lần: còn cùng `Obj` và còn khớp `Filter` của `Pick` đó. Các bước sau chỉ so `Obj` | `visit` không tăng khi bị úp, nên BOOK rồi UP vẫn cộng ATK cho lá úp (T147) |
| Lá đã rời sân là lá của ai (MOVE-9) | Với `destroyed`, `to_grave`, `banished`, `left`, bộ lọc `of` xét trên `Event.was`, kể cả mặt ngửa, thế và ATK. `at` để trống vẫn nghĩa là vùng quái. Với `this` đi cùng `by: theirs`, cần thêm `was.ctrl` là chủ sở hữu | Sau khi rời sân, `ctrl` đã về chủ và vùng đã là Mộ, nên "quái của bạn bị diệt" sẽ xét nhầm (T148) |
| Trả về bộ bài là rời sân (MOVE-6) | `left` phát cho mọi lá đang xem. Chỉ bỏ qua khi `this` và đích là `deck` hoặc `extra`. Làm nguyên liệu Xyz hay đổi ô thì không phải rời sân | Thông tin ở DB 23614 (T159) |
| Vô hiệu lượt gọi (NEG-8, FLIP-5) | `Negation` mở cho mọi lượt gọi không qua chuỗi, kể cả Flip Summon. Tribute và nguyên liệu đã mất trước khi mở | B bỏ sót Flip Summon |
| Chọn lại mục tiêu đánh (BAT-7, BAT-8) | Sau mỗi chuỗi trong Battle Step, tính lại rồi so cả ba: `foes`, `aims`, `direct`. So theo `Obj`, không so số lượng | Một quái rời, một quái vào thì số lượng không đổi. Quái vừa thành đánh được, hoặc quái đánh vừa mất quyền đánh trực tiếp, thì `foes` không đổi mà vẫn phải chọn lại (T153) |
| Hiệu ứng FLIP trong trận | Lật ở `DmgBefore`, chuyển mọi trigger "khi bị lật" sang `held`, trả lại ở `DmgAfter`. Trận thoát sớm thì trả lại ở `DmgEnd` | T088 đã đạt trong bản phác B **[đã chạy]**. Chỗ trả lại khi thoát sớm chưa có nguồn (T156) |
| Chỉ số của quái thua trận (DMG-17) | `marked` giữ `Seen` lúc tính sát thương; mọi chỗ đọc tên, cấp, ATK, DEF của lá đó dùng bản này tới khi nó rời sân | Tính lại thì đổi theo hiệu ứng ở nhịp 4 |
| Cấp, Rank và Link Rating (SUM-41, SUM-55) | Trường `level` trong dữ liệu chứa cả ba, nhưng bộ lọc `level` và mọi phép cộng cấp không bao giờ khớp quái Xyz hay Link. Thêm `rank`, `rating` khi có lá cần | XYZ4 sẽ thành nguyên liệu cấp 4, còn Link thành "không phải Tuner" của Synchro (T149) |
| Thắng nhờ giữ đủ lá (WIN-8) | Xét sau khi chia bài, ở đầu mỗi `Check`, và sau mỗi mắt xích giải xong, trước mọi trigger. Hai bên cùng đủ là hoà | Rút đầu lượt và tay đầu không có mắt xích nào (T150). Bộ Ricardo cần luật này |

**Thứ tự tính ATK.** ATK gốc, "gốc trở thành" mới nhất, "trở thành" mới nhất, cộng trừ, rồi chia đôi do hiệu ứng duy trì. "Trở thành" từ hiệu ứng đã giải xoá các cộng trừ có trước nó. Tổng được phép âm bên trong, chỉ hiện 0. Hàm này ở cả hai bản phác đều đạt T131 đến T137 **[đã chạy]**; lấy `B-sketch/src/atk.rs`. `Layer.stamp` của hiệu ứng duy trì lấy từ `Inst.since` của lá nguồn; `None` coi là mới nhất. Mỗi lần đóng băng nhận một `stamp` mới, không trùng với `since` nào.

**Dùng được ở nhịp nào của Damage Step.** Mặc định suy ra từ hiệu ứng: lệnh đổi ATK, DEF dùng ở `DmgStart` và `DmgBefore`; hiệu ứng vô hiệu kích hoạt và Counter Trap dùng ở mọi nhịp có thứ để đáp; `on: fight` chỉ dùng đúng nhịp nó ghi; trigger dùng ở nhịp sự kiện của nó xảy ra; còn lại không dùng được. `damage_step: true` cho dùng ở `DmgStart` và `DmgBefore`, `false` cấm hẳn.

---

## 4. Dữ liệu hiệu ứng

Một tệp `arena/data/effects.jsonl`, mỗi dòng một lá, gồm cả chỉ số và hiệu ứng. Sửa một lá thì git hiện đúng một dòng. Mã bền của lá (dùng trong bộ bài đã lưu) và ảnh vẫn ở `source.json`, nối qua `code`.

### 4.1 Từ vựng

```rust data
use serde::{Deserialize, Serialize};

pub type Print = u16;

macro_rules! words { ($($(#[$m:meta])* $n:ident { $($v:ident),+ $(,)? })+) => { $(
    $(#[$m])* #[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Debug, Hash, Serialize, Deserialize)]
    #[serde(rename_all = "snake_case")] pub enum $n { $($v),+ }
)+ } }

words! {
    Zone { Deck, Hand, Monster, Support, Ground, Grave, Out, Extra, Under, Void }
    Type { Normal, Effect, Ritual, Fusion, Synchro, Xyz, Link, Token,
           Spell, Quick, Continuous, Equip, Field, Rite, Trap, Lasting, Counter }
    Class { Monster, Spell, Trap }
    Side { Mine, Theirs, Both }
    Face { Up, Down }
    Pose { Attack, Defense, Down, Swap }
    Kind { Activate, Ignition, Trigger, Quick, Flip, Static }
    How { Normal, Tribute, Flip, Special, Fusion, Ritual, Synchro, Xyz, Link }
    Join { Then, IfSo, And, Also }
    /// `end_phase` trả lại trong End Phase, `turn_end` hết hạn khi lượt đóng (TURN-15).
    Until { DamageEnd, EndPhase, TurnEnd, NextTurnEnd, TheirTurnEnd, Forever }
    By { Battle, Effect, Any }
    /// Vì sao một lá rời chỗ hoặc vì sao mất LP.
    Via { Battle, Effect, Cost, Tribute, Material }
    /// Suy ra từ các bước, không ai ghi tay (NEG-12).
    Does { Draw, Search, Summon, Destroy, Banish, Burn, Negate, GraveSummon }
    What { Activation, Effect, Summon, Attack }
    PhaseIs { Draw, Standby, Main, Battle, End }
    FightAt { Start, Before, Calc, After, End }
}

impl Default for Side { fn default() -> Self { Self::Both } }
fn no(b: &bool) -> bool { !*b }
fn one() -> u8 { 1 }
fn is_one(n: &u8) -> bool { *n == 1 }
fn both(s: &Side) -> bool { *s == Side::Both }
fn mine() -> Side { Side::Mine }
fn is_mine(s: &Side) -> bool { *s == Side::Mine }

/// Trường nào có mặt thì phải đúng. Trường vắng mặt không giới hạn gì.
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct Filter {
    #[serde(skip_serializing_if = "both")] pub side: Side,
    /// Để trống là vùng quái.
    #[serde(skip_serializing_if = "Vec::is_empty")] pub at: Vec<Zone>,
    #[serde(skip_serializing_if = "Option::is_none")] pub class: Option<Class>,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub types: Vec<Type>,
    #[serde(skip_serializing_if = "Option::is_none")] pub theme: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub card: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub except: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub level: Option<[i32; 2]>,
    #[serde(skip_serializing_if = "Option::is_none")] pub atk: Option<[i32; 2]>,
    #[serde(skip_serializing_if = "Option::is_none")] pub face: Option<Face>,
    #[serde(skip_serializing_if = "Option::is_none")] pub pose: Option<Pose>,
    #[serde(skip_serializing_if = "Option::is_none")] pub tuner: Option<bool>,
    /// Quái có hiệu ứng, kể cả quái từ Extra Deck.
    #[serde(skip_serializing_if = "Option::is_none")] pub effect: Option<bool>,
    /// Trừ chính lá này.
    #[serde(skip_serializing_if = "no")] pub other: bool,
    /// Chỉ lá đã gây ra sự kiện.
    #[serde(skip_serializing_if = "no")] pub cause: bool,
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Pick {
    #[serde(default = "one", skip_serializing_if = "is_one")] pub n: u8,
    #[serde(default, skip_serializing_if = "no")] pub up_to: bool,
    #[serde(default, skip_serializing_if = "no")] pub random: bool,
    /// Ai chọn. `both`: mỗi người chọn phần mình, người đang lượt trước (RES-2), và `side` trong `of` tính từ người chọn.
    #[serde(default = "mine", skip_serializing_if = "is_mine")] pub by: Side,
    pub of: Filter,
}
/// Lá mà một bước tác động tới. `it` là lá của bước ngay trước, `answered` là lá của mắt xích
/// hoặc lượt gọi đang bị đáp, `paid` là lá đã trả phí, `partner` là lá ở đầu kia của sự kiện.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Sel { Target, Second, This, It, Cause, Partner, Answered, Host, Paid, Pick(Pick), All(Filter) }

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(untagged, deny_unknown_fields)]
pub enum Num {
    N(i32), Per { per: i32, each: Filter }, Among { per: i32, among: Box<Sel> }, Half { half_lp: Side },
    Atk { atk_of: Box<Sel>, #[serde(default, skip_serializing_if = "no")] half: bool }, Def { def_of: Box<Sel> },
}
/// `500`, hoặc `{"n":500,"who":"both"}` khi người nhận khác mặc định của lệnh.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(untagged, deny_unknown_fields)]
pub enum Dose { Usual(Num), To { n: Num, who: Side } }

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Give {
    Atk(Num), Def(Num), AtkIs(Num), DefIs(Num), OriginalAtk(i32), OriginalTimes(u8), AtkHalved, Swapped, Level(i32),
    NoDestroy(By),
    /// Lần bị diệt kế tiếp thì không bị diệt. Từ hiệu ứng đã giải: dùng xong là hết. Từ hiệu ứng duy trì: lần đầu mỗi lượt.
    Shield(By),
    Untargetable, Negated, Pierce, NoAttack, Direct, Attacks(u8),
    /// Đối thủ không được chọn quái khác của bạn để đánh.
    Lure,
    /// Không bị chọn để đánh, và không cản đánh trực tiếp.
    Hidden,
}
/// Điều bị cấm.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum No { NormalSummon, SpecialSummon(Filter), Activate(Filter), Attack, EnterBattle, Search }

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case", deny_unknown_fields)]
pub enum Op {
    Draw(Dose), Mill(Dose), Damage(Dose), Gain(Dose), Pay(Num),
    Destroy(Sel), Banish(Sel), Send(Sel), Discard(Sel), Tribute(Sel), Detach(u8),
    ToHand(Sel), ToDeck(Sel), ToField(Sel), Reveal(Sel),
    Summon { what: Sel, #[serde(default, skip_serializing_if = "Option::is_none")] pose: Option<Pose> },
    Fuse { of: Filter, with: Filter },
    RiteSummon { of: Filter, with: Filter, #[serde(default, skip_serializing_if = "no")] exact: bool },
    Token { n: u8, card: String },
    Negate(What),
    Give { to: Sel, give: Vec<Give>, #[serde(default, skip_serializing_if = "Option::is_none")] until: Option<Until> },
    Lock { who: Side, no: No, #[serde(default, skip_serializing_if = "Option::is_none")] until: Option<Until> },
    Turn { what: Sel, to: Pose }, Control { what: Sel, until: Until }, Equip(Sel), Attach(Sel),
    Counter { on: Sel, name: String, n: i32 },
    /// Thêm lượt gọi thường trong lượt này.
    MoreSummon(u8),
    EndBattle,
    If { test: Vec<Cond>, run: Vec<Item> },
    Coin { heads: Vec<Item>, tails: Vec<Item> },
    Choose(Vec<Vec<Item>>),
    Later { at: PhaseIs, run: Vec<Item> },
    Win,
}
/// `"do": [bước, "then", bước]`. Chuỗi là từ nối, đối tượng là bước. Riêng `"win"` và `"end_battle"` là bước.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(try_from = "serde_json::Value", into = "serde_json::Value")]
pub enum Item { Join(Join), Op(Op) }
impl TryFrom<serde_json::Value> for Item {
    type Error = String;
    fn try_from(v: serde_json::Value) -> Result<Self, String> {
        // Không dùng `untagged`: cách này giữ nguyên câu báo lỗi của serde khi gõ sai tên lệnh.
        if v.is_string() && v != "win" && v != "end_battle" { serde_json::from_value(v).map(Self::Join).map_err(|e| e.to_string()) }
        else { serde_json::from_value(v).map(Self::Op).map_err(|e| e.to_string()) }
    }
}
impl From<Item> for serde_json::Value {
    fn from(i: Item) -> Self {
        match i { Item::Join(j) => serde_json::to_value(j), Item::Op(o) => serde_json::to_value(o) }.expect("dữ liệu thuần")
    }
}

/// Sự kiện nói về lá nào, xảy ra thế nào, do ai.
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct Watch {
    #[serde(skip_serializing_if = "no")] pub this: bool,
    #[serde(skip_serializing_if = "no")] pub host: bool,
    #[serde(skip_serializing_if = "Option::is_none")] pub of: Option<Filter>,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub how: Vec<How>,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub from: Vec<Zone>,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub why: Vec<Via>,
    #[serde(skip_serializing_if = "both")] pub by: Side,
}
#[derive(Clone, PartialEq, Debug, Default, Serialize, Deserialize)]
#[serde(deny_unknown_fields, default)]
pub struct LinkWatch {
    #[serde(skip_serializing_if = "both")] pub side: Side,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub class: Vec<Class>,
    #[serde(skip_serializing_if = "Vec::is_empty")] pub does: Vec<Does>,
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum On {
    // Việc đã xảy ra.
    Summoned(Watch), Flipped(Watch), ToGrave(Watch), Destroyed(Watch), Left(Watch), Banished(Watch),
    /// `used`: dùng làm nguyên liệu hoặc hiến tế, phát sau khi gọi thành công. `partner` là quái vừa gọi.
    Used(Watch),
    /// `attack_declared` xem quái đánh, `aimed` xem quái bị chọn (có phát lại khi chọn lại mục tiêu, BAT-10).
    AttackDeclared(Watch), Aimed(Watch), Fight(FightAt, Watch), BeatInBattle(Watch),
    /// `Side` là bên mất LP, `Watch` là lá gây ra.
    Damaged(Side, Watch),
    /// Không phải trigger: chọn ở `Open` hoặc `Closing` của chặng đó, một lần mỗi chặng (TURN-6).
    Phase(PhaseIs, Side),
    // Việc còn đang treo: chỉ hiệu ứng nhanh và bẫy đáp được.
    Activated(LinkWatch), Summoning(Watch),
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Cond {
    Have { of: Filter, #[serde(default = "one", skip_serializing_if = "is_one")] min: u8 },
    /// Số lá khớp `more` nhiều hơn số lá khớp `than`.
    Compare { more: Filter, than: Filter },
    None(Filter), Turn(Side), Phase(Vec<PhaseIs>), LpAtMost(Side, i32), LpBehind,
}
/// Theo bản lá, theo tên khi dùng, theo tên khi kích hoạt, cả ván, khi còn ngửa (OPT-1 đến OPT-6).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Limit { Copy(u8), Use(u8), Activate(u8), Duel(u8), FaceUp(u8) }

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Effect {
    pub kind: Kind,
    /// Để trống là chỗ thường dùng của loại lá đó.
    #[serde(default, skip_serializing_if = "Vec::is_empty")] pub from: Vec<Zone>,
    #[serde(default, skip_serializing_if = "Option::is_none")] pub on: Option<On>,
    /// true là "Khi" (có thể lỡ thời điểm), false là "Nếu".
    #[serde(default, skip_serializing_if = "no")] pub when: bool,
    /// Bắt buộc. Áp dụng như nhau cho mọi loại, kể cả `flip`: vắng mặt nghĩa là "bạn có thể".
    #[serde(default, skip_serializing_if = "no")] pub must: bool,
    #[serde(default, rename = "if", skip_serializing_if = "Vec::is_empty")] pub cond: Vec<Cond>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")] pub cost: Vec<Op>,
    /// Tối đa hai nhóm mục tiêu: `target` và `second`.
    #[serde(default, skip_serializing_if = "Vec::is_empty")] pub target: Vec<Pick>,
    #[serde(rename = "do")] pub run: Vec<Item>,
    #[serde(default, skip_serializing_if = "Option::is_none")] pub limit: Option<Limit>,
    /// Dùng chung giới hạn với hiệu ứng số mấy của cùng lá.
    #[serde(default, skip_serializing_if = "Option::is_none")] pub share: Option<u8>,
    /// Đối thủ không được đáp lại mắt xích này (FET-11).
    #[serde(default, skip_serializing_if = "no")] pub no_reply: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")] pub damage_step: Option<bool>,
    /// Người viết xác nhận hiệu ứng không giới hạn, không tốn gì là cố ý.
    #[serde(default, skip_serializing_if = "no")] pub free: bool,
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Part { pub n: [u8; 2], pub of: Filter }
/// Tự gọi từ tay, không qua chuỗi.
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct OwnWay {
    #[serde(default, rename = "if", skip_serializing_if = "Vec::is_empty")] pub cond: Vec<Cond>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")] pub cost: Vec<Op>,
    /// Lần đầu phải gọi bằng cách này (REV-1).
    #[serde(default, skip_serializing_if = "no")] pub only: bool,
}
#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Row {
    pub code: String, pub name: String,
    #[serde(rename = "type")] pub ty: Type,
    #[serde(default)] pub theme: String,
    #[serde(default)] pub level: i32, #[serde(default)] pub atk: i32, #[serde(default)] pub def: i32,
    #[serde(default, skip_serializing_if = "no")] pub tuner: bool,
    #[serde(default, skip_serializing_if = "Vec::is_empty")] pub arrows: Vec<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")] pub needs: Vec<Part>,
    #[serde(default, skip_serializing_if = "Option::is_none")] pub own_way: Option<OwnWay>,
    /// Mỗi lượt chỉ gọi đặc biệt lá cùng tên một lần. Lượt gọi bị vô hiệu không tính (OPT-7).
    #[serde(default, skip_serializing_if = "no")] pub summon_once: bool,
    #[serde(default, skip_serializing_if = "Vec::is_empty")] pub fx: Vec<Effect>,
}
```

**Từ nối** quyết định thứ tự, sự phụ thuộc và thời điểm. Không có từ nối mặc định: thiếu là lỗi nạp.

| Từ nối | Thứ tự | Bước sau cần bước trước thành công | Mở loạt mới |
| --- | --- | --- | --- |
| `then` | sau | có | có |
| `if_so` | cùng lúc | có | không |
| `and` | cùng lúc | cả hai phải làm được | không |
| `also` | cùng lúc | không | không |

**Cách gọi**: trong `how`, `special` bao gồm cả Fusion, Ritual, Synchro, Xyz và Link, vì chúng đều là gọi đặc biệt. Ghi tên riêng khi chỉ muốn một loại.

**Người nhận mặc định**: `damage` là đối thủ, còn `draw`, `mill`, `gain`, `pay` là chủ lá.

**Mục tiêu** luôn mang nghĩa "mục tiêu đó" của Konami: lúc giải phải còn khớp mô tả (TGT-4). Lời in phải viết đúng chữ "mục tiêu đó". Kiểu "nó", chỉ cần còn ở đó, chưa có.

**Đã thử với nội dung đang có.** Mỗi `Skill` (91) và mỗi `Route` (22) trong lõi cũ đã được viết thành một dòng bằng từ vựng này, ở `judge/format/src/skills.jsonl`. Cả 113 dòng nạp được và ghi lại không đổi **[đã chạy]**. Những chỗ phải viết lại thay vì chép đúng hành vi cũ: có trần cộng dồn (`Trend`, `Backbeat`, `Focus`), đòn thứ hai yếu hơn (`Double`), ba đồng xu và xúc xắc (`Triple`, `Highroll` dùng một đồng xu), tự nhắm quái ATK cao hoặc thấp nhất (`Chill`, `Drain`, `Copy`, `Pivot`, `Swerve`, `Trade` cho chọn mục tiêu), xem riêng lá úp (`Reveal`, `RevealAll` lật cho cả hai xem), nhánh "nếu không có thì" (`Pop`, `Gather`, `Collect`, `Payback`), điều kiện "khác hệ" (`Cross`, `CrossDraw`), giới hạn dùng chung giữa nhiều tên lá (`Signal`, `Reload`, `CrossDraw`), và các vế "trừ Nghi lễ", "bỏ hiệu ứng vào sân". Đây là luật nhà hoặc tiện cho bản cũ, không phải thứ luật chính thức cần.

**Chính sách mở rộng.** Từ vựng có 34 lệnh. Những thứ sau chưa có và chỉ thêm khi có lá thật dùng tới: sao chép hiệu ứng lá khác, thay thế việc bị diệt bằng việc khác, "không chịu hiệu ứng", lật xem lá đầu bộ bài, xem riêng lá úp của đối thủ, bộ lọc "đang được mũi tên trỏ tới" và "liên kết hai chiều" (ZONE-10), thêm lượt gọi thường chỉ cho một nhóm lá, trần cho số cộng dồn, lá có ATK cao nhất, mục tiêu kiểu "nó". Không thêm lệnh chỉ để phục vụ một lá: viết lại lá đó.

### 4.2 Bộ kiểm khi nạp

Trả về mọi lỗi cùng lúc, kèm mã lá. Chạy trong `cargo test` và `scripts/check.mjs`. Người chơi không bao giờ gặp lỗi nạp vì dữ liệu được đóng vào lõi.

1. **Hình dạng**: serde với `deny_unknown_fields`.
2. **Nghĩa**: trùng mã, trùng tên, tên hệ hoặc mã lá lạ, thiếu từ nối, `target` khai mà không dùng hoặc ngược lại, thiếu `until`, phí không phải là phí, `must` đi với `when`, hiệu ứng duy trì có phí hoặc giới hạn, `copy` hoặc `face_up` lớn hơn 1 (mỗi hiệu ứng chỉ có một bit, sửa thành số đếm khi có lá cần), quá 8 hiệu ứng, lời in quá 420 ký tự. `pick` ở tay, bộ bài hoặc Extra Deck của đối thủ bị từ chối, trừ khi `random`, khi `by` là đối thủ, hoặc khi bước trước đã `reveal` các lá đó. Chọn lá úp trên sân đối thủ thì được, vì người chọn chỉ thấy ô.
3. **Lặp vô tận**: hiệu ứng tự nguyện không có `limit` và không có phí hữu hạn thì bị từ chối, trừ khi ghi `free`. Vòng trigger bắt buộc không dò tĩnh được, `run()` chặn lúc chạy (mục 2, điều 7).
4. **Trùng hiệu ứng**: phần hành vi giống hệt lá khác là lỗi. Chỉ khác con số thì ghi vào báo cáo.
5. **Có sống không**: trong các ván ngẫu nhiên có hạt giống, mỗi hiệu ứng phải lên chuỗi ít nhất một lần. Đếm mắt xích, không đếm câu trả lời.

### 4.3 Mười hai mẫu

Cả mười hai dòng và dòng mẫu WIN-8 bên dưới đọc được bằng đúng các kiểu ở trên và ghi ra lại không đổi. Đủ 65 lá thử của `LUAT-DAC-TA.md` mục 21.1, một token và 29 lá phụ mà các tình huống cần cũng viết được bằng từ vựng này **[đã chạy]**; chúng nằm ở `judge/format/src/fixtures.jsonl`, chép thẳng vào bước 1. Tên lá chỉ để minh hoạ.

```jsonl
{"code":"EX01","name":"Shipper Hóng Drama","type":"effect","theme":"Hóng","level":4,"atk":1500,"def":1000,"fx":[{"kind":"trigger","on":{"summoned":{"this":true,"how":["normal","tribute"]}},"do":[{"to_hand":{"pick":{"of":{"side":"mine","at":["deck"],"class":"monster","theme":"Hóng","level":[1,4],"except":"EX01"}}}}],"limit":{"use":1}}]}
{"code":"EX02","name":"Seen Không Rep","type":"effect","theme":"Mèo","level":3,"atk":0,"def":1800,"fx":[{"kind":"quick","from":["hand"],"on":{"activated":{"side":"theirs","does":["draw","search"]}},"cost":[{"discard":"this"}],"do":[{"negate":"effect"}],"limit":{"use":1}}]}
{"code":"EX03","name":"Ông Chú Gác Cổng","type":"effect","theme":"Phố","level":7,"atk":2500,"def":2000,"fx":[{"kind":"quick","on":{"activated":{"side":"theirs"}},"do":[{"negate":"activation"},"if_so",{"destroy":"answered"}],"limit":{"copy":1}}]}
{"code":"EX04","name":"Xoá Kênh Làm Lại","type":"spell","theme":"Phố","fx":[{"kind":"activate","cost":[{"discard":{"pick":{"of":{"side":"mine","at":["hand"],"other":true}}}}],"do":[{"destroy":{"all":{"side":"theirs"}}},"also",{"lock":{"who":"mine","no":"enter_battle","until":"turn_end"}}],"limit":{"activate":1}}]}
{"code":"EX05","name":"Giật Mình Chưa","type":"effect","theme":"Phố","level":2,"atk":400,"def":600,"fx":[{"kind":"flip","must":true,"target":[{"of":{"side":"theirs","at":["monster","support","ground"]}}],"do":[{"to_hand":"target"},"then",{"draw":1}]}]}
{"code":"EX06","name":"Bình Luận Từ Cõi Âm","type":"effect","theme":"Hóng","level":4,"atk":1600,"def":800,"fx":[{"kind":"ignition","from":["grave"],"cost":[{"banish":"this"}],"target":[{"of":{"side":"mine","at":["grave"],"class":"monster","level":[1,4],"other":true}}],"do":[{"summon":{"what":"target","pose":"defense"}}],"limit":{"use":1}}]}
{"code":"EX07","name":"Nhóm Kín Duyệt Bài","type":"lasting","theme":"Phố","fx":[{"kind":"activate","do":[]},{"kind":"static","do":[{"lock":{"who":"both","no":{"special_summon":{"at":["grave","out"]}}}},"also",{"give":{"to":{"all":{"side":"theirs","face":"up"}},"give":[{"atk":{"per":-100,"each":{"side":"mine","at":["support"]}}}]}}]}]}
{"code":"EX08","name":"Dép Lào Truyền Thuyết","type":"equip","theme":"Phố","fx":[{"kind":"activate","target":[{"of":{"side":"mine","face":"up"}}],"do":[{"equip":"target"}]},{"kind":"static","do":[{"give":{"to":"host","give":[{"atk":700},"pierce"]}}]},{"kind":"trigger","on":{"destroyed":{"this":true,"by":"theirs"}},"do":[{"damage":700}],"limit":{"use":1}}]}
{"code":"EX09","name":"Báo Cáo Tài Khoản","type":"counter","theme":"Hóng","fx":[{"kind":"activate","on":{"summoning":{"by":"theirs"}},"cost":[{"pay":{"half_lp":"mine"}}],"do":[{"negate":"summon"},"if_so",{"destroy":"answered"}]},{"kind":"activate","on":{"activated":{"side":"theirs","class":["spell","trap"]}},"cost":[{"pay":1000}],"do":[{"negate":"activation"},"if_so",{"banish":"answered"}]}]}
{"code":"EX10","name":"Ghép Ảnh Cấp Tốc","type":"spell","theme":"Hóng","fx":[{"kind":"activate","do":[{"fuse":{"of":{"theme":"Hóng"},"with":{"side":"mine","at":["hand","monster"]}}}],"limit":{"activate":1}},{"kind":"ignition","from":["grave"],"cost":[{"banish":"this"},{"discard":{"pick":{"of":{"side":"mine","at":["hand"]}}}}],"do":[{"to_hand":{"pick":{"of":{"side":"mine","at":["deck"],"class":"monster","theme":"Hóng"}}}}],"limit":{"use":1}}]}
{"code":"EX11","name":"Lễ Cúng Deadline","type":"rite","theme":"Thi","fx":[{"kind":"activate","do":[{"rite_summon":{"of":{"side":"mine","at":["hand"],"theme":"Thi"},"with":{"side":"mine","at":["hand","monster"]}}},"then",{"if":{"test":[{"lp_at_most":["mine",3000]}],"run":[{"draw":1}]}}]}]}
{"code":"EX12","name":"Trùm Cuối Phòng Trọ","type":"effect","theme":"Phố","level":8,"atk":3000,"def":2500,"own_way":{"cost":[{"banish":{"pick":{"n":2,"of":{"side":"mine","at":["grave"],"class":"monster"}}}}],"only":true},"fx":[{"kind":"static","do":[{"give":{"to":"this","give":[{"no_destroy":"effect"},"untargetable"]}}]},{"kind":"quick","cost":[{"pay":1000}],"target":[{"of":{"at":["monster","support","ground"],"other":true}}],"do":[{"destroy":"target"}],"limit":{"copy":1}}]}
```

Lời in mong đợi. Máy sinh từ dữ liệu, không ai gõ tay. Phần trước dấu `:` là điều kiện, trước `;` là phí và mục tiêu, sau `;` là việc làm khi giải.

| Mã | Lời in |
| --- | --- |
| EX01 | Nếu lá này được gọi thường: bạn có thể thêm 1 quái Hóng cấp 4 trở xuống từ bộ bài lên tay, trừ "Shipper Hóng Drama". Chỉ dùng hiệu ứng này của "Shipper Hóng Drama" 1 lần mỗi lượt. |
| EX02 | (Nhanh, từ tay) Khi đối thủ kích hoạt hiệu ứng có rút bài hoặc thêm lá từ bộ bài lên tay: bỏ lá này; vô hiệu hiệu ứng đó. Chỉ dùng hiệu ứng này của "Seen Không Rep" 1 lần mỗi lượt. |
| EX03 | (Nhanh) Mỗi lượt 1 lần, khi đối thủ kích hoạt lá hoặc hiệu ứng: vô hiệu kích hoạt đó, nếu làm được thì phá lá đó. |
| EX04 | Bỏ 1 lá khác trên tay; phá mọi quái của đối thủ, đồng thời bạn không được vào giao tranh tới cuối lượt này. Mỗi lượt chỉ kích hoạt 1 lá "Xoá Kênh Làm Lại". |
| EX05 | LẬT: chọn 1 lá của đối thủ trên sân; trả mục tiêu đó lên tay, rồi rút 1 lá. |
| EX06 | (Từ mộ) Loại bỏ lá này; chọn 1 quái cấp 4 trở xuống khác trong mộ của bạn; gọi đặc biệt mục tiêu đó ở thế thủ. Chỉ dùng hiệu ứng này của "Bình Luận Từ Cõi Âm" 1 lần mỗi lượt. |
| EX07 | Không ai được gọi đặc biệt quái từ mộ hoặc từ khu loại. Mọi quái ngửa của đối thủ mất 100 công với mỗi lá phép, bẫy của bạn trên sân. |
| EX08 | Chỉ trang bị cho quái ngửa của bạn. Quái được trang bị được +700 công và xuyên thủ. Nếu lá này bị đối thủ phá: bạn có thể gây 700 sát thương. Chỉ dùng hiệu ứng này của "Dép Lào Truyền Thuyết" 1 lần mỗi lượt. |
| EX09 | Khi đối thủ sắp gọi quái: trả nửa LP; vô hiệu lượt gọi đó, nếu làm được thì phá quái đó. Hoặc khi đối thủ kích hoạt lá phép hoặc lá bẫy: trả 1000 LP; vô hiệu kích hoạt đó, nếu làm được thì loại bỏ lá đó. |
| EX10 | Gọi Dung hợp 1 quái Hóng, dùng nguyên liệu trên tay hoặc trên sân. Mỗi lượt chỉ kích hoạt 1 lá "Ghép Ảnh Cấp Tốc". (Từ mộ) Loại bỏ lá này và bỏ 1 lá trên tay; thêm 1 quái Hóng từ bộ bài lên tay. Chỉ dùng hiệu ứng này của "Ghép Ảnh Cấp Tốc" 1 lần mỗi lượt. |
| EX11 | Gọi Nghi lễ 1 quái Thi trên tay, hiến tế quái trên tay hoặc trên sân có tổng cấp bằng hoặc hơn cấp của nó, rồi nếu bạn còn 3000 LP trở xuống thì rút 1 lá. |
| EX12 | Không gọi thường hay úp được. Lần đầu phải gọi đặc biệt từ tay bằng cách loại bỏ 2 quái trong mộ của bạn. Không bị hiệu ứng phá và không bị đối thủ chọn làm mục tiêu. (Nhanh) Mỗi lượt 1 lần: trả 1000 LP; chọn 1 lá khác trên sân; phá mục tiêu đó. |

Điều kiện thắng kiểu "giữ đủ bộ" cho bộ Ricardo. Hiệu ứng `static` đặt ở tay chỉ được chứa `win`.

```jsonl
{"code":"EX13","name":"Mảnh Đầu","type":"effect","theme":"Ricardo","level":3,"atk":1000,"def":1000,"fx":[{"kind":"static","from":["hand"],"if":[{"have":{"of":{"side":"mine","at":["hand"],"card":"EX01"}}},{"have":{"of":{"side":"mine","at":["hand"],"card":"EX02"}}}],"do":["win"]}]}
```

---

## 5. Giao thức hỏi

### 5.1 Một câu hỏi, một chỉ số

Mọi lựa chọn đều là "chọn một mục trong danh sách". Lõi đưa `actions`, bên chơi gửi lại `{rev, index}`. Đây đúng là hình dạng hiện nay của C ABI, LAN và bot.

Chọn hai lá trong mười là hai câu hỏi. Lõi chỉ đưa lá còn dẫn tới một bộ hợp lệ, nên người chơi không đi vào ngõ cụt. `Done` hiện khi đã đủ số tối thiểu.

```jsonc
{
  "rev": 41, "turn": 5, "stage": "main1", "active": 0, "actor": 1, "winner": -2, "reason": "",
  "ask": { "kind": "respond", "side": 0, "zone": "support", "slot": 2, "id": 118, "effect": 0,
           "min": 0, "max": 1, "picked": 0, "text": "" },
  "actions": [
    { "act": "activate", "side": 1, "zone": "hand", "slot": 3, "id": 402, "effect": 0, "n": 0, "text": "Vô hiệu hiệu ứng đó" },
    { "act": "pass", "side": 1, "zone": "", "slot": -1, "id": -1, "effect": -1, "n": 0, "text": "" }
  ],
  "chain": [ { "side": 0, "id": 118, "effect": 0, "zone": "support", "slot": 2, "targets": [], "state": "waiting" } ],
  "events": [ { "kind": "activated", "batch": 77, "side": 0, "zone": "support", "slot": 2, "id": 118, "n": 1 } ],
  "sides": [ "giữ nguyên cấu trúc hiện nay: units[7], supports[5], hand, extra, grave, out" ]
}
```

- Khối trên nằm trong `state`, như gói hiện nay. `ask` chỉ đủ trường với ghế đang được hỏi. Ghế kia nhận `ask` với `kind: "wait"` và mọi trường khác để trống, `actions` rỗng: `respond` đổi thành `cost` cũng đủ nói ra là đối thủ có lá đáp.
- Mọi trường đều phẳng vì `JsonUtility` của Unity không đọc được dữ liệu đa hình, từ điển hay `null`. Không hỏi thì `kind` là chuỗi rỗng.
- `reason` là mã (`lp`, `deck`, `win_card`, `surrender`, `time`, `aborted`), không phải câu tiếng Việt. Hiện `arena/src/main.rs` và `LanMatch.cs` đang dò chữ.
- `hint`: khi chơi với máy, tách thành lệnh riêng `{"op":"hint"}`, vì hiện mỗi gói tin đều trả giá một lần suy nghĩ của bot. Trong LAN, máy khách không có ván trong lõi để hỏi, nên gói phòng đấu vẫn mang `hint`, do bot tham lam tính từ góc nhìn của ghế đang được hỏi.
- `source` và `via` bỏ hẳn, vì `actions[i].id` và `effect` đã đủ.
- `events` thay `cues`. Với ghế không được hỏi: sự kiện của các bước **đã xong** gần nhất (`Duel.news`). Câu trả lời dở dang không làm `news` đổi, nên gói của ghế đó giữ nguyên từng byte. Với ghế đang được hỏi: thêm phần dở dang của bước đang chạy; khi bước xong, `shown` bỏ những sự kiện ghế đó đã xem để phim không chiếu hai lần. `Back` đưa `shown` về 0. Tất cả suy ra từ băng nên phòng đấu dựng lại vẫn ra cùng gói tin.

### 5.2 Ai thấy gì

| Người xem | Nhìn trạng thái nào |
| --- | --- |
| Ghế đang được hỏi | `mid[ghế]`, chính là `live` lúc hỏi. Rút 2 rồi bỏ 1 thì thấy lá vừa rút |
| Ghế đã trả lời trong bước này, nay tới lượt ghế kia | vẫn `mid[ghế]` của nó, tức những gì nó thấy lúc trả lời lần cuối. Lá vừa rút không biến mất khỏi màn hình |
| Ghế chưa được hỏi trong bước này | `base`, tức bước đã xong gần nhất. Việc dở dang không lọt ra được |

`Uid` không rời lõi. Khi tìm bài, lá trong bộ bài được xếp theo mã lá, các bản giống nhau gộp một, nên thứ tự không nói gì về bộ bài. Sự kiện lọc theo người xem lúc gửi: rút bài chỉ báo có một lá chuyển chỗ, tìm bài thì lộ lá vì luật bắt cho xem (INFO-7).

### 5.3 `rev` và `Back`

- `Academy.cs`, `AlbumExamples.cs`, `ChainStudy.cs` đang coi `rev` là độ dài băng. Khi nối lõi mới phải dùng độ dài băng riêng cho ba chỗ này.
- `rev` của một ghế là số câu **chính ghế đó** đã trả lời, ở cả LAN lẫn chơi với máy. Bản đầu cộng thêm số bước đã xong, nhưng số bước để lộ việc đối thủ vừa được hỏi thêm. Gói không đổi thì không gửi lại; sự kiện trong gói tính từ câu trả lời gần nhất của ghế nhận.
- Chủ phòng chỉ gửi gói cho ghế đang chờ khi nội dung gói đổi. Nếu không, số gói tin cũng nói ra số lần chọn. Kích hoạt, chọn dở rồi bấm Back: ghế kia không nhận gói nào (T162).
- `Back` xoá các câu đã trả lời của bước đang chạy. Chỉ hiện khi trong bước đó chưa tung xúc xắc, chưa lộ lá kín, chưa có câu trả lời của ghế kia, và chưa dùng quá ba lần. `Back` vẫn nằm trên băng để `rev` luôn tăng.

### 5.4 Khoảng dừng làm lộ hand trap

Nếu chỉ hỏi khi có lá đáp được, mỗi lần dừng là một lần khai "tôi có hand trap". Không dừng nghĩa là "tay sạch".

- **Với máy**: chỉ hỏi khi có lựa chọn thật. Bot không đọc khoảng dừng.
- **LAN**: `decoy = true`. Ở mọi cửa sổ `Fast`, `Negation`, `Chain` và `Closing`, của **cả hai ghế**, lõi hỏi cả khi chỉ có `pass`. Người đang lượt cũng cần mồi: sau một lượt gọi quái, họ được hỏi trước, nên bỏ qua câu hỏi nghĩa là khai tay không có phép nhanh hay hand trap (T161).
- Điều kiện mồi chỉ dùng **tin công khai**: ghế đó còn ít nhất một lá trên tay hoặc một lá úp, và trong **toàn bộ kho lá** có ít nhất một lá đáp được ở loại cửa sổ đó. Bảng loại cửa sổ tính một lần lúc nạp. Nó bỏ được phần lớn mồi ở các nhịp Damage Step.
- Nút Auto, On, Off chỉ nằm ở giao diện. Lõi và đối thủ không biết. Auto tự bấm `pass` cho câu mồi sau một nhịp rất ngắn, khoảng 0,15 giây. On hiện câu mồi như câu thật, nên người chơi có thể ngồi nghĩ để doạ. Ở lúc kết thúc chặng, Auto bỏ qua ngay cả câu thật lẫn câu mồi.

**Câu mồi che gói tin, không che thời gian suy nghĩ.** Ở chế độ Auto, dừng lâu vẫn cho đối thủ biết có câu trả lời thật, giống như ngồi bàn thật. Ai muốn giấu cả điều này thì bật On. Cái giá: khoảng 7 lệnh mỗi lượt, mỗi lệnh 2 đến 3 cửa sổ, cộng lúc hết chặng, là 20 đến 27 nhịp, tức 3 đến 4 giây mỗi lượt cộng một vòng mạng LAN mỗi nhịp **[ước lượng]**.

Tôi bỏ cờ `pace` của B. Với cờ đó, đối thủ nhận gói "đang chờ" chỉ khi có câu hỏi thật, còn khi không có thì nhận thẳng kết quả. Cờ đó lộ ngay trong chuỗi gói tin, không cần đo giờ. Câu mồi cho hai trường hợp cùng một chuỗi gói tin, và giữ được luật của `verify_guest` là ghế đang được hỏi luôn có ít nhất một lựa chọn.

---

## 6. Bot

Bot nhận góc nhìn của chính ghế mình và trả về một chỉ số. Nó không bao giờ chọn `Back`.

1. **Ngẫu nhiên hợp lệ.** Khoảng mười dòng. Dùng làm máy thử cho mọi bước của lõi.
2. **Tham lam theo lệnh.** Điểm của một hiệu ứng là tổng điểm các lệnh trong `do`, trừ phí, tính trên sân hiện tại. Diệt bằng giá trị lá tốt nhất bị diệt, rút bằng một lá, vô hiệu bằng giá trị mắt xích bị chặn. 34 quy tắc theo lệnh thay cho điểm số viết riêng cho từng `Skill` (tên `Skill` xuất hiện hơn 83 chỗ trong `bot.rs`). Lá mới không cần sửa bot. Mỗi loại câu hỏi có cách trả lời mặc định: phí bỏ lá rẻ nhất, mục tiêu lấy lá đắt nhất của đối thủ, trigger rút bài xếp cuối.
3. **Giữ hay dùng: đã thử, không làm.** Bắt bot giữ lá chặn cho tới khi giá trị chặn đủ lớn, ngưỡng giảm dần theo số lá đối thủ còn trên tay. Thử 9 cách đặt ngưỡng, mỗi cách 5.000 ván ghép cặp: chỉ giữ lá vô hiệu thì thắng 49,7 đến 50,2%, tức không khác gì; giữ mọi câu đáp thì tệ hơn (48,2 đến 48,9%). Bot tham lam chỉ có một ngưỡng: không đáp khi chẳng được lợi gì.
4. **Nhìn trước ngắn.** Chỉ chạy khi có ít nhất hai lựa chọn thật và câu hỏi là câu đầu của một bước (`answers` rỗng). Câu hỏi giữa bước, như chọn phí hay mục tiêu, dùng bot tham lam. Lấy 4 lựa chọn đứng đầu, dựng 4 thế giới có thể xảy ra, chơi tiếp bằng bot tham lam tới hết lượt sau rồi chấm điểm. Chỉ đổi khỏi nước của bot tham lam khi hơn 200 điểm. Dừng ở cuối lượt mình thì gần như không mạnh thêm (68/120 ván, so với 76/120), vì chưa thấy đối thủ trả đòn.

Thế giới dựng bằng **một** hàm của lõi: `imagine(&State, seat, seed) -> State`. Góc nhìn ở mục 5.1 không đủ để chạy tiếp, vì thiếu `win`, `pending`, `mods`, `due`, `spent` và nhiều trường khác; còn chép thẳng `State` thì bot thấy trước xúc xắc và thứ tự bộ bài. `imagine` gom mọi lá mà ghế đó không được thấy (tay, lá úp, Extra Deck của đối thủ, hai bộ bài), xếp theo mã lá, xáo lại bằng `seed` rồi chia về đúng số lượng từng chỗ, và thay `rng`. Lá đã lộ thì giữ nguyên chỗ. `seed` không được lấy từ `State.rng`. Phép thử: hai trạng thái chỉ khác cách xếp lá kín phải cho cùng một quyết định. Cách này cho bot biết đối thủ mang những lá nào nhưng không biết lá nào ở đâu; xem câu 13 ở mục 10.

Mức chơi: Mới là 2 cộng nhiễu, Thường là 2, Cao thủ là 4.

**Tốc độ.** Hôm nay một lệnh tốn khoảng 6,3 µs và một ván 71 lệnh (`docs/rust/BOT.md`). Bản phác B tốn 18,4 µs mỗi câu và 4,1 ms mỗi ván ngẫu nhiên 222 câu **[đã chạy]**. Vậy một ván đắt hơn chừng 9 lần, chủ yếu vì nhiều câu hỏi hơn.

- Ước lượng lúc thiết kế: nhìn trước tới hết lượt là 30 đến 60 câu mỗi thế giới, không phải 20. Với 4 lựa chọn và 8 thế giới thì mất 18 đến 35 ms, chưa kể chấm điểm **[ước lượng từ số đo trên]**. Vì vậy có trần 8.000 bước mỗi quyết định, khoảng 16 ms theo mức 1,9 µs mỗi bước của bản phác. Hết trần thì lấy điểm đang có. Trần đếm bước, không đếm giờ, nên kết quả vẫn lặp lại được. Bot cũ cũng chặn theo số nút (`bot.rs:923`).
- So Cao thủ với bot tham lam trên 500 hạt giống ghép cặp: 1.000 ván, tối đa chừng 30 phút thời gian luồng **[ước lượng]**. Không chạy lịch 57.120 ván cho Cao thủ.
- Lab cân bằng 285.600 ván tốn khoảng 20 phút thời gian luồng, chưa kể bot **[ước lượng từ số đo trên]**. Lab dùng bot tham lam.
- **Đã đo ở bước 22.** Lúc đầu chậm hơn ước lượng nhiều, vì danh sách hiệu ứng duy trì bị dò lại cho từng lá ở từng phép so. `State::freeze()` giữ danh sách đó trong lúc bàn đang bị mượn chỉ đọc (lập danh sách nước đi, chấm điểm), nên một lần chọn ở lượt chính giảm từ khoảng 45 xuống 10 µs. Trần hiện là 4.000 bước mỗi quyết định.

Giao diện phải gộp nhiều câu của cùng một lần kích hoạt thành một động tác. `MatchFlow.cs` đang chờ 0,42 giây cho mỗi câu của bot, nên một lần Dung hợp sẽ kéo dài vài giây nếu không gộp.

---

## 7. Thứ tự làm

Mỗi bước vừa một phiên làm việc và là một commit xanh. Cột "Phép thử" liệt kê tình huống phải chuyển sang đạt; số tình huống đạt không bao giờ được giảm. Đường dẫn ngắn: `duel/` là `arena/core/src/duel/`, `cs/` là `unity/MemeDuel/Assets/Scripts/`.

Bộ tình huống nằm ở `duel/tests/`, viết như nhật ký ván đấu, dựng bàn bằng `State::empty` và `add`. Đầu mỗi bước, viết phép thử trước.

### Đoạn 1: lõi, không ai nhìn thấy

| Bước | Việc | Tệp | Phép thử | Cửa phải qua |
| ---: | --- | --- | --- | --- |
| 1 | Kiểu dữ liệu, bộ nạp, bộ kiểm, luật bộ bài. Gắn thẻ git `luat-2` cho lõi cũ | `duel/mod.rs`, `duel/data.rs`, `duel/tests/fixtures.jsonl`, `duel/tests/skills.jsonl`, một dòng trong `lib.rs` | T001, T002 | 95 lá thử và 113 dòng của skill, route cũ nạp được. Mỗi luật ở mục 4.2 có một dòng sai bị từ chối đúng câu. Tình huống trùng tên thử thẳng hàm kiểm bộ bài bằng hai `Row` dựng tay, vì bộ nạp đã cấm trùng tên |
| 2 | Máy viết lời in tiếng Việt | `duel/text.rs`, `duel/tests/fixtures.vi.txt` | so với tệp mẫu | Thêm một lệnh mà quên lời thì không biên dịch. Chủ dự án duyệt bảng cụm từ một lần |
| 3 | `State`, chạy lại, chia bài, các chặng, rút, bỏ bài cuối lượt, thắng thua | `duel/state.rs`, `duel/run.rs`, `duel/turn.rs` | T003, T004, T005, T007, T008, T011, T014, T015, T030 | 1.000 ván chỉ bỏ qua đều kết thúc vì hết bài. `run()` có đủ hai cái chặn ở mục 2, điều 7 |
| 4 | Chuỗi, bỏ qua hai lần, tốc độ, các lệnh rút, đốt, hồi, diệt, tìm, vô hiệu, trục xuất | `duel/chain.rs`, `duel/ops.rs` | T010, T012, T013, T016, T017, T027, T040, T041, T057, T058, T064 | Lưu giữa chuỗi rồi mở lại ra cùng trạng thái |
| 5 | Luật riêng của phép và bẫy, phí, lá phải còn trên sân lúc giải | `duel/chain.rs`, `duel/ops.rs` | T018, T019, T032, T053, T066, T067, T068, T119, T120, T121, T122, T123 | Đủ 12 tình huống |
| 6 | Gọi thường, hiến tế, úp quái, Flip Summon, đổi thế, cửa sổ vô hiệu lượt gọi, `fresh` | `duel/summon.rs`, `duel/turn.rs` | T021, T023, T024, T026, T028, T029, T033, T036, T037, T093, T094, T097, T098 | Đủ 13 tình huống |
| 7 | Trigger, bốn nhóm SEGOC, lỡ thời điểm, trigger trên tay, `Forced` và hiệu ứng `on: phase`, bộ đếm, lệnh `summon` cơ bản (từ tay, từ vùng trục xuất) | `duel/trigger.rs`, `duel/ops.rs`, `duel/turn.rs` | T009, T039, T042, T043, T044, T045, T046, T047, T048, T049, T050, T092, T141, T142, T143, T144 | Thêm bốn phép thử `j_*` của `judge/` cho lỡ thời điểm, lá úp, một lần quét, bài trên tay |
| 8 | Chỉ số, hiệu ứng duy trì, trang bị, `live_statics`, `began`, lệnh `turn`, xét lại mục tiêu lúc giải | `duel/stats.rs`, `duel/ops.rs` | T022, T025, T054, T095, T124, T131, T132, T133, T134, T135, T136, T137, T147, T152 | Thêm hai phép thử `j_negated_*`: lá bị vô hiệu không tăng ATK và không cấm gì |
| 9 | Năm loại giới hạn, vô hiệu hiệu ứng và `muted`, trục xuất rồi trả lại sân, hồi sinh đơn giản, trả về bộ bài | `duel/ledger.rs`, `duel/ops.rs` | T006, T034, T035, T051, T052, T055, T056, T059, T060, T061, T062, T063, T069, T070, T071, T126, T145, T146, T151, T157, T158, T159 | Đủ 22 tình huống |
| 10 | Tuyên bố đánh, tính sát thương, chọn lại mục tiêu | `duel/battle.rs` | T020, T072, T073, T074, T075, T077, T078, T079, T080, T081, T082, T083, T153, T155 | Đủ 14 tình huống |
| 11 | Năm nhịp Damage Step, thoát sớm, FLIP trong trận, lá nào dùng được ở nhịp nào | `duel/battle.rs` | T084, T085, T086, T087, T088, T089, T090, T091, T154, T156 | Đủ 10 tình huống |
| 12 | Fusion, Ritual, tự gọi từ tay | `duel/summon.rs` | T103, T104, T105, T106, T107, T117 | `covers()` khớp cách thử mọi tổ hợp trên tập nhỏ |
| 13 | Extra Monster Zone, mũi tên, Link | `duel/zones.rs`, chép hàm từ `materials.rs`, bản cũ để nguyên | T076, T096, T108, T109, T111, T112, T113 | Hàm cũ và hàm mới cho cùng danh sách ô trên 10.000 bàn ngẫu nhiên |
| 14 | Synchro, Xyz, giới hạn hồi sinh | `duel/summon.rs`, `duel/ops.rs` | T038, T065, T099, T100, T101, T102, T110, T114, T115, T116, T118, T149 | Đủ 12 tình huống |
| 15 | Token, đổi quyền điều khiển, hẹn giờ, chọn một trong nhiều, tung xu, `win`, thêm lượt gọi, kết thúc Battle Phase | `duel/ops.rs` | T125, T127, T128, T129, T130, T148, T150, T163 | Mỗi lệnh trong `Op` có ít nhất một phép thử |
| 16 | Góc nhìn từng ghế, sự kiện từng ghế, câu mồi, `rev`, `Back` | `duel/view.rs`, `duel/run.rs` | T031, T138, T139, T140, T160, T161, T162 | Phép thử rò tin: đổi lá kín ở tay của **một trong hai ghế** thì cả dãy gói của ghế kia giống từng byte. Đủ 163 tình huống |
| 17 | Máy thử lớn và đối chiếu ocgcore | `duel/tests/fuzz.rs`, `duel/tests/hidden.rs`, `experiments/ocgcore/rules.test.ts` | 10.000 ván ngẫu nhiên | Mọi ván kết thúc hoặc chạm trần, phát lại giống hệt, mở lại ở mỗi câu thứ mười giống hệt. Ít nhất 20 tình huống khớp ocgcore, chỗ lệch có ghi lý do. Chạy đợt lớn: `MEME_DUELS=10000 cargo test --release -p meme-duel-core --lib duel::tests::fuzz` |

### Đoạn 2: nội dung và nối vào game

| Bước | Việc | Tệp | Cửa phải qua |
| ---: | --- | --- | --- |
| 18 | Lấy khuôn quái và route từ `duel/tests/skills.jsonl`, chạy script ra dòng nháp cho từng lá. Bỏ qua 47 lá Pendulum | `scripts/arena/effects.mjs`, `arena/data/effects.jsonl` | Mọi lá quái nạp được. Có danh sách lá còn trùng hiệu ứng |
| 19 | Khuôn cho phép và bẫy. Đổi tên RL3 ngay trong `effects.jsonl`, không đụng `source.json` hay `rules.tsv`. Viết bộ dựng sẵn cho luật mới vào **tệp riêng** `decks.json`, cùng mã bộ với bản cũ; 11 trên 39 bộ đang có lá Pendulum nên phải thay lá. `presets.json` và `curated.json` để nguyên tới bước 30, vì lõi cũ, bài học, băng mẫu và phép thử LAN đều so khớp từng lá với chúng | như trên, `arena/data/decks.json` | Phép thử của lõi cũ vẫn đạt. Mọi bộ trong `decks.json` hợp lệ. Mỗi hiệu ứng lên chuỗi ít nhất một lần trong ván ngẫu nhiên. Lá tìm bài luôn còn lá để tìm. Bộ có quái Dung hợp phải có phép Dung hợp |
| 20 | Cầu nối: `MATCH` thành `enum { Old(Game), New(Duel) }`, chọn bằng trường `rules` khi `start`. Ván mới lấy bộ từ `decks.json`. Thêm lệnh `hint`. JSON của `library` có thêm `effects` (mã băm mọi dòng), `prints` (số lá trong gói mới ứng với lá nào trong `cards`) và `ready` (bộ mới, ghi bằng mã bền). Ván mới có `"rules":3` và `rev` ở vỏ gói, tăng 1 theo mọi câu trả lời của cả hai ghế; máy khách gửi đúng số đó trong `play` và `bot`. `board` để dựng bàn cho bài học dời sang bước 27, khi biết bài học cần gì | `bridge.rs`, `catalog.rs`, `duel/pool.rs` | Một ván trọn vẹn qua `md_request`. Phép thử cũ của cầu nối vẫn đạt. Máy khách LAN hiện tại vẫn mở được phòng |
| 21 | Bot tham lam theo lệnh | `duel/bot.rs`, `duel/tests/bots.rs` (chạy lớn bằng `MEME_DUELS=10000`) | 10.000 ván không lỗi. Thắng bot ngẫu nhiên trên 90% |
| 22 | Nhìn trước có trần bước (phần "giữ hay dùng" đã thử và bỏ, xem mục 6) | `duel/bot.rs`, `duel/view.rs` (`imagine`) | Cao thủ thắng bot tham lam rõ rệt trên 500 hạt giống ghép cặp. 99% quyết định dưới 50 ms. Đổi cách xếp lá kín không đổi quyết định |
| 23 | Unity: **thêm** trường mới vào kiểu dữ liệu, giữ trường cũ, rẽ nhánh theo `rules`. Băng mới có kiểu riêng vì `moves` đổi dạng. Một bảng chọn duy nhất cho mọi loại câu hỏi. Bàn, tay bài và HUD vẽ được từ trường mới | `cs/Client/DuelData.cs`, `Decisions.cs`, `ResponseRoom.cs`, `DropChoices.cs`, `PlayCommands.cs`, `ActionRail.cs`, `CardDrag.cs`, `CardDragView.cs`, `StoneTable.cs`, `MatchHud.cs`, `TurnIndicator.cs`, `Opening.cs` | `csc` biên dịch được. Bản đã vá đánh hết một ván với máy, có ảnh chụp từng loại câu hỏi. Học viện, album, luyện tập vẫn chạy bằng lõi cũ |
| 24 | Unity: phim chuỗi chạy theo `events`, từng mắt xích, dừng được giữa chừng. Gộp câu hỏi của bot | `cs/Studio/ChainPlayback.cs`, `ChainView.cs`, `BoardBeats.cs`, `CardPath.cs`, `Choreography.cs`, `Combat.cs`, `cs/Client/MatchFlow.cs`, `ExampleOutcome.cs`, `ChainHistory.cs`, `DuelLog.cs` | Một ván có Fusion, hand trap và chuỗi bốn mắt xích xem được từ đầu tới cuối |
| 25 | Unity: đọc hiệu ứng, trạng thái trên sân, nút Auto, On, Off. Chuyển các bộ soát của ván đấu | `cs/Client/EffectReader.cs`, `FieldStatus.cs`, `TacticalUI.cs`, `CollectionRules.cs`, `ChainAudit.cs`, `DragAudit.cs`, `DuelAudit.cs`, `FinishAudit.cs`, `InteractionAudit.cs`, `MotionAudit.cs`, `MovieAudit.cs`, `PerformanceRecorder.cs`, `PopCatAudit.cs`, `StoneAudit.cs`, `TacticsAudit.cs` | Ở nhánh luật mới, không còn chỗ nào trong C# so tên `skill` hay `route`. Các bộ soát đạt trên ván mới |
| 26 | Phòng đấu và LAN: `serial`, `hint` trong gói phòng, `rev` riêng từng ghế | `arena/room/src/lib.rs`, `arena/lan/src/duel.rs`, `protocol.rs`, `play.rs`, `arena/lan/examples/lan_peer.rs`, `cs/Network/RoomPerspective.cs`, `LanMatch.cs`, `PublicPosition.cs`, `LanAudit.cs`, `cs/Lab/RoomAudit.cs` | Hai tiến trình đánh hết 100 ván ngẫu nhiên có câu mồi. Phim trên bàn chạy ở cả hai máy, không nhảy cóc. Bản cũ bị từ chối bằng câu dễ hiểu. Phép thử tấn công cũ vẫn đạt |
| 27 | Lệnh `book` và `lesson` của cầu nối. Học viện dùng bàn dựng sẵn thay cho băng dài, chơi ngay trên bàn đấu, bỏ trắc nghiệm | `duel/lesson.rs`, `arena/data/academy.json`, `cs/Client/Academy.cs`, `StudyMenu.cs`, `AcademyAudit.cs` | Mọi bài học mở được và đi hết |
| 28 | Sinh lại album, luyện tập, cảnh mẫu, bộ chọn lọc bằng bot mới | `arena/data/album-lines.json`, `practice.json`, `showcase.json`, `chain-study.json`, script sinh tương ứng, `cs/Client/AlbumExamples.cs`, `AlbumAudit.cs`, `ChainStudy.cs`, `PracticeAudit.cs` | Các phép soát của C# và `check.mjs` đạt |
| 29 | Lab cân bằng, Studio và các script đang đọc `rules.tsv` chuyển sang `Duel` và `effects.jsonl` | `arena/src/main.rs`, `arena/src/art.rs`, `arena/core/examples/`, `studio/sim/src/`, `studio/build.mjs`, `scripts/arena/balance.mjs`, `titles.mjs`, `meme-evidence.mjs`, `fonts/corpus.py`, `community/bot/cards.mjs` | Lab chạy hết một lượt và ghi được báo cáo. Không script nào còn mở `rules.tsv` |
| 30 | Đổi lõi mới thành mặc định, xoá lõi cũ và mọi trường cũ trong `DuelData.cs`, `decks.json` thay `presets.json` và `curated.json`, viết lại `docs/rust/LUAT.md` | theo mục 8 | `cargo test`, clippy và `check.mjs` xanh. Không còn chữ `Skill::` hay `Route::`. Xoá trường cũ thì `csc` chỉ ra mọi chỗ C# còn sót |

**Nhịp gộp.** Bước 1 đến 17 không đổi game nên có thể gộp vào `main` khi chủ dự án muốn. Bước 18 đến 30 ở chung một nhánh. Bước nào cũng xanh, nhưng từ bước 23 tới 28 game chạy hai lõi cùng lúc, tuỳ màn hình, nên chưa nên phát hành ở giữa. Chỉ chủ dự án quyết định gộp.

**Luật đóng băng.** Từ bước 1, lõi cũ không nhận thêm lá, luật hay cân bằng. Chỉ sửa lỗi làm sập game.

**Đủ tệp C#.** 46 tệp đang đọc các trường `verb`, `cues`, `hint`, `resolution`, `phase`, `via`, `material`. Cả 46 đều có tên trong bước 23 đến 28 **[đã đối chiếu]**. Lý do phải kể hết: `JsonUtility` lặng lẽ bỏ qua trường lạ, nên tệp bị quên sẽ hiện màn hình trống chứ không báo lỗi.

**Bước 23 để lại.** Mở game với `-newRules` thì "Ván mới" chạy bằng lõi mới. Mọi câu hỏi đi qua một chỗ (`AskTray.cs`): lá và ô bấm được trên bàn thì bấm ngay trên bàn, còn lại hiện trong khay. Bốn việc phải xong trước bước 30:

**Bước 24 để lại.** `Client/NewScenes.cs` kể lại sự kiện của lõi mới bằng `cues`, `chain`, `resolution` mà sân khấu đã biết diễn. Câu hỏi có thể chen giữa chuỗi, giữa lúc trả nguyên liệu và giữa đòn đánh, nên ba thứ đó chờ đủ rồi mới diễn. Sự kiện `resolved` nói rõ mắt xích kết thúc ra sao: `applied`, `negated` (bị mắt xích sau chặn), `muted` (lá đang bị vô hiệu trên sân), `lost`. Hai chuỗi trong cùng một gói thì chỉ diễn chuỗi dài hơn (`shortcut:`).

**Bước 25, phần đã làm.** Góc nhìn có thêm `marks` (điều gì đang tác động lên từng quái ngửa) và `bans` (ai đang bị cấm gì), bảng Trạng thái sân đọc từ đó. `spent` trong mỗi `sides[k]` liệt kê hiệu ứng đã hết lượt dùng, trên những lá người xem được biết. Công tắc "Đáp trả" có ba mức: Tự động (bỏ qua lúc hết pha), Luôn hỏi, Không hỏi. Còn lại: `ExampleOutcome.cs` và các bộ soát cũ còn đọc `skill`, `route`; chúng chỉ chạy trên lõi cũ nên làm cùng bước 27, 28.

**Bước 26 để lại.** Mỗi gói kể lại mọi việc từ câu trả lời gần nhất của ghế nhận, nên mất gói không làm hổng nhật ký; `NoteRoomGap` bỏ hẳn. Khi một bên đang chọn dở (trả giá, chọn nguyên liệu, ô, mục tiêu), bên đó thấy trước bên kia, nên mã bàn chỉ tính ở câu hỏi `act`, `respond`, `trigger`, `victim`, lúc chờ và lúc hết ván. Hai bản ghi dài ngắn khác nhau; phép so đòi mọi vị trí được hỏi của bên này phải có đúng thứ tự ở bên kia. Câu mồi có cả ở lượt của chính mình: một pha chỉ có nút đi tiếp thì màn hình tự bấm, trừ khi "Đáp trả" ở mức Luôn hỏi. Ván mạng luôn chơi luật mới.

**Bước 27 để lại.** Một bài học là một ván thật từ bàn dựng sẵn. Lõi giữ kịch bản: `{"op":"lesson","index","step"}` mở bài tại một bước, mọi nước khác bị từ chối bằng lời, và gói trả về có `step` (bước đang chờ), `hint` (nước cần đi) cùng `auto` (câu hỏi người học không cần thấy). Ô đặt, nguyên liệu và quái hiến tế thì chọn tuỳ ý, trừ khi bài nêu rõ. Unity chỉ vẽ bảng lời dạy và sáng nước cần đi. Chữ trên lá giờ đổi theo màn hình (`Engine.Words`): bài học và phòng LAN luôn hiện chữ luật mới, không cần `-newRules`. Còn lại: lời bài học mới có tiếng Việt; mặt lá in sẵn vẫn là chữ cũ tới bước 29; `tutorials.json` của cốt truyện vẫn dùng lõi cũ tới bước 28; tiến độ học của bản cũ không chuyển sang vì 15 bài đã khác.

**Bước 28 để lại.** Luật mới là luật duy nhất để mở ván, không còn cờ `-newRules`. `samples.rs` cho máy tự chơi rồi lọc ra ba tệp: ví dụ của 842 trên 885 lá, bài mở màn của 35 bộ, 14 cảnh trong tủ khoảnh khắc. Băng do Unity gửi ghi bộ bài bằng mã bền của thư viện, nên cầu nối đổi sang mã lá trước khi mở. 43 lá chưa có ví dụ thì màn hình không hiện nút xem. Bài tập và cốt truyện không còn nước đi ghi sẵn: gợi ý do máy chơi nghĩ theo thế trận. Ván cũ đã lưu vẫn mở được bằng lõi cũ. Các phép soát chỉ kiểm hình ảnh còn phát lại ván của luật cũ, để ở `scripts/arena/fixtures/old-*.json` (có cả `old-practice.json`) và `impact-cases.json`; xoá cùng lõi cũ ở bước 30. Đủ năm mảnh X1–X5 cho ra câu "Đủ 5 mảnh Phong Ấn", câu này mở cảnh kết của Vũ Công Người Brazil. Chữ mới trên màn đấu đã có 11 ngôn ngữ (`i18n/new-rules.json`); lời bài học và chữ trên lá vẫn chỉ có tiếng Việt.

**Bước 29 để lại.** `meme-lab catalog` ghi `library.json` đã mang chữ, loại và chỉ số của luật mới (`duel::printed` trong `duel/face.rs`), và toàn bộ mặt lá đã in lại từ đó. 48 mã chưa có dòng trong `effects.jsonl` (47 lá Pendulum và X6) được cất: `library()` đánh dấu `held`, `Library.Index()` phía Unity đánh dấu lại theo `prints`; kho chơi còn 881 lá, tên và ảnh của lá đã cất vẫn giữ. Tên lá trong kho lấy theo luật mới, nên BR-03 và RL3 hết trùng tên; RL3 đang mang tên tạm "Meme Này Sẽ Làm Bạn Thùng Thùng", chờ chủ dự án đặt. Lab: `meme-lab balance <thư mục> [số seed] [seed gốc] [bot 0..2]` chạy trên `duel`. Lần đo 1.482 ván cho đi trước thắng 48,04%; `mixi` thắng 96%, `brainrot` 71%, `lol` 70%, thấp nhất là `verified-phong-an` 5%, `ngot` 22%, `dau-do` 24%. Chưa cân bằng lại. Studio: `studio/sim` 0.3.0 viết lại trên `duel` (`draft.rs`, `trial.rs`). Lá thử là một dòng luật chèn ngay sau lá mẫu, vì bài tìm trong bộ được đưa ra theo thứ tự kho; chèn ở cuối kho làm bản nháp không đổi gì vẫn cho kết quả khác. Còn lại cho bước 30: phía Unity gỡ các bài kiểm còn phát băng luật cũ và các nhánh `Fresh`; phía Rust xoá lõi cũ theo mục 8, kèm các script và ví dụ đo lõi cũ (`scripts/arena/balance*.mjs` cùng bài thử, `arena/print/balance.html`, `arena/core/examples/{bot_match,curated_pairs,seal_match}.rs`, các CSV cũ trong `docs/rust/`) và chỗ gọi chúng ở `scripts/check.mjs` dòng 18 và `.github/workflows/arena.yml` dòng 77–78. Thứ tự làm ở [RANH-GIOI.md](RANH-GIOI.md).

**Bước 30, nửa Unity.** Giao diện chỉ còn đọc `packet.view`; các nhánh `Fresh`, phòng thử `Scripts/Lab` và kịch bản `room`, `tactics` đã gỡ. Bài kiểm tự tìm ván có tình huống cần xem bằng `Search` trong `PositionAudit.cs`, nên đổi hiệu ứng không làm hỏng băng nào.

**Bước 30, nửa Rust.** Đã xoá lõi cũ (ván, bot, `Skill`, `Route`), hai băng `old-*.json` và các công cụ chỉ đo lõi đó. `catalog.rs` chỉ còn tên, tranh, nhãn, bộ mẫu; loại, chỉ số và chữ lấy thẳng từ `duel::printed`. Gói `library` bớt bốn trường không ai đọc: `skill`, `aim`, `route`, `recipe`. Băng luật cũ bị từ chối bằng câu "Bản ghi thuộc phiên bản khác.", tệp của người chơi còn nguyên. Còn lại: `decks.json` thay `presets.json` và `curated.json` (Unity còn đọc `decks`, `curated`, `plans`), và viết lại `LUAT.md` (phía frontend).

**Soát bước 26.** Đã sửa năm lỗi. Nặng nhất: quái Xyz bị lật úp vẫn giữ nguyên liệu, nhưng máy khách tưởng gói đó lộ bài kín nên bỏ ván. Bốn lỗi còn lại: xin thua giữa lúc chọn dở làm hai mã bàn khác nhau (giờ giữ mã cũ); phòng LAN bày danh sách bộ bài cũ (16 trên 39 bộ khác `decks.json`, giờ đọc `ready` qua `RoomDeck`); gói vừa có nước bị mất vừa có xin thua làm hổng nhật ký; và bốn lá đổi từ phép, bẫy sang quái làm sáng nhầm hàng ô khi mở game không có `-newRules`.

**Soát PR sau bước 22.** Đã sửa bảy lỗi, phép thử ở `duel/tests/reviews.rs`. Một chỗ giữ nguyên có chủ ý: quái đã thua trận không làm mục tiêu cho hiệu ứng nào (DMG-9; chưa đối chiếu mã ocgcore). Khi có nhiều quái "phải bị đánh" thì nay bên thủ chọn, đúng BAT-15.

- **Mặt lá in sẵn theo dữ liệu cũ.** 156 lá khác loại, 182 lá khác công, 15 lá khác cấp, 12 lá khác thủ. Lệnh `pool` đã sửa bảng đọc và các con số trên bàn, nhưng khung và chữ trong ảnh `StreamingAssets/Print` vẫn là bản cũ. `lab catalog` phải đọc `effects.jsonl` rồi in lại ảnh (làm cùng bước 29).
- **Chưa dịch.** Chữ mới trên màn đấu và chữ của 885 lá chỉ có tiếng Việt, 10 ngôn ngữ kia chưa có.
- **Xem lại theo cảnh.** `review` nhận thêm `by` (1 hoặc -1) để nhảy tới chỗ kế tiếp có điều mới, và trả `told` là số sự kiện đã thấy. Nước bấm nửa chừng rồi "Chọn lại" vẫn hiện khi xem lại. Ván LAN chưa lưu.
- **Chưa gặp trong 24 ván thử.** Câu hỏi `option` (chưa lá nào dùng) và `order`.

**Kho 750 lá trùng hiệu ứng.** Bước 18 và 19 không giải quyết việc này, chỉ biến nó thành danh sách. Danh sách đó chỉ được ngắn lại. Viết hiệu ứng riêng cho từng lá là việc của chặng 2 trong lộ trình, làm được ngay sau bước 21 vì khi đó lá mới chơi thử được liền.

---

## 8. Xoá gì, khi nào

Tất cả xoá ở bước 30, trong một commit. Trước đó không xoá gì, để luôn quay lại được.

| Xoá | Thay bằng |
| --- | --- |
| `resolve.rs`, `choices.rs`, `skills.rs`, `traits.rs`, `studio.rs` | `duel/`, `effects.jsonl` |
| `Game`, `Player`, `Unit`, `Trap`, `Intent`, `Phase`, `Verb`, `Action`, `Replay` trong `lib.rs` | `State`, `Duel`, `Opt`, `Tape` |
| Tráo quái vào tay đầu, trần LP, giới hạn 60 lượt, Link +300, Xyz +500, mỗi phép một lần mỗi lượt, Dung hợp không cần phép | không thay, đó là luật nhà |
| Danh sách tổ hợp nguyên liệu trong `materials.rs` | `covers()`; hàm vùng và mũi tên đã chép ở bước 13 |
| Phần sinh lời in trong `catalog.rs` | `duel/text.rs` |
| `bot.rs` và hằng số theo `Skill` | `duel/bot.rs` |
| Phép thử đọc trạng thái riêng hoặc khẳng định luật nhà trong `tests.rs` | `duel/tests/` |
| `rules.tsv` | `effects.jsonl` |
| `presets.json`, `curated.json` | `decks.json` |
| Trường cũ trong `DuelData.cs` (`verb`, `cues`, `resolution`, `phase`, `source`, `via`) | trường mới, đã có từ bước 23 |
| Trong C#: đoán kết quả theo tên hiệu ứng, chi phí LP theo tên, `Aim()` | `actions[i].text`, `events` |
| Nhánh `Old` của cầu nối | không thay |

**Giữ**: nạp danh mục và bí danh mã lá, `bridge.rs`, C ABI hai hàm, `arena/room`, tầng mạng LAN. 47 lá Pendulum vẫn nằm trong `source.json`, không có dòng trong `effects.jsonl` nên không vào bộ bài được.

---

## 9. Tương thích

| Thứ | Chuyện gì xảy ra | Cách làm |
| --- | --- | --- |
| Giao thức LAN | Lên phiên bản 5. Hai máy khác bản không vào chung phòng được | `Version` đang so đủ bốn trường và từ chối trước khi trao đổi. Đừng sửa phép băm: `local_label` băm đúng chuỗi JSON `library` mà Unity gửi sang, thêm byte ở một bên là LAN không mở được. Chỉ thêm trường `effects` vào `Catalog` (bước 20), hai bên tự băm cùng một chuỗi. Hiện câu "hai máy cần cùng bản game" |
| Bàn trong gói LAN | Giữ `units[7]`, `supports[5]` và luật "có lựa chọn khi và chỉ khi tới lượt trả lời" | Sửa `Packet` và `Board` trong `verify_guest`, vẫn từ chối trường lạ và mã lá kín |
| Đếm nước đi bị lỡ khi mất mạng | `NoteRoomGap` ở `LanMatch.cs` giả định `rev` tăng đúng 1 mỗi gói. Với `rev` riêng từng ghế thì sai | Vỏ gói LAN có thêm `serial`, tăng 1 mỗi khi nội dung gói của đúng ghế đó đổi; gửi lại gói cũ thì giữ số cũ. Phim chạy khi `serial` đổi. `rev` chỉ còn là mã gửi kèm lệnh. **Đã làm ở bước 26** |
| Xác nhận kết quả | `ResultAck.rev` phải so với `rev` của ghế khách, không phải độ dài băng | Sửa ở `Duel::acknowledge` |
| Băng ghi ván | Phiên bản 4 (bản 3 trước đợt sửa luật ngày 29/12/2026). `moves` là mảng số, trước là mảng đối tượng khoảng 108 byte mỗi nước | Trần 20.000 câu trả lời, dưới 100 KB, vừa giới hạn 768 KiB của phòng. Trần thứ hai là 10.000 bước liền không có câu trả lời |
| Bản ghi và ván lưu cũ | Không mở được bằng lõi mới | C# đọc `version` **trước** khi đọc `moves`, vì `JsonUtility` có thể cho ra mảng sai mà không báo lỗi. Báo rõ và giữ tệp. `Journal` đang giữ tệp cũ sẵn |
| Dữ liệu lá thay đổi giữa hai bản game | Chỉ băng có dùng lá bị sửa mới hỏng. Thêm lá mới hay sửa chính tả thì 1.004 băng và ván lưu của người chơi vẫn mở được | `data` là FNV-1a 64 bit trên `serde_json` của các dòng **đã đọc**, chỉ gồm lá trong hai bộ và token chúng tạo ra, xếp theo mã, bỏ `name`. Không băm byte của tệp, vì `autocrlf` làm hai máy ra hai kết quả. Khác thì từ chối kèm câu "bản ghi thuộc bộ lá khác". Sửa lõi làm đổi cách chạy thì tăng `version` |
| Hồ sơ người chơi | Giữ nguyên: tiến độ, vật phẩm, ngôn ngữ | Không đổi định dạng. `RecoverProgress` gặp ván cũ thì bỏ qua |
| Bộ bài tự xếp | Mã bền giữ nguyên. Bộ 40 lá cũ vẫn đúng cỡ | Bộ có lá Pendulum, lá đã cất hoặc quá 3 lá cùng tên thì vẫn mở được trong phòng xếp bài, hiện lá cần thay. Không tự xoá lá |
| Studio | Lá thử hiện ghép từ `Skill` và `Route` | Đọc thẳng một dòng `effects.jsonl`. Làm ở bước 29 |

---

## 10. Câu hỏi còn mở và lựa chọn mặc định

Không câu nào chặn bước 1 đến 17. Nếu chủ dự án không nói gì thì làm theo cột phải.

| # | Câu hỏi | Mặc định |
| ---: | --- | --- |
| 1 | Có giữ lõi cũ trong bản phát hành để mở ván lưu cũ không? | Không. Từ chối rõ ràng, giữ tệp |
| 2 | Hai lá chỉ khác con số có tính là trùng hiệu ứng không? | Có. Trong lúc chuyển chỉ báo cáo, từ chặng 2 thì chặn |
| 3 | Lặp vô tận khi không còn giới hạn lượt? | Chạm 20.000 câu trả lời, hoặc 10.000 bước liền không có câu trả lời, thì huỷ ván, không ai thắng, không thưởng |
| 4 | Câu mồi trong LAN bật hay tắt? | Bật, không cho tắt |
| 5 | Chế độ đáp trả lúc mới cài? | Auto |
| 6 | Đổi tên BR-03 hay RL3? | Đổi RL3. Tên mới do chủ dự án đặt |
| 7 | Danh sách lá hạn chế (SET-3)? | Chưa có. Lõi nhận trường `limit` của danh mục, mặc định 3 |
| 8 | Phép và bẫy dùng xong rời sân sau mắt xích của nó hay sau cả chuỗi? | Sau cả chuỗi. Đã đối chiếu ocgcore, khớp |
| 9 | Mắt xích không làm gì có làm lỡ thời điểm của sự kiện ở mắt xích trước không? | Có, đọc theo TRG-6. Đã đối chiếu ocgcore, khớp |
| 10 | Các điểm chưa có nguồn: WIN-7, WIN-11, SS-8, DMG-7, DMG-18, INFO-8 | Theo cột "What to build" ở mục 19 của `LUAT-DAC-TA.md` |
| 11 | Mười bản dịch? | Dịch bảng cụm từ, không dịch từng lá. Lõi đưa bảng ra bằng `{"op":"phrases"}` và ghi `words` cạnh mỗi `text`; định dạng ở `duel/phrase.rs` |
| 12 | Đấu ba ván có Side Deck, khán giả? | Không làm trong đợt này. Giới hạn thời gian đã làm ngày 25/12/2026 (WIN-13) |
| 13 | Bot Cao thủ có được biết đối thủ mang những lá nào (không biết lá nào ở đâu) không? | Có, như người đã quen bộ của đối thủ. Nếu không muốn, `imagine` bốc lá từ bộ dựng sẵn cùng chủ đề |

---

## 11. Rủi ro lớn nhất

1. **Hai lõi cùng sống quá lâu.** Giảm bằng luật đóng băng ở mục 7, và làm bước 23 đến 26 liền nhau.
2. **Cửa sổ sai một chút trông vẫn như đúng.** Riêng bản phác B đạt đủ 18 phép thử mà vẫn sai bốn luật. Vì vậy 163 tình huống phải có trước lá đầu tiên, và cần ocgcore làm ý kiến thứ hai.
3. **Quá nhiều câu hỏi.** 222 câu mỗi ván ngẫu nhiên so với 71 lệnh hôm nay. Giảm bằng Auto, không hỏi câu một đáp án, tự chọn ô khi người chơi không cần. Trong LAN, câu mồi cộng thêm vài giây mỗi lượt (mục 5.4); đo thật ở bước 26 rồi mới chỉnh nhịp.
4. **Unity chưa có giấy phép trên máy này.** C# chỉ được biên dịch rồi vá vào bản đã dựng. Bước 23 đến 25 không đổi được cảnh hay shader.
5. **Từ vựng phình thành ngôn ngữ lập trình.** Giữ chính sách ở mục 4.1, xem lại danh sách lệnh sau mỗi 100 lá.

## 12. Đã kiểm gì, chưa kiểm gì

**Đã chạy** trong `rules/judge/`:

- Phép thử của hai bản phác: A 17 trên 17, B 18 trên 18.
- Phép thử tôi viết thêm: B hỏng 5 trên 8, A hỏng 1 trên 1. Năm chỗ hỏng của B thuộc bốn luật: bài trên tay, lỡ thời điểm, lá úp tự kích, lá bị vô hiệu. Ba phép thử đạt của B không nói lên nhiều: một cái dùng loại lệnh cấm mà bản phác chưa cài, một cái đạt nhờ lá phép về Mộ đúng lúc.
- Khối kiểu ở mục 2 và 4 biên dịch được, lấy thẳng từ tệp này. 12 mẫu, EX13, 95 lá thử và 113 dòng của skill, route cũ đọc được, ghi lại không đổi. Ba dòng cố ý sai bị từ chối.
- 163 mã tình huống ở mục 7 có mặt đúng một lần mỗi mã.
- Hàm ATK của bản phác cho đúng cả hai thứ tự của T152 (`judge/atk/atk.rs`).
- Vòng trigger bắt buộc trong bản phác B lặp mà không hỏi ai, chỉ dừng khi bộ đếm `visit` tràn số và sập (`critic/src/tests.rs`).

**Đã đối chiếu với mã nguồn** ở commit `de1bead8`: `lib.rs`, `choices.rs`, `resolve.rs` (620 dòng đầu), `bridge.rs`, `view.rs`, `arena/room`, `arena/lan` (`duel.rs`, `play.rs`, `protocol.rs`), `DuelData.cs`, `MatchFlow.cs`, `Progress.cs`. Từ `27333b06`, commit mà `impact.md` đọc, lõi, phòng đấu, LAN và Unity không đổi.

**Chưa kiểm**: 23 tình huống T141 đến T163 mới chỉ là lời, trừ phần tính ATK của T152. Tôi không chạy phép thử nào trong kho. Con số 154 phép thử, 1.004 băng và 750 lá trùng hiệu ứng lấy từ `impact.md`. Thân các hàm mới chưa có. Sơ đồ mermaid chưa được dựng thành hình.
