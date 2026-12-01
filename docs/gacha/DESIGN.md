# Gacha / mở pack — đề xuất thiết kế

Ngày: 2026-12-01 · Phiên: gacha · Nghiên cứu: `RESEARCH.md` · Prototype: `design/gacha/index.html`, mã ở `src/ui/gacha/`.

**Không có thanh toán tiền thật.** Mọi tiền tệ chỉ nhận qua chơi. Không có cửa hàng nạp, không có quảng cáo.

## 0. Xây bộ: tự do hay phải sở hữu — **đã chốt: B, bắt buộc sở hữu** (người dùng, 2026-12-01)

Mọi chế độ chỉ dùng lá đã mở hoặc đã tạo. Hệ quả cần làm khi nối vào trò chơi:
- Spec mục 10 (xây bộ tự do) phải sửa theo quyết định này. Phiên gacha không sửa spec; việc này để phiên sở hữu spec làm.
- Màn Xây bộ (`design/deck.html`) cần lọc theo bộ sưu tập và giới hạn số bản theo số đã có.
- Người mới cần đủ lá để ghép một bộ 40 lá ngay, nên có **bộ khởi đầu** (mục 4a, đã chốt).
- Vì bộ sưu tập nằm ở localStorage nên đây là luật danh dự giữa bạn bè, không chống gian lận được.

Ba phương án đã đưa ra để chọn:

| Phương án | Xây bộ | Ưu | Nhược |
|---|---|---|---|
| A. Song song | Đấu với bạn (phòng mã) mặc định **tự do**, toàn bộ kho. Chủ phòng bật được "Chỉ lá đã sở hữu". Đấu bot/xếp hạng (nếu có) dùng bộ sưu tập. | Bạn mới vào chơi ngay, không bị chặn; gacha là phần sưu tầm + khoe finish | Gacha bớt "ý nghĩa" khi đấu bạn bè |
| **B. Bắt buộc sở hữu** (đã chọn) | Mọi chế độ chỉ dùng lá đã có | Gacha có trọng lượng, có mục tiêu cày | Bạn mới bị thiệt; lưu localStorage nên ai cũng sửa được dữ liệu, không công bằng thật |
| C. Chỉ trang trí | Xây bộ tự do mọi nơi; gacha chỉ mở **finish** (bóng, holo…) | Không ảnh hưởng cân bằng | Mất cảm giác "mở được lá mới" |

Lưu ý kỹ thuật: dự án là web tĩnh, không backend, bộ sưu tập nằm ở localStorage. Ai cũng sửa được file xuất ra, nên phương án B chỉ là "luật danh dự" giữa bạn bè.

## 1. Tổng quan

- 4 bậc độ hiếm **N / R / SR / UR** gắn với từng lá (mục 2, bảng đầy đủ ở cuối).
- **Pack** 8 lá, giá 100 Like. 5 pack theo đợt + 9 pack theo hệ (mục 3).
- **Finish** tách khỏi độ hiếm: Thường, Bóng, Hoàng Gia, Vàng Kim, Khung Meme (mục 6).
- **Like** nhận khi đấu và làm nhiệm vụ, có trần ngày (mục 4).
- **Bụi Meme** để phá/tạo lá (mục 5).
- Bộ sưu tập ở localStorage, xuất/nhập file JSON (mục 7).

## 2. Độ hiếm từng lá

Tính tự động bằng `src/ui/gacha/catalog.ts` → hàm `rate()`, đọc thẳng các file bài trong `docs/` và điểm cân bằng ở `docs/balance/scores-*.md`. Bảng sinh bằng `node design/gacha/gen-rarity.mjs --table`. Khi thêm lá mới, chạy lại là có độ hiếm.

**Điểm nổi bật** (cộng dồn):

| Tiêu chí | Điểm |
|---|---|
| Boss Extra Deck: ≥8 sao/hạng, Link-4+, hoặc ATK ≥3000 | +4 |
| Extra Deck khác | +2 |
| Quái Nghi lễ | +3 |
| Quái ≥7 sao | +2 · 5–6 sao +1 · quái thường −1 · Pendulum +1 |
| Phép Sân của hệ | +2 |
| Bẫy Phản, Phép/Bẫy Duy trì, Phép Nhanh, Phép Nghi lễ | +1 |
| Tìm bài / lợi bài ("từ bộ lên tay", "bốc 2"…) | +1 |
| Vô hiệu (trừ Extra) | +1 |
| Điều kiện thắng đặc biệt | +3 |
| Điểm cân bằng đánh giá "mạnh" (`docs/balance/`) | +1 |
| **Meme rất nổi** (danh sách `ICONIC`: Gigachad, Doge/Cheems, Stonks, Rickroll, Uno Reverse, Ai hỏi, Thì?, Quay xe, 6-7, Tralalero, Tung Tung Sahur…) | +2 |

**Ngưỡng:** ≥4 → **UR**, 2–3 → **SR**, 1 → **R**, ≤0 → **N**. Chỉnh tay (`OVERRIDE`): đầu Bị Phong Ấn là UR, 4 mảnh là SR (gom đủ bộ là một hành trình).

**Cân lại Mèo Meme và Tổng Tài** (người dùng duyệt 2026-12-01): bản đầu bỏ sót các meme mèo và ngôn tình rất nổi, nên hai hệ chỉ có 5 SR + 1 UR và 8 SR + 2 UR. Mô phỏng của phiên economy cho thấy 1000 Like ban đầu đã đủ bộ. Đã thêm vào `ICONIC`: Mèo "Hả?", Mèo Xoay Ú Ì Á, Mèo Chuối Khóc, Bingus, Mèo Cau Có, Mèo Cầu Vồng Bánh Quy, Mèo Xoay Vô Cực, "Nữ nhân, cô đã thu hút…", "Trời lạnh rồi, cho nhà họ Vương phá sản đi", Mẹ chồng "Cầm năm tỷ…", Bugatti Màu Gì?; và `OVERRIDE` Hoàng Thượng (MM-E1) lên UR. Giờ cả hai hệ có 10 SR + 3 UR, ngang Sinh Viên và Toang.

**Kết quả:** 33 UR (8%) · 111 SR (28%) · 113 R (28%) · 145 N (36%). Mỗi pack theo hệ có đủ 4 bậc, trừ Túi Thần Kỳ (Doraemon) chưa có UR; khi đó ô UR rơi xuống SR.

Người dùng muốn đổi bậc lá nào thì thêm vào `OVERRIDE` hoặc `ICONIC`; bảng ở cuối file sẽ khác sau khi chạy lại.

## 3. Pack, tỉ lệ, bảo hiểm

| Ô | UR | SR | R | N |
|---|---|---|---|---|
| Lá 1–7 | 2,5% | 7,5% | 35% | 55% |
| Lá 8 | 2,5% | 7,5% | 90% | — |

Giữ nguyên tỉ lệ Master Duel. Trung bình 1 UR mỗi ~5 pack.

**Bảo hiểm (pity), đếm dồn qua mọi pack, không cần mua 10 một lần:**
- 10 pack liên tiếp không ra SR+ → lá 8 của pack thứ 10 thành SR.
- 20 pack liên tiếp không ra UR → lá 8 của pack thứ 20 thành UR.
- Màn cửa hàng hiện "SR chắc chắn sau x pack nữa, UR sau y pack nữa". Minh bạch hơn Master Duel.

**Pack:**
- Theo đợt: Gói Gốc (v1, 165 lá), Bốn Hệ Mới (exp-01), Lá Chế Pinterest (exp-02), Mở Khoá (exp-03), Túi Thần Kỳ (exp-04).
- Theo hệ: Ai Hỏi, Lật Kèo, Cà Khịa, Toang, Hội Anh Em, Brainrot, Mèo Meme, Sinh Viên, Tổng Tài. Pool là mọi lá mang tag đó ở mọi đợt. Lá trung lập chỉ có trong pack theo đợt.
- Mặt gói là lá UR ATK cao nhất của pool.
- "Mở 10": mở 10 pack, hiện lưới 80 lá xếp theo độ hiếm (bỏ hoạt ảnh từng gói).

Secret Pack kiểu Master Duel (mở khoá 24 giờ): **để ngoài v1**. Pack theo hệ đã thay vai trò đó.

## 4. Tiền tệ: Like 👍

