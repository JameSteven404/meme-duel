# Kinh tế Meme Duel: thiết kế

Ngày: 2026-12-01 · Phiên: economy · Nghiên cứu: `RESEARCH.md` · Mã: `src/economy/` · Test: `tests/economy/` · Demo: `design/economy/index.html`

**Không có thanh toán tiền thật.** Không nạp, không quảng cáo, không bán gì bằng tiền ngoài đời. Mọi thứ kiếm bằng cách chơi.

Ăn khớp với `docs/gacha/DESIGN.md`: giữ nguyên giá pack, tỉ lệ, pity, giá Bụi và bộ khởi đầu của phiên gacha. Chỗ khác với gacha liệt kê ở mục 9.

## 0. Quyết định đã chốt (người dùng, 2026-12-01)

| Câu hỏi | Chốt |
|---|---|
| Có Duel Pass không? | **Có, 1 nhánh miễn phí** (không có nhánh Gold) |
| Cosmetic mua bằng gì? | **Tiền riêng: Điểm Flex 💅.** Like để dành cho pack, không bị cosmetic tranh mất |
| Độ cày | **Nhẹ:** chơi ~1 giờ/ngày thì khoảng **1 tuần** có bộ theo hệ đủ UR/SR |

## 1. Ba loại tiền

| Tiền | Tương đương Master Duel | Dùng để | Kiếm từ |
|---|---|---|---|
| **Like 👍** | Gem | mở pack (100/pack) | trận, nhiệm vụ, điểm danh, Pass, thành tựu |
| **Bụi Meme ✨** | Craft Points (gộp 4 loại thành 1) | chế lá (N 20 · R 60 · SR 200 · UR 800) | phá lá dư, nhiệm vụ tuần, Pass, thành tựu |
| **Điểm Flex 💅** | (không có; MD bán cosmetic bằng Gem) | cosmetic: khung avatar, sleeve, avatar, sân đấu | Pass, thành tựu, chuỗi điểm danh |

XP Duel Pass không phải tiền, không tiêu được.

Like và Bụi giữ tên của phiên gacha. Điểm Flex là tên mới theo kiểu "flex" (khoe), vì cosmetic chỉ để khoe.

Không có đường đổi qua lại giữa các loại tiền, trừ một chiều "lá dư → Bụi" (mục 6).

## 2. Nguồn kiếm (số trong `src/economy/content.ts`)

### 2.1 Trận đấu

| Sự kiện | Like | XP Pass | Giới hạn |
|---|---|---|---|
| Thắng (bot hoặc bạn) | 20 | 40 | tổng Like từ trận ≤ **150/ngày** |
| Thua | 10 | 20 | như trên |
| Thắng trận đầu tiên trong ngày | +50 | — | 1 lần/ngày, không tính vào trần |
| Đầu hàng (người bỏ cuộc) | 0 | 0 | — |
| Thắng bạn (PeerJS) quá 5 trận/ngày | tính như thua | tính như thua | chặn hai người "đổi thắng" cho nhau |
| Ván dưới 3 lượt (kể cả đối thủ đầu hàng sớm) | 0 | 0 | chặn hai máy đầu hàng qua lại để cày |
| Cùng một ván báo hai lần (tải lại trang…) | 0 | 0 | ví nhớ 50 mã ván gần nhất |
| Hoà | như thua | như thua | — |
| Rớt mạng giữa trận | 0 | 0 | không ai gọi hook |

Thắng chỉ hơn thua 10 Like, để người mới thua nhiều vẫn tiến bộ, và để thắng giả qua PeerJS không đáng công (mục 7).

### 2.2 Nhiệm vụ (đổi lúc 0h giờ máy; tuần đổi vào thứ Hai)

- **Ngày:** 3 nhiệm vụ chọn tất định theo ngày từ 6 mẫu ("Đấu 3 trận", "Thắng 2 trận", "Cà khịa bạn bè: thắng 1 trận với bạn", "Xé 1 pack"…). Mỗi nhiệm vụ cho **30 Like + 50 XP**.
- **Tuần:** 3 nhiệm vụ từ 5 mẫu ("Thắng 10 trận", "Đấu 20 trận", "Xé 5 pack", "Chế 1 lá", "Xong 10 nhiệm vụ ngày"). Mỗi nhiệm vụ cho **100 Like + 50 Bụi + 150 XP**.
- Nhiệm vụ cần engine phát sự kiện (vd. "Triệu hồi Link 3 lần", "Thắng bằng hệ Toang") để sau: chỉ cần engine gọi `track(state, 'summon:link', now)` và thêm mẫu vào pool.
- Không bỏ qua hay đổi được nhiệm vụ: ít nút, ít trường hợp. Nhiệm vụ nào khó thì để qua ngày mai.

