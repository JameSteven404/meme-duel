# Meme Duel — Mở rộng 09: Hệ Vocaloid (đã được duyệt 2026-12-01)

Ngày: 2026-12-01 · Phiên: vocaloid-chiikawa-sekai · Tổng: **28 lá** (23 Main + 5 Extra)

**Nguồn:** tìm trên web với bộ lọc `pinterest.com`. Phiên này không mở được lưới Pinterest trong trình duyệt (tab không hiển thị), nên lấy link pin từ kết quả tìm kiếm, không vượt chặn hay đăng nhập. Mỗi lá ghi **link pin** trong cột "Meme gốc" để phiên card-images dùng làm ảnh tham khảo. Ảnh trên pin là của người đăng; repo chỉ ghi link (theo CONTRIBUTING). Link đánh dấu *(ideas)* là trang chủ đề của Pinterest vì không tìm được pin lẻ khớp.

**Cách đọc:** giống các file trước. Mã id: `VC1…`, Extra là `VC-E1…`. Tên lá giữ nguyên câu meme hoặc tên bài hát. Đã tra `meme-registry.md`: chưa có lá Vocaloid nào; không đụng cụm đã khoá. "Concert quốc gia" (CQ1) là meme khác, nên hệ này không dùng chữ "concert" trong tên lá. Đã áp 14 đề xuất của phiên balance (`docs/balance/scores-expansion.md`) và 4 cặp dedup (63, 64, 65, 67 trong `dedup-report.md`) ngày 2026-12-01.

---

## Hệ VOCALOID — tag `vocaloid` (Pendulum đồng loạt + counter Nhịp + Phép bài hát)

**Lối chơi:** một buổi biểu diễn của ca sĩ ảo.
- **Đếm nhịp:** hệ gom counter **Nhịp** trên Phép bài hát và trên lá ở ô Pendulum. **4 Nhịp = 1 ô nhịp.** Nhiều hiệu ứng chỉ chạy khi bạn "hết một ô nhịp", tức bỏ đúng 4 Nhịp. Hệ phải chờ đúng nhịp mới bùng nổ, khác kiểu tích Tín chỉ để làm Nghi lễ của Sinh Viên.
- **Bài hát:** Phép Duy trì mang tag con `bai-hat`. Mỗi bài cho một hiệu ứng nền. Có từ 3 bài khác tên trên sân thì mở thêm hiệu ứng **"Liên khúc"** của VC-E4.
- **Diễn đồng loạt:** kiểu triệu hồi chính là **Triệu hồi Pendulum**: dựng hai "loa sân khấu" ở ô Pendulum rồi đưa cả nhóm lên sân cùng lúc. Lật Kèo cũng dùng Pendulum, nhưng để bị phá rồi quay lại khi đang thua. Vocaloid dùng nó để gọi đông và nuôi Nhịp.
- **Diva:** quái Extra mạnh dần theo số lá Vocaloid bạn có trên sân và trong mộ.

**Thuộc tính:** Ánh sáng (đèn sân khấu, que phát sáng) · **Tộc:** Ca Sĩ Ảo
**Tag con:** `bai-hat` (Phép bài hát). Lá có tên chứa "Miku" được gọi là **lá Miku**.
**Counter Nhịp:** đặt lên Phép `bai-hat` hoặc lá Vocaloid ở ô Pendulum. Khi đếm Nhịp, cộng hết Nhịp trên sân của bạn. "Bỏ N Nhịp" là lấy từ bất kỳ lá nào trong số đó.