**Nguồn chính là `docs/economy/DESIGN.md`** (phiên economy, người dùng chốt 2026-12-01: Duel Pass 1 nhánh miễn phí, tiền thứ 3 "Điểm Flex" 💅 chỉ mua cosmetic, độ cày nhẹ). Ví và sổ cái ở `src/economy/` (key `meme-duel:economy:v1`) giữ số dư Like/Bụi/Flex. Gacha giữ giá pack, tỉ lệ, giá Bụi; `SaveData` của gacha giữ bộ sưu tập, pity, bộ khởi đầu.

Tóm tắt mức thưởng Like hiện tại (số chính xác xem file economy):

| Nguồn | Like | Giới hạn |
|---|---|---|
| Người chơi mới | 1000 (10 pack) + bộ khởi đầu (mục 4a) | 1 lần |
| Thắng / thua trận | 20 / 10 | tổng từ trận ≤150/ngày; đầu hàng không nhận |
| Thắng trận đầu tiên trong ngày | +50 | 1 lần/ngày |
| Nhiệm vụ ngày | 30 mỗi nhiệm vụ | 3/ngày |
| Điểm danh | 20 | 1 lần/ngày |
| Nhiệm vụ tuần | 100 Like + 50 Bụi mỗi nhiệm vụ | 3/tuần |
| Duel Pass (28 ngày, 30 cấp, nhánh miễn phí) | tổng 480 Like / 480 Bụi / 240 Flex | 1 mùa |

Theo mô phỏng của phiên economy (`tests/economy/balance.test.ts`, chạy trên commit 2133a1d sau khi cân lại Mèo Meme / Tổng Tài ở mục 2), số ngày để đủ SR/UR cho bộ một hệ: Ai Hỏi 9, Sinh Viên 7, Lật Kèo 6, Cà Khịa 5, Tổng Tài 5, Mèo Meme 4, Brainrot 4, Toang 3, Hội Anh Em 3. Trung vị 5 ngày, đúng mức "~1 tuần" người dùng chọn. UR đầu tiên thường ra ngay ngày 0. Mọi trận (đấu bạn, đấu bot) đều cộng Like vì lá phải tự mở mới dùng được.

Hằng số `EARN` trong `src/ui/gacha/gacha.ts` chỉ dùng cho các nút "giả lập" trong trang demo gacha; khi nối ví thì thưởng đi qua `src/economy/`.

### 4a. Bộ khởi đầu (người dùng duyệt 2026-12-01)

- Lần đầu vào cửa hàng, người chơi chọn 1 trong 9 hệ (Ai Hỏi, Lật Kèo, Cà Khịa, Toang, Hội Anh Em, Brainrot, Mèo Meme, Sinh Viên, Tổng Tài). Chỉ chọn 1 lần, nhận cùng 1000 Like ban đầu.
- Nội dung (`starterDeck()` trong `src/ui/gacha/gacha.ts`): lá Main của hệ, lấy bậc thấp trước, N ×3, R ×2, SR ×1, tới khi đủ đúng 40 lá; cộng 1 bản mỗi lá Extra Deck không phải UR. **Không có UR**, để mở pack vẫn có ý nghĩa.
- Bộ khởi đầu chơi được ngay, nhưng chưa tối ưu: người chơi mở pack hệ đó để có UR và thêm bản SR.
- Lá trung lập chưa được tính vào bộ khởi đầu. Nếu bộ của hệ nào thiếu lá nối (Tuner, nguyên liệu Link…), có thể thêm vài lá trung lập sau khi chạy thử với engine.

## 5. Chế tạo: Bụi Meme ✨

Một loại bụi cho mọi bậc. Master Duel dùng 4 loại CP riêng theo bậc; với game bạn bè thì một loại dễ hiểu hơn.

| Bậc | Phá được | Tạo tốn | Tỉ lệ phá/tạo |
|---|---|---|---|
| N | 5 | 20 | 1:4 |
| R | 20 | 60 | 1:3 |
| SR | 50 | 200 | 1:4 |
| UR | 200 | 800 | 1:4 |

- Bản có finish phá được nhiều hơn: Bóng ×1,5 · Hoàng Gia ×3 · Vàng Kim ×5 · Khung Meme ×8.
- Tối đa 3 bản mỗi lá (đúng luật bộ). Bản thứ 4 trở đi vẫn được giữ; nút "Phá bản dư" phá bản thường trước, giữ bản có finish.
- Lá tạo ra cũng tung finish như mở pack.

## 6. Finish

| Finish | Có ở | Tỉ lệ | Hình |
|---|---|---|---|
| Thường | mọi bậc | còn lại | lá phẳng |
| Bóng | mọi bậc | N 4% · R 5% · SR/UR 9% | vệt sáng chéo + đốm phản chiếu chạy theo góc nhìn |
| Hoàng Gia | SR, UR | SR 2% · UR 3% | holo cầu vồng lăng kính trên ảnh, khung bạc |
| Vàng Kim | SR, UR | SR 0,6% · UR 1% | khung dát vàng, ánh kim đổi hướng |
| Khung Meme | UR | 0,4% | viền cầu vồng quay, kim tuyến, holo nhẹ toàn lá |

Mọi finish vẽ bằng CSS (`src/ui/gacha/finish.css`). Nghiêng theo chuột/ngón tay, hoặc gyroscope trên điện thoại (iOS cần bấm cho phép). Khi máy bật giảm chuyển động thì tắt nghiêng và hoạt ảnh.

## 7. Bộ sưu tập: lưu, xuất, nhập

- Key localStorage `meme-duel:gacha:v1`, dạng `{ v, likes, dust, cards: { id: { finish: số bản } }, pity, day, opened }`.
- **Xuất**: tải file `meme-duel-bo-suu-tap-YYYY-MM-DD.json`. **Nhập**: chọn file, kiểm tra dạng (`parseSave` từ chối số âm, finish lạ, sai phiên bản), hỏi xác nhận rồi thay bộ hiện tại.
- localStorage hỏng hoặc bị chặn (chế độ riêng tư) thì vẫn chơi được trong phiên, chỉ không lưu.
- Lá được nhận dạng bằng `id` = slug tên lá. **Rủi ro:** đổi tên lá sau này sẽ làm mất lá đó trong bộ sưu tập cũ. Khi engine có `CardDef.id` cố định thì đổi sang id đó.

## 8. Hoạt ảnh mở pack (đã làm trong prototype)

1. **Hào quang gói**: vàng = có SR, cầu vồng = có UR. 35% gói có SR/UR sẽ "nâng cấp" muộn ~1 giây (chớp sáng, gói nảy).
2. **Xé**: vuốt ngang ≥55% bề rộng gói (vệt sáng chạy theo ngón tay), hoặc bấm vào gói. Mép trên bay đi, chớp sáng, gói tụt xuống.
3. **Chia lá**: 8 lá bay từ tâm ra lưới (4×2 trên máy tính, 3 cột trên điện thoại), úp. **Lưng lá báo bậc**: thường xanh đêm, SR vàng, UR xanh tím có vệt sáng.
4. **Lật**: bấm từng lá hoặc "Lật tất cả". UR rung 0,65 giây, chớp trắng, tia sáng xoay, lật chậm. Lá có finish xoay thêm 1 vòng khi lộ mặt. "Lật tất cả" vẫn diễn đủ UR.
5. **Tổng kết**: nhãn MỚI, số lá mới, số lá có finish; "Mở tiếp" hoặc "Xong". Nút "Bỏ qua" có ở mọi bước.

## 9. Chưa làm / để sau

- Âm thanh (chưa có hệ âm thanh chung).
- Nối với engine: Like từ trận thật, nhiệm vụ, xây bộ chỉ từ lá đã sở hữu (mục 0).
- Ảnh meme thật (component lá đang dùng ô ảnh tạm).
- Secret Pack, sự kiện, bảng xếp hạng sưu tầm.
- Không thêm thư viện nào; mọi thứ là CSS + TypeScript sẵn có.

## Phụ lục: độ hiếm từng lá

Sinh bởi `node design/gacha/gen-rarity.mjs --table` ngày 2026-12-01 (sau khi cân lại Mèo Meme / Tổng Tài). Đừng sửa tay: sửa tiêu chí trong `catalog.ts` rồi chạy lại.

### v1

