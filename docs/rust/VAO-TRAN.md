# Cảnh chuyển vào trận

Chủ dự án yêu cầu ngày 27/12/2026: đi từ giao diện ngoài vào bàn phải liền mạch, máy nhanh hay chậm đều có cảnh này. Mã ở [Passage.cs](../../unity/MemeDuel/Assets/Scripts/Client/Passage.cs).

| Đoạn | Dài | Thấy gì |
| --- | --- | --- |
| Che | 0,5 giây | Lá bài và vệt sáng lao từ giữa ra, trang cũ tối dần. Sau tung xu, đoạn này nằm trong 1,3 giây hiện thứ tự đi |
| Giữ | ít nhất 0,75 giây, nhiều nhất 2,6 giây | Đường hầm. Bàn được dựng phía sau, chờ tới khi đọc xong mặt các lá trên tay |
| Mở | 1 giây | Một điểm sáng nở thành lỗ tròn, camera từ sát mặt bàn lùi về chỗ ngồi, rồi mới chia bài |

- Lá bay qua lấy từ bộ của chính người chơi, trừ các lá sắp nằm trên tay. Không lấy bộ của đối thủ.
- Mặt bài được đọc sẵn từ lúc tung xu.
- Space, Esc hoặc nút Bỏ qua mở bàn ngay và bỏ luôn phần chia bài. Esc khi trang chưa che kín thì quay lại, chưa mở trận.
- Giảm chuyển động: chỉ mờ đi rồi hiện ra, không có gì bay. Hiệu ứng ngắn: giữ 0,25 giây.
- Mọi đường vào đều dùng: đấu tự do, truyện, luyện bộ, bài học, đấu lại, chơi tiếp ván lưu, LAN. Xem lại ván thì không.
- Đồng hồ và mọi thao tác đợi tới khi bàn hiện.

Kiểm: `check-player.ps1 -Scenario entry`. Quay phim: `-Scenario movie -Take entry`.
