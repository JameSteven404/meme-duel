# Bộ chủ đề theo bộ bài

Tại sảnh, mở **Bộ chủ đề**. Tên ở góc phải là bộ bài nhận cách phối. Tên trong tranh bên trái là bộ được gợi ý đi cùng chủ đề. Chọn chủ đề không thay bộ bài hoặc sửa danh sách lá.

- Chọn thẻ tên để xem trọn bộ. Bấm **Dùng trọn bộ** để đổi cả sân, bọc bài, linh thú, bệ, mộ, khu loại và ảnh sảnh.
- Muốn phối riêng, chọn một hàng ở bên phải rồi bấm **Dùng riêng món**. Có thể giữ nguyên mộ và thay khu loại.
- Mốc chương hiện ngay trên món chưa đủ điều kiện. Không thể dùng Cá khô thay cho mốc. Các món khác trong cùng bộ vẫn có thể mở riêng.
- Chỉ trả một lần cho mỗi món. Trước lúc trừ Cá khô có bảng kê số món còn thiếu, tổng giá và số dư sau khi mở. Hủy hoặc nhấn Esc để thoát bảng kê. Món đã sở hữu dùng được với bộ khác.
- Mũi tên trái và phải đổi chủ đề. Lên và xuống chọn từng món. Tab chuyển giữa trọn bộ và một món. Enter chọn và xác nhận ở hai bước riêng.
- Sau khi dùng, cách phối gắn với mã bộ đang chọn. Bộ tự chọn sử dụng ô riêng của người chơi. Bộ chưa lưu cách phối tiếp tục dùng trang trí hiện tại. Các bản đã lưu từ trước khi tách khu loại giữ nguyên cặp viền cũ.

[Hẻm mèo](LINH-THU.md) cho chọn ba mặt sân trầm và ba dáng mèo trong phòng Linh thú. **Phím kẹo** giữ sân nhiều màu cũ như một món mở riêng. Năm bộ cùng dùng một hệ thống tính giá.

## Dữ liệu và tương thích

[ThemeSets.json](../../unity/MemeDuel/Assets/Resources/ThemeSets.json) chứa mã bền, tên hiển thị, bộ đủ ảnh gợi ý và mã kiểu. Hai dãy giá và chương phải có đúng bảy số theo thứ tự trên. Bộ đầu miễn phí. Mỗi món ở bộ khác có đúng một cách mở. Số chương tính từ 1. Giá và mốc hiện tại để duyệt. Mọi thu nhập từ chơi.

[ThemeSets.cs](../../unity/MemeDuel/Assets/Scripts/Client/ThemeSets.cs) kiểm dữ liệu khi nạp và lập báo giá. Phiên bản của [sổ sưu tầm](SO-SUU-TAM.md) phải khớp khi xác nhận. Một cửa sổ khác đã thay đổi sổ thì giao dịch cũ bị từ chối và giá được tính lại. Quyền sở hữu lưu trước cách phối. Nếu ghi hồ sơ thất bại sau khi đã mở, người chơi có thể dùng lại mà không trả thêm.

Bọc bài giống nhau trên mọi lá úp ở cửa sổ hiện tại để tránh lộ mã, loại lá hoặc lớp in. Ảnh sảnh dùng tranh đóng gói tĩnh. Giao diện chỉ hiện những kiểu đã cho phép. Chế độ kiểm nội bộ `-allDecor` vẫn đi qua phòng thử cũ. Giao thức LAN truyền sân, linh thú, bệ và mã viền mộ, người xem phía đối diện dùng mã viền đó cho cả hai ô. Viền khu loại riêng, bọc và ảnh sảnh là lựa chọn cục bộ.

## Kiểm tra

- `./scripts/arena/check-collection.ps1` kiểm bảng mở khóa, giới hạn giá, hai giao dịch đồng thời, hủy qua xác nhận cũ, số dư, đổi từng món và tách hồ sơ hai bộ bài.
- `./scripts/arena/check-player.ps1 -Scenario themes -Label themes-test` kiểm qua nút thật trong hồ sơ QA mới. Đổi nhãn mỗi lượt chạy. Không thêm cờ sân thử.
- Để quay cùng quy trình, dùng `-Scenario movie -Take themes` với nhãn mới. Kịch bản tạo hai biên nhận mẫu trước khi quay để có số dư. Đây là dữ liệu thử riêng. Kịch bản `-Scenario ledger` kiểm đường nhận quà từ kết quả ván chơi.