| # | Tên | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|
| VC1 | Miku Xoay Hành Lá | Q P[S1] | L4 1600/1200 | **Pendulum:** ở Standby Phase của bạn, đặt 1 Nhịp lên lá này. **Quái:** khi được triệu hồi Pendulum: thêm 1 Phép `bai-hat` từ bộ lên tay. | Miku chibi cầm cọng hành, gốc của trò xoay hành (Leekspin): https://www.pinterest.com/pin/779545016721720696/ |
| VC2 | Ievan Polkka | Phép Duy trì `bai-hat` | — | Ở Standby Phase của bạn: đặt 1 Nhịp lên lá này. 1 lần/lượt, khi bạn hết một ô nhịp (bỏ 4 Nhịp): triệu hồi đặc biệt 1 quái Vocaloid từ tay hoặc từ Extra Deck ngửa. | Bài dân ca Phần Lan Miku hát kèm cọng hành xoay: https://br.pinterest.com/pin/683843524660002455/ |
| VC3 | 1, 2, 3, Miku Miku Beam!!! | Phép Nhanh | — | Chỉ dùng khi bạn điều khiển một lá Miku. Phá 1 quái của đối thủ có ATK không cao hơn quái Vocaloid mạnh nhất của bạn. Nếu bỏ thêm 3 Nhịp: phá tối đa 2 quái như vậy. | Câu hô "1 2 3 Miku Miku Beam!!!" kèm tư thế bắn tia: https://www.pinterest.com/pin/960463058042172756/ |
| VC4 | Kagamine Rin | Q P[S8] | L3 1000/600 | **Pendulum:** quái Vocaloid từ 4 sao trở xuống của bạn +200 ATK. **Quái:** khi được triệu hồi thường hoặc triệu hồi Pendulum: thêm "Kagamine Len" từ bộ lên tay. | Rin cùng chiếc xe lu "Road roller": https://www.pinterest.com/pin/kagamine-twins-with-the-roadroller--628463322975436330/ |
| VC5 | Kagamine Len | Q P[S8] | L3 1000/800 | **Pendulum:** 1 lần/lượt, khi bạn triệu hồi Pendulum: đặt 1 Nhịp lên lá này. **Quái:** khi bạn điều khiển "Kagamine Rin", cả hai lá không bị phá bởi chiến đấu. | Cặp song sinh Kagamine và xe lu: https://www.pinterest.com/pin/the-kagamine-twins-and-the-road-roller--195484440047340599/ |
| VC6 | Xe Lu Song Sinh | Phép Thường · **Tag:** `jojo` | — | Chỉ dùng khi bạn điều khiển "Kagamine Rin" hoặc "Kagamine Len". Phá mọi quái thế thủ của đối thủ ("cán bằng xe lu"). Lượt này Rin và Len không thể tấn công. **Liên kết với JJ "ROAD ROLLER DA!"** của Hệ JoJo (expansion-13): câu gốc là của Dio, lá này chỉ dùng hình xe lu của Rin/Len. | Rin và Len lái xe lu ("Rodarora"): https://www.pinterest.com/pin/rin-and-lens-road-roller--433260426627892324/ |
| VC7 | Luka Vác Cá Ngừ | Q P[S2] | L5 1800/1500 | **Pendulum:** 1 lần/lượt: bạn có thể triệu hồi Pendulum thêm 1 quái Vocaloid từ 4 sao trở xuống từ mộ trong lần triệu hồi Pendulum này. **Quái:** khi lá này tấn công quái thế thủ, gây sát thương xuyên giáp ("quật cá ngừ"). | Megurine Luka ôm con cá ngừ to: https://www.pinterest.com/pin/469500329922078627/ |
| VC8 | KAITO Và Que Kem | Q P[S7] · **Tag:** `do-ngot` | L4 1600/1200 | **Pendulum:** 1 lần/lượt, khi bạn kích hoạt một lá `do-ngot`: hồi 300 LP. **Quái:** khi được triệu hồi: thêm 1 Phép `do-ngot` hoặc 1 Phép `bai-hat` từ bộ lên tay. **Liên kết Vocaloid × Chiikawa** (tag đồ ngọt `do-ngot`). | KAITO mê kem: https://in.pinterest.com/pin/875668721296410169/ |
| VC9 | MEIKO Chị Cả | Q P[S1] | L6 2200/1800 | **Pendulum:** nếu bạn điều khiển từ 3 quái Vocaloid, chúng +300 ATK. **Quái:** nếu bạn điều khiển từ 2 quái Vocaloid, có thể triệu hồi thường lá này mà không cần tế. | MEIKO, "đàn chị" lớn tuổi nhất nhà Crypton: https://www.pinterest.com/pin/724024077585273865/ |
| VC10 | GUMI Cưỡi Cà Rốt | Q P[S5] | L4 1400/1600 | **Pendulum:** 1 lần/lượt: bỏ 2 Nhịp; bốc 1 lá. **Quái:** khi được triệu hồi Pendulum cùng từ 2 quái khác: bốc 1 lá. | GUMI và củ cà rốt: https://www.pinterest.com/pin/gumi-zanahoria--352406739612118260/ |
| VC11 | Món Ăn Yêu Thích Của Tôi Là Bánh Mì Pháp Ăn Với Bơ Thực Vật | Q P[S3] | L4 1500/1100 | Lá này cũng được coi là quái Vocaloid dù Teto vốn là UTAU, ra đời từ một trò đùa Cá tháng Tư. **Pendulum:** 1 lần/lượt: nếu bạn điều khiển quái Vocaloid, đặt 1 Nhịp lên lá này. **Quái:** khi bị phá: thêm 1 lá có tên chứa "Teto" từ bộ lên tay. | Kasane Teto ôm bánh mì Pháp, câu "My favorite food is baguette which goes best with margarine!": https://www.pinterest.com/pin/790663278318663784/ |
| VC12 | Akita Neru Bấm Điện Thoại | Q | L3 1000/1200 | Nhanh (1 lần/lượt): nhìn 1 lá ngẫu nhiên trên tay đối thủ ("lướt điện thoại hóng chuyện"). Nếu đó là Bẫy: lượt này đối thủ không thể Úp lá đó. | Neru luôn cầm điện thoại nắp gập: https://www.pinterest.com/pin/akita-neru-in-2023--595108538284145589/ |
| VC13 | Hachune Miku | Q P[S1] | L1 0/0 | **Pendulum:** 1 lần/lượt: đặt 1 Nhịp lên một Phép `bai-hat` của bạn. **Quái:** mỗi lượt chỉ dùng được 1 lần hiệu ứng có tên này: khi được gửi xuống mộ, thêm 1 lá Miku từ bộ lên tay, trừ "Hachune Miku". | Miku chibi kiểu "Hachune" cầm hành: https://br.pinterest.com/pin/869335534302565517/ |
| VC14 | Mikudayo | Q úp · **Tag:** `brainrot` `do` | L5 0/2500 | **Lật (Flip):** đổi mọi quái của đối thủ sang thế thủ úp ("nhìn thấy linh vật đáng sợ"). Lá này cũng là quái Brainrot `do`: dùng được làm nguyên liệu Dung hợp tiếp xúc. **Liên kết Vocaloid × Brainrot.** | Linh vật Mikudayo "đáng sợ": https://www.pinterest.com/pin/720646377915446100/ |
| VC15 | Miku Cầm Bình Xịt Muỗi | Bẫy Thường · **Tag:** `ca-khia` | — | Khi đối thủ triệu hồi từ 2 quái trở lên cùng lúc ("cả bầy muỗi"): mỗi quái đó -800 ATK tới hết lượt, rồi gây 500 sát thương cho đối thủ. **Liên kết Vocaloid × Cà Khịa.** | Miku giơ bình xịt côn trùng hét vào camera: https://www.pinterest.com/pin/70509550408983666/ |
| VC16 | World is Mine | Phép Duy trì `bai-hat` | — | Ở Standby Phase của bạn: đặt 1 Nhịp. Quái Vocaloid có ATK cao nhất của bạn ("công chúa số một") không thể bị chọn làm mục tiêu bởi hiệu ứng của đối thủ. | Miku đội vương miện trong "World is Mine": https://in.pinterest.com/pin/597641813088015694/ |
| VC17 | Senbonzakura | Phép Duy trì `bai-hat` | — | Ở Standby Phase của bạn: đặt 1 Nhịp. 1 lần/lượt: bỏ 3 Nhịp; phá 1 Phép/Bẫy của đối thủ ("ngàn cánh hoa anh đào"). | Miku trang phục Senbonzakura: https://www.pinterest.com/pin/senbonzakura-miku--647814727625295435/ |
| VC18 | Triple Baka | Phép Thường | — | Mỗi lượt chỉ kích hoạt được 1 lá có tên này. Đếm số tên khác nhau trong ba nhóm "Miku", "Teto", "Neru" có trên sân và trong mộ của bạn. Bốc số lá bằng con số đó trừ 1; nếu đủ cả 3, bốc thêm 1 rồi bỏ 1. | Bộ ba "Triple Baka" Miku, Teto, Neru: https://www.pinterest.com/pin/teto-neru-and-miku-in-triple-baka--313211349055545026/ |
| VC19 | Rolling Girl | Q P[S4] · **Tag:** `toang` | L4 1400/1000 | **Quái:** khi lá này bị phá trong lúc bạn sở hữu và điều khiển nó: nếu còn ô Pendulum trống, đặt lá này vào ô đó thay vì gửi vào Extra Deck. **Pendulum:** ở Standby Phase của bạn: triệu hồi đặc biệt lá này từ ô Pendulum ("thêm lần nữa, lăn thêm lần nữa"). Lá này cũng là quái Toang. **Liên kết Vocaloid × Toang.** | Bài "Rolling Girl" (cô gái lăn mãi không dừng): https://www.pinterest.com/pin/472596554667377024/ |
| VC20 | Mesmerizer | Phép Nhanh `bai-hat` | — | Chỉ dùng khi bạn điều khiển quái Vocaloid. Chọn 1 quái của đối thủ: tới hết lượt, mỗi khi nó tấn công, bạn chọn lại mục tiêu, kể cả một quái khác của đối thủ ("bị thôi miên đánh nhầm phe"). Nếu bạn điều khiển cả một lá Miku lẫn một lá Teto: thay vào đó chiếm quyền điều khiển nó tới End Phase. | Miku và Teto trong "Mesmerizer": https://www.pinterest.com/pin/969610994793369348/ |
| VC21 | Tetoris | Phép Duy trì `bai-hat` | — | 1 lần/lượt: khi bạn triệu hồi Pendulum từ 3 quái trở lên cùng lúc, phá 1 lá đối thủ điều khiển ("xóa một hàng"). Nếu đúng 4 quái: bốc thêm 1 lá ("Tetris!"). | Bài "Tetoris" của Teto: https://mx.pinterest.com/maggieabundisflor/tetoris/ *(bảng ghim)* |
| VC22 | Bad Apple!! | Bẫy Thường | — | Chọn 1 quái của đối thủ: tới hết lượt kế tiếp của đối thủ, nó thành quái Thường màu đen không tên, không hiệu ứng ("chỉ còn cái bóng"). | Video hoạt hình bóng đen "Bad Apple!!" (bài của Touhou, không phải Vocaloid; giữ trong hệ vì fan hay ghép chung): https://www.pinterest.com/pin/touhou-bad-apple-hq--441845413416363749/ |
| VC23 | Miku Expo: Biển Que Phát Sáng | Phép Sân | — | Quái Vocaloid được triệu hồi Pendulum +300 ATK ("khán giả giơ que cổ vũ"). 1 lần/lượt: bỏ 1 Nhịp; thêm 1 quái Pendulum Vocaloid ngửa từ Extra Deck lên tay. | Đêm diễn Miku Expo, khán giả giơ que phát sáng: https://www.pinterest.com/pin/miku-expo-2018-usa-mx-concert-glow-stick-preorders-open-glow-stick-guidelines-explained-mikufancom--227009637453801682/ |
| **VC-E1** | Miku 39 — Cảm Ơn Mọi Người | Xyz R4 | ?/2000 | 2 quái Vocaloid 4 sao. ATK bằng 400 × số lá Vocaloid trên sân và trong mộ của bạn, tối đa 4000 ("diva mạnh dần theo khán giả"). 1 lần/lượt: tách 1 nguyên liệu; đặt 2 Nhịp lên một lá của bạn. | "39" đọc là "san-kyu" (cảm ơn), ngày 39's Giving Day: https://www.pinterest.com/pin/hatsune-miku-39s-giving-day--3377768440867020/ |
| **VC-E2** | Song Ca Kagamine | Fusion L6 | 2400/2000 | "Kagamine Rin" + "Kagamine Len". Lá này được tấn công 2 lần mỗi Battle Phase. Khi bị phá: triệu hồi đặc biệt 1 trong 2 nguyên liệu từ mộ. | Rin và Len song ca: https://fr.pinterest.com/pin/286893438742365936/ |
| **VC-E3** | Bộ Ba Ngốc Nghếch | Fusion L7 | 2600/2200 | Một lá Miku + một lá Teto + "Akita Neru Bấm Điện Thoại". **Dung hợp tiếp xúc** (không cần phép): 1 lần/lượt, đưa các nguyên liệu trên từ sân hoặc ô Pendulum của bạn về Extra Deck ngửa (quái Pendulum) hoặc xuống mộ (quái khác) để triệu hồi đặc biệt lá này. Khi được triệu hồi: bốc 1 lá cho mỗi tên Vocaloid khác nhau trong mộ của bạn, tối đa 3. Không bị phá bởi hiệu ứng của Bẫy. | "Triple Baka Trio — Neru, Miku, and Teto": https://www.pinterest.com/pin/333125703658613136/ |
| **VC-E4** | Magical Mirai: Cả Nhà Lên Sân Khấu | Link-4 ↙↓↘↑ | 3000 | 4 quái Vocaloid khác tên. 1 lần/lượt: bạn được triệu hồi Pendulum thêm 1 lần vào các ô lá này trỏ tới. **Liên khúc:** quái Vocaloid lá này trỏ tới không bị phá bởi hiệu ứng của đối thủ. | Sân khấu hologram của Miku: https://www.pinterest.com/ideas/hatsune-miku-hologram-live-concert/913341696028/ *(ideas)* |
| **VC-E5** | Ngàn Cánh Hoa Miku | Xyz R4 | 2500/2000 | 2 quái Vocaloid 4 sao. 1 lần/lượt: tách 1 nguyên liệu; phá 1 Phép/Bẫy. Nếu bạn điều khiển "Senbonzakura": phá thêm 1 lá. | Miku Senbonzakura (Nendoroid số 480): https://www.pinterest.com/pin/senbonzakura-miku--45247171251053104/ |

