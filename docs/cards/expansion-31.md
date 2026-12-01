# Meme Duel — Mở rộng 31: Hệ CS (CS:GO / CS2) (đã được duyệt 2026-12-01)

Ngày: 2026-12-01 · Phiên: card-expansion-3 · Tổng: **25 lá** (20 Main + 5 Extra)

**Nguồn:** [C1]–[C4] ở cuối file. [KĐ] = kiến thức chung của cộng đồng CS, chưa có link đối chiếu. Ảnh tham khảo ghi trong `public/cards/_candidates/manifest-expansion-31.json`.

**Ranh giới nội dung:**
- Lá chỉ đùa vào game và meme của cộng đồng.
- Không có lá cổ vũ bạo lực ngoài đời.
- Không đùa định kiến quốc tịch. Vì vậy hệ không dùng "cyka blyat" và các câu nhại giọng Nga.
- Tên tuyển thủ thật (kennyS, s1mple, olofmeister) chỉ dùng cho khoảnh khắc đẹp hoặc vui đã thành meme, không chê bai.

**Tránh trùng với hệ 500BRO (expansion-14)**, vốn đã dùng nhiều meme CS:
- 500BRO đã có: AWP (5B4), Rush B (5B5), Cắm góc (5B6), Clutch 1v5 (5B7), Cài bom (5B10), "Bomb has been planted" (5B11), Flash (5B12), Bom khói (5B13), Giữ site (5B20), Ace (5B-E4) và counter C4.
- Hệ CS **không dùng bom**, mà chạy bằng **kinh tế (counter Tiền)** và hai phe T/CT.
- Lá "Ninja Defuse" (CS18) cố ý liên kết với C4 của 500BRO.

**Mã id:** `CS…`, tiền tố chưa ai dùng. Chỉ số chỉ là ước lượng; phiên balance sẽ chỉnh.

---

## Hệ CS — tag `cs`, phe `phe-t` / `phe-ct` (Link "đội hình" + counter Tiền)

**Lối chơi:** một trận đấu nhiều round.
- **Kinh tế:** mỗi lượt bạn nhận **Tiền** ($). Thua round, tức là lượt trước bạn mất LP, thì nhận nhiều hơn.
- **Eco và full buy:** round eco là nhịn tấn công để để dành Tiền. Round full buy là tiêu Tiền mua vũ khí (Phép Trang bị) và tung đòn lớn ("Headshot!", "Fire In The Hole!").
- **Hai phe:** phe T (`phe-t`) đánh nhanh, tấn công nhiều lần. Phe CT (`phe-ct`) phòng thủ và trừng phạt.
- **Đội hình:** quái Link là đội 5 người. Mũi tên Link là **góc ngắm**.

**Khác các hệ khác:**
- 500BRO đếm ngược bom C4 và chơi úp/lật.
- Mixi và Ai Hỏi dùng Link để khoá.
- CS là hệ duy nhất **tích tiền rồi tiêu** theo nhịp eco / full buy.

**Thuộc tính:** Đất · **Tộc:** Xạ Thủ
**Counter Tiền:** đặt trên "Dust 2" hoặc trên quái Link CS. Khi đếm, cộng hết Tiền trên sân của bạn; tối đa 10. "Bỏ N Tiền" là lấy từ bất kỳ lá nào trong số đó.