| Mã | Lá | Loại | Hệ | Độ hiếm | Lý do |
|---|---|---|---|---|---|
| AH-01 | Ai hỏi? | effect L4 | ai-hoi | **SR** | meme rất nổi |
| AH-02 | Seen không rep | effect L3 | ai-hoi | **R** | vô hiệu |
| AH-03 | Bộ trưởng trả lời? | effect L6 | ai-hoi | **SR** | 5–6 sao, vô hiệu |
| AH-04 | Hỏi chấm | effect L2 | ai-hoi | **N** | lá phổ thông |
| AH-05 | Ủa alo? | effect L4 | ai-hoi | **N** | lá phổ thông |
| AH-06 | Khum quan tâm | effect L4 | ai-hoi | **N** | lá phổ thông |
| AH-07 | Đang soạn tin… | effect L1 | ai-hoi | **N** | lá phổ thông |
| AH-08 | Cạn lời | effect L4 | ai-hoi | **N** | lá phổ thông |
| AH-09 | Thuê bao quý khách… | effect L5 | ai-hoi | **R** | 5–6 sao |
| AH-10 | Hỏi gì nói nấy | normal L4 | ai-hoi | **N** | quái thường |
| AH-11 | Bơ đẹp | Bẫy counter | ai-hoi | **SR** | Bẫy Phản, vô hiệu |
| AH-12 | Ý kiến hay đấy nhưng… | Bẫy counter | ai-hoi | **SR** | Bẫy Phản, vô hiệu |
| AH-13 | Ai mượn? | Bẫy normal | ai-hoi | **R** | vô hiệu |
| AH-14 | Tắt thông báo | Bẫy continuous | ai-hoi | **R** | lá nền dài hạn / tốc độ nhanh |
| AH-15 | Block | Phép quickplay | ai-hoi | **SR** | lá nền dài hạn / tốc độ nhanh, vô hiệu |
| AH-16 | Hóng biến | Phép normal | ai-hoi | **R** | tìm bài / lợi bài |
| AH-17 | Chế độ không làm phiền | Phép continuous | ai-hoi | **R** | lá nền dài hạn / tốc độ nhanh |
| AH-18 | Phòng chat bị khoá | Phép field | ai-hoi | **SR** | Phép Sân của hệ |
| AH-19 | Hỏi lắm thế | Bẫy continuous | ai-hoi | **SR** | lá nền dài hạn / tốc độ nhanh, tìm bài / lợi bài |
| AH-20 | Im lặng là vàng | Phép normal | ai-hoi | **N** | lá phổ thông |
| AH-E1 | Seen 9 giờ trước | link-1 | ai-hoi | **SR** | Extra Deck, tìm bài / lợi bài |
| AH-E2 | Rep tin nhắn | link-2 | ai-hoi | **SR** | Extra Deck |
| AH-E3 | Ai Hỏi – Bộ Trưởng | link-2 | ai-hoi | **UR** | Extra Deck, meme rất nổi |
| AH-E4 | Không Ai Hỏi | link-3 | ai-hoi | **UR** | Extra Deck, meme rất nổi |
| AH-E5 | Hội Đồng Không Ai Hỏi | link-4 | ai-hoi | **UR** | boss Extra Deck, meme rất nổi |
| LK-01 | Quay xe | effect L4 | lat-keo | **SR** | Pendulum, meme rất nổi |
| LK-02 | Uno Reverse | effect L5 | lat-keo | **UR** | 5–6 sao, Pendulum, meme rất nổi |
| LK-03 | Plot twist | effect L7 | lat-keo | **SR** | quái lớn ≥7 sao, Pendulum |
| LK-04 | Hú hồn chim én | effect L3 | lat-keo | **R** | Pendulum |
| LK-05 | Tới công chuyện | effect L6 | lat-keo | **SR** | 5–6 sao, Pendulum |
| LK-06 | Tôi biết nhưng không thể chứng minh | effect L4 | lat-keo | **R** | Pendulum |
| LK-07 | Gậy ông đập lưng ông | effect L5 | lat-keo | **SR** | 5–6 sao, Pendulum |
| LK-08 | Chọn sai nền văn minh | effect L1 | lat-keo | **SR** | Pendulum, điểm cân bằng "mạnh" |
| LK-09 | Tưởng thế nào | effect L4 | lat-keo | **R** | tìm bài / lợi bài |
| LK-10 | Ăn hành | effect L2 | lat-keo | **N** | lá phổ thông |
| LK-11 | Đổi trắng thay đen | Bẫy normal | lat-keo | **N** | lá phổ thông |
| LK-12 | Gáy sớm | Bẫy counter | lat-keo | **SR** | Bẫy Phản, vô hiệu |
| LK-13 | Lươn lẹo | Bẫy normal | lat-keo | **N** | lá phổ thông |
| LK-14 | Tưởng ngon | Bẫy normal | lat-keo | **N** | lá phổ thông |
| LK-15 | Plot armor | Phép quickplay | lat-keo | **R** | lá nền dài hạn / tốc độ nhanh |
| LK-16 | Quay đầu là bờ | Phép normal | lat-keo | **N** | lá phổ thông |
| LK-17 | Ván này tui gánh | Phép continuous | lat-keo | **R** | lá nền dài hạn / tốc độ nhanh |
| LK-18 | Sân khấu lật kèo | Phép field | lat-keo | **SR** | Phép Sân của hệ |
| LK-19 | Còn thở là còn gỡ | Phép normal | lat-keo | **R** | tìm bài / lợi bài |
| LK-20 | Đừng tưởng bở | Bẫy normal | lat-keo | **R** | điểm cân bằng "mạnh" |
| LK-E1 | Cú lừa | link-2 | lat-keo | **SR** | Extra Deck |
| LK-E2 | Quay xe 180° | synchro L8 | lat-keo | **UR** | boss Extra Deck, meme rất nổi |
| LK-E3 | Bị lừa rồi | xyz R5 | lat-keo | **SR** | Extra Deck |
| LK-E4 | Lật Kèo Vương | fusion L8 | lat-keo | **UR** | boss Extra Deck |
| LK-E5 | Thánh lật kèo | link-3 | lat-keo | **SR** | Extra Deck |
| CK-01 | Thì? | effect L4 | ca-khia | **SR** | meme rất nổi |
| CK-02 | Còn cái nịt | effect L4 | ca-khia | **N** | lá phổ thông |
| CK-03 | Ối dồi ôi | effect L3 | ca-khia | **N** | lá phổ thông |
| CK-04 | Gét gô | effect L4 | ca-khia | **N** | lá phổ thông |
| CK-05 | Báo thủ | effect L2 | ca-khia | **N** | lá phổ thông |
| CK-06 | Ủa em? | effect L4 | ca-khia | **N** | lá phổ thông |
| CK-07 | Gà | effect L1 | ca-khia | **N** | lá phổ thông |
| CK-08 | Hóng drama | effect L4 | ca-khia | **N** | lá phổ thông |
| CK-09 | Thân chưa mà giỡn | effect L5 | ca-khia | **R** | 5–6 sao |
| CK-10 | Bóc phốt | effect L3 | ca-khia | **N** | lá phổ thông |
| CK-11 | Cà khịa | Phép normal | ca-khia | **N** | lá phổ thông |
| CK-12 | Khẩu nghiệp | Phép normal | ca-khia | **N** | lá phổ thông |
| CK-13 | Ét ô ét | Bẫy normal | ca-khia | **R** | vô hiệu |
| CK-14 | Livestream flex | Phép continuous | ca-khia | **R** | lá nền dài hạn / tốc độ nhanh |
| CK-15 | Đỉnh nóc kịch trần bay phấp phới | Phép quickplay | ca-khia | **R** | lá nền dài hạn / tốc độ nhanh |
| CK-16 | Làm gì khó coi vậy trời | Bẫy normal | ca-khia | **N** | lá phổ thông |
| CK-17 | Group anti-fan | Phép field | ca-khia | **SR** | Phép Sân của hệ |
| CK-18 | Mãi đỉnh | Phép normal | ca-khia | **R** | tìm bài / lợi bài |
| CK-19 | Cà khịa đến cùng | Bẫy continuous | ca-khia | **R** | lá nền dài hạn / tốc độ nhanh |
| CK-20 | Nói ít hiểu nhiều | Phép quickplay | ca-khia | **R** | lá nền dài hạn / tốc độ nhanh |
| CK-E1 | Thì? Max cấp | fusion L7 | ca-khia | **UR** | Extra Deck, meme rất nổi |
| CK-E2 | Còn cái nịt Tối Thượng | fusion L8 | ca-khia | **UR** | boss Extra Deck |
| CK-E3 | Báo thủ vô đối | fusion L6 | ca-khia | **SR** | Extra Deck |
| CK-E4 | Trùm khẩu nghiệp | fusion L9 | ca-khia | **UR** | boss Extra Deck |
| CK-E5 | Anti-fan cứng | fusion L5 | ca-khia | **SR** | Extra Deck |
| TG-01 | Toang rồi | effect L2 | toang | **SR** | meme rất nổi |
| TG-02 | Tôi ổn :) | effect L4 | toang | **N** | lá phổ thông |
| TG-03 | Chằm Zn | effect L3 | toang | **N** | lá phổ thông |
| TG-04 | Deadline | effect L5 | toang | **R** | 5–6 sao |
| TG-05 | Thứ Hai | effect L4 | toang | **N** | lá phổ thông |
| TG-06 | Cuối tháng hết tiền | effect L1 | toang | **N** | lá phổ thông |
| TG-07 | Chết chùm | effect L4 | toang | **N** | lá phổ thông |
| TG-08 | Cứu | effect L2 | toang | **R** | điểm cân bằng "mạnh" |
| TG-09 | Vô tri | normal L4 | toang | **N** | quái thường |
| TG-10 | Ra đê mà ở | effect L3 | toang | **N** | lá phổ thông |
| TG-11 | Cột sống của team | ritual L8 | toang | **SR** | quái Nghi lễ chủ lực |
| TG-12 | Hồi sinh sau deadline | ritual L6 | toang | **SR** | quái Nghi lễ chủ lực |
| TG-13 | Lễ cúng deadline | Phép ritual | toang | **R** | lá nền dài hạn / tốc độ nhanh |
| TG-14 | Thôi xong | Phép normal | toang | **N** | lá phổ thông |
| TG-15 | Quá là mệt mỏi | Phép continuous | toang | **R** | lá nền dài hạn / tốc độ nhanh |
| TG-16 | Lương về | Phép quickplay | toang | **R** | lá nền dài hạn / tốc độ nhanh |
| TG-17 | Phòng trọ 8 mét vuông | Phép field | toang | **SR** | Phép Sân của hệ |
| TG-18 | Hồi sinh | Bẫy normal | toang | **N** | lá phổ thông |
| TG-19 | Mất ngủ | Bẫy continuous | toang | **R** | lá nền dài hạn / tốc độ nhanh |
| TG-20 | Nghỉ việc | Phép normal | toang | **R** | tìm bài / lợi bài |
| TG-E1 | Toang Toàn Tập | synchro L8 | toang | **UR** | boss Extra Deck |
| TG-E2 | Chằm Zn Cuối Tuần | synchro L6 | toang | **SR** | Extra Deck |
| TG-E3 | Ổn mà :) | synchro L4 | toang | **SR** | Extra Deck |
| TG-E4 | Đi làm như đi đày | synchro L5 | toang | **SR** | Extra Deck |
| TG-E5 | Deadline Vô Tận | synchro L10 | toang | **UR** | boss Extra Deck |
| AE-01 | Anh em ơi | effect L4 | hoi-ae | **N** | lá phổ thông |
| AE-02 | Gọi hội | effect L3 | hoi-ae | **N** | lá phổ thông |
| AE-03 | Ae mình cứ thế thôi hẹ hẹ | effect L4 | hoi-ae | **N** | lá phổ thông |
| AE-04 | Đại đại đi | effect L4 | hoi-ae | **N** | lá phổ thông |
| AE-05 | Tẻn tẻn | effect L3 | hoi-ae | **R** | tìm bài / lợi bài |
| AE-06 | Hội chị em bạn dì | effect L4 | hoi-ae | **N** | lá phổ thông |
| AE-07 | Chill guy | effect L4 | hoi-ae | **SR** | meme rất nổi |
| AE-08 | City boy | effect L3 | hoi-ae | **N** | lá phổ thông |
| AE-09 | Quẩy lên | effect L4 | hoi-ae | **N** | lá phổ thông |
| AE-10 | Thằng bạn thân | effect L3 | hoi-ae | **N** | lá phổ thông |
| AE-11 | Tập hợp anh em | Phép normal | hoi-ae | **R** | điểm cân bằng "mạnh" |
| AE-12 | Kèo nhậu | Phép normal | hoi-ae | **R** | tìm bài / lợi bài |
| AE-13 | Quán nhậu vỉa hè | Phép field | hoi-ae | **SR** | Phép Sân của hệ |
| AE-14 | Anh em chí cốt | Phép quickplay | hoi-ae | **R** | lá nền dài hạn / tốc độ nhanh |
| AE-15 | Đánh hội đồng | Bẫy normal | hoi-ae | **R** | vô hiệu |
| AE-16 | Ae đâu hết rồi | Bẫy normal | hoi-ae | **N** | lá phổ thông |
| AE-17 | Group Zalo 100 người | Phép continuous | hoi-ae | **SR** | lá nền dài hạn / tốc độ nhanh, điểm cân bằng "mạnh" |
| AE-18 | Đi đâu cũng có nhau | Phép normal | hoi-ae | **N** | lá phổ thông |
| AE-19 | Tới luôn bác tài | Phép quickplay | hoi-ae | **R** | lá nền dài hạn / tốc độ nhanh |
| AE-20 | Anh em bốn bể | Bẫy continuous | hoi-ae | **R** | lá nền dài hạn / tốc độ nhanh |
| AE-E1 | Đông như kiến | xyz R4 | hoi-ae | **SR** | Extra Deck |
| AE-E2 | Hội Anh Em Cột Chèo | xyz R3 | hoi-ae | **SR** | Extra Deck |
| AE-E3 | Đại ca khu phố | xyz R4 | hoi-ae | **UR** | boss Extra Deck |
| AE-E4 | Ae mình cứ thế thôi | xyz R4 | hoi-ae | **SR** | Extra Deck |
| AE-E5 | Tiệc tất niên | xyz R3 | hoi-ae | **SR** | Extra Deck |
| TL-01 | Tôi hỏi | effect L4 | lat-keo, ai-hoi | **R** | vô hiệu |
| TL-02 | Mặt cười :) | effect L1 | — | **UR** | tìm bài / lợi bài, điểm cân bằng "mạnh", meme rất nổi |
| TL-03 | Gọi đồng bọn | Phép normal | — | **R** | tìm bài / lợi bài |
| TL-04 | Tuyệt đối điện ảnh | Phép normal | — | **SR** | tìm bài / lợi bài, meme rất nổi |
| TL-05 | Sao kê | Phép normal | — | **N** | lá phổ thông |
| TL-06 | 6-7 | effect L7 | — | **UR** | quái lớn ≥7 sao, Pendulum, meme rất nổi |
| TL-07 | Liêm | effect L4 | — | **N** | lá phổ thông |
| TL-08 | Dính chiêu 2 Điêu Thuyền | Bẫy normal | — | **R** | vô hiệu |
| TL-09 | Đen thôi đỏ quên đi | Phép normal | — | **R** | tìm bài / lợi bài |
| TL-10 | Phiên chợ đông | Phép continuous | — | **R** | lá nền dài hạn / tốc độ nhanh |
| TL-11 | Trà xanh | effect L3 | — | **N** | lá phổ thông |
| TL-E1 | Thì? :) | fusion L8 | ca-khia | **UR** | boss Extra Deck, meme rất nổi |
| TL-E2 | Bạn bè xã giao | link-2 | — | **SR** | Extra Deck |
| TL-E3 | Tổng tài | xyz R4 | — | **SR** | Extra Deck |
| TL-E4 | Hội người ổn | synchro L6 | — | **SR** | Extra Deck |
| Q1 | Skill issue | Bẫy counter | ai-hoi | **UR** | Bẫy Phản, vô hiệu, meme rất nổi |
| Q2 | Ratio | effect L4 | ai-hoi | **N** | lá phổ thông |
| Q3 | Ight imma head out | Phép quickplay | ai-hoi | **SR** | lá nền dài hạn / tốc độ nhanh, điểm cân bằng "mạnh" |
| Q4 | To be continued | Bẫy normal | lat-keo | **R** | vô hiệu |
| Q5 | Mission failed | effect L4 | lat-keo | **SR** | Pendulum, tìm bài / lợi bài |
| Q6 | Rickroll | Bẫy normal | lat-keo | **SR** | tìm bài / lợi bài, meme rất nổi |
| Q7 | Emotional damage | Phép normal | ca-khia | **N** | lá phổ thông |
| Q8 | Bruh | effect L3 | ca-khia | **N** | lá phổ thông |
| Q9 | Trollface | effect L4 | ca-khia | **N** | lá phổ thông |
| Q10 | It's over 9000 | Phép quickplay | ca-khia | **UR** | lá nền dài hạn / tốc độ nhanh, điểm cân bằng "mạnh", meme rất nổi |
| Q11 | Task failed successfully | effect L4 | toang | **N** | lá phổ thông |
| Q12 | Coffin dance | Bẫy normal | toang | **N** | lá phổ thông |
| Q13 | Press F | Phép quickplay | toang | **SR** | lá nền dài hạn / tốc độ nhanh, vô hiệu |
| Q14 | Doomer | effect L2 | toang | **N** | lá phổ thông |
| Q15 | Swole Doge | effect L4 | hoi-ae | **SR** | meme rất nổi |
| Q16 | Cheems | effect L3 | hoi-ae | **SR** | tìm bài / lợi bài, meme rất nổi |
| Q17 | Sigma | effect L4 | hoi-ae | **N** | lá phổ thông |
| Q18 | Stonks | Phép continuous | hoi-ae | **SR** | lá nền dài hạn / tốc độ nhanh, meme rất nổi |
| Q19 | Not stonks | Bẫy continuous | — | **SR** | lá nền dài hạn / tốc độ nhanh, meme rất nổi |
| Q20 | Gigachad | xyz R4 | — | **UR** | Extra Deck, meme rất nổi |
| X1 | Kẻ Nhảy Múa Bị Phong Ấn | effect L3 | phong-an | **UR** | đầu Bị Phong Ấn, điều kiện thắng đặc biệt |
| X2 | Tay Phải của Kẻ Nhảy Múa | normal L1 | phong-an | **SR** | mảnh Bị Phong Ấn: hiếm vừa để gom đủ bộ là một hành trình |
| X3 | Tay Trái của Kẻ Nhảy Múa | normal L1 | phong-an | **SR** | mảnh Bị Phong Ấn |
| X4 | Chân Phải của Kẻ Nhảy Múa | normal L1 | phong-an | **SR** | mảnh Bị Phong Ấn |
| X5 | Chân Trái của Kẻ Nhảy Múa | normal L1 | phong-an | **SR** | mảnh Bị Phong Ấn |

