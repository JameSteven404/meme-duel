# Meme Duel · Đọc một nước đi trên bàn đá

## “Trực quan hơn” có thể chỉ ba vấn đề

| Vấn đề | Dấu hiệu để phân biệt khi chơi |
| --- | --- |
| **Signifier** | Người chơi biết muốn chuyển pha nhưng không nhận ra vòng tròn ghi “Khởi động” bấm được. |
| **Visual hierarchy** | Đã thấy lệnh và đọc được từng chữ, song phải nhìn qua nhiều góc để biết ai được làm gì. |
| **Easing** | Hiểu được ảnh đứng, nhưng khi chơi lại mất dấu lá hoặc cảm giác nút bật lên đột ngột. |

**Ưu tiên đầu tiên là Signifier.** Trong bản `md19u3` của Claude, nút tròn đã mở được danh sách pha, nhưng ngoài tên pha và số lượt chỉ có một mũi tên nhỏ gợi ý việc đó. Với lệnh của lá bài, `StoneTable.Command()` cho phép phần chữ rộng 176 đơn vị, trong khi `PlayCommands.ActionMenu()` chỉ nhận bấm trong dải 80 đơn vị giữa nút trên khung 1600 × 900. Người chơi có thể hiểu luật và bấm đúng vào chữ mà lệnh vẫn không chạy.

Một phép thử dễ thấy nằm trong trận **Toang gặp CS**, lượt 2. Đối thủ đang đánh, còn bạn được quyền đáp trả bằng **Nghỉ việc**. Màn hình cần cho thấy cả hai thông tin ấy, lá nào bị đánh và cái giá của việc bỏ qua. Trong đúng tình huống này, bỏ qua làm mất **Cứu** và **1.900 Fan**. Với kết quả còn phụ thuộc lá úp hoặc ngẫu nhiên, chỉ hiện hệ quả chắc chắn.

## Đối chiếu với bản Claude vừa làm

| Tình huống | Phần có sẵn trong md19u3 | Phần chỉnh tiếp |
| --- | --- | --- |
| Nhìn vào bàn | Bàn đá liền khối, linh thú hai góc, vòng lượt và ô bài có ánh sáng | Khắc biểu tượng riêng cho từng hàng, thêm viền men xanh đậm và đồng, chia thanh Fan thành tám đoạn. Tên chủ lượt và lời nhắc hành động nằm ở hai dòng riêng. |
| Chọn lá hoặc kéo thả | Bài trên tay nhấc lên, có xem trước và có thể hủy, lệnh nằm cạnh lá | Các lá dùng được có thẻ phím số khi tay bài có tối đa chín lá. Dấu cộng đánh dấu ô trống, khung góc vàng chỉ đích. Có thể bấm cả nhãn lệnh. Nút “Bỏ chọn” hoặc “Hủy” nhắc phím Esc. |
| So hai lá trên sân | Đọc cặp số cạnh nhau trên mỗi lá | Kiếm đứng trước chỉ số Gắt, khiên đứng trước chỉ số Lì, giữ cùng thứ tự trong bảng đọc. In đậm chỉ số của tư thế hiện tại. |
| Phép có nhiều đích và tư thế | Tên, tư thế và phân trang có sẵn trong cùng hàng ngang | Khi cả hàng quá dài, chuyển thành danh sách bên phải, để lộ vị trí nguyên liệu và chỉ số. Phím đổi lựa chọn vẫn hoạt động khi chuột đứng yên. |
| Khi đối thủ đánh | Sẵn có tính hệ quả bỏ qua, cửa sổ đáp trả, bảng hiệu ứng và lịch sử chuỗi | Làm rõ ai đang được đáp trả, nhấn nút hành động, giữ giá của việc bỏ qua ngay trên nút. Thanh Fan phản ánh điểm đã mất. |
| Chuyển động | Có đường bay lá, nhịp nhấc bài, cảnh giao tranh, tùy chọn giảm chuyển động | Thêm phản hồi nút và góc ngắm 120 ms, mở lệnh 180 ms, nhấn vùng đáp trả 200 ms và đổi chủ lượt 240 ms. Vị trí bấm không trôi theo hình. |

Các mốc trên là thời lượng chuyển động trong mã. Tốc độ dựng hình thực tế còn tùy máy. Khi mở bàn, game chuẩn bị chữ của các lá đang thấy trên tay mình và viền của hai lệnh thường gặp. Các hàng điểm ảnh của nút được tính song song trước khi chuyển lên GPU. Luật của game vẫn quyết định khi nào ghi nước đi, tính nguyên liệu và cho phép đáp trả.

