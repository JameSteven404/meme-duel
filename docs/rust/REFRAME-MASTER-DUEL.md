# Từ chuyên môn để học giao diện từ Master Duel

Viết ngày 25/12/2026, sau một ván Solo thật và [bảng đối chiếu](DOI-CHIEU-MASTER-DUEL.md). Mọi đường dẫn đã mở và kiểm tra trong ngày.

## "Làm cho giống giao diện game này" có thể là ba việc

| Việc | Dấu hiệu |
| --- | --- |
| **Interaction parity**: thao tác khớp nhau | Người chơi Master Duel bấm theo thói quen mà game làm khác |
| **Visual language**: màu, khung, chữ khớp nhau | Che chữ đi vẫn thấy hai màn hình khác không khí |
| **Cosmetic loadout**: mỗi người một bộ đồ | Hai người vào trận mà hai nửa sân trông y như nhau |

Việc đầu quan trọng nhất lúc này. Bạn hỏi nhiều nhất về "tương tác", và bốn dòng còn lệch trong bảng đối chiếu đều là thao tác. Việc thứ ba đã có khung, đang chờ bộ mặc định xong.

## Mười từ, xếp theo mức làm đổi bản chơi

| Từ | Nghĩa | Phần bạn nói | Nơi dùng thật | Ra lệnh cho agent |
| --- | --- | --- | --- | --- |
| 1 · **Slip** | Định bấm A mà tay bấm B. | "tương tác nó sẽ như thế nào" | [Nielsen Norman Group](https://www.nngroup.com/articles/slips/) | "Tìm mọi chỗ một cú bấm nhầm làm mất lá." |
| 2 · **Two-step confirmation** | Lần một chọn, lần hai mới chốt. | nút mọc trên lá mục tiêu | [Hướng dẫn trợ năng của Xbox, mục 115](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/115) | "Chỉ xác nhận hai bước khi không rút lại được." |
| 3 · **Competitive evaluation** | So sản phẩm của mình với đối thủ theo cùng một danh sách việc. | "nhìn nhận lại cái ngôn ngữ thiết kế" | [Nielsen Norman Group](https://www.nngroup.com/articles/competitive-usability-evaluations/) | "So từng thao tác, ghi hơn, bằng hay kém." |
| 4 · **Heuristic evaluation** | Soi giao diện theo bộ nguyên tắc có sẵn. | "những điểm mà game gốc làm chưa tốt" | [Interaction Design Foundation](https://www.interaction-design.org/literature/topics/heuristic-evaluation) | "Soi màn đấu theo 10 nguyên tắc của Nielsen." |
| 5 · **Visibility of system status** | Luôn cho biết chuyện gì đang xảy ra và đang chờ ai. | "cách thức của đối thủ" | [Nielsen Norman Group](https://www.nngroup.com/articles/visibility-system-status/) | "Mỗi lúc phải chờ, ghi rõ đang chờ ai làm gì." |
| 6 · **User control and freedom** | Luôn có đường lùi rõ ràng. | chọn nhầm rồi đổi ý | [Nielsen Norman Group](https://www.nngroup.com/articles/user-control-and-freedom/) | "`Esc` luôn lùi đúng một bước." |
| 7 · **Field Parts** | Tên Master Duel gọi mộ và khu loại khi bán làm đồ trang trí. | "bộ và banish người ta cũng có thể custom" | [Out of Games](https://outof.games/news/5859-yu-gi-oh-master-duel-adds-new-accessories-to-the-shop-including-the-introduction-of-purchasable-field-cosmetics/) | "Mộ và khu loại đổi cùng nhau, bằng một món." |
| 8 · **Design token** | Màu, cỡ chữ, khoảng cách có tên, khai ở một chỗ. | "ngôn ngữ thiết kế" | [Design Tokens Community Group](https://www.designtokens.org/tr/drafts/format/) | "Thêm token cho màu 'đã dùng', đừng ghi mã màu rải rác." |
| 9 · **Response time limits** | Dưới 0,1 giây thấy tức thì, quá 1 giây đứt mạch nghĩ. | "mặt sân tương tác" | [Nielsen Norman Group](https://www.nngroup.com/articles/response-times-3-important-limits/) | "Đo từ lúc bấm tới lúc lá sáng, giữ dưới 0,1 giây." |
| 10 · **Spectating** | Xem trận của người khác mà không tham gia. | "đánh với người thật để tham khảo" | [Duel Live, Game8](https://game8.co/games/Yu-Gi-Oh-Master-Duel/archives/354453) | "Ghi bộ đồ và nhịp đáp trả từ một trận đang xem." |

## Hai ngành đã giải bài toán này

- **Cờ vua qua mạng.** Luật [chạm quân phải đi](https://en.wikipedia.org/wiki/Touch-move_rule) giống bấm một lần là chốt. Lichess có mục [Move confirmation](https://github.com/lichess-org/lila/blob/master/translation/source/preferences.xml) để hỏi lại trước khi đi. Khác ở chỗ một nước cờ chỉ có một quyết định, còn một hiệu ứng của mình có thể hỏi nhiều câu liền. Từ dùng lại: *move confirmation*.
- **Dây chuyền sản xuất.** [Poka-yoke](https://en.wikipedia.org/wiki/Poka-yoke) là làm cho không lắp sai được. Mang sang: lá không hợp lệ thì không sáng, không bấm được. Khác ở chỗ trong game, chọn dở vẫn là quyền của người chơi. Từ dùng lại: *forcing function*.

## Điều bạn chưa nhắc tới

- **Điều khoản của Konami.** Cấm phần mềm tự động và bot. Xem [mục riêng](DOI-CHIEU-MASTER-DUEL.md#không-để-phần-mềm-chơi-thay).
- **Hỏi lại quá nhiều cũng hại.** Người chơi sẽ [bấm theo quán tính](https://www.nngroup.com/articles/confirmation-dialog/).
- **Đồ của đối thủ có thể làm mình khó đọc sân.** Khi mở nhiều sân, cần mục "hiện sân đối thủ ở dạng mặc định".
- **Nhấp nháy mạnh.** Có người chơi [nhạy với ánh sáng chớp](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118). Mỗi hiệu ứng mới phải qua cả chế độ giảm chuyển động.

## Yêu cầu viết lại

> Làm **competitive evaluation** giữa màn đấu của Meme Duel và Master Duel, theo từng thao tác. Ưu tiên **interaction parity**: chặn **slip** bằng **two-step confirmation** ở chỗ không rút lại được, giữ **user control**, và cho thấy **system status** kể cả khi chờ đối thủ. Chỗ nào **heuristic evaluation** cho thấy game gốc còn yếu thì làm khác và ghi lý do. Về **cosmetic loadout**, giữ đủ ô: sân, linh thú, bệ, Field Parts, bọc bài. Không để phần mềm chơi thay trong Master Duel.
