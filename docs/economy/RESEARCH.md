# Nghiên cứu kinh tế trong game: Yu-Gi-Oh! Master Duel

> Phạm vi: Master Duel (Konami, 01/2022 – nay). Nghiên cứu ngày 2026-12-01.
> Quy ước: mỗi ý có link nguồn ngay sau. "(ước lượng)" = số do cộng đồng ước tính, nguồn cũ hoặc các nguồn mâu thuẫn nhau.
> "(chưa xác minh)" = không tìm được nguồn đáng tin. Yugipedia và game8 chặn fetch tự động (HTTP 403), nên các số từ đó
> lấy qua đoạn trích của kết quả tìm kiếm, cần đối chiếu lại trong game.
> Nhiều nguồn là từ 2022–2025; giá và phần thưởng Konami thay đổi theo mùa.

## 1. Các loại tiền tệ

| Tiền tệ | Dùng để | Lấy từ đâu |
|---|---|---|
| Gem (trả phí) | Mọi thứ trong Shop | Mua bằng tiền thật, chỉ dùng được trên nền tảng đã mua, không giới hạn số giữ |
| Gem (miễn phí) | Giống hệt Gem trả phí | Nhiệm vụ, Solo, Ranked, Duel Pass, sự kiện; tối đa giữ 10.000, phần dư vào hộp thư và hết hạn sau 30 ngày |
| Craft Points (CP-N/R/SR/UR) | Chế tạo lá bài cùng độ hiếm | Phân rã (dismantle) lá bài, Duel Pass, Solo, sự kiện |
| Medal sự kiện | Mở mốc thưởng trong Festival/sự kiện | Đấu trong sự kiện (thắng 500, thua 50, đầu hàng 0) |
| Vé (Legacy Pack ticket, vé thưởng Limit 1...) | Mở gói đặc biệt / đổi thưởng | Phần thưởng sự kiện |

- Gem trả phí vs miễn phí: chức năng như nhau; free gem cap 10.000, dư vào mailbox, hết hạn 30 ngày; paid gem không giới hạn nhưng khóa theo nền tảng. https://yugipedia.com/wiki/Gem_(Master_Duel) , https://twinfinite.net/guides/yugioh-master-duel-gems-microtransaction-prices/
- "Orbs": Master Duel KHÔNG có Orbs; Orbs là cơ chế của Duel Links (kỹ năng/Duel Orb). Không có nguồn MD nào nhắc tới Orbs. (chưa xác minh bằng nguồn phủ định trực tiếp)
- Không có "vé Solo Mode": Solo Mode chơi miễn phí không giới hạn, thưởng một lần cho mỗi Gate. https://upcomer.com/yugioh-master-duel-solo-mode-guide
- Medal Festival: thắng 500, thua 50, đầu hàng 0; dùng deck tự xây (original deck) được x2 medal. https://yugipedia.com/wiki/Fusion_x_Synchro_Festival , https://game8.co/games/Yu-Gi-Oh-Master-Duel/archives/498487
- Giá gem tiền thật (ước lượng, giá cũ, khác theo nền tảng/khu vực): các gói từ $0.99 đến $79.99–89.99; ví dụ niêm yết cũ 50 gem = $0.99, 4.950 gem = $79.99 (~1.6 cent/gem). Cộng đồng ước "1 pack ~ $2". https://dotesports.com/?p=520529 , https://www.gamepur.com/guides/is-yugioh-master-duel-pay-to-win-answered

## 2. Gói bài (packs) và tỉ lệ

### 2.1 Giá

| Loại | Giá | Ghi chú | Nguồn |
|---|---|---|---|
| Master Pack (1 gói, 8 lá) | 100 gem | Gói chung toàn bộ pool, luôn có | https://ygorganization.com/master-duel-the-shop |
| 10 gói | 1.000 gem | Bảo đảm SR+ ở gói thứ 10 | https://ygorganization.com/master-duel-the-shop |
| Secret Pack | 100 gem/gói, 1.000/10 | Mở khóa 24h; mua bao nhiêu lần cũng được trong 24h | https://www.pcgamer.com/yu-gi-oh-master-duel-secret-packs-list/ |
| Selection Pack | 100 gem/gói (ước lượng, cùng giá Master Pack) | Có thời hạn, thường ~60 ngày | https://game8.co/games/Yu-Gi-Oh-Master-Duel/archives/463084 |
| Bundle Deal | 750 gem | 10 Master Pack + 1 lá UR staple chỉ định; mua 1 lần/bundle | https://dotesports.com/?p=520529 |
| Bundle giới hạn (2026) | 1.600 / 2.400 gem | 10 Selection Pack + bảo đảm hiếm (+ field) | https://www.masterduelmeta.com/articles/quick-news/2026/may-7/shop-updates/ |
| Bundle ra mắt 2022 | 3.500 gem | Giới hạn 3 lần/tài khoản, 70 ngày | https://outof.games/news/4150-celebrate-the-launch-of-yu-gi-oh-master-duel-with-limited-time-bundles/ |
| Structure Deck | 500 gem | Mua tối đa 3 lần/tài khoản; lá từ Structure Deck không phân rã được | https://www.masterduelmeta.com/articles/news/january-18-2022/master-duel-structure-decks , https://ggrecon.com/guides/yu-gi-oh-master-duel-crafting-how-to-craft |

