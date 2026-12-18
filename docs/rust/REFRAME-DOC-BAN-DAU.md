# Meme Duel · Bấm lần này sẽ làm gì?

## Ba vấn đề có thể cùng khiến bàn đấu “khó nhìn”

| Giả thuyết | Dấu hiệu để phân biệt khi chơi thử |
| --- | --- |
| **Visibility of system status** | Đọc được mọi chữ nhưng vẫn hỏi “Mình đã hiến tế chưa?” hoặc “Sao lượt đối thủ mà máy đang chờ mình?” |
| **Visual hierarchy** | Hiểu luật và biết muốn làm gì, nhưng phải đảo mắt giữa các góc để tìm lệnh kích hoạt hoặc bỏ qua. |
| **Text size** | Chỉ đúng vị trí lệnh, nhưng phải ghé sát màn hình để phân biệt tên lá, chi phí hoặc mục tiêu. |

**Ưu tiên làm rõ trạng thái quyết định.** Trong mã Windows trước đợt sửa này (`983e18999429`), `Payments()` trong `ResponseRoom.cs` mở sẵn một nhóm có thể xác nhận. Bấm ảnh là đọc lá. Bấm vị trí là lọc nhóm. Nút “Dùng nhóm này” có thể dẫn sang chọn ô hoặc ra bài ngay. Phóng to chữ vẫn để người chơi phải đoán tác dụng của lần bấm tiếp theo.

Ảnh kiểm thử cũ `cost120.png` của tình huống `payments` trong `TacticsAudit.cs` có **120 nhóm trên 20 trang** để gọi **Bộ Ba Ngốc Nghếch**. Khi dùng phép Dung hợp **Bảy Câu Prompt**, điều cần hỏi là *“Mình chọn ba quái nào?”* Khi gọi thường quái cấp 7, câu hỏi lại là *“Mình hiến tế hai quái nào trên sân?”*

Với **kích hoạt**, `ActivationList()` trong `ActionRail.cs` mở lệnh khi bấm tên lá. `ActionMenu()` trong `PlayCommands.cs` có thể đặt lệnh sát lá hoặc chuyển sang cột phải nếu bị che. Ở tình huống Toang gặp CS, người chơi cần biết bấm **Nghỉ việc** vẫn cho đổi ý, còn **Không đáp trả** sẽ giải chuỗi ngay. Nên giữ tên lá, lệnh dùng và hệ quả bỏ qua trong cùng vùng nhìn.

## Mười thuật ngữ theo mức ảnh hưởng đến thiết kế

