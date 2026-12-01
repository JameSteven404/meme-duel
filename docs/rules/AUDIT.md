# Kiểm tra luật engine so với Yu-Gi-Oh! Master Duel

Chuẩn: **Master Rule hiện hành (Master Rule 2020, OCG/TCG)**, và khi bản giấy với Master Duel (MD) khác nhau ở cách hiển thị
thì theo MD. Engine: `src/engine/`. Test tình huống: `tests/rules/*.test.ts` (mỗi test ghi nguồn trong comment).
Danh sách lỗi chi tiết: [BUGS.md](BUGS.md).

Nguồn:

- **[PR]** Konami, *Official Rulebook* v10 (Master Rule 2020): https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf
- **[YP]** Yugipedia: https://yugipedia.com/wiki/ (các trang *Turn*, *Damage Step*, *Chain*, *Spell Speed*, *Missing the timing*,
  *Simultaneous Effects Go On Chain*, *Replay*, *Nomi*, *Token*, *Extra Monster Zone*, *Equip Spell Card*, *Field Spell Card*)
- **[KR]** Konami, trang giải thích luật Master Rule 2020: https://www.yugioh-card.com/en/rulebook/
- **[MD]** Yu-Gi-Oh! Master Duel, cách trò chơi xử lý thực tế.

Ký hiệu: ✅ đúng (có test xanh) · ❌ sai (test `it.fails`, có mã lỗi B-xx) · ⚠️ đúng một phần / chưa test được · — ngoài phạm vi engine hiện tại.

## §1 Lượt và pha

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 1.1 | Người đi trước không bốc ở lượt 1; mọi lượt sau bốc 1 lá ở Draw Phase | [PR] | ✅ | turn §1.1 |
| 1.2 | Lượt 1 vẫn có Draw Phase (không bốc) và Standby Phase | [PR], [MD] | ❌ B-07: ván bắt đầu thẳng ở Main 1 | turn §1.2 |
| 1.3 | Lượt 1 không có Battle Phase, nên cũng không có Main Phase 2 (Main 1 → End) | [PR] | ❌ B-06: vào Main 2 | turn §1.3 |
| 1.4 | Lượt ≥ 2: được bỏ Battle Phase, đi thẳng Main 1 → End (bỏ luôn Main 2) | [PR], [MD] nút End Phase | ❌ B-05: chỉ có `nextPhase` tuần tự | turn §1.4 |
| 1.5 | Battle Phase có Start Step, Battle Step, Damage Step, End Step | [PR] | ❌ B-08: không có End Step | turn §1.5 |
| 1.6 | Thứ tự Draw → Standby → Main 1 → Battle → Main 2 → End | [PR] | ✅ | turn §1.6 |
| 1.7 | Đối thủ có quyền dùng hiệu ứng nhanh trước khi người có lượt rời mỗi pha/bước | [PR], [MD] | ✅ (`requestNextPhase`) | tests/engine/chain.test.ts |

## §2 Triệu hồi

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 2.1 | Triệu hồi thường hoặc Úp quái: tổng 1 lần/lượt (Tribute Summon cũng tính) | [PR] | ✅ | summon §2.1 |
| 2.2 | Sao 5–6 tế 1, sao ≥ 7 tế 2 | [PR] | ✅ | summon §2.2 |
| 2.3 | Úp quái: úp mặt, thế thủ | [PR] | ✅ | summon §2.3 |
| 2.4 | Không Triệu hồi lật quái úp trong lượt úp; lật ra thế công | [PR] | ✅ | summon §2.4 |
| 2.5 | Không có "say triệu hồi": quái vừa ra tấn công được ngay | [YP] | ✅ | summon §2.5 |
| 2.6 | Quái Ritual / Extra Deck không Triệu hồi thường | [PR] | ✅ | summon §2.6 |
| 2.7 | Tế được quái úp và quái ở EMZ | [PR] | ✅ | summon §2.7 |
| 2.8 | Cửa sổ "đang triệu hồi": chỉ hiệu ứng vô hiệu triệu hồi (Bẫy Phản) dùng được; triệu hồi xong mới tới "khi được triệu hồi" | [PR] | ✅ | chain §5.8 |
| 2.9 | Triệu hồi Đặc biệt bằng hiệu ứng không bắt đầu chain, không vô hiệu được bằng Bẫy Phản kiểu Solemn | [PR] | ✅ | tests/engine |