### 2.2 Tỉ lệ độ hiếm (theo lá, không theo gói)

| Vị trí | UR | SR | R | N |
|---|---|---|---|---|
| Lá 1–7 | 2,5% | 7,5% | 35% | 55% |
| Lá 8 (bảo đảm R+) | 2,5% | 7,5% | 90% | 0% |
| Lá 8 của gói thứ 10 (mua 10 cùng lúc) | SR+ bảo đảm | | | |

Nguồn: https://yugipedia.com/wiki/Special:MobileDiff/5731856 (bảng odds Secret Pack, snapshot cũ). Tỉ lệ là theo từng lá.

- Kỳ vọng mỗi gói (tính tay từ bảng trên): UR = 8 × 2,5% = 0,20 lá; SR = 0,60 lá; R ≈ 2,45 + 0,9 = 3,35 lá; N ≈ 3,85 lá. 10 gói ≈ 2 UR, 6 SR. (ước lượng, tự tính)
- Pity 10-pull: gói 10 bảo đảm SR+. Một nguồn còn nói nếu 10 gói không ra UR thì 10 gói kế tiếp bảo đảm UR ở slot đó — chỉ 1 nguồn, (chưa xác minh). https://outof.games/realms/yugioh/guides/139-how-to-best-spend-your-yu-gi-oh-master-duel-gems-on-card-packs-whats-worth-it/
- Mỗi lá có thể ra ở dạng Glossy hoặc Royal Finish (foil) với xác suất nhỏ; tỉ lệ chính xác (chưa xác minh) ở đây. https://big-stupid-jellyfish.github.io/GFMath/pages/glossy

### 2.3 Secret Pack vs Selection Pack

- Secret Pack mở khóa khi kéo được một lá SR hoặc UR thuộc archetype đó từ gói, hoặc khi CHẾ TẠO một lá SR/UR thuộc archetype đó. Mở trong 24 giờ. https://www.pcgamer.com/yu-gi-oh-master-duel-secret-packs-list/ , https://sportskeeda.com/esports/how-secret-packs-work-yu-gi-oh-master-duel
- Trong 8 lá Secret Pack: 4 lá từ pool chủ đề, 4 lá từ pool Master Pack. https://sportskeeda.com/esports/how-secret-packs-work-yu-gi-oh-master-duel
- Selection Pack: gói theo chủ đề, có hạn (~60 ngày, vd Tricky Reception 28/10/2024 – 09/01/2025); hết hạn thì chỉ mở lại kiểu Secret Pack (kéo/chế tạo lá hiếm của nó); lá mới cũng vào pool Master Pack. https://game8.co/games/Yu-Gi-Oh-Master-Duel/archives/463084 , https://www.siliconera.com/strong-will-selection-pack-now-available-in-yu-gi-oh-master-duel/

## 3. Craft Points (CP)

| | N | R | SR | UR |
|---|---|---|---|---|
| Chi phí chế tạo | 30 CP-N | 30 CP-R | 30 CP-SR | 30 CP-UR |
| Phân rã lá thường | 10 | 10 | 10 | 10 |
| Phân rã Glossy | 15 | 15 | 15 | 15 |
| Phân rã Royal Finish | 30 | 30 | 30 | 30 |