| Ưu tiên và thuật ngữ | Nghĩa và ví dụ thật | Yêu cầu có thể giao cho người sửa game |
| --- | --- | --- |
| 1 · **Visibility of system status** | Mỗi thao tác cho người dùng biết ngay hệ thống đã ghi nhận gì và đang chờ gì, như khi [Amazon Music đổi thứ tự bài](https://www.nngroup.com/articles/visibility-system-status/). | Khi hiến tế, hiện “Đã chọn 1/2 quái”. Khi nối chuỗi, tách “Lượt đối thủ” khỏi “Bạn có thể đáp trả”. |
| 2 · **Direct manipulation** | Người dùng tác động lên chính vật đang thấy, thấy kết quả tức thì và có thể đảo ngược từng bước, như trong [nghiên cứu của Ben Shneiderman](https://www.cs.umd.edu/users/ben/papers/Shneiderman1997Direct.pdf). | Bấm quái để chọn, bấm lại để bỏ, có cách riêng để đọc lá. |
| 3 · **Error prevention** | Giao diện chặn nhầm lẫn trước bước có hậu quả, như [lịch đặt vé của Southwest](https://www.nngroup.com/articles/slips/) minh họa cho [nguyên tắc số 5 của Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/). | Chỉ cho chốt khi bộ lá đã chọn khớp một nước hợp lệ. Phân biệt “Chọn ô” với lệnh dùng lá ngay. |
| 4 · **Visual hierarchy** | Vị trí, khoảng trống và độ nổi hướng mắt đến nội dung quan trọng trước, như [màn hình đặt xe của Uber](https://www.nngroup.com/articles/principles-visual-design/). | Đặt mối đe dọa, các lá đáp trả và lựa chọn bỏ qua gần nhau. Giữ nhật ký và gợi ý ở mức phụ. |
| 5 · **Last in, first out (LIFO)** | Phần tử thêm sau cùng được lấy ra trước, như [ngăn xếp của .NET](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.stack-1). | Giữ số theo lúc kích hoạt. Dưới “Không đáp trả”, ghi “Giải chuỗi ngay · #3 → #2 → #1” nếu có ba mắt xích. |
| 6 · **Recognition rather than recall** | Cho người dùng nhận ra thứ đã thấy qua dấu hiệu có sẵn, như [danh sách hàng vừa xem của Amazon](https://www.nngroup.com/articles/recognition-and-recall/). | Hiện ảnh, tên và vị trí cạnh nhau để phân biệt hai bản cùng tên. Giữ lựa chọn khi trở về từ màn đọc lá. |
| 7 · **Text size** | Cỡ chữ cần kiểm bằng chiều cao chữ trên hình đã hiển thị, như [hướng dẫn Xbox 101 với Grounded](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/101). | Lấy 18 px ở 1080p trên PC làm mốc tham khảo. Đo cả tên dài và dòng phí sau khi Unity co chữ. |
| 8 · **Contrast ratio** | Tỉ lệ độ chói giữa chữ và nền cho biết chúng tách nhau rõ đến đâu, như [chữ trên nền bản đồ Forza Horizon 4](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/102). | Kiểm mốc 4,5∶1 cho chữ quan trọng cỡ thường trên từng nền sân, kể cả khi trỏ chuột. |
| 9 · **Additional channels for visual and audio cues** | Cùng một trạng thái có thể được báo bằng nhiều dấu hiệu, như [biểu tượng và chữ báo thiếu vật liệu của Grounded](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103). | Ghép màu với dấu chọn, số hoặc chữ. Thử phân biệt lá đã chọn và lá còn chọn được khi xem ảnh xám. |
| 10 · **Visual distractions and motion settings** | Người chơi có thể giảm các chuyển động gây phân tâm, như [thanh chỉnh rung màn hình của Halo Infinite](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/117). | Khi bật “Giảm chuyển động”, giữ lệnh đứng yên và bảo toàn thông tin về nguồn, đích, kết quả dù bỏ hiệu ứng. |

## Ba lĩnh vực có thể học theo

| Lĩnh vực | Cách áp dụng | Giới hạn |
| --- | --- | --- |
| Biên tập danh sách nhạc | Dùng **Direct manipulation** và **Visibility of system status** để cho thấy ngay lá vừa thêm hoặc bỏ. | Chỉ sửa tự do trước khi gửi nước. Ván đấu có thể đã lộ thông tin sau khi chốt. |
| Đặt vé máy bay | Dùng **Error prevention** để giới hạn lựa chọn tiếp theo theo những gì đã chọn. | Một lá có thể hợp lệ với nhiều tổ hợp. Đổi một lá cần xét lại các tổ hợp còn khả thi, giữ được các lá khác nếu hợp lệ. |
| Cấu trúc dữ liệu | Dùng **LIFO** để chỉ mắt xích được xét trước. | Thứ tự xét chưa cho biết lá nào có hiệu lực. Có lá bị chặn, mất mục tiêu hoặc chưa kịp xử lý khi ván kết thúc. |

## Những điều dễ bỏ sót

- **Thời điểm trả phí.** Trong `arena/core/src/resolve.rs`, gọi thường có hiến tế dùng quái ngay khi gửi nước. Phép Nghi lễ và phép Dung hợp chỉ dùng đến nguyên liệu khi giải thành công. Tránh ghi mọi lá đều xuống mộ. Xyz còn có thể giữ nguyên liệu bên dưới.
- **Quyền riêng tư của đối thủ.** Dùng đúng thông tin công khai trong `arena/core/src/view.rs`. Khi đối thủ vừa bật phép Dung hợp, chỉ nêu phép đã lộ. Không suy đoán quái đích hay vị trí lá trên tay.
- **Thử cả hai lựa chọn.** Trong bài 12, chọn “Thử đáp trả”. Theo `ChainAudit.cs`, dừng ở #3 thì Swole Doge vào sân, nối #4 thì nó xuống mộ. Hai bản Phản Đối! thuộc hai bên khác nhau. Cả hai nhánh đều giữ mức 7.400 LP của bạn vì #2 đã trả phí.
- **Đo trải nghiệm riêng.** Nhờ người chơi thử ở 1280 × 720 và 1920 × 1080, tự nói lá nào sẽ mất, ai đang được quyết định và mắt xích nào được xét trước. Ghi lại chỗ cần nhắc, lần bấm nhầm và phản hồi về khó chịu. Dừng thử nếu thấy khó chịu. Mã nguồn và ảnh cũ chưa đủ để kết luận nguyên nhân đau đầu.

## Viết lại yêu cầu sau buổi demo

> Mỗi khi game chờ tôi, hãy ưu tiên việc cần làm và cho thấy lần bấm tới có trả phí hay chưa (*Visual hierarchy*, *Visibility of system status*). Cho tôi chọn trực tiếp từng quái, kiểm lại đúng bản mình muốn dùng và đổi ý trước khi chốt (*Direct manipulation*). Trong lượt đối thủ, cho tôi thấy ai đang làm gì, tôi có thể dùng lá nào, tốn bao nhiêu và chuỗi sẽ xét từ đâu nếu tôi bỏ qua (*LIFO*). Tôi muốn đọc được những điều đó trên màn hình nhỏ, ngay cả khi tắt chuyển động và không phân biệt màu.