### exp-01

| Mã | Lá | Loại | Hệ | Độ hiếm | Lý do |
|---|---|---|---|---|---|
| BR-01 | Tralalero Tralala | effect L4 | brainrot | **SR** | tìm bài / lợi bài, meme rất nổi |
| BR-02 | Bombardiro Crocodilo | effect L7 | brainrot | **UR** | quái lớn ≥7 sao, meme rất nổi |
| BR-03 | Tung Tung Tung Sahur | effect L4 | brainrot | **SR** | meme rất nổi |
| BR-04 | Ballerina Cappuccina | effect L3 | brainrot | **R** | vô hiệu |
| BR-05 | Cappuccino Assassino | effect L4 | brainrot | **N** | lá phổ thông |
| BR-06 | Chimpanzini Bananini | effect L4 | brainrot | **N** | lá phổ thông |
| BR-07 | Lirilì Larilà | effect L5 | brainrot | **R** | 5–6 sao |
| BR-08 | Brr Brr Patapim | effect L3 | brainrot | **N** | lá phổ thông |
| BR-09 | Boneca Ambalabu | effect L2 | brainrot | **N** | lá phổ thông |
| BR-10 | Frigo Camelo | effect L4 | brainrot | **N** | lá phổ thông |
| BR-11 | Trippi Troppi | effect L3 | meo | **SR** | tìm bài / lợi bài, điểm cân bằng "mạnh" |
| BR-12 | Bánh Mì Tên Lửa | effect L4 | brainrot | **N** | lá phổ thông |
| BR-13 | Cá Rô Cầm Dép Lào | effect L1 | brainrot | **N** | lá phổ thông |
| BR-14 | Lò Đúc Brainrot AI | Phép field | brainrot | **SR** | Phép Sân của hệ, tìm bài / lợi bài |
| BR-15 | Bảy Câu Prompt | Phép normal | brainrot | **N** | lá phổ thông |
| BR-16 | Đọc Tên Ba Lần | Phép normal | brainrot | **R** | điểm cân bằng "mạnh" |
| BR-17 | Tay Chụm Kiểu Ý | Bẫy normal | brainrot | **R** | vô hiệu |
| BR-18 | Thuật Toán Đề Xuất | Phép continuous | brainrot | **R** | lá nền dài hạn / tốc độ nhanh |
| BR-19 | Brainrot Lây Lan | Bẫy continuous | brainrot | **R** | lá nền dài hạn / tốc độ nhanh |
| BR-20 | Gen Alpha Gào Thét | Bẫy counter | brainrot | **SR** | Bẫy Phản, vô hiệu |
| BR-E1 | Cá Mập Sấu Bom Giày | fusion L6 | brainrot | **SR** | Extra Deck |
| BR-E2 | Khúc Gỗ Múa Ba Lê | fusion L5 | brainrot | **SR** | Extra Deck |
| BR-E3 | Brainrot Hợp Thể | fusion L8 | brainrot | **UR** | boss Extra Deck |
| BR-E4 | Hội Đồng Brainrot | fusion L10 | brainrot | **UR** | boss Extra Deck |
| BR-E5 | Khỉ Chuối Siêu Cấp | fusion L7 | brainrot | **SR** | Extra Deck, tìm bài / lợi bài |
| MM-01 | Mèo "Hả?" | effect L2 | meo | **SR** | meme rất nổi |
| MM-02 | Mèo Xoay Ú Ì Á | effect L1 | meo | **SR** | meme rất nổi |
| MM-03 | Mèo Xoay Vòng Vòng | effect L4 | meo | **N** | lá phổ thông |
| MM-04 | Mèo Bị Quát | effect L4 | ca-khia | **N** | lá phổ thông |
| MM-05 | Mèo Lịch Sự | effect L3 | meo | **R** | tìm bài / lợi bài |
| MM-06 | Mèo Chuối Khóc | effect L2 | meo | **SR** | meme rất nổi |
| MM-07 | Mèo Trọc Bingus | effect L4 | meo | **SR** | meme rất nổi |
| MM-08 | Mèo Đẩy Ly Khỏi Bàn | effect L4 | meo | **N** | lá phổ thông |
| MM-09 | Mèo Chất Lỏng | effect L3 | meo | **N** | lá phổ thông |
| MM-10 | Mèo Ngồi Lên Laptop | effect L2 | meo | **R** | vô hiệu |
| MM-11 | Mèo Lắc Đầu Theo Nhạc | effect L4 | meo | **R** | điểm cân bằng "mạnh" |
| MM-12 | Hoàng Thượng Ngủ Trưa | effect L5 | meo | **R** | 5–6 sao |
| MM-13 | Gọi Mãi Không Thèm Quay Lại | effect L3 | ai-hoi | **R** | vô hiệu |
| MM-14 | Pate Thưởng | Phép continuous | meo | **R** | lá nền dài hạn / tốc độ nhanh |
| MM-15 | Hộp Các-tông | Phép quickplay | meo | **R** | lá nền dài hạn / tốc độ nhanh |
| MM-16 | Cơn Điên 3 Giờ Sáng | Phép normal | meo | **R** | điểm cân bằng "mạnh" |
| MM-17 | Bạc Hà Mèo | Phép equip | meo | **R** | tìm bài / lợi bài |
| MM-18 | Gọi Sen | Phép normal | meo | **N** | lá phổ thông |
| MM-19 | Mèo Nhìn Chằm Chằm | Bẫy normal | meo | **N** | lá phổ thông |
| MM-20 | Sen Hầu Hạ | Bẫy continuous | meo | **R** | lá nền dài hạn / tốc độ nhanh |
| MM-E1 | Hoàng Thượng | synchro L6 | meo | **UR** | boss mang tên hệ Mèo Meme ("Hoàng Thượng"), Extra Deck, điểm cân bằng "mạnh" |
| MM-E2 | Mèo Chín Mạng | synchro L8 | meo | **UR** | boss Extra Deck |
| MM-E3 | Mèo Xoay Vô Cực | synchro L5 | meo | **UR** | Extra Deck, meme rất nổi |
| MM-E4 | Mèo To Đùng | synchro L7 | meo | **SR** | Extra Deck |
| MM-E5 | Mèo Đen Về Nhà | synchro L4 | meo | **SR** | Extra Deck |
| SV-01 | Tân Sinh Viên | effect L2 | sinh-vien | **R** | tìm bài / lợi bài |
| SV-02 | Sinh Viên Cày Đêm | effect L4 | sinh-vien | **N** | lá phổ thông |
| SV-03 | Học Đến Khi Tan Đá | effect L3 | sinh-vien | **N** | lá phổ thông |
| SV-04 | Đi Học Hộ | effect L1 | sinh-vien | **N** | lá phổ thông |
| SV-05 | Trúng Tủ | effect L4 | sinh-vien | **N** | lá phổ thông |
| SV-06 | Học Lệch Tủ | effect L3 | sinh-vien | **R** | tìm bài / lợi bài |
| SV-07 | Bạn Cùng Phòng Cũng Chín Rồi | effect L4 | toang | **N** | lá phổ thông |
| SV-08 | Học Nhóm Toàn Buôn Chuyện | effect L3 | hoi-ae | **N** | lá phổ thông |
| SV-09 | Thi Online Treo Thời Khoá Biểu | effect L2 | sinh-vien | **SR** | điểm cân bằng "mạnh", meme rất nổi |
| SV-10 | Giảng Đường | Phép field | sinh-vien | **SR** | Phép Sân của hệ |
| SV-11 | Bảo Vệ Đồ Án | Phép ritual | sinh-vien | **R** | lá nền dài hạn / tốc độ nhanh |
| SV-12 | Nộp Bài Lúc 23:59 | Phép quickplay | sinh-vien | **SR** | lá nền dài hạn / tốc độ nhanh, điểm cân bằng "mạnh" |
| SV-13 | Học Lại | Phép normal | sinh-vien | **N** | lá phổ thông |
| SV-14 | 24 Giờ Trước Khi Thi | Phép normal | sinh-vien | **SR** | meme rất nổi |
| SV-15 | Phao Thi | Phép equip | sinh-vien | **SR** | meme rất nổi |
| SV-16 | Cô Ơi Em Ốm | Bẫy normal | sinh-vien | **R** | vô hiệu |
| SV-17 | Qua Môn | Bẫy normal | sinh-vien | **SR** | vô hiệu, điểm cân bằng "mạnh" |
| SV-18 | Tạch Môn | Bẫy normal | sinh-vien | **N** | lá phổ thông |
| SV-19 | Mã Đề Thách Đố | Bẫy continuous | sinh-vien | **SR** | lá nền dài hạn / tốc độ nhanh, tìm bài / lợi bài |
| SV-20 | Kiểm Tra 15 Phút Đột Xuất | Bẫy normal | sinh-vien | **N** | lá phổ thông |
| SV-R1 | Thủ Khoa | ritual L8 | sinh-vien | **SR** | quái Nghi lễ chủ lực |
| SV-R2 | Đồ Án 10 Điểm | ritual L6 | sinh-vien | **SR** | quái Nghi lễ chủ lực |
| SV-R3 | Thạc Sĩ Chạy Bài Báo | ritual L7 | sinh-vien | **UR** | quái Nghi lễ chủ lực, vô hiệu |
| SV-R4 | Sinh Viên Năm Cuối | ritual L4 | sinh-vien | **UR** | quái Nghi lễ chủ lực, tìm bài / lợi bài |
| SV-E1 | Hội Đồng Chấm Thi | link-3 | sinh-vien | **UR** | Extra Deck, meme rất nổi |
| TT-01 | Quản Gia "Lâu Rồi Thiếu Gia Không Cười" | effect L3 | tong-tai | **N** | lá phổ thông |
| TT-02 | Thư Ký Riêng | effect L4 | tong-tai | **N** | lá phổ thông |
| TT-03 | Tài Xế Riêng | effect L2 | tong-tai | **N** | lá phổ thông |
| TT-04 | Vệ Sĩ Áo Đen | effect L4 | tong-tai | **N** | lá phổ thông |
| TT-05 | "Nữ Nhân, Cô Đã Thu Hút Sự Chú Ý Của Tôi" | effect L6 | tong-tai | **SR** | 5–6 sao, meme rất nổi |
| TT-06 | "Trời Lạnh Rồi, Cho Nhà Họ Vương Phá Sản Đi" | effect L8 | tong-tai | **UR** | quái lớn ≥7 sao, meme rất nổi |
| TT-07 | Tổng Tài Giấu Thân Phận | effect L5 | tong-tai | **SR** | 5–6 sao, tìm bài / lợi bài |
| TT-08 | Mẹ Chồng "Cầm Năm Tỷ Rời Xa Con Trai Tôi" | effect L5 | tong-tai | **SR** | 5–6 sao, meme rất nổi |
| TT-09 | Bạch Nguyệt Quang | effect L4 | tong-tai | **N** | lá phổ thông |
| TT-10 | Nữ Chính Trùng Sinh | effect L4 | lat-keo | **N** | lá phổ thông |
| TT-11 | Cô Dâu Thế Thân | effect L3 | tong-tai | **R** | vô hiệu |
| TT-12 | Hợp Đồng Hôn Nhân Một Năm | Phép equip | tong-tai | **N** | lá phổ thông |
| TT-13 | Thẻ Đen Không Hạn Mức | Phép continuous | tong-tai | **R** | lá nền dài hạn / tốc độ nhanh |
| TT-14 | Tập Đoàn Đa Quốc Gia | Phép field | tong-tai | **SR** | Phép Sân của hệ, tìm bài / lợi bài |
| TT-15 | Ký Séc | Phép quickplay | tong-tai | **R** | lá nền dài hạn / tốc độ nhanh |
| TT-16 | Thu Mua Công Ty | Phép normal | tong-tai | **R** | điểm cân bằng "mạnh" |
| TT-17 | Đừng Khinh Thiếu Niên Nghèo | Bẫy normal | tong-tai | **N** | lá phổ thông |
| TT-18 | Cái Tát Giữa Tiệc Đính Hôn | Bẫy normal | tong-tai | **N** | lá phổ thông |
| TT-19 | Phong Sát | Bẫy normal | tong-tai | **N** | lá phổ thông |
| TT-20 | Hôn Ước Từ Nhỏ | Phép normal | tong-tai | **R** | tìm bài / lợi bài |
| TT-E1 | Hội Đồng Quản Trị | link-3 | tong-tai | **SR** | Extra Deck |
| TT-E2 | Bá Đạo Tổng Tài | xyz R6 | tong-tai | **SR** | Extra Deck |
| TT-E3 | Cặp Đôi Ngôn Tình | fusion L8 | tong-tai | **UR** | boss Extra Deck |
| TT-E4 | Trợ Lý Đặc Biệt | link-2 | tong-tai | **SR** | Extra Deck, tìm bài / lợi bài |
| TT-E5 | Truy Thê Hoả Táng Tràng | synchro L9 | tong-tai | **UR** | boss Extra Deck |
| N1 | Thả Haha | Bẫy counter | ai-hoi | **SR** | Bẫy Phản, vô hiệu |
| N2 | Tin Nhắn Đã Thu Hồi | Phép quickplay | ai-hoi | **R** | lá nền dài hạn / tốc độ nhanh |
| N3 | Tắt Bình Luận | Phép continuous | ai-hoi | **R** | lá nền dài hạn / tốc độ nhanh |
| N4 | Hỏi Câu Nào Khó Câu Đó | effect L4 | ai-hoi | **R** | vô hiệu |
| N5 | Thắng Đời | effect L4 | lat-keo | **R** | Pendulum |
| N6 | Thua Đời | effect L3 | lat-keo | **R** | Pendulum |
| N7 | Aura Farming | effect L4 | lat-keo | **R** | Pendulum |
| N8 | Bốc Trúng Sít Rịt | Phép normal | lat-keo | **N** | lá phổ thông |
| N9 | Plus Ultra | Phép quickplay | lat-keo | **R** | lá nền dài hạn / tốc độ nhanh |
| N10 | Cơm Nước Gì Chưa Người Đẹp? | effect L3 | ca-khia | **N** | lá phổ thông |
| N11 | Fen Ơi | effect L2 | ca-khia | **R** | tìm bài / lợi bài |
| N12 | Clanker | Bẫy normal | ca-khia | **N** | lá phổ thông |
| N13 | Ngươi Đã Chết Rồi | Phép normal | ca-khia | **N** | lá phổ thông |
| N14 | Nani?! | Bẫy normal | ca-khia | **N** | lá phổ thông |
| N15 | Xỉu Ngang | effect L3 | toang | **N** | lá phổ thông |
| N16 | Cảnh Báo Học Vụ | effect L2 | toang, sinh-vien | **R** | tìm bài / lợi bài |
| N17 | NPC | effect L1 | toang | **N** | lá phổ thông |
| N18 | Bay Màu | Phép normal | toang | **N** | lá phổ thông |
| N19 | 100 Người Đấu 1 Khỉ Đột | Phép normal | hoi-ae | **N** | lá phổ thông |
| N20 | Một Con Khỉ Đột | effect L8 | hoi-ae | **SR** | quái lớn ≥7 sao |
| N21 | Đi Bão | Phép normal | hoi-ae | **R** | điểm cân bằng "mạnh" |
| N22 | Bàn Nhậu Thiếu Một Người | effect L3 | hoi-ae | **N** | lá phổ thông |
| LC1 | Mèo Brainrot Lai | fusion L6 | brainrot, meo | **SR** | Extra Deck |
| LC2 | Mèo Của Tổng Tài | effect L5 | meo, tong-tai | **R** | 5–6 sao |
| LC3 | Thực Tập Sinh Tập Đoàn | effect L3 | sinh-vien, tong-tai | **N** | lá phổ thông |
| LC4 | Brainrot Bàn Phím | effect L4 | ca-khia, brainrot | **N** | lá phổ thông |
| LC5 | Sinh Viên Nuôi Mèo | effect L2 | meo, sinh-vien | **R** | điểm cân bằng "mạnh" |

