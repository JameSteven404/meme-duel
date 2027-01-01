# Điện thoại đấu với máy tính qua LAN

**Nên thử máy tính làm chủ phòng, điện thoại làm khách trên cùng Wi-Fi có IPv4 riêng.** Với hai máy dùng cùng bộ luật, cùng danh mục bài và cùng phiên bản thư viện, thử nghiệm đầu tiên có thể giữ nguyên [giao thức 8](../../arena/lan/README.md). Đây là đánh giá thiết kế, chưa có bản điện thoại.

## Giữ lại

- Máy chủ chạy lõi Rust, xử lý tung xu, kiểm tra nước đi và giữ đồng hồ. Khách nhận góc nhìn riêng của ghế 1. Mỗi máy tự dựng sân, bệ, mộ và linh thú theo bốn mã của từng ghế. Người đi trước có thể đổi sau khi tung xu, ghế của hai người vẫn giữ nguyên.
- Dùng lại kết nối TCP qua Noise, lời mời dùng một lần và vé nối lại trong RAM. Chỉ gửi lựa chọn khi máy chủ hỏi đúng ghế, kể cả lúc đáp trả trong lượt đối thủ. Máy chậm có thể rút ngắn hiệu ứng rồi báo `seen` đúng gói. Hai máy đối chiếu mã bàn theo thứ tự ghế gốc trước khi xoay góc nhìn.
- Trong 21 ván C# làm chủ và Rust làm khách trên một máy, tổng dữ liệu JSON trạng thái ở khách có trung vị 2,80 MiB mỗi ván, thấp nhất 0,60 và cao nhất 6,68 MiB. Mỗi ván nối lại hai lần. Số này chưa tính phần đóng gói và truyền lại của mạng. Nên đo chi phí đọc gói trên điện thoại trước khi cân nhắc nén hay chỉ gửi phần thay đổi.

## Việc cần làm trước khi thử trên máy thật

| Vấn đề | Hướng xử lý |
| --- | --- |
| Chạy lõi và mạng | Dựng cả hai thư viện Rust cho kiến trúc đích. Kiểm tra liên kết với Unity, chuỗi UTF-8, vòng đời con trỏ và việc đóng luồng khi rời phòng. So `lan_protocol()`, phiên bản gói, bộ luật và danh mục trước khi vào trận. |
| Mời bạn | Cho dán lời mời hiện tại. Có thể thêm quét QR chứa đúng dòng mời để đỡ gõ 52 ký tự. Che mã trên màn hình, tránh lưu vào nhật ký. Thử cả khi người dùng từ chối quyền mạng cục bộ nếu máy có hỏi. |
| Khóa màn hình, chuyển ứng dụng | Khi quay lại, khóa thao tác đến lúc nhận trạng thái mới nhất. Tôn trọng hạn nối lại 45 giây, đối chiếu `round`, `serial` và `rev` theo ghế. Không tự gửi lại nước cũ. Nếu tiến trình mất vé trong RAM hoặc chủ phòng đã thoát, cần tạo phòng mới. |

**Chỉ đổi giao thức khi cần mở rộng phạm vi.** Nếu hai nền tảng phát hành lệch lịch, cần thống nhất mã tương thích chung cho hai gói đã kiểm chứng trước khi thay cách so phiên bản. Vẫn từ chối khác luật hoặc khác danh mục. Hỗ trợ mạng chỉ có IPv6 cần mở rộng định dạng địa chỉ, bộ đọc lời mời và phần chọn địa chỉ của chủ. Chuyển chủ giữa ván cũng cần thiết kế riêng vì chủ đang giữ cả dữ liệu kín của hai ghế.

**Mốc kiểm chứng** là hai thiết bị thật chơi trọn ván, đổi bộ tái đấu và mở phòng mới với vai đảo ngược. Thử thiếu mã, khác phiên bản, gián đoạn lúc tung xu, gửi nước và nhận kết quả. So mã bàn khi cả hai đã kết thúc lựa chọn, kiểm mặt lá úp, thời gian còn lại và xác nhận kết quả. [Các ca đã chạy trên một máy](LAN.md#kết-quả-đã-đối-chiếu) chỉ là mốc so sánh.