| # | Tên | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|
| CS1 | Rank Bạc Đoàn Kết | Q · `phe-t` | L2 500/500 | Khi được triệu hồi thường: triệu hồi đặc biệt 1 quái CS từ 4 sao trở xuống từ tay ("đông thì vui"). | Rank "Silver" bị cộng đồng trêu là nơi tụ tập của người chơi gà [C1][KĐ] |
| CS2 | Thằng Bạn Cầm P90 Chạy Thẳng | Q · `phe-t` | L3 1400/300 | Mỗi Battle Phase, lá này được tấn công 2 lần; ở lần thứ 2 nó -500 ATK ("không cần ngắm"). | Meme "P90 rush", người chơi ôm súng P90 chạy thẳng vào địch [KĐ] |
| CS3 | Tactical Crouch | Q · `phe-ct` | L4 1200/1900 | 1 lần/lượt: đổi lá này sang thế thủ; tới hết lượt kế tiếp, nó +500 DEF. | Ngồi xuống đứng lên liên tục "chiến thuật" [KĐ] |
| CS4 | Một Phát Deagle | Q · `phe-ct` | L4 1600/1000 | Khi lá này tấn công một quái thế thủ có DEF thấp hơn ATK lá này: phá quái đó ngay khi bắt đầu Damage Step ("one deag"). | "One deag": hạ địch bằng một phát Desert Eagle [KĐ] |
| CS5 | Ok Let's Go | Q · `phe-t` | L4 1500/1200 | Khi được triệu hồi: quái CS của bạn +300 ATK tới hết lượt. | Câu hô "Ok let's go" đầu round [KĐ] |
| CS6 | Bot Đứng Im Ở Spawn | Q | L1 0/0 | 1 lần/lượt, nếu lá này đang ở mộ: bỏ 2 Tiền; triệu hồi đặc biệt lá này ("add bot"). Lá này không thể tấn công. | Bot chỉ đứng yên ở điểm hồi sinh [KĐ] |
| CS7 | Smurf Ở Rank Bạc | Q · `phe-t` | L4 1900/600 | Khi được triệu hồi: nếu đối thủ điều khiển nhiều quái hơn bạn, lá này +1000 ATK tới hết lượt. | "Smurf": người giỏi tạo nick mới chơi ở rank thấp [KĐ] |
| CS8 | Đi Bộ Bằng Shift | Q · `phe-ct` | L3 800/1800 | Khi lá này ở thế thủ và bạn điều khiển quái khác, đối thủ không thể chọn lá này làm mục tiêu tấn công ("đi không ra tiếng"). | Giữ Shift để đi không phát tiếng bước chân [KĐ] |
| CS9 | kennyS No-Scope | Q · `phe-ct` | L7 2400/1500 | Có thể triệu hồi đặc biệt từ tay bằng cách bỏ 5 Tiền. 1 lần/lượt: phá 1 quái của đối thủ có ATK thấp hơn lá này; lượt đó lá này không thể tấn công. | Những pha bắn không ngắm của tuyển thủ kennyS [KĐ]. *Chỉ dùng khoảnh khắc đẹp.* |
| CS10 | Global Elite | Q | L5 2200/1800 | Có thể triệu hồi thường lá này mà không cần tế nếu bạn có từ 4 Tiền. | Rank cao nhất của CS:GO [KĐ] |
| CS11 | Dust 2 | Phép Sân | — | Ở mỗi Standby Phase của bạn: đặt 1 Tiền lên lá này, hoặc 2 Tiền nếu lượt trước bạn mất LP ("tiền thua round"). Quái CS +200 ATK. | Map Dust 2, biểu tượng của dòng game [KĐ] |
| CS12 | Eco Round | Phép Thường | — | Lượt này quái của bạn không thể tấn công. Đặt 3 Tiền, rồi bốc 1 lá. | Round tiết kiệm, không mua súng [KĐ] |
| CS13 | Full Buy | Phép Thường | — | Bỏ 4 Tiền: thêm tối đa 2 Phép Trang bị CS khác tên từ bộ lên tay. | Round mua đủ đồ [KĐ] |
| CS14 | Skin Dao Giá Bằng Một Căn Nhà | Phép Trang bị · **Tag:** `tong-tai` | — | Quái được trang bị +500 ATK, hoặc +1000 ATK nếu nó là quái Tổng Tài. Khi bạn có từ 5 Tiền, lá này không bị phá bởi hiệu ứng của đối thủ. **Liên kết CS × Tổng Tài.** | Skin dao hiếm được bán với giá cực cao [C3][KĐ] |
| CS15 | Mở Case: Knife Pls | Phép Thường | — | Lật 3 lá trên cùng bộ. Thêm 1 Phép Trang bị trong số đó lên tay; xáo các lá còn lại vào bộ ("lại ra skin xám"). | Trào lưu quay video mở hòm skin, cầu ra dao [C3] |
| CS16 | Headshot! | Phép Nhanh | — | Bỏ 2 Tiền: phá 1 quái của đối thủ đang tấn công, hoặc đang bị tấn công bởi quái CS của bạn. | Tiếng "headshot" khi bắn trúng đầu [KĐ] |
| CS17 | Fire In The Hole! | Phép Nhanh | — | Bỏ 2 Tiền: gây 800 sát thương cho đối thủ. | Câu báo ném lựu đạn trong game [KĐ] |
| CS18 | Ninja Defuse | Bẫy Thường · **Tag:** `500bro` | — | Khi đối thủ đặt counter C4, hoặc kích hoạt hiệu ứng bỏ counter C4: vô hiệu hiệu ứng đó, rồi bỏ toàn bộ C4 trên sân đối thủ ("gỡ bom khi cả đội địch còn đứng đó"). Nếu trên sân không có C4: có thể kích hoạt khi quái đối thủ tuyên bố tấn công trực tiếp, để vô hiệu đòn đó. **Liên kết CS × 500BRO.** | "Ninja defuse": lén gỡ bom ngay giữa vòng vây [KĐ] |
| CS19 | VAC Ban | Bẫy Phản | — | Khi đối thủ kích hoạt hiệu ứng lần thứ 3 trong cùng một lượt: vô hiệu việc kích hoạt đó và loại bỏ lá đó ("hack lộ quá rồi"). | Hệ thống chống gian lận cấm vĩnh viễn tài khoản hack [KĐ] |
| CS20 | Fnatic Manager Here, Please Delete This | Phép Nhanh | — | Chọn 2 quái CS của bạn: tới hết lượt kế tiếp, đối thủ không thể chọn quái có ATK cao hơn trong hai quái đó làm mục tiêu tấn công hoặc mục tiêu hiệu ứng ("đứng trên vai đồng đội vào góc không ai ngắm tới"). | Pha "Olofboost" ở DreamHack Winter 2014 và câu meme "Fnatic manager here, please delete this" [C2] |
| **CS-E1** | Đội Hình 5 Người | Link-2 ←→ | 1800 | 2 quái CS. Khi được Link Summon: đặt 2 Tiền lên lá này. | Đội hình 5 người của một team [KĐ] |
| **CS-E2** | Counter-Terrorists Win | Link-3 ↙↓↘ | 2300 | 2+ quái, có ít nhất 1 quái `phe-ct`. Quái CS ở ô lá này trỏ tới không bị phá bởi chiến đấu. Ở End Phase của đối thủ, nếu lượt đó đối thủ không gây được sát thương chiến đấu cho bạn: gây 800 sát thương cho đối thủ ("hết giờ"). | Câu thông báo phe CT thắng round [KĐ] |
| **CS-E3** | Terrorists Win | Link-3 ←↑→ | 2400 | 2+ quái, có ít nhất 1 quái `phe-t`. Khi lá này gây sát thương chiến đấu cho đối thủ: bỏ toàn bộ Tiền của bạn; gây thêm 200 sát thương cho mỗi Tiền đã bỏ. | Câu thông báo phe T thắng round [KĐ] |
| **CS-E4** | s1mple — GOAT | Link-4 ↖↗↙↘ | 3000 | 3+ quái CS. 1 lần/lượt: bỏ 2 Tiền; phá 1 lá đối thủ điều khiển. Khi bạn chỉ điều khiển duy nhất lá này: nó +1000 ATK. | Tuyển thủ s1mple, thường được cộng đồng gọi là "GOAT" [KĐ]. *Chỉ dùng danh hiệu khen.* |
| **CS-E5** | Spinbot 360 Độ | Link-1 ↑ | 800 | 1 "Bot Đứng Im Ở Spawn". Khi lá này bị phá: đối thủ bỏ 1 lá ngẫu nhiên trên tay ("bị report"). | Kiểu hack quay tròn bắn mọi hướng [KĐ]. *Lá đùa chuyện hack bị phạt, không cổ vũ hack.* |