- Chế tạo luôn 30 CP cùng độ hiếm; không đổi CP giữa các độ hiếm. Phân rã lá thường = 10, Glossy = 15, Royal = 30 (Royal hoàn đủ 1 lá). https://outof.games/yu-gi-oh/guides/137-everything-you-need-to-know-about-crafting-cards-in-yu-gi-oh-master-duel/ , https://www.thegamer.com/yu-gi-oh-master-duel-card-crafting-guide/ (các guide 2022; ước lượng cho hiện tại)
- Tỉ lệ đổi thực tế: cần phân rã 3 lá thường mới chế được 1 lá cùng độ hiếm → "thuế" 66%. (tự tính)
- Chế tạo cũng có cơ hội ra bản Glossy/Royal (nâng cấp foil ngẫu nhiên), nên phân rã lại được nhiều CP hơn. https://game8.co/games/Yu-Gi-Oh-Master-Duel/archives/486236
- "Phân rã 3+ bản": không có cơ chế tự phân rã bản thừa riêng; có nút auto-dismantle cho bản thừa trên 3, và nó ưu tiên giữ bản foil (cần kiểm tra trước khi phân rã hàng loạt). https://outof.games/yu-gi-oh/guides/137-everything-you-need-to-know-about-crafting-cards-in-yu-gi-oh-master-duel/ (ước lượng)
- Không phân rã được lá từ Structure Deck. https://ggrecon.com/guides/yu-gi-oh-master-duel-crafting-how-to-craft
- Hoàn CP khi banlist: 05/2022 (Cyber Angel Benten bị limit) được phân rã các bản vượt giới hạn với giá đầy đủ 30 CP thay vì 10. Các banlist sau đổi sang "+20 CP thưởng" khi phân rã lá bị ảnh hưởng, tối đa bằng số bản bị loại khỏi giới hạn. Mỗi đợt có thể khác. https://dotesports.com/?p=520497 , https://game8.co/games/Yu-Gi-Oh-Master-Duel/archives/562573
- Giới hạn CP tối đa: không tìm được nguồn. (chưa xác minh)

## 4. Duel Pass

| | Normal (miễn phí) | Gold |
|---|---|---|
| Giá | 0 | 700 gem (từng 600 → 800 → 700) |
| Cấp tối đa | 50 | 100 |
| Gem | 300 | 700 (hoàn đủ giá) |
| CP | 30 UR / 30 SR / 30 R / 27 N | 100 UR / 100 SR / 80 R / 80 N |
| Mỹ phẩm | 1 icon, khung icon | Khung icon, Monster Art, Mate (vd Bitron ở cấp 75) |
| Thời lượng mùa | ~75 ngày | ~75 ngày |

Nguồn: https://ygorganization.com/master-duel-duel-pass-renewal-and-new-duel-pass-gold/ , https://www.masterduelmeta.com/articles/quick-news/february-2025/duel-pass/
- Giá Gold từng là 600 gem (pass đầu) rồi 800, giảm còn 700 ở bản "renewal"; game8 cho pass 12/2025–03/2026 ghi 800 gem nhưng mâu thuẫn nội bộ. https://ygorganization.com/master-duel-duel-pass-renewal-and-new-duel-pass-gold/ , https://game8.co/games/Yu-Gi-Oh-Master-Duel/archives/354384 (ước lượng)
- "1.100 gem" trong đề bài: không thấy nguồn nào. (chưa xác minh / có lẽ sai)
- Lên cấp bằng điểm từ đấu bất kỳ (Ranked, Event, Solo...). Ý nghĩa thiết kế: Gold là "mua 1 lần, tái sinh mãi" vì trả lại đúng 700 gem.

## 5. Nhiệm vụ (Missions)

- Daily Mission: mỗi nhiệm vụ 40 gem; nhận 3 nhiệm vụ mỗi lần đăng nhập/ngày, tích tối đa 9; nhiệm vụ chưa làm bị xóa đầu mỗi tháng. https://yugipedia.com/wiki/Mission_(Master_Duel) , https://big-stupid-jellyfish.github.io/GFMath/pages/md-daily
- Rework 2022: bỏ nhiệm vụ bắt chơi Ranked và nhiệm vụ nhiều tầng "thắng N trận", chuyển về 40 gem cố định. https://www.masterduelmeta.com/articles/quick-news/march-30-2022/changes-to-daily-missions
- Daily tối đa ≈ 120 gem/ngày ≈ 3.600 gem/tháng. (tự tính)
- Đăng nhập: 20–50 gem/ngày. https://big-stupid-jellyfish.github.io/GFMath/pages/md-daily
- Lặt vặt: 5 gem khi bắt đầu xem replay; đôi khi được gem ngẫu nhiên khi kết thúc trận (không rõ lượng). https://big-stupid-jellyfish.github.io/GFMath/pages/md-daily
- Mission thường trực/tutorial: tutorial cho tổng ~1.000 gem; có các nhiệm vụ một lần (achievement) tặng gem/CP. https://twinfinite.net/guides/yugioh-master-duel-gems-microtransaction-prices/ (số chi tiết chưa xác minh)
- Campaign Mission: ví dụ tháng 9/2022 ghi "Total: 3.400 gem" nhưng liệt kê cộng lại chỉ 1.500. https://masterduelmeta.com/articles/news/september-2022/gems-report (ước lượng)