**Lá liên kết với hệ khác (5):** VC6 (`jojo`), VC8 (`do-ngot`), VC14 (`brainrot`), VC15 (`ca-khia`), VC19 (`toang`). Expansion-11 (Project Sekai) sẽ có các phiên bản Virtual Singer theo từng Sekai, gọi ngược lá Vocaloid ở file này.

---

## Đường combo

- **Dựng sân khấu:** VC1 (S1) + VC4 (S8) ở ô Pendulum → triệu hồi Pendulum các lá 2–7 sao cùng lúc. VC23 cho chúng +300 ATK, VC21 (Tetoris) phá lá theo số quái vừa lên.
- **Chờ nhịp:** VC2, VC16, VC17 mỗi lá cho 1 Nhịp mỗi lượt. Cộng với Pendulum VC1/VC5/VC11/VC13, khoảng lượt thứ 2 sẽ hết ô nhịp đầu tiên → VC2 gọi thêm quái, VC3 phá 2 quái.
- **Diva:** VC-E1 càng lúc càng mạnh khi mộ đầy lá Vocaloid. VC-E4 cho triệu hồi Pendulum lần hai trong lượt.

## Lá mình lo bị quá mạnh

- **VC21 Tetoris + VC-E4:** đã giới hạn Tetoris 1 lần/lượt, phá 1 lá (theo balance).
- **VC-E1:** mộ Vocaloid đầy rất nhanh với Pendulum. Mức trần 4000 có thể vẫn cao.
- **VC14 Mikudayo:** úp mọi quái đối thủ là hiệu ứng rất mạnh (giống Book of Moon cho cả sân).