### exp-02

| Mã | Lá | Loại | Hệ | Độ hiếm | Lý do |
|---|---|---|---|---|---|
| PN1 | OK. | Phép quickplay | ai-hoi | **SR** | lá nền dài hạn / tốc độ nhanh, vô hiệu |
| PN2 | Đỡ Đòn Đẩy Hướng | Bẫy counter | lat-keo | **R** | Bẫy Phản |
| PN3 | Tam Giác Biết Tuốt | Phép normal | — | **N** | lá phổ thông |
| PN4 | Keo Dán Mắt | Phép quickplay | — | **R** | lá nền dài hạn / tốc độ nhanh |
| PN5 | Điện Thoại Cục Gạch Bất Tử | effect L2 | hoi-ae | **N** | lá phổ thông |
| PN6 | Cấm Sủa Bậy | Bẫy continuous | ai-hoi | **R** | lá nền dài hạn / tốc độ nhanh |
| PN7 | Rơi Não | Phép normal | toang | **N** | lá phổ thông |
| PN8 | Né Cực Mạnh | Phép quickplay | lat-keo | **SR** | lá nền dài hạn / tốc độ nhanh, vô hiệu |
| PN9 | Xoá Ký Ức | Phép quickplay | — | **R** | lá nền dài hạn / tốc độ nhanh |
| PN10 | Cầm Chữ L Về | Phép normal | ca-khia | **N** | lá phổ thông |
| PN11 | Vua Lì Đòn | effect L4 | lat-keo | **N** | lá phổ thông |
| PN12 | Thì Ra Mày Chọn Cái Chết | effect L5 | ca-khia | **SR** | 5–6 sao, meme rất nổi |
| PN13 | Thắt Lưng Và Dép Lào | fusion L7 | ca-khia, toang | **SR** | Extra Deck |
| PN14 | Thượng Phương Bảo Kiếm | Phép equip | — | **N** | lá phổ thông |
| PN15 | Gạch Việt Nam Chất Lượng Cao | Phép equip | hoi-ae | **N** | lá phổ thông |
| PN16 | Mở Cửa, FBI Đây! | Bẫy normal | — | **R** | tìm bài / lợi bài |
| PN17 | Chiến Tranh Meme | Phép normal | — | **N** | lá phổ thông |
| PN18 | Ta Đã Tới | effect L4 | — | **N** | lá phổ thông |
| PN19 | Phản Dame | Bẫy normal | lat-keo | **N** | lá phổ thông |
| PN20 | Thức Tỉnh Đê | Phép quickplay | toang | **SR** | lá nền dài hạn / tốc độ nhanh, vô hiệu |
| PN21 | À Ra Thế | effect L3 | ai-hoi | **N** | lá phổ thông |
| PN22 | Mày Đã Kích Hoạt Bài Bẫy Của Tao! | Bẫy normal | — | **N** | lá phổ thông |
| PN23 | Bảo Vệ Chính Tả | Bẫy counter | ai-hoi | **SR** | Bẫy Phản, vô hiệu |
| PN24 | Giải Trừ Cấm Bài | Phép quickplay | — | **SR** | lá nền dài hạn / tốc độ nhanh, vô hiệu |
| PN25 | Chống Rickroll | Phép continuous | — | **UR** | lá nền dài hạn / tốc độ nhanh, vô hiệu, meme rất nổi |
| PN26 | Ngươi Không Được Qua! | Bẫy continuous | — | **SR** | lá nền dài hạn / tốc độ nhanh, vô hiệu |
| PN27 | Lợi Thế Địa Hình | Phép continuous | — | **R** | lá nền dài hạn / tốc độ nhanh |
| PN28 | Lâu Đài Tình Ái | Phép continuous | tong-tai | **SR** | lá nền dài hạn / tốc độ nhanh, tìm bài / lợi bài |
| PN29 | Bạt Tai Thập Bát Chưởng | Phép normal | ca-khia | **N** | lá phổ thông |
| PN30 | IQ Căng Cực | effect L4 | sinh-vien | **N** | lá phổ thông |
| PN31 | Lưu Về Máy | Phép continuous | sinh-vien | **R** | lá nền dài hạn / tốc độ nhanh |