### 2.3 Điểm danh

20 Like mỗi ngày. Chuỗi liên tiếp 7, 14, 21… ngày được thêm **100 Like + 30 Flex**. Nghỉ 1 ngày thì chuỗi về 1, nhưng không mất gì đã nhận.

### 2.4 Duel Pass miễn phí

- Mùa **28 ngày** (mùa 1 bắt đầu 2026-11-30), **30 cấp**, **200 XP/cấp**. Sang mùa mới thì XP và cấp về 0; đồ đã nhận vẫn giữ.
- Thưởng: cấp chia hết cho 5 → **40 Flex + 1 cosmetic chỉ có ở Pass**; cấp chia hết cho 3 → **60 Bụi**; còn lại → **30 Like**.
- Tổng một mùa: **480 Like · 480 Bụi · 240 Flex · 6 cosmetic**.
- Chơi ~1 giờ/ngày được ~470 XP/ngày, nên max cấp sau ~13 ngày. Như vậy trễ một hai tuần vẫn kịp max, không phải chơi mỗi ngày.

### 2.5 Thành tựu (1 lần)

9 thành tựu, phát tự động khi đạt mốc: thắng 1/25/100 trận, hạ bạn 10 lần, xé 10/100 pack, chế 5 lá, đăng nhập 7/30 ngày. Tổng **2.000 Like · 200 Bụi · 710 Flex**. Đây là nguồn Flex chính trong tháng đầu.

### 2.6 Người mới

1000 Like (10 pack) + bộ khởi đầu 40 lá theo hệ, không có UR (của phiên gacha, mục 4a).

## 3. Chỗ tiêu

| Chỗ tiêu | Giá | Ghi chú |
|---|---|---|
| Pack 8 lá | 100 👍 | 5 pack theo đợt + 9 pack theo hệ (gacha) |
| Chế lá | 20 / 60 / 200 / 800 ✨ | N / R / SR / UR (gacha) |
| Avatar | 60 💅 | Doge Ngơ, Mèo "Hả?" |
| Sleeve | 120–250 💅 | Xanh Đêm Huyền Thoại, Stonks Đi Lên |
| Khung avatar | 150–300 💅 | Dát Vàng Fake, RGB Gaming |
| Sân đấu | 400–450 💅 | Quán Trà Đá, Phòng Trọ Deadline |
| Đổi Bụi → Điểm Flex | 25 ✨ = 1 💅, lô 10 💅 | chỉ một chiều; chỗ tiêu Bụi khi đã đủ lá |

- Cửa hàng cosmetic có 8 món bán, tổng **1.790 Flex**; Pass có thêm 6 món không bán. Cosmetic không ảnh hưởng sức mạnh.
- Mua rồi thì "Dùng" (trang bị theo từng loại). Chưa có chỗ hiển thị trong trận; khi nối vào màn Trận đấu thì đọc `state.equipped`.
- Không có Secret Pack, Bundle hay Structure Deck: pack theo hệ của gacha đã làm vai trò Secret Pack, còn bộ khởi đầu làm vai trò Structure Deck.

## 4. Một ngày chơi ~1 giờ

Giả sử 8 trận (5 thắng, trong đó 1 thắng bạn; 3 thua), làm hết nhiệm vụ ngày, điểm danh:

| Nguồn | Like/ngày | Bụi/ngày | Flex/ngày |
|---|---|---|---|
| Trận: 5×20 + 3×10, cộng thắng đầu ngày 50 | 180 | — | — |
| Nhiệm vụ ngày 3×30 | 90 | — | — |
| Điểm danh (gồm chuỗi 7 ngày) | 34 | — | 4 |
| Nhiệm vụ tuần (300 Like, 150 Bụi mỗi tuần) | 43 | 21 | — |
| Duel Pass (lúc đang lên cấp, ~13 ngày đầu mùa) | ~37 | ~37 | ~18 |
| **Cộng** | **~385** (≈ 4 pack) | **~58** + Bụi từ phá lá dư | **~22** |

Mức trần một ngày (chạm trần trận + mọi nhiệm vụ): khoảng 400 Like. Tháng đầu có thêm ~2.000 Like từ thành tựu.

## 5. Bảng cân đối: bao nhiêu ngày có bộ hoàn chỉnh và một lá UR