## Action engine cần thêm (ngoài các file trước)

| Action / khái niệm | Dùng cho | Ghi chú |
|---|---|---|
| `pendulumSummon` (thêm lần, từ mộ) | VC7, VC-E4 | Cho triệu hồi Pendulum thêm lần, hoặc mở rộng zone nguồn sang mộ. |
| event `pendulumSummoned` + `count` | VC1, VC10, VC21, VC23 | Sự kiện có số quái được gọi trong cùng lần. |
| condition `counterTotal` ("hết ô nhịp") | VC2, VC3, VC10, VC17 | Đếm Nhịp trên mọi lá của bạn; cost `removeCounter` lấy từ nhiều lá. |
| condition `distinctNames` (theo nhóm tên) | VC18, VC-E3, VC-E4, "Liên khúc" | Đếm tên khác nhau, kể cả theo chuỗi con "Miku"/"Teto". |
| `toPendulumZoneInsteadOfExtra` | VC19 | Thay đích đến khi bị phá. |
| `becomeVanilla` | VC22 | Mất tên và hiệu ứng tới thời điểm hẹn. |

## Đã cân nhắc nhưng loại

- **Melt**, **Love is War** (Miku cầm loa): có pin, nhưng đã đủ Phép bài hát; để dành cho đợt sau.
- **MEIKO và rượu sake:** không tìm được pin khớp, nên VC9 chỉ dùng vai "chị cả".