Để kiểm tra lại trên Windows, chạy `scripts/arena/check-player.ps1` với `-Player` trỏ tới tệp thực thi đã biên dịch. Chọn `-Scenario preview` để thử vào ván và chơi tiếp, `-Scenario gestures` để đo thời gian từng khung trong sáu lượt thao tác, hoặc `-Scenario movie -Take controls` để ghi phim các thao tác. Đặt `-Label` riêng cho từng lần chạy. Mỗi lần dùng một hồ sơ kiểm thử tách biệt.

## Thử đúng tay bài trong video

Mở **Chơi bàn đá** trong thư mục bản thử. Lần đầu, tùy chọn `-tablePreview` đưa bạn vào đầu ván của đoạn **duo** với Swole Doge. Bạn tự điều khiển từ nước đầu và có thể chọn nước khác với video. Khi mở lại, game tiếp tục ván đang chơi trong hồ sơ `TablePreview`. Nếu đã kết thúc ván, game về sảnh. Mở game bình thường vẫn dùng hồ sơ chính.

Thử chọn lá đầu bằng phím **1**, bấm ô thứ hai rồi **Hủy**. Kéo cùng lá vào ô khác và chọn **Đăng meme**. Bấm **Chuyển pha** để xem khi nào được chuyển pha, sau đó thử mở lại ván. Để so chuyển động, dùng **Tạm dừng → Cài đặt → Trận đấu → Chuyển động**.

## Mười thuật ngữ theo mức ảnh hưởng đến bản chơi