**Bộ hoàn chỉnh:** bộ khởi đầu của hệ, cộng mọi lá **SR và UR** mang tag hệ đó, lá Main đủ 3 bản, lá Extra 1 bản.

Mô phỏng ở `tests/economy/balance.test.ts`, dùng đúng mã ví và mã gacha (openPack, pity, finish, phá lá dư, chế): mỗi ngày chơi như mục 4, tiêu hết Like vào pack của hệ mình, phá lá dư, rồi dùng Bụi chế lá còn thiếu (UR trước). Mỗi hệ chạy 5 seed, lấy trung vị.

Rà lại theo **kho hiện tại: 1341 lá** (86 UR / 331 SR / 429 R / 495 N), đọc toàn bộ `docs/card-list-v1.md` + `docs/cards/expansion-*.md` như trang catalog. Có **36 hệ đủ 20 lá trở lên**. Pack lấy đúng từ `G.packsFor` của gacha (Gói Tổng Hợp + pack mọi hệ ≥12 lá, commit f5b16d9); bộ khởi đầu theo luật mới tặng tối đa 2 lá Extra SR (d6e895c).

**Hệ lớn (≥45 lá):**

| Hệ | Số ngày | Pack đã mở | Lá trong hệ | SR / UR |
|---|---|---|---|---|
| Ai Hỏi | 12 | 67 | 55 | 20 / 4 |
| Sinh Viên | 10 | 61 | 49 | 18 / 3 |
| Lật Kèo | 9 | 57 | 47 | 16 / 3 |
| Cà Khịa | 6 | 43 | 55 | 8 / 5 |
| Tổng Tài | 6 | 43 | 47 | 12 / 3 |
| Brainrot | 6 | 43 | 46 | 9 / 4 |
| Hội Anh Em | 5 | 36 | 55 | 14 / 1 |
| Mèo Meme | 5 | 36 | 48 | 12 / 3 |
| Toang | 4 | 33 | 64 | 10 / 2 |
| Khối | 3 | 28 | 51 | 10 / 4 |
| **Trung vị** | **6** | | | |

**Hệ nhỏ (23–39 lá, 26 hệ: F1, 500 Bros, Ngọt, VTuber, Mixi, One Piece, Naruto, JoJo, Pokémon, Chiikawa…):** trung vị **0 ngày**, chậm nhất 4 ngày (F1). Hệ nhỏ chỉ có 3–13 SR và 1–5 UR. Giới hạn Extra SR trong bộ khởi đầu không đổi kết quả: nguyên nhân là ngày 0 đã mở ~16 pack (1000 Like quà người mới + thưởng ngày đầu) vào một pool chỉ ~25 lá, lá trùng phá ra đủ Bụi chế phần còn thiếu. Hệ nhỏ không đủ 40 lá Main, người chơi vẫn phải ghép lá ngoài hệ, nên xong sớm chấp nhận được.

Ngày 0 là ngày tải game.

- **UR đầu tiên:** ngay ngày 0 ở mọi hệ: 10 pack đầu đã chạm pity UR (20 pack) hoặc trúng tỉ lệ 2,5%. Chế riêng 1 UR (800 Bụi) bằng Bụi từ phá lá dư mất khoảng 3–5 ngày.
- Hệ lớn hoàn chỉnh trong **2–12 ngày**, trung vị 6: vẫn đúng mức "nhẹ ~1 tuần". Ai Hỏi lâu nhất vì có tới 20 SR. Không đổi mức thưởng.
- **Cả kho** (1341 lá, Main 3 bản, Extra 1 bản) khi mở pack toàn kho: **32% sau 30 ngày, 68% sau 90 ngày, 91% sau 180 ngày, đủ hết ở ngày ~311**. Đó là mục tiêu dài hạn cho người thích sưu tầm. Đủ rồi thì Bụi dư đổi sang Điểm Flex (mục 3).
- Test sẽ đỏ nếu sau này ai chỉnh số làm trung vị hệ lớn ra ngoài 4–10 ngày, có hệ nào quá 14 ngày, UR đầu tiên chậm hơn 2 ngày, tháng đầu sưu tầm được ≥50% kho, hoặc đủ kho trước 4 tháng.

## 6. Chống lạm phát