## 6. Nguồn gem lớn khác

### 6.1 Solo Mode (một lần)
- Mỗi chương story ~200 gem; 14 chương = 2.800. Duel Strategy: 2.400 gem + Raigeki, Monster Reborn, Reinforcement of the Army. Nhiệm vụ Solo Gate: 1.200. Nhiệm vụ duel Solo: 3.600 gem + 100 CP-SR + 100 CP-UR. Tổng toàn bộ ≈ 10.000 gem + 3 UR staple + 100 CP-SR + 100 CP-UR (số năm 2022; nay có thêm Gate mới, mỗi Gate mới ~200 gem). https://ggrecon.com/guides/yu-gi-oh-master-duel-solo-mode-what-is-it , https://upcomer.com/yugioh-master-duel-solo-mode-guide (ước lượng)

### 6.2 Ranked
- Thứ hạng: Rookie → Bronze → Silver → Gold → Platinum → Diamond → Master, mỗi hạng 5 tier (5 → 1). https://screenrant.com/yugioh-master-duel-ranked-rewards-tiers-work-how/
- Gem lên hạng: lần đầu lên Rookie 1 = 300; mỗi lần vào hạng mới (tier 5) ~300 và tier 4→1 mỗi tier ~200 (Yugipedia) — hoặc 200/rank-up + 100/tier (Dotesports). Nguồn mâu thuẫn. https://yugipedia.com/wiki/Ranked_Duel_(Master_Duel) , https://dotesports.com/?p=521205 (ước lượng)
- Thưởng chỉ nhận một lần mỗi mùa; rớt hạng rồi leo lại không được thêm. Không có thưởng cuối mùa; Master 1 thì miễn rớt hạng đến hết mùa. Mùa ≈ 1 tháng. https://game8.co/games/Yu-Gi-Oh-Master-Duel/archives/355176
- So với dừng ở Platinum: leo đến Diamond thêm ~250 gem/tháng, đến Master thêm ~500 gem/tháng. https://big-stupid-jellyfish.github.io/GFMath/pages/md-daily
- Gem cho mỗi trận thắng Ranked: không có lượng cố định (chỉ thỉnh thoảng ngẫu nhiên). Không có cap gem/ngày cho Ranked được ghi nhận. (chưa xác minh)

### 6.3 Sự kiện
- Festival 02/2025 (Fusion x Synchro): tối đa ~950 gem + 10 vé Legacy Pack; thêm 2 nhiệm vụ 200 gem. https://yugipedia.com/wiki/Fusion_x_Synchro_Festival
- Limit 1 Festival 2023: tổng 1.900 gem + 20 vé thưởng. https://game8.co/games/Yu-Gi-Oh-Master-Duel/archives/432335 (ước lượng)
- Synchro x Xyz Festival 09/2022: 1.900 gem từ medal. https://masterduelmeta.com/articles/news/september-2022/gems-report
- Tóm lại một sự kiện lớn ≈ 1.000–2.000 gem. (ước lượng)

### 6.4 Quà tặng / xin lỗi / cột mốc
- Konami thường tặng 1.000 gem dịp cột mốc (vd 20 triệu lượt tải) hoặc làm quà xin lỗi. https://www.wepc.com/news/yugioh-master-duel-konami-gifts-players-1000-free-gems/ , https://gamesradar.com/au/yu-gi-oh-master-duel-players-get-free-gems-as-game-celebrates-20-million-downloads

## 7. Shop mỹ phẩm

| Món | Giá (bản dev 2021, có thể đổi) |
|---|---|
| Field (sân đấu) | 400 gem |
| Sleeve (bọc bài) | 100 gem |
| Icon | 50 gem |
| Mate (thú cưng 3D) | 300 gem |

Nguồn: https://ygorganization.com/master-duel-the-shop
- Mỹ phẩm cũng đến từ Duel Pass (Mate, Monster Art, khung icon) và sự kiện (icon, title), hoặc kèm bundle (vd Field Bundle 2.400 gem). https://ygorganization.com/master-duel-duel-pass-renewal-and-new-duel-pass-gold/ , https://www.masterduelmeta.com/articles/quick-news/2026/may-7/shop-updates/
- Protector (bọc bài kim loại/khung) và mỹ phẩm Royal: giá cụ thể (chưa xác minh).