## §3 Đổi thế

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 3.1 | 1 lần/lượt, không ở lượt triệu hồi; Triệu hồi lật xong không đổi thêm | [PR] | ✅ | summon §3.1 |
| 3.2 | Quái úp chỉ lật bằng Triệu hồi lật | [PR] | ✅ | summon §3.2 |
| 3.3 | Quái đã tấn công không đổi thế lượt đó | [PR] | ✅ | summon §3.3 |

## §4 Battle Phase và Damage Step

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 4.1 | Công đánh thủ: ATK < DEF → người tấn công chịu chênh lệch, không ai bị phá | [PR] | ✅ | battle §4.1 |
| 4.2 | 0 ATK đấu 0 ATK: không bị phá | [PR] | ✅ | battle §4.2 |
| 4.3 | Tấn công trực tiếp chỉ khi đối thủ không có quái (kể cả úp) | [PR] | ✅ | battle §4.3 |
| 4.4 | Chỉ quái thế công ngửa tấn công; 1 lần/lượt | [PR] | ✅ | battle §4.4 |
| 4.5 | Quái úp bị tấn công lật ngửa, tính theo DEF; hiệu ứng Lật kích hoạt sau tính sát thương | [PR] | ✅ | battle §4.5 |
| 4.6 | Replay khi số quái bên bị tấn công đổi: chọn lại, trực tiếp, hoặc thôi | [PR], [YP] Replay | ✅ | battle §4.6 |
| 4.7 | Damage Step chỉ cho: Bẫy Phản, vô hiệu kích hoạt, hiệu ứng đổi trực tiếp ATK/DEF | [PR], [YP] Damage Step | ⚠️ B-02: lá đổi ATK kèm việc khác bị chặn sai; B-11: `negateEffect` (không phải vô hiệu kích hoạt) lại được cho | battle §4.7a/b |
| 4.8 | Hiệu ứng đổi ATK/DEF chỉ tới **trước** tính sát thương | [YP] Damage Step | ❌ B-03 | battle §4.8 |
| 4.9 | Quái bị phá trong chiến đấu ở lại sân tới cuối Damage Step rồi mới vào mộ | [PR] | ❌ B-04 | battle §4.9 |
| 4.10 | Xuyên thủ gây phần chênh lệch | [PR] | ✅ | battle §4.10 |
| 4.11 | Lượt đầu ván không tấn công | [PR] | ✅ | battle §4.11 |
| 4.12 | Phép Nhanh từ tay dùng được ở Battle Phase của mình | [PR] | ✅ | battle §4.12 |
| 4.13 | Quái tấn công rời sân / đổi thế giữa chừng → đòn dừng | [PR] | ✅ | battle §4.13 |
| 4.14 | Damage Step có 5 bước con (Start of DS, Before DC, DC, After DC, End of DS), mỗi bước một cửa sổ | [YP] Damage Step | ⚠️ chỉ có beforeCalc và afterCalc; hiệu ứng "đầu Damage Step" chưa có chỗ (gộp vào B-04) | — |

## §5 Chain

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 5.1 | Tốc độ 1 không bao giờ chain | [PR] | ✅ | chain §5.1 |
| 5.2 | Chỉ Tốc độ 3 chain lên Tốc độ 3 | [PR] | ✅ | chain §5.2 |
| 5.3 | Kích hoạt xong đối thủ được phản hồi trước ([MD]); chain resolve ngược | [PR], [MD] | ✅ | chain §5.3 |
| 5.4 | Cost trả lúc kích hoạt, bị vô hiệu vẫn mất | [PR] | ✅ | chain §5.4 |
| 5.5 | "Khi" tuỳ chọn lỡ thời điểm nếu không phải việc cuối; "nếu" thì không | [YP] Missing the timing | ✅ | chain §5.5 |
| 5.6 | SEGOC: bắt buộc người có lượt → bắt buộc đối thủ → tuỳ chọn người có lượt → tuỳ chọn đối thủ | [PR] | ✅ | chain §5.6 |
| 5.7 | Mục tiêu đã rời sân lúc resolve thì hiệu ứng không áp lên nó | [PR] | ✅ | chain §5.7 |
| 5.8 | Đang Triệu hồi thường: chỉ Bẫy Phản; bẫy thường đợi triệu hồi xong | [PR] | ✅ | chain §5.8 |
| 5.9 | Cần hai lần pass liên tiếp mới resolve | [PR] | ✅ | chain §5.9 |
| 5.10 | Sau khi chain resolve, người có lượt được ưu tiên trước | [PR] | ⚠️ engine hỏi đối thủ trước (cửa sổ phản hồi); giống cách MD hiện thông báo nên ghi nhận, không tính lỗi | — |