1. **Trần ngày cho nguồn lặp lại**: trận ≤150 Like/ngày, nhiệm vụ cố định 3 ngày + 3 tuần, điểm danh 1 lần. Chơi 5 giờ cũng chỉ hơn chơi 1 giờ khoảng 50 Like.
2. **Nguồn lớn chỉ 1 lần**: quà người mới, thành tựu.
3. **Giá cố định, không giảm giá**: pack 100, giá Bụi và Flex không đổi theo thời gian.
4. **Chỗ tiêu "đốt" tiền**: pack biến Like thành lá; chế lá tốn gấp 3–4 lần giá phá (phá UR được 200, chế tốn 800), nên mỗi vòng phá rồi chế đều mất Bụi.
5. **Không đổi qua lại** giữa Like, Bụi và Flex, nên không có vòng lặp nhân tiền.
6. **Trần số dư 99.999** mỗi loại, để dữ liệu không phình và lỗi cộng nhầm không thành vô hạn.
7. **Pass reset mỗi mùa** (28 ngày): XP không tích lũy qua mùa.
8. **Sổ cái chỉ giữ 300 dòng gần nhất**: lịch sử không phình localStorage. Số dư vẫn đúng vì nằm riêng.
9. **Bụi → Flex (đã làm, `exchangeDust`):** mô phỏng toàn kho cho thấy người chơi đều đặn đủ cả kho ở ngày ~315, sau đó Bụi dư chất đống (hơn 26.000 sau 1 năm). Đổi 25 Bụi lấy 1 Flex, theo lô 10 Flex, không có chiều ngược lại. Tỉ lệ đắt để không ai phá lá lấy cosmetic: 1 UR phá ra 200 Bụi = 8 Flex, chưa đủ một avatar. Không chặn theo % bộ sưu tập vì ví không biết bộ sưu tập (nằm ở save gacha).

## 7. Giới hạn: không có server, không có trọng tài

**Dữ liệu ở localStorage nên người chơi gian lận được.** Mở DevTools sửa `meme-duel:economy:v1` là có 99.999 Like. Không thể chặn khi không có backend. Cách xử lý:

| Rủi ro | Cách giảm | Chặn được tới đâu |
|---|---|---|
| Sửa localStorage | **Chấp nhận** vì chơi vui. Bộ sưu tập là "luật danh dự", như gacha đã ghi | Không chặn |
| Sửa file xuất rồi nhập | File xuất có **checksum** (FNV-1a + muối). Sửa tay một con số thì nhập bị từ chối ("Checksum không khớp") | Chặn sửa vô tình hay sửa tay nhanh. Không chặn người đọc mã nguồn (muối nằm trong mã mở) |
| Hai bạn "đổi thắng" qua PeerJS | Thắng bạn chỉ tính **5 trận/ngày**; thắng chỉ hơn thua 10 Like; mọi trận chung trần 150 Like/ngày | Gian lận tối đa thêm ~50 Like/ngày so với chơi thật: không đáng công |
| Client báo kết quả sai (sửa code PeerJS) | Mỗi máy tự cộng thưởng cho chính mình. Không có trọng tài thì kết quả do mỗi bên tự khai. Khi nối engine: hai máy so hash nhật ký trận; lệch thì cả hai chỉ nhận thưởng thua | Giảm cãi nhau, không chống được người cố tình |
| Chỉnh giờ máy để reset nhiệm vụ | Không chặn. Tiến độ theo ngày chỉ lớn hơn chứ không nhân lên vô hạn (trần ngày vẫn còn) | Chấp nhận |

Đề xuất: **chấp nhận gian lận**, vì game không có bảng xếp hạng chung, không có tiền thật, và chỉ chơi với bạn bè. Trần ngày và checksum đủ ngăn "lỡ tay" và làm gian lận nhỏ không đáng công. Nếu sau này có server (vd. bảng xếp hạng), lúc đó mới ký kết quả trận và số dư phía server.

## 8. Mã và API

`src/economy/` là TypeScript thuần, không dùng DOM. Mọi hàm nhận `now: Date` để test tất định.

| Hàm (`wallet.ts`) | Việc |
|---|---|
| `fresh(now)`, `load(storage, now)`, `save(storage, s)` | Tạo / đọc / ghi ví (key `meme-duel:economy:v1`) |
| `earn(s, cur, n, reason, now)` | Cộng tiền (cắt ở trần 99.999), ghi sổ cái. Trả `Tx` hoặc `null` |
| `spend(s, cur, n, reason, now)` | Trừ nếu đủ, không đủ trả `null` và không đổi gì |
| `roll(s, now)` | Đổi ngày/tuần/mùa thì reset phần tương ứng (các hàm dưới tự gọi) |
| `recordDuel(s, { won, vs, surrendered }, now)` | Thưởng sau trận, áp trần |
| `checkIn(s, now)` | Điểm danh, chuỗi ngày |
| `track(s, event, now, n?)` | Ghi sự kiện: tiến độ nhiệm vụ + tự phát thành tựu |
| `claimMission(s, id, now)`, `claimPass(s, level, now)` | Nhận thưởng |
| `buyCosmetic(s, id, now)`, `equip(s, id)` | Cửa hàng Flex |
| `exchangeDust(s, flex, now)` | Đổi Bụi → Flex theo lô |
| `exportSave(s)`, `importSave(text)` | Xuất/nhập file JSON có checksum, báo lỗi tiếng Việt |