## 8. Giới hạn và ước tính F2P

| Hạng mục | Con số | Ghi chú |
|---|---|---|
| Cap free gem | 10.000 (dư → mailbox, hết hạn 30 ngày) | https://yugipedia.com/wiki/Gem_(Master_Duel) |
| Daily missions | ~3.600/tháng nếu làm đủ | tự tính từ 40 × 3 × 30 |
| Login | ~600–1.500/tháng | tự tính từ 20–50/ngày |
| Duel Pass Normal | 300/75 ngày ≈ 120/tháng | tự tính |
| Ranked | ~1.000–2.500/tháng tùy hạng đạt | (ước lượng) |
| Sự kiện + campaign | ~1.000–3.000/tháng | (ước lượng) |
| **Tổng F2P chăm** | **~5.000–8.000 gem/tháng** (~5–8 lần 10-pull) | (ước lượng) |

- Một người chơi Steam nói "chơi vài giờ/tuần dễ có 8k–10k gem/tháng" — giai thoại, có lẽ thời kỳ nhiều sự kiện. https://steamcommunity.com/app/1449850/discussions/0/598513524566700277 (ước lượng)
- Kinh tế bị nghẽn ở CP-UR: cộng đồng mô phỏng chi phí deck và kết luận "chỉ bị giới hạn bởi nguyên liệu chế tạo UR"; deck dưới 10.000 gem thì chiến lược kéo gói không quan trọng. https://www.masterduelmeta.com/articles/guides/average-gem-costs/
- Xây deck meta F2P: tài khoản mới (Solo ~10k gem + quà) thường đủ cho 1 deck meta ngay tuần đầu; sau đó ~1 deck meta mới mỗi 1–2 tháng; nhiều deck cạnh tranh tốn tương đương $30–60 nếu nạp. https://dotesports.com/?p=521933 , https://www.gamepur.com/guides/is-yugioh-master-duel-pay-to-win-answered (ước lượng)
- Extra Deck 15 lá mạnh ~400–800 gem nếu biết chọn (nguồn cũ). https://dotesports.com/?p=521933 (ước lượng)

## 9. Bài học cho Meme Duel (không có tiền thật)

- **Copy: một tiền tệ chính + bụi chế tạo theo độ hiếm.** "Gem" để mở gói, "CP" theo từng độ hiếm để chế lá cụ thể. Người chơi luôn có đường xác định tới lá muốn có, gacha chỉ là lối tắt.
- **Copy: thuế phân rã 3:1 (10 vs 30), foil hoàn nhiều hơn.** Đơn giản, dễ hiểu, làm lá trùng vẫn có giá trị; foil vừa là mỹ phẩm vừa là "jackpot nhỏ".
- **Copy: bảo đảm theo vị trí lá + pity 10-pull.** Lá thứ 8 luôn R+, gói thứ 10 luôn SR+. Rẻ để làm, giảm cảm giác "trắng tay".
- **Copy (biến tấu): Secret Pack mở khi kéo trúng.** Kéo được lá hiếm của một "meme family" thì mở gói chủ đề đó trong 24h. Tạo vòng lặp tò mò; với Meme Duel có thể để 48h hoặc tích lũy vì không cần ép chi tiêu.
- **Copy: thưởng một lần lớn (Solo/tutorial ~10k gem).** Người mới đủ xây 1 deck ra hồn ngay tuần đầu → giữ chân.
- **Copy: hoàn bụi khi cân bằng lại (banlist refund).** Khi nerf lá meme quá mạnh, cho phân rã bản bị ảnh hưởng với giá đầy đủ — tránh người chơi thấy bị phạt.
- **Không copy: tách gem trả phí/miễn phí, khóa nền tảng, giá tiền thật.** Không có tiền thật nên một loại gem duy nhất.
- **Không copy: cap 10.000 + hộp thư hết hạn 30 ngày.** Đó là cơ chế ép tiêu/ép đăng nhập; với game vui chỉ cần cap mềm hoặc không cap.
- **Cân nhắc: Duel Pass "hoàn vốn".** Không có tiền thật thì một track duy nhất, mở khóa bằng chơi; giữ ý tưởng mùa ~1–2 tháng với mỹ phẩm meme (Mate, sleeve) làm mốc.
- **Không copy: phân tầng Ranked chỉ thưởng 1 lần/mùa và nhiệm vụ "bắt chơi Ranked".** Konami đã tự bỏ nhiệm vụ ép Ranked năm 2022; nên thưởng theo hoạt động vui (chơi lá meme, combo buồn cười) thay vì grind thắng.
