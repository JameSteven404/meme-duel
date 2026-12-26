# Meme Duel · Gặp trường hợp nào thì làm gì

Lộ trình chơi mạng, viết theo tình huống. Cách làm kỹ thuật nằm ở [LAN](LAN.md), [Internet Beta](INTERNET-BETA.md), [so các cách nối và chi phí](CHOI-VOI-BAN.md). Tệp này chỉ trả lời: **khi nào chuyển bước, và ai làm gì**.

Các ngưỡng số người bên dưới là đề xuất, chủ dự án chỉnh được.

## Đang ở đâu

- LAN chạy được, người tạo phòng giữ ván. Mới thử trên cùng một máy, **chưa thử trên hai máy Windows thật**.
- "Đường truyền riêng trong game, không cần máy chủ" đã có bản thử: Internet Beta mở một đường hầm riêng giữa hai người qua một lời mời. Khi không nối thẳng được thì đi nhờ trạm công cộng của n0. Chưa thử từ hai nhà mạng khác nhau.
- Chưa có tài khoản, máy chủ, ghép trận hay xếp hạng.

## Ba điều giữ từ đầu tới cuối

1. **Một lõi luật.** LAN, Internet, máy chủ, bot đều gọi cùng lõi Rust. Không viết luật lần thứ hai ở máy chủ hay điện thoại.
2. **Máy khách chỉ gửi lựa chọn, không gửi kết quả.** Nhờ vậy khi chuyển ván từ máy người chơi lên máy chủ thì màn đấu không phải làm lại.
3. **Không có tiền thật ở bất kỳ bước nào.** Khi tốn tiền thuê máy chủ mà không kham nổi thì thu nhỏ dịch vụ, không bán đồ.

## Các bước, theo thứ tự

| Bước | Chuyển sang khi | Claude làm | Codex làm | Xong khi |
| --- | --- | --- | --- | --- |
| **1 · LAN** (bây giờ) | – | Màn mời, chờ, mất kết nối, tái đấu | Giao thức, nối lại, đo trễ | Hai máy thật đổi vai được, đánh hết ván, rút mạng rồi nối lại, tái đấu |
| **2 · Hai nhà khác nhau** | Bước 1 xong và có hai người ở hai nơi chịu thử | Lời báo dễ hiểu khi nối chậm hoặc phải đi nhờ trạm | Đo tỷ lệ nối thẳng, độ trễ, rớt mạng | 20 ván thật từ hai nhà mạng, không ván nào hai bên thấy bàn khác nhau |
| **3 · Điện thoại làm khách** | Bản Windows ổn, chủ dự án muốn chơi trên điện thoại | Bố cục màn nhỏ, chạm thay chuột | Dựng lõi cho kiến trúc máy đó | Điện thoại đấu trọn ván với máy tính trong cùng nhà |
| **4 · Phòng do máy chủ giữ** | Có người lạ muốn đấu nhau, hoặc có người gian lận | Danh sách phòng, trạng thái máy chủ | Đưa lõi lên máy chủ, giấu bài kín, chịu tải | Không người chơi nào giữ dữ liệu bài của đối thủ |
| **5 · Tự ghép trận** | Giờ cao điểm thường có trên 30 người cùng tìm trận | Màn tìm trận, huỷ, hết giờ | Hàng chờ, tài khoản tối thiểu | Tìm được trận trong 60 giây ở giờ cao điểm |
| **6 · Xếp hạng, bảng xếp hạng** | Bước 5 chạy ổn một tháng và lõi luật đã khoá phiên bản | Hạng, mùa, màn kết quả | Điểm số, chống gian lận, lưu ván để xét lại | Tính lại từ ván đã lưu ra đúng số điểm đã ghi |

**Không nhảy bước 4.** Khi một trong hai người chơi giữ ván, máy đó có đủ bài của cả hai bên. Chơi với bạn thì chấp nhận được, còn xếp hạng thì không.

## Khi có chuyện

| Tình huống | Làm ngay | Không làm |
| --- | --- | --- |
| Hai máy cùng nhà không thấy nhau | Ghi vai trò, câu báo, phiên bản. Kiểm mạng có phải mạng riêng không | Bảo người chơi tắt tường lửa |
| Hai bên thấy bàn khác nhau | Dừng ván, lưu mã bàn, lượt, pha của cả hai. Codex dựng lại ván từ nước đi, thêm phép thử rồi mới sửa | Cho một bên chép đè bàn của bên kia rồi chơi tiếp |
| Hai người khác phiên bản | Từ chối vào phòng và nói rõ ai cần cập nhật | Cho chơi thử xem sao |
| Trạm công cộng chậm hoặc ngừng | Báo rõ và gợi ý LAN. Nếu xảy ra thường xuyên thì dựng trạm riêng | Âm thầm thử lại mãi |
| Có bộ bài thắng quá dễ | Giữ nguyên luật, giới hạn số bản của lá gây ra, ghi lý do | Sửa luật để cứu một bộ bài |
| Có tình huống luật chưa ghi | Tìm luật Konami, rồi ocgcore. Ghi ca đó vào phép thử trước khi sửa | Đoán, hoặc để máy tự xử mỗi lúc một kiểu |
| Người chơi thoát giữa ván | LAN: chờ 45 giây rồi đóng phòng, không tính thắng thua. Xếp hạng: hết giờ chờ mới tính thua | Phạt người bị rớt mạng nhiều hơn người thua thường |
| Người chơi tăng đột ngột | Đóng cửa tạo phòng mới trước, giữ ván đang chơi | Tự nâng gói trả tiền khi chủ dự án chưa duyệt |
| Có người đòi gỡ ảnh meme | Gỡ ảnh khỏi bản phát hành trước, tìm hiểu sau. Lá giữ nguyên mã, dùng ảnh thay | Tranh luận trong lúc ảnh vẫn đang phát hành |
| Mất dữ liệu người chơi | Khôi phục bản sao gần nhất, nói rõ mất từ lúc nào | Im lặng |

## Cần chủ dự án quyết, chưa cần bây giờ

- Bước 2: ai là người chơi thử ở nhà khác.
- Bước 4: mỗi tháng chịu được bao nhiêu tiền máy chủ. Bảng tính nằm ở [CHOI-VOI-BAN](CHOI-VOI-BAN.md#tính-tiền-cho-20-ván-mỗi-ngày).
- Bước 5: đăng nhập bằng gì, và lưu tối thiểu những gì về người chơi.