### exp-03

| Mã | Lá | Loại | Hệ | Độ hiếm | Lý do |
|---|---|---|---|---|---|
| BR-21 | Bombombini Gusini | effect L5 | brainrot | **R** | 5–6 sao |
| BR-22 | La Vaca Saturno Saturnita | effect L6 | brainrot | **R** | 5–6 sao |
| BR-23 | Trulimero Trulicina | effect L3 | meo | **N** | lá phổ thông |
| BR-24 | Glorbo Fruttodrillo | effect L4 | brainrot | **N** | lá phổ thông |
| BR-25 | Burbaloni Luliloli | effect L2 | brainrot | **R** | điểm cân bằng "mạnh" |
| BR-26 | Svinino Bombondino | effect L3 | brainrot | **N** | lá phổ thông |
| BR-E6 | Anh Em Ném Bom | fusion L8 | brainrot | **UR** | boss Extra Deck |
| CP1 | Pikachu Ngạc Nhiên | effect L3 | lat-keo | **N** | lá phổ thông |
| CP2 | BọT bIểN cHế NhẠo | Phép quickplay | ca-khia | **R** | lá nền dài hạn / tốc độ nhanh |
| CP3 | Trí Tưởng Tượng | Phép normal | hoi-ae | **R** | điểm cân bằng "mạnh" |
| CP4 | Mình Wumbo, Bạn Wumbo | Phép quickplay | hoi-ae | **SR** | lá nền dài hạn / tốc độ nhanh, điểm cân bằng "mạnh" |
| CP5 | Mực Ngồi Cửa Sổ | effect L4 | ai-hoi | **N** | lá phổ thông |
| CP6 | Mực Đẹp Trai | effect L7 | tong-tai | **SR** | quái lớn ≥7 sao |
| CP7 | Ông Cua Bối Rối | effect L2 | toang | **N** | lá phổ thông |
| CP8 | Búng Tay | Phép normal | — | **R** | điểm cân bằng "mạnh" |
| CP9 | Cân Bằng Hoàn Hảo | Phép normal | — | **N** | lá phổ thông |
| CP10 | Mày Làm Gì Trong Đầm Lầy Của Tao?! | Phép field | — | **SR** | Phép Sân của hệ |
| CP11 | Chằn Tinh Có Nhiều Lớp | effect L7 | — | **SR** | quái lớn ≥7 sao |
| CP12 | Big Chungus | effect L4 | hoi-ae | **N** | lá phổ thông |
| CP13 | Feels Good Man | effect L4 | ca-khia | **N** | lá phổ thông |
| CP14 | Ếch Buồn | effect L1 | toang | **R** | tìm bài / lợi bài |
| CP15 | Nhưng Đó Không Phải Việc Của Tôi | Phép continuous | ai-hoi | **R** | lá nền dài hạn / tốc độ nhanh |
| CP16 | Mèo Cau Có | effect L3 | meo, ai-hoi | **SR** | vô hiệu, meme rất nổi |
| CP17 | Mèo Cầu Vồng Bánh Quy | effect L3 | meo | **SR** | meme rất nổi |
| CP18 | Mèo Tom Cười Nham Hiểm | effect L4 | meo | **R** | vô hiệu |
| CP19 | Kẻ Giả Mạo Chui Ống Thông Gió | Bẫy normal | — | **N** | lá phổ thông |
| CP20 | Phản Đối! | Bẫy counter | ai-hoi | **SR** | Bẫy Phản, vô hiệu |
| CP21 | Người Nhện Chỉ Tay Nhau | effect L4 | hoi-ae | **R** | tìm bài / lợi bài |
| RP1 | Cần Cù Thì Bù Siêng Năng | Phép normal | sinh-vien | **SR** | meme rất nổi |
| RP2 | Bánh Mì Kẹp Phô Mai Lễ Hội VIP | Phép normal | toang | **N** | lá phổ thông |
| RP3 | Ngồi Chờ Một Mình | effect L4 | ai-hoi | **N** | lá phổ thông |
| RP4 | Bảnh Ơi | effect L4 | hoi-ae | **N** | lá phổ thông |
| RP5 | Cháo Gà Nguyên Lông | Phép normal | toang | **R** | tìm bài / lợi bài |
| RP6 | Bugatti Màu Gì? | Phép normal | tong-tai | **SR** | meme rất nổi |
| RP7 | Ảnh Thẻ Đẹp Trai Nhất Đồn | effect L4 | — | **N** | lá phổ thông |
| RP8 | Giọng Trầm Bất Thường | Phép quickplay | ca-khia | **R** | lá nền dài hạn / tốc độ nhanh |
| RP9 | Cười Mỉm Và Im Lặng | effect L3 | ai-hoi | **N** | lá phổ thông |
| RP10 | Bán Cho Tôi Cây Bút Này | Phép normal | tong-tai | **R** | tìm bài / lợi bài |
| CQ1 | Concert quốc gia | Phép normal | hoi-ae | **N** | lá phổ thông |

