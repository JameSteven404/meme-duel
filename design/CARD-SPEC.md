# Số đo khung lá (CARD-SPEC)

Bảng này là nguồn duy nhất cho vị trí, kích thước của mọi phần trên lá. `src/ui/card/card.css` chép số từ đây; `src/ui/card/spec.ts` là bản máy đọc của cùng các số; `design/card-qa.html` đo lại DOM và báo hỏng nếu lệch quá 0,5 px.

Quy trình khi muốn đổi bố cục: sửa bảng này → sửa `spec.ts` → sửa `card.css` → mở `design/card-qa.html` (phải ĐẠT) → mở `design/card-qa.html?ref=<mã lá thật>&kind=<khung>` để soát chồng ảnh.

## Cách đo

- Ảnh lá thật độ phân giải cao 813 × 1185 px (ảnh ygoprodeck), lá thật 59 × 86 mm → **13,78 px/mm**.
- Lá dùng để đo: Jinzo `77585513` (quái hiệu ứng), Pot of Greed `55144522` (Phép), Number 39: Utopia `84013237` (Xyz), Odd-Eyes Pendulum Dragon `16178681` (Pendulum), Decode Talker `1861629` (Link, chỉ để xem bố cục).
- Cạnh hộp: lấy đỉnh của hiệu màu giữa hai cột/hàng điểm ảnh liền nhau, trung bình trên 60–150 hàng/cột (cạnh ở giữa hai điểm ảnh nên có số ,5).
- Chữ: đếm hàng có điểm ảnh tối trong vùng chữ → đỉnh chữ hoa và đường chân chữ. Cỡ chữ = chiều cao chữ hoa / 0,714 (tỉ lệ chữ hoa của Noto Serif).
- Sau khi dựng, chồng lá của ta (rộng 813 px) lên ảnh thật với độ mờ 50 % để soát bằng mắt.

## Bảng đo (lá thật)

% W = phần trăm bề rộng 59 mm, % H = phần trăm chiều cao 86 mm.