---

## Bổ sung đợt 2 (2026-12-01, đã được duyệt): 9 lá

Cùng định dạng bảng chính; pin lấy từ kết quả tìm kiếm, chưa mở xem.

| # | Tên | Loại | Chỉ số | Hiệu ứng | Meme gốc |
|---|---|---|---|---|---|
| VC24 | Melt | Phép Duy trì `bai-hat` | — | Ở Standby Phase của bạn: đặt 1 Nhịp. Khi quái của đối thủ tấn công một lá Miku: quái tấn công -500 ATK tới hết lượt ("tan chảy"). | "Hatsune miku - Melt [AMV]": https://www.pinterest.com/pin/588704982514968528/ |
| VC25 | Love is War | Phép Nhanh `bai-hat` | — | Bỏ tối đa 4 Nhịp: 1 quái Vocaloid của bạn +500 ATK cho mỗi Nhịp đã bỏ, tới hết lượt ("hét qua loa"). Nếu bỏ đủ 4 Nhịp: bốc 1 lá. | Loa cầm tay của Miku trong "Love is War": https://www.pinterest.com/pin/493566440391205578/ |
| VC26 | Matryoshka | Phép Thường `bai-hat` | — | Gửi 1 quái Vocaloid từ tay xuống mộ: thêm 1 quái Vocaloid có ít sao hơn từ bộ lên tay ("búp bê lồng nhau"). Nếu lá vừa gửi là "GUMI Cưỡi Cà Rốt": được lặp lại 1 lần với lá vừa thêm. | "Gumi - Matryoshka": https://www.pinterest.com/pin/2885187248004224/ |
| VC27 | Meltdown | Bẫy Thường | — | Chỉ dùng khi bạn điều khiển "Kagamine Rin". Gửi "Kagamine Rin" xuống mộ (chi phí): phá tối đa 2 quái của đối thủ. Lượt này bạn không thể triệu hồi Pendulum. | "Meltdown - Kagamine Rin": https://www.pinterest.com/pin/564146290797671645/ |
| VC28 | Ghost Rule | Bẫy Thường | — | Khi đối thủ kích hoạt hiệu ứng chọn quái Vocaloid của bạn làm mục tiêu: vô hiệu hiệu ứng đó. Nếu quái đó là lá Miku: đặt 2 Nhịp. | "Ghost Rule - Miku": https://www.pinterest.com/pin/41376890325633346/ |
| VC29 | PoPiPo | Phép Thường | — | Hồi 500 LP cho mỗi Phép `bai-hat` trên sân của bạn ("nước ép rau"). Nếu có từ 2 lá như vậy: bốc thêm 1 lá. | "Po pi po Miku Hatsune": https://www.pinterest.com/pin/12525705188397905/ |
| VC30 | Miku Trong Fortnite | Q P[S6] | L4 1500/1200 | Lá này được coi là lá Miku. **Pendulum:** 1 lần/lượt: hồi 200 LP. **Quái:** khi được triệu hồi: đặt 1 Nhịp lên một lá của bạn ("nhảy emote"). | "Fortnite players react to Miku's 'off' face": https://www.pinterest.com/pin/1104859721082833565/ |
| VC31 | Just Be Friends | Phép Nhanh | — | Chọn 1 quái của bạn và 1 quái của đối thủ: tới hết lượt kế tiếp của đối thủ, hai quái đó không thể tấn công nhau. Nếu quái của đối thủ có ATK cao hơn quái của bạn: bạn bốc 1 lá ("chỉ làm bạn thôi"). | "Just be friends luka megurine": https://www.pinterest.com/pin/484840716119280283/ |
| VC32 | Servant of Evil | Bẫy Thường | — | Khi "Kagamine Rin" của bạn sắp bị phá: gửi "Kagamine Len" từ tay hoặc sân xuống mộ (hoặc về Extra Deck ngửa nếu Len đang là quái Pendulum trên sân) thay cho Rin ("thế thân cho chị"), rồi bốc 1 lá. | Len trong "Servant of Evil" (ảnh cosplay): https://www.pinterest.com/pin/375065475194070843/ |