| Ưu tiên và thuật ngữ | Ý bạn nói và nghĩa dùng ở đây | Nguồn đối chiếu | Câu có thể giao thẳng cho agent |
| --- | --- | --- | --- |
| 1 · **Signifier** | “Trực quan” cần một dấu hiệu nhìn thấy được để hiểu thao tác. | [Don Norman về những dấu hiệu người dùng diễn giải được](https://jnd.org/signifiers-not-affordances/) | Ghi “Chuyển pha” lên nút, mở các lựa chọn ở lần bấm đầu và đổi nhãn thành “Hủy” khi đang mở. |
| 2 · **Visibility of system status** | “Trực quan” còn là biết hệ thống đang ở bước nào và chờ ai. | [Nielsen Norman Group, nguyên tắc số 1](https://www.nngroup.com/articles/ten-usability-heuristics/) | Giữ chủ lượt ở dòng trên và quyền hành động ở dòng dưới, kể cả khi hai người khác nhau. |
| 3 · **Visual hierarchy** | “Ngôn ngữ thiết kế” cần thứ tự đọc rõ qua kích cỡ, độ tương phản và cách nhóm. | [Nielsen Norman Group về phân cấp thị giác](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) | Làm nổi tên lệnh, giữ chi phí sát lệnh, hạ độ tương phản của hoa văn ô trống. |
| 4 · **Fitts’s law** | “Trực quan” khi điều khiển chuột phụ thuộc khoảng di chuyển và kích thước vùng đích. | [NN/g về khoảng cách, kích cỡ và nhãn cạnh biểu tượng](https://www.nngroup.com/articles/fitts-law/) | Đặt lệnh ngắn gần lá, cho bấm cả chữ lẫn hình, kiểm tra riêng hai mép và khoảng trống. |
| 5 · **Use of color** | “Ngôn ngữ thiết kế” cần thêm hình hoặc chữ cho thông tin mã hóa bằng màu. | [W3C, tiêu chí 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) | Dùng dấu cộng cho chỗ đặt, bốn góc cho đích đang ngắm và số cho phím chọn lá. |
| 6 · **Progressive disclosure** | “Trực quan” đến từ việc chỉ mở chi tiết khi người chơi cần tới. | [NN/g minh họa bằng hộp thoại in](https://www.nngroup.com/articles/progressive-disclosure/) | Rê để đọc, chọn để xem cách dùng, chỉ mở danh sách dài khi số lựa chọn buộc phải làm vậy. |
| 7 · **Productive motion** | “Hoạt ảnh” có ích khi nó cho thấy thao tác vừa được nhận và chỗ cần nhìn tiếp. | [IBM Carbon về chuyển động của nút và menu](https://carbondesignsystem.com/elements/motion/overview/) | Cho viền khép vào đích đang ngắm, thanh Fan để lại vệt mất điểm ngắn rồi dừng. |
| 8 · **Easing** | “Hoạt ảnh” có nhịp tự nhiên khi tốc độ thay đổi trên đường đi. | [Microsoft Fluent 2 về thời lượng và đường cong tốc độ](https://fluent2.microsoft.design/motion) | Cho nút phản hồi nhanh rồi chậm dần, đảo chiều từ vị trí hiện tại khi chuột rời sớm. |
| 9 · **Design token** | “Ngôn ngữ thiết kế” nhất quán khi mỗi quyết định lặp lại có một tên và một giá trị chung. | [Bảng thuật ngữ của Design Tokens Community Group](https://www.designtokens.org/glossary/) | Dùng chung màu nhắm đích và thời lượng phản hồi cho bấm, kéo và chọn bằng phím. |
| 10 · **Reduced motion** | “Hoạt ảnh” cần một chế độ giảm chuyển động mà vẫn giữ đủ thông tin. | [W3C C39 minh họa tùy chọn giảm chuyển động trên web](https://www.w3.org/WAI/WCAG22/Techniques/css/C39) | Đọc tùy chọn sẵn có trong game, hiện trạng thái cuối ngay và giữ chữ, hình, vùng bấm. |

## Ba lĩnh vực đáng mượn kinh nghiệm

- **Bảng điều khiển buồng lái**. [Nghiên cứu của Fitts](https://www.nngroup.com/articles/fitts-law/) gợi cách giảm quãng đưa tay và lỗi chọn nhầm. Trên bàn bài, vật cản đổi theo từng nước. Chỉ giữ lệnh ngay cạnh lá khi còn đủ chỗ. Mượn **Fitts’s law** và **Signifier**.
- **Chế bản và in ấn**. [Hộp thoại in](https://www.nngroup.com/articles/progressive-disclosure/) cho thấy cách tách thao tác thường dùng khỏi cấu hình sâu. Trong đấu bài, chi phí hiến tế và hậu quả bỏ lượt phải hiện trước khi xác nhận. Mượn **Progressive disclosure** và **Visual hierarchy**.
- **Thiết kế giao diện ứng dụng**. [Carbon](https://carbondesignsystem.com/elements/motion/overview/) và [Fluent](https://fluent2.microsoft.design/motion) giúp thống nhất nhịp mở nút và phản hồi khi rê. Cảnh tấn công cần đủ thời gian để theo dõi lá nguồn, đích và thiệt hại. Giới hạn nhịp ngắn cho điều khiển bằng **Productive motion**, **Easing** và **Reduced motion**.

## Những điều dễ bỏ sót

- Khi đổi cách điều khiển, phím mũi tên phải giữ được lựa chọn dù chuột còn nằm trên nút trước.
- Chữ dài, nhiều nguyên liệu và hai tư thế của cùng một lá phải đọc được ở 1280 × 720. Kiểm tra cả trang cuối của danh sách.
- Bấm hai lần, hủy kéo và mở thẻ để đọc đều cần được thử riêng. Giữ kín lá úp, thứ tự rút bài và chi phí chưa được xác nhận.
- Ảnh và kiểm thử tự động xác minh được bố cục, đường bấm và kết quả. Muốn biết người mới đã hiểu chưa, hãy cho họ thử tìm nút chuyển pha, đặt lá vào ô thứ tư và giải thích điều xảy ra nếu bỏ qua đòn đánh, không nhắc vị trí.

## Viết lại yêu cầu

> Cải thiện giao diện đấu Meme Duel trên Windows, giữ bàn đá sáng và phong cách của bộ bài. Ưu tiên **Signifier**, **Visibility of system status** và **Visual hierarchy** để người chơi biết lượt của ai, mình được làm gì và thao tác sẽ tốn gì. Áp dụng **Fitts’s law** cho cả chữ lẫn biểu tượng. Dùng **Progressive disclosure** cho nội dung dài, giữ đích hợp lệ và nguyên liệu trong tầm nhìn. Thống nhất **Design token** và **Use of color**. Thêm **Productive motion** với **Easing** nhẹ, đáp ứng **Reduced motion** và cho phép bấm ngay. Đối chiếu trước và sau bằng cùng thế bài, thử cả chuột, phím, hủy và đáp trả ở độ phân giải nhỏ.