## §6 Loại hiệu ứng

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 6.1 | Ignition: Main Phase, chain trống, người có lượt | [PR] | ✅ | chain §6.1 |
| 6.2 | Quick: Tốc độ 2, dùng được lượt đối thủ; quái úp không dùng | [PR] | ✅ | chain §6.2 |
| 6.3 | "Bỏ 1 lá" không ghi ngẫu nhiên → người chơi chọn | [PR] | ❌ B-09: bỏ lá cuối tay | chain §6.3 |
| 6.4 | 1 lần/lượt | [PR] | ✅ | chain §6.4 |
| 6.5 | Trigger, Flip, Continuous | [PR] | ✅ | tests/engine/triggers, continuous |
| 6.6 | Chỉ "chọn làm mục tiêu" mới chọn lúc kích hoạt; bỏ bài / thêm từ bộ chọn lúc resolve | [PR], [YP] Target | ❌ B-01 | chain §6.5 |

## §7 Phép / Bẫy

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 7.1 | Bẫy: không từ tay, không trong lượt úp; lượt sau dùng được cả lượt đối thủ | [PR] | ✅ | chain §7.1 |
| 7.2 | Phép Nhanh: từ tay chỉ lượt mình; úp lượt này chưa dùng | [PR] | ✅ | chain §7.2 |
| 7.3 | Phép thường úp kích hoạt được ngay lượt úp | [PR] | ✅ | chain §7.3 |
| 7.4 | Phép Môi Trường mới thay lá cũ (lá cũ vào mộ) | [PR] | ✅ | chain §7.4 |
| 7.5 | Phép Duy trì ở lại sân, Phép thường vào mộ | [PR] | ✅ | chain §7.5 |
| 7.6 | Phép Trang bị: chọn quái lúc kích hoạt, gắn với quái, quái rời sân thì Phép Trang bị bị phá | [PR] | ❌ B-10: không có cơ chế trang bị | chain §7.6 |
| 7.7 | 5 ô Phép/Bẫy đầy thì không kích hoạt/úp từ tay (trừ Phép Môi Trường) | [PR] | ✅ | chain §7.7 |

## §8 Extra Deck

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 8.1 | Luật Nomi | [YP] Nomi | ✅ | extra-win §8.1 |
| 8.2 | Master Rule 2020: Fusion/Synchro/Xyz vào MMZ hoặc EMZ, mỗi người 1 EMZ | [PR] | ✅ | extra-win §8.2 |
| 8.3 | Quái Extra bị trả về tay/bộ → về Extra Deck | [PR] | ✅ | extra-win §8.3 |
| 8.4 | Quái Xyz rời sân → nguyên liệu vào mộ | [PR] | ✅ | extra-win §8.4 |
| 8.5 | Fusion / Ritual / Synchro / Xyz thủ tục và nguyên liệu | [PR] | ✅ | tests/engine/fusion, ritual, synchro, xyz |
| 8.6 | Pendulum: ô 0/4, Scale, Triệu hồi Pendulum 1 lần/lượt, Pendulum từ Extra chỉ vào EMZ/ô được Link chỉ | [PR] | — đang làm (kế hoạch 4) | tests/engine/pendulum |
| 8.7 | Link: thủ tục, mũi tên, ô được chỉ | [PR] | — đang làm (kế hoạch 4); `extraSummon method:'link'` ném lỗi | — |

## §9 Token

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 9.1 | Token rời sân thì biến mất | [YP] Token | ✅ | extra-win §9.1 |
| 9.2 | Token không làm nguyên liệu Xyz | [YP] Token | ✅ (`xyz.ts` lọc token) | tests/engine/xyz |

## §10 Thắng / thua / hoà

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 10.1 | Phải bốc mà bộ rỗng → thua | [PR] | ✅ | extra-win §10.1 |
| 10.2 | Hai bên cùng về 0 cùng lúc → hoà | [PR] | ✅ | extra-win §10.2 |
| 10.3 | LP về 0 giữa chain là kết thúc ngay | [PR] | ✅ | extra-win §10.3 |

## §11 Giới hạn tay

| # | Luật | Nguồn | Engine | Test |
|---|---|---|---|---|
| 11.1 | Cuối End Phase của mình, tay > 6 thì bỏ tới 6, người chơi chọn | [PR] | ✅ | turn §11.1 |
| 11.2 | Không xét trong lượt đối thủ | [PR] | ✅ | turn §11.2 |