### exp-04

| Mã | Lá | Loại | Hệ | Độ hiếm | Lý do |
|---|---|---|---|---|---|
| DO1 | "Doraemon Ơi!" | effect L2 | doraemon | **SR** | tìm bài / lợi bài, meme rất nổi |
| DO2 | Doraemon Lục Túi | effect L4 | doraemon | **SR** | meme rất nổi |
| DO3 | Nobita Ngủ Trong 0,93 Giây | effect L1 | doraemon | **R** | điểm cân bằng "mạnh" |
| DO4 | "Của Mày Là Của Tao" | effect L5 | doraemon | **R** | 5–6 sao |
| DO5 | Buổi Hoà Nhạc Của Chaien | Phép normal | doraemon | **N** | lá phổ thông |
| DO6 | Xeko Khoe Đồ Chơi Mới | effect L3 | doraemon | **N** | lá phổ thông |
| DO7 | Cánh Cửa Thần Kỳ | Phép normal | doraemon | **R** | điểm cân bằng "mạnh" |
| DO8 | Chong Chóng Tre | Phép equip | doraemon | **R** | điểm cân bằng "mạnh" |
| DO9 | Bánh Mì Trí Nhớ | Phép normal | doraemon | **R** | tìm bài / lợi bài |
| DO10 | Cỗ Máy Thời Gian | Phép normal | doraemon | **N** | lá phổ thông |
| DO11 | Đèn Pin Thu Nhỏ | Phép quickplay | doraemon | **R** | lá nền dài hạn / tốc độ nhanh |
| DO12 | Bánh Rán | Phép equip | doraemon | **N** | lá phổ thông |
| DO-E1 | Nhóm Bạn Phố Nobita | link-3 | doraemon | **SR** | Extra Deck, tìm bài / lợi bài |
| CP22 | Chân Lý Chỉ Có Một | Phép quickplay | ai-hoi | **R** | lá nền dài hạn / tốc độ nhanh |
| CP23 | Thần Chết Học Sinh Tiểu Học | effect L3 | toang | **N** | lá phổ thông |
| CP24 | Ảnh Phân Thân | Phép quickplay | hoi-ae | **R** | lá nền dài hạn / tốc độ nhanh |
| CP25 | Chạy Kiểu Naruto | Phép quickplay | — | **SR** | lá nền dài hạn / tốc độ nhanh, meme rất nổi |
| CP26 | Thuật Thuyết Giáo | Phép normal | ca-khia | **N** | lá phổ thông |
| CP27 | Điệu Nhảy Hợp Thể | Phép normal | — | **N** | lá phổ thông |
| CP28 | Đậu Thần | Phép quickplay | — | **R** | lá nền dài hạn / tốc độ nhanh |
| CP29 | Kiếm Sĩ Lạc Đường | effect L5 | — | **R** | 5–6 sao |
| CP30 | Mr. Bean Chép Bài | effect L3 | sinh-vien | **N** | lá phổ thông |
| CP31 | Banana! | Phép normal | hoi-ae | **N** | lá phổ thông |
| CP32 | Đèn Đỏ Đèn Xanh | Phép continuous | — | **SR** | lá nền dài hạn / tốc độ nhanh, vô hiệu |
| CP33 | Kẹo Đường Dalgona | Phép normal | — | **N** | lá phổ thông |
| CP34 | "Tôi Có Thể Làm Cả Ngày" | effect L4 | lat-keo | **N** | lá phổ thông |
| CP35 | Avengers, Tập Kết! | Phép normal | hoi-ae | **N** | lá phổ thông |
| CP36 | Cú Tát Của Người Dơi | Bẫy counter | ca-khia | **SR** | Bẫy Phản, vô hiệu, điểm cân bằng "mạnh" |
| CP37 | Chúng Ta Sống Trong Một Xã Hội | Phép continuous | toang | **R** | lá nền dài hạn / tốc độ nhanh |
| CP38 | Ta Chọn Ngươi! | Phép normal | — | **N** | lá phổ thông |
| CP39 | Vịt Đau Đầu | effect L2 | toang | **N** | lá phổ thông |
| CP40 | Lại Thất Bại Rồi! | Bẫy continuous | toang | **R** | lá nền dài hạn / tốc độ nhanh |
| CP41 | Ánh Mắt Tử Thần Của Em Trai Thợ Ống Nước | effect L4 | ai-hoi | **N** | lá phổ thông |
| CP42 | "Nah, I'd Win" | Phép quickplay | lat-keo | **R** | lá nền dài hạn / tốc độ nhanh |
| CP43 | Bành Trướng Lãnh Địa | Phép field | — | **SR** | Phép Sân của hệ |
| CP44 | Lùi Vào Bụi Cây | Phép quickplay | ai-hoi | **R** | lá nền dài hạn / tốc độ nhanh |
| CP45 | Wubba Lubba Dub Dub | Phép normal | toang | **R** | tìm bài / lợi bài |
| CP46 | Gấu Mặc Vest | effect L4 | tong-tai | **N** | lá phổ thông |
| CP47 | Vài Tiếng Sau… | Phép quickplay | — | **R** | lá nền dài hạn / tốc độ nhanh |
| CP48 | Ôi Không… | Bẫy normal | — | **N** | lá phổ thông |