| Phần | Số đo | px | mm | % |
|---|---|---:|---:|---:|
| Viền tối ngoài | dày — Jinzo; trái 25,5 px, phải 26,5 px → lấy 1,9 mm | 25.5 | 1.85 | 3.14 % W |
| Thanh tên | x1 — cạnh ngoài vát, chung với ô chữ | 43 | 3.12 | 5.29 % W |
| Thanh tên | y1 | 43.5 | 3.16 | 3.67 % H |
| Thanh tên | x2 | 770 | 55.88 | 94.71 % W |
| Thanh tên | y2 | 136 | 9.87 | 11.48 % H |
| Thanh tên | vát — 42 → 49,5 px | 7.5 | 0.54 | 0.92 % W |
| Chữ tên | mép trái mực — chữ J của JINZO | 73.5 | 5.33 | 9.04 % W |
| Chữ tên | đỉnh chữ hoa | 80 | 5.81 | 6.75 % H |
| Chữ tên | chân chữ — chữ hoa cao 36 px = 2,61 mm | 116 | 8.42 | 9.79 % H |
| Vòng thuộc tính | tâm x — = mép phải phần ảnh | 717.5 | 52.07 | 88.25 % W |
| Vòng thuộc tính | tâm y — = giữa thanh tên (43,5 + 136)/2 | 89.75 | 6.51 | 7.57 % H |
| Vòng thuộc tính | đường kính | 75 | 5.44 | 9.23 % W |
| Sao (Level) | đường kính | 52 | 3.77 | 6.40 % W |
| Sao (Level) | bước — các sao chạm nhau | 51.9 | 3.77 | 6.38 % W |
| Sao (Level) | tâm y | 171 | 12.41 | 14.43 % H |
| Sao (Level) | mép phải sao cuối — = mép phải viền ảnh | 731.5 | 53.09 | 89.98 % W |
| Sao (Rank Xyz) | mép trái sao đầu — Utopia; = mép trái viền ảnh | 81.5 | 5.91 | 10.02 % W |
| Sao (Rank Xyz) | bước | 53.8 | 3.90 | 6.62 % W |
| Dòng loại Phép/Bẫy | đỉnh chữ hoa — Pot of Greed | 159 | 11.54 | 13.42 % H |
| Dòng loại Phép/Bẫy | chân chữ — chữ hoa cao 28 px = 2,03 mm | 187 | 13.57 | 15.78 % H |
| Dòng loại Phép/Bẫy | mép phải mực | 728 | 52.83 | 89.54 % W |
| Viền ảnh | x1 | 81.5 | 5.91 | 10.02 % W |
| Viền ảnh | y1 | 204.5 | 14.84 | 17.26 % H |
| Viền ảnh | x2 | 731.5 | 53.09 | 89.98 % W |
| Viền ảnh | y2 | 845.5 | 61.36 | 71.35 % H |
| Ảnh | x1 — vuông 622 × 622 px | 95.5 | 6.93 | 11.75 % W |
| Ảnh | y1 | 215.5 | 15.64 | 18.18 % H |
| Ảnh | x2 | 717.5 | 52.07 | 88.25 % W |
| Ảnh | y2 | 837.5 | 60.78 | 70.67 % H |
| Ô chữ | x1 | 43 | 3.12 | 5.29 % W |
| Ô chữ | y1 | 878.5 | 63.75 | 74.13 % H |
| Ô chữ | x2 | 770 | 55.88 | 94.71 % W |
| Ô chữ | y2 | 1122.5 | 81.46 | 94.72 % H |
| Ô chữ | viền | 3 | 0.22 | 0.37 % W |
| Ô chữ | lề chữ trái — mép trái mực dòng loại/hiệu ứng; lề phải lấy đối xứng | 61 | 4.43 | 7.50 % W |
| Dòng loại quái | đỉnh chữ hoa — chữ M của [Machine | 899 | 65.24 | 75.86 % H |
| Dòng loại quái | chân chữ — cao 19 px = 1,38 mm | 918 | 66.62 | 77.47 % H |
| Chữ hiệu ứng | đỉnh chữ hoa dòng 1 | 929 | 67.42 | 78.39 % H |
| Chữ hiệu ứng | chân chữ dòng 1 — cao 18 px = 1,31 mm | 947 | 68.72 | 79.91 % H |
| Chữ hiệu ứng | cách dòng | 27 | 1.96 | 2.28 % H |
| Chữ hiệu ứng (Phép) | đỉnh chữ hoa dòng 1 — Pot of Greed, không có dòng loại | 899 | 65.24 | 75.86 % H |
| Vạch trên ATK/DEF | y — dày 1 px | 1077.5 | 78.19 | 90.92 % H |
| Vạch trên ATK/DEF | x1 | 62 | 4.50 | 7.63 % W |
| Vạch trên ATK/DEF | x2 | 748 | 54.28 | 92.00 % W |
| ATK/DEF | đỉnh chữ hoa | 1087 | 78.88 | 91.73 % H |
| ATK/DEF | chân chữ — cao 19 px = 1,38 mm, chung cho ATK và DEF | 1106.5 | 80.30 | 93.37 % H |
| ATK/DEF | mép phải mực | 742 | 53.85 | 91.27 % W |
| Pendulum: ảnh | y1 — Odd-Eyes; x = 43–770 như ô chữ | 203 | 14.73 | 17.13 % H |
| Pendulum: ảnh | y2 | 750 | 54.43 | 63.29 % H |
| Pendulum: ô hiệu ứng | y1 | 756 | 54.86 | 63.79 % H |
| Pendulum: ô hiệu ứng | y2 | 850 | 61.69 | 71.73 % H |
| Pendulum: cột Scale | rộng — 43–126 và 686–769 | 83 | 6.02 | 10.21 % W |

## Số đưa vào khung (mm)

Lấy từ bảng trên. Các dòng "suy ra" không có trên lá thật mẫu nên tính từ các số đo bên cạnh, không đoán thêm.

| Phần | Giá trị (mm) | Ghi chú |
|---|---|---|
| Lá | 59 × 86, bo góc 2,3 | bo góc không đo được (ảnh quét cắt vuông), lấy theo lá in thật |
| Viền tối | 1,9 | trung bình trái/phải |
| Thanh tên | 3,12–55,88 × 3,16–9,87, vát 0,54 | |
| Chữ tên | trái 5,33, chân chữ 8,42, chữ hoa 2,61 (cỡ 3,655) | phải tối đa 48,75 = mép vòng thuộc tính − 0,6 (suy ra); dài hơn thì co cỡ tới 70 % rồi ép ngang |
| Vòng thuộc tính | tâm (52,07; 6,51), ⌀ 5,44 | tâm x = mép phải ảnh, tâm y = giữa thanh tên |
| Sao | ⌀ 3,77, bước 3,77, tâm y 12,41, sao cuối chạm 53,09 | |
| Hạng Xyz | ⌀ 3,77, bước 3,90, sao đầu từ 5,91 | |
| Dòng loại Phép/Bẫy | đỉnh chữ hoa 11,54, chân chữ 13,57 (cỡ 2,843), phải 52,83 | |
| Viền ảnh | 5,91–53,09 × 14,84–61,36 | |
| Ảnh | 6,93–52,07 × 15,64–60,78 (vuông 45,14) | |
| Số hiệu | phải 52,07, chữ hoa 62,08–63,03 | suy ra: giữa đáy viền ảnh 61,36 và đỉnh ô chữ 63,75 |
| Ô chữ | 3,12–55,88 × 63,75–81,46, viền 0,22 | chữ chạy trong 4,43–54,57 |
| Dòng loại quái | đỉnh chữ hoa 65,24, chân chữ 66,62 (cỡ 1,933) | |
| Chữ hiệu ứng (quái) | đỉnh chữ hoa dòng 1 67,42, đáy 78,0 | đáy suy ra: ngay trên vạch 78,19 |
| Chữ hiệu ứng (Phép/Bẫy) | đỉnh chữ hoa dòng 1 65,24, đáy 80,9 | đáy suy ra: đáy ô chữ − 0,56 |
| Bậc cỡ chữ hiệu ứng | 1,83 → 1,66 → 1,50 → 1,38 → 1,28 | bậc 0 = cỡ đo (chữ hoa 1,31); cách dòng = cỡ × 1,07 (đo: 1,96 / 1,83) |
| Vạch ATK/DEF | y 78,19, x 4,50–54,28, dày 0,1 (tối thiểu 1 px) | |
| ATK/DEF | chân chữ 80,30, chữ hoa 1,38 (cỡ 1,933), phải 53,85 | đỉnh chữ hoa tính từ chân chữ: 78,92 (bảng đo 78,88, lệch 0,04 mm do khử răng cưa) |
| Chữ in nhỏ đáy | chữ hoa 82,33–83,13, chạy trong 4,43–54,57 | suy ra: giữa đáy ô chữ 81,46 và mép viền 84,0 |
| Pendulum: ảnh | 3,12–55,88 × 14,73–54,43 | |
| Pendulum: ô hiệu ứng | 3,12–55,88 × 54,86–61,69, cột Scale rộng 6,02 | |
| Mũi tên Link | thiết kế riêng quanh ô ảnh | không có số đo tương ứng |

## Ba chế độ hiển thị (theo Master Duel)

`renderCard(view, { mode })`, `mode` = `'field' | 'hand' | 'detail'` (tên cũ `size` = `sm | md | lg` vẫn dùng được).

- **detail** (lg): lá đầy đủ theo các bảng trên. Trang tự đặt ô văn bản hiệu ứng ngoài lá để đọc (như bảng chi tiết màn đấu).
- **hand** (md): bản thu nhỏ đồng nhất của lá lớn. Mặt lá vẽ ở bề rộng gốc 300 px (`HAND_BASE`) rồi `transform: scale()` xuống, nên mọi khối, cách làm tròn và cách ngắt dòng giống hệt lá lớn. Chữ hiệu ứng không cần đọc được ở cỡ này.
- **field** (sm): ô trên sân, bố cục riêng: ảnh vuông viền màu khung + dải chỉ số, không tên, không chữ hiệu ứng. Tên đủ ở `title`; trang mở chi tiết khi chạm.

### Chế độ field (mm trên lá 59 × 86)

| Phần | mm |
|---|---|
| Ảnh vuông | 3–56 × 3–56 (Pendulum cũng vậy, không có ô Scale) |
| Vòng thuộc tính | 42–56 × 3–17 (⌀ 14, góc trên phải ảnh) |
| Sao / hạng | góc trên trái ảnh (3; 3), chữ 6,5 |
| Dải chỉ số | 3–56 × 58–83: ATK chữ 10,5 (xanh lá khi tăng, đỏ khi giảm), DEF / LINK-n chữ 7,5; Phép/Bẫy: "PHÉP"/"BẪY" + loại |
| Nguyên liệu Xyz, counter | huy hiệu tròn ở góc lá (như cũ) |

Thế thủ xoay cả lá 90°, lá úp hiện mặt sau.

### Tên dài ở hand/detail

Tên giữ nguyên câu meme. Một dòng, ép ngang tới 0,55; còn thiếu thì giảm cỡ; nếu phải giảm dưới 80 % thì xuống 2 dòng ở cỡ 62 % (vẫn neo chân chữ 8,42, nằm trong thanh tên).

## Cách dựng trong CSS

- Một đơn vị gốc `--u` = bề rộng / 59 = 1 mm của lá. Không dùng `em` cho toạ độ.
- Mọi phần đặt tuyệt đối theo số trong bảng, không dùng flex để đẩy cho vừa.
- Cạnh hộp làm tròn theo px bằng `round()` từ toạ độ tuyệt đối, nên các hộp có chung cạnh trong bảng trùng đúng từng px, không có nửa px nhoè. Chiều cao lá cũng làm tròn.
- Chữ đặt theo đỉnh chữ hoa và chân chữ nhờ `text-box: trim-both cap alphabetic`, nên co cỡ chữ (tên dài) thì chân chữ vẫn đứng yên.
- Chữ hiệu ứng co theo bậc cố định (không co liên tục): `fitCards()` tăng bậc tới khi dòng cuối nằm trong ô.

## Kiểm tra máy (`design/card-qa.html`)

10 loại khung (thường, hiệu ứng, Fusion, Ritual, Synchro, Xyz, Link, Pendulum, Phép, Bẫy) × cỡ 64/120/300 px × zoom 100/125/150 %: 2 934 phép đo, đo bằng `getBoundingClientRect`. Kết quả hiện ở đầu trang và ở `window.__cardQa`. Lần chạy gần nhất: **ĐẠT, 0 phép đo lệch quá 0,5 px** (Chrome, devicePixelRatio 1). DPR 2 chưa chạy được trong môi trường kiểm tra; zoom 125/150 % mô phỏng bằng CSS `zoom`.
