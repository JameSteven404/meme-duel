# Số đo màn Trận đấu (DUEL-SPEC)

Bố cục quen thuộc của thể loại (kiểu Master Duel), đồ hoạ tự vẽ bằng CSS theo bảng màu dự án. Áp dụng cho `design/duel.html` (mockup) và `design/play.html` (chơi với bot), cả hai cùng dùng `design/duel.css`.

## Đơn vị

- `--du` = min(bề ngang màn / 192, chiều cao màn / 104), tức khoảng 10 px ở 1920 × 1080.
- `.stage` là container (`container-type: size`); `--du` tính bằng `cqw`/`cqh` ở các con trực tiếp của `.stage`, đăng ký bằng `@property`, nên các phần tử bên dưới nhận giá trị px.
- Mọi kích thước viết `calc(N * var(--du))`, nên màn 1920 / 1440 / 1280 giống hệt nhau, chỉ khác tỉ lệ.
- Chữ có mức tối thiểu 10 px (`max(10px, …)`).

## Máy tính (ngang), đơn vị du

| Khối | Vị trí, kích thước |
|---|---|
| Ô sân | vuông 11,6, khe 0,8, 9 cột × 5 hàng, viền sân 1,6 |
| Sân | giữa ngang, tâm y 43, nghiêng `rotateX(24deg)`, phối cảnh 150 |
| Lá trên sân (field) | rộng 7,1 |
| Tay mình | lá hand rộng 14,5, lộ 70 %; rê chuột / chọn thì nhô lên 34 % chiều cao lá và phóng 1,06 |
| Tay đối thủ | mép trên, lá úp rộng 4,4, ló nửa lá |
| LP mình | góc dưới trái, cách mép 1,2, rộng 27; avatar 5,6; số LP 3,6 |
| LP đối thủ | góc trên phải, cách mép 1,2, rộng 27 (đảo chiều) |
| Chi tiết lá | cố định bên trái, x 1,2, y 8,5, lá detail rộng 25; khối chữ bên dưới, chữ ≥ 12 px, cuộn được |
| Nút Pha | bên phải, cách mép 2,4, tâm y 43, ⌀ 11,5; menu pha bật sang trái |
| Chain | giữa trên, y 5,6, lá rộng 5, số thứ tự ⌀ 2,8 ở góc từng lá |
| Thanh trên | góc trên trái: nhật ký, bỏ trận |
| Thông báo (toast) | giữa, ngay trên tay bài |

Cách xếp ô theo góc quen thuộc: hàng quái có ô Sân bên trái, Mộ + Loại bỏ bên phải; hàng Phép/Bẫy có Extra bên trái, Bộ bài bên phải; sân đối thủ đối xứng qua tâm. Hai ô Extra Monster nằm ở hàng giữa.

## Điện thoại dọc (≤ 760 px)

- `--du` = min(bề ngang / 44, chiều cao / 96).
- Ô sân 4,55 × 5,9 (cao hơn rộng), sân gần như phẳng (`rotateX(12deg)`), tâm y 41,5.
- LP mình và nút Pha nằm ngay trên tay bài.
- Chi tiết lá thành tấm phủ dưới thanh trên (lá 12,5 + chữ cạnh bên), cao tối đa 34 % màn.
- Bỏ bong bóng trang trí và nhãn ô.

## Trạng thái

| Trạng thái | Cách hiện |
|---|---|
| Dùng được | viền xanh ngọc |
| Đang chọn | viền trắng + vàng |
| Rê chuột vào ô có lá | viền trắng + quầng màu bên |
| Tiêu điểm bàn phím | viền vàng 0,3 |
| Nút | hover nền vàng; active nhấn xuống 1 px; disabled mờ 35 % |
| Chọn mục tiêu | một hàng lá cuộn ngang (`.pt-picks`), có snap |

## Kiểm tra

Chạy trong trang `play.html` (sau khi vào trận), lần lượt ở 1920 × 1080, 1440 × 900, 1280 × 720 và 390 × 844. Mỗi lần đo bằng `getBoundingClientRect`:
- sân, LP hai bên, nút Pha, thanh trên và chi tiết lá không được chồng nhau (trên điện thoại chi tiết lá là tấm phủ nên được phép đè);
- không khối nào ra ngoài màn;
- không chữ nào nhỏ hơn 10 px (trừ chữ trên lá).

Lần chạy 2026-12-01: cả 4 cỡ đạt, không chồng lấn, không chữ < 10 px.