**Đường combo:**
- **Eco rồi mua:** CS11 + CS12 tích Tiền → CS13 tìm vũ khí → CS16, CS17 tung đòn.
- **Phe T:** CS1 gọi đông → CS-E1 → CS-E3 kết liễu bằng toàn bộ Tiền.
- **Phe CT:** CS3, CS8 thủ → CS-E2 giữ sân và gây sát thương mỗi lượt.
- **Kết:** CS9, CS10 gọi nhanh bằng Tiền; CS-E4 dọn sân.

## Lá mình lo bị quá mạnh

- **CS-E3 Terrorists Win:** với 10 Tiền, thêm 2000 sát thương trong một đòn.
- *Đã áp đề xuất balance (`docs/balance/scores-expansion.md`):* CS9 ATK 2400; CS6 1 lần/lượt (chặn vòng Bot → Spinbot vô hạn); CS11 +200; CS12 bốc thêm 1; CS15 lật 3 lấy 1, không tốn Tiền; CS16 chi phí 2 Tiền; CS-E1 ATK 1800; CS-E4 phá lá tốn 2 Tiền.
- **CS17 Fire In The Hole!:** theo dõi khi ghép với bộ đốt máu Cà Khịa (10 Tiền = 5 lần 800).
- **CS19 VAC Ban:** khắc mạnh các hệ combo dài (Đấu Đồ, Vocaloid).

## Meme đã cân nhắc nhưng không làm lá

| Meme | Lý do |
|---|---|
| "Rush B cyka blyat" | "Rush B" đã có 5B5; "cyka blyat" là câu chửi và gắn định kiến người Nga |
| AWP, Clutch 1v5, Ace, Flash, Smoke, Cài bom, "Bomb has been planted", Cắm góc | 500BRO đã dùng |
| "Headshot" bản ảnh máu thật | Hệ chỉ dùng chữ và tiếng hô, không dùng ảnh máu |

## Action engine cần thêm

- Counter `money` kèm sự kiện "lượt trước bạn mất LP" (CS11).
- Điều kiện `activationCountThisTurn >= 3` (CS19).
- `attackTwice` có giảm ATK ở lần 2 (CS2).
- Tương tác với counter C4 của 500BRO (CS18).

## Nguồn

- [C1] Know Your Meme, Counter-Strike 2 (nhóm meme): https://knowyourmeme.com/memes/subcultures/counter-strike-2
- [C2] Know Your Meme, "Fnatic Manager Here, Please Delete This": https://knowyourmeme.com/memes/fnatic-manager-here-please-delete-this · Dot Esports, Olofboost: https://dotesports.com/counter-strike/news/olofboost-the-day-csgo-changed-7148
- [C3] Know Your Meme, CS:GO Case Unboxings: https://knowyourmeme.com/memes/csgo-case-unboxings
- [C4] Esports.net, các meme CS:GO hay nhất: https://www.esports.net/news/counter-strike/best-csgo-memes/