**Nối với gacha** (`gacha-bridge.ts`): `withGachaSave(s, gachaSave, reason, now, fn, event?)` chép số dư ví vào `gachaSave.likes/dust`, gọi hàm của gacha (`openPack`, `craft`, `dismantle`, `dismantleExtras`), rồi ghi phần chênh lệch vào sổ cái. Nhờ vậy không phải sửa mã gacha:

```ts
const pulls = withGachaSave(wallet, gsave, 'Mở ' + pack.name, now, () => G.openPack(gsave, pack, catalog), 'pack');
if (pulls) await playOpening(pack, featured, pulls, () => wallet.bal.like >= G.PACK_PRICE);
```

**Hook kết thúc trận** (`match-hook.ts`): demo đấu bot (`play.html`) và chơi qua mạng (`src/net`) gọi đúng một hàm khi ván xong, mỗi máy tự cộng ví của mình:

```ts
const r = reportMatchEnd({ matchId, me, winner /* 0 | 1 | 'draw' */, vs: 'bot' | 'friend', turns: state.turn, resignedBy });
toast(settlementText(r)); // "+20 👍 Like · +40 XP Pass" hoặc lý do không có thưởng
```

- `matchId` phải giống nhau mỗi lần báo cùng một ván và khác giữa các ván: bot dùng `bot-${seed}-${Date.now()}`, mạng dùng mã phòng + seed.
- Hook áp mọi giới hạn ở mục 2.1. Bản thuần `settleMatch(state, end, now)` dùng cho test.
- Đã gắn: ván bot ở `design/play.ts` (136888a, matchId `bot-${seed}`, seed = Date.now()), ván mạng ở `design/net-lobby.ts` (a565e50, matchId do host sinh và gửi cho khách). Nhiệm vụ theo sự kiện engine (triệu hồi Link, kích hoạt bẫy…) vẫn để sau: khi engine phát thì gọi `track`.

## 9. Chỗ khác với `docs/gacha/DESIGN.md`

| Mục | Gacha (mục 4) | Economy | Lý do |
|---|---|---|---|
| Thắng / thua | 30 / 10 | **20 / 10** | Người dùng chọn cày nhẹ, nhưng thêm nguồn mới (tuần, Pass, điểm danh, thành tựu) nên trận phải giảm. Mô phỏng ở mục 5 xác nhận |
| Trần Like từ trận | 150 | 150 | giữ |
| Nhiệm vụ ngày | 3 × 40 | **3 × 30** + nhiệm vụ tuần | như trên |
| Nơi giữ số dư | `SaveData.likes/dust` | ví economy là nguồn thật, gacha save chỉ là bản sao khi gọi qua cầu | để có sổ cái chung cho mọi nguồn |

Phiên gacha đã theo mức thưởng của economy (commit 7c4a94a), nên hai dòng đầu bảng giờ đã khớp.

**Kho 1341 lá:** gacha đã có pack cho mọi hệ ≥12 lá (f5b16d9) và giới hạn Extra SR trong bộ khởi đầu (d6e895c). Màn Cửa hàng của economy dùng `G.packsFor` nên hiện đủ 38 pack.

Màn gacha riêng (`design/gacha/`) vẫn đọc `likes` trong save của nó. Sau khi mở pack ở màn Ví, save gacha đã được chép số dư mới, nhưng thưởng trận cộng ở màn Ví thì màn gacha chỉ thấy sau lần mở pack tiếp theo. Khi phiên gacha đổi sang đọc ví thì hết lệch.

## 10. Chưa làm

- Hiển thị cosmetic trong trận / trang chủ (`state.equipped`).
- Nhiệm vụ cần sự kiện engine.
- Nút đầu hàng ở ván bot (`play.html` chưa có, nên chưa truyền `resignedBy`).
- So hash nhật ký trận giữa hai máy PeerJS.
- Hoàn Bụi khi cân bằng lại lá (bài học từ banlist của Master Duel): khi nerf lá nào thì cho phá bản đã có với giá chế đầy đủ trong 2 tuần.
