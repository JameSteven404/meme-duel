# Vòng 5 · Từ sảnh vào trận và trở lại

**Một phép thử để duyệt giao diện.** Vào bài đầu, chơi được một nước, về sảnh rồi thử học tiếp. Người chơi nên biết họ sắp trở về đâu trước khi bấm. Thử lại với một tập truyện dở và một bộ bài tự chỉnh.

## Ba vấn đề dễ lẫn

| Dấu hiệu trong Meme Duel | Tên gọi | Cách phân biệt |
| --- | --- | --- |
| Đã chơi đến bước hai nhưng nút vàng mời mở cốt truyện | Visual hierarchy | Dữ liệu còn nguyên, thứ tự nổi bật của các nút lại chỉ sai việc cần làm. |
| Chọn bộ mẫu xong, mở lại game và không còn bộ tự chỉnh | Error prevention | Nút làm đúng điều ghi trên mặt nút nhưng cũng thay một dữ liệu khác mà người chơi cần giữ. |
| Chữ trên thanh lượt bị cụt riêng khi đổi ngôn ngữ | Localization | Lấy cùng một ví dụ và giữ nguyên kích thước cửa sổ, chỉ thay ngôn ngữ để tái hiện. |

Ưu tiên trải nghiệm **quay lại đúng việc đang làm**. Ba đoạn mã giải thích vì sao. `Academy.RememberStudy` ghi bước ngay khi mở bài. Sảnh cũ chỉ coi người chưa từng mở bài là người mới. Trong `Lobby.StockPicks`, chọn bộ mẫu từng đặt `profile.custom` về rỗng. Cả hai đều xảy ra trên đường từ sảnh vào trận, trước khi người chơi cần hiểu luật đấu. Trường hợp có thể mất bộ bài được xử lý trước.

## Mười một thuật ngữ theo tác động đến bản dựng

| Thứ tự và thuật ngữ | Ý nghĩa trong lời nhờ hoàn thiện giao diện | Ví dụ đã đối chiếu | Có thể giao việc như sau |
| --- | --- | --- | --- |
| 1 · Error prevention | Ngăn một cú bấm hợp lệ làm mất công đã bỏ ra. | [Nielsen Norman Group, mục 5](https://www.nngroup.com/articles/ten-usability-heuristics/) ưu tiên ngăn lỗi có hậu quả lớn. | Giữ bộ tự chọn khi thử bộ mẫu. Hỏi trước phần thoại nếu tập sắp chơi sẽ thay trận cũ. |
| 2 · Visual hierarchy | Kích thước, vị trí và độ tương phản hướng mắt về việc quan trọng nhất trên màn hình. | [Nghiên cứu phân cấp thị giác của NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) phân tích một trang có nhiều vùng cùng giành sự chú ý. | Giữ một nút vàng ở sảnh, phân biệt hồ sơ mới, bài đang học và trận đã lưu. |
| 3 · Visibility of system status | Hiển thị trạng thái hiện tại đủ sớm để người chơi biết cú bấm vừa rồi đã có tác dụng. | [NN/g, mục 1](https://www.nngroup.com/articles/ten-usability-heuristics/) yêu cầu phản hồi kịp thời sau thao tác. | Cho thấy bước học, tập đang đấu và bộ nào thuộc về mỗi bên. Đếm tiến độ từ dữ liệu đã lưu. |
| 4 · Recognition rather than recall | Đặt dữ liệu cần so sánh cạnh nhau để người chơi khỏi phải nhớ màn hình trước. | [NN/g, mục 6](https://www.nngroup.com/articles/ten-usability-heuristics/) dùng việc nhận ra một đáp án quen thuộc để minh họa. | Đặt hai ảnh đại diện và tên bộ quanh chữ VS. Bấm trực tiếp từng bên để đổi bộ. |
| 5 · Progressive disclosure | Đưa chi tiết ít dùng vào lớp mở thêm theo yêu cầu. | [NN/g về tuỳ chọn nâng cao](https://www.nngroup.com/articles/progressive-disclosure/) tách lựa chọn thường dùng khỏi phần chuyên sâu. | Đưa số bài học, kỷ vật và bộ đã tập vào Hành trình. Giữ nút vào trận ở sảnh. |
| 6 · Focus order | Thứ tự nhận phím phải theo một đường đi người chơi đoán được. | [Xbox Accessibility Guideline 112](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112) mô tả thứ tự tiêu điểm hợp nghĩa và cách điều hướng thực tế trong game. | Dùng mũi tên, Tab, Shift+Tab và Enter đi qua các chế độ, thanh dưới và cụm trên của sảnh. |
| 7 · Consistent navigation | Cùng một lối vào phải giữ vị trí tương đối và dẫn đến cùng lựa chọn quen thuộc. | [W3C 3.2.3](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html) bàn về thứ tự các vùng điều hướng lặp lại. | So lối Đấu tự do từ Hướng dẫn và từ sảnh trên cùng hồ sơ, kể cả sau khi học xong. |
| 8 · Empty state | Khi danh sách chưa có dữ liệu, giải thích cách có dữ liệu và cho một việc hữu ích để làm ngay. | [Carbon Design System](https://carbondesignsystem.com/patterns/empty-states-pattern/) tách lần đầu sử dụng khỏi trường hợp dữ liệu không có sẵn. | Tủ chưa có ván thì ẩn phân trang, cho xem triệu hồi hoặc vào đấu. Giữ thông báo riêng nếu có tệp hỏng. |
| 9 · Use of color | Kết hợp màu với chữ, hình hoặc dấu chọn để trạng thái vẫn đọc được khi khó phân biệt màu. | [W3C 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) nêu cách bổ sung tín hiệu ngoài màu sắc. | Đánh dấu tuỳ chọn đang dùng, bài đã học và tập đang đấu. Kiểm tra cả khi giảm chuyển động. |
| 10 · Target size | Kích thước và khoảng hở vùng bấm quyết định nguy cơ bấm nhầm. | [W3C 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) trình bày cách đo vùng bấm và khoảng cách. | Đo hình chữ nhật nhận bấm cả trên 1280 × 720, kể cả khi nhãn dịch dài. |
| 11 · Temporary allocations | Dữ liệu tạm tạo mỗi khung hình gây thêm việc thu gom bộ nhớ trong Unity. | [Unity Manual, phần bộ nhớ tạm mỗi khung](https://docs.unity3d.com/cn/2022.3/Manual/performance-garbage-collection-best-practices.html) minh họa chi phí tích lũy theo thời gian. | Dùng lại danh sách chế độ, đo riêng thời gian mở và thời gian đứng trong sảnh, chỉ tra lại lá đại diện khi đổi bộ hoặc ảnh. |

## Ba lĩnh vực có bài học dùng được

- **Trình soạn thảo** có bản nháp và lệnh hủy. Có thể dùng lại cách bảo vệ công việc và cho người dùng quay lại. Một trận đang đánh còn phụ thuộc chuỗi nước đi hợp lệ, nên cần kiểm tra đúng bản lưu trước khi thay. Thuật ngữ áp dụng là *Error prevention*.
- **Thư viện nội dung và ứng dụng học tập** có điểm dừng và danh sách trống. Có thể hiện bước tiếp theo, song xem đoạn minh họa chưa chứng minh người chơi tự thực hiện được nước đi. Dùng *Visibility of system status* và *Empty state*.
- **Điều hướng bằng bàn phím trên giao diện web** gợi cách giữ thứ tự và khoảng cách. Unity thu phóng từ mặt phẳng 1600 × 900, do đó cần đo trên ảnh thực. Đơn vị CSS trong tiêu chuẩn web chỉ dùng để tham khảo. Dùng *Focus order* và *Target size*.

## Các điểm dễ bỏ sót

- Tải lại hồ sơ sau khi đổi liên tiếp hai bộ. Thử cả hồ sơ cũ, tình huống hai cửa sổ và lần ghi thất bại. Ô bộ tự chọn dành cho một bộ gần nhất. Tủ bộ bài vẫn là nơi lưu nhiều phiên bản.
- Thử tiêu đề dài cả ở thanh lượt khi xem ví dụ, nơi có ít chỗ hơn trong kho. Kiểm tra ký tự Đông Á trước khi dựng.
- Kiểm tra ván chưa kết thúc và ván đã ghi tách biệt. Vào phòng bạn bè trong phim chỉ để xem giao diện, không tạo mã mời hoặc hiện địa chỉ máy.
- Video dùng đồng hồ ghi cố định. Đánh giá tốc độ chơi bằng phép đo độc lập và ghi điều kiện tải máy. Chỉ tính tiến độ đã có dữ liệu trong hồ sơ. Cấp tài khoản, kinh tế và chế lá thuộc quyết định về hệ thống tiến triển của dự án.

## Lời giao việc đã viết lại

> Phối hợp với Claude để hoàn thiện đường đi từ sảnh vào trận rồi trở về. Ưu tiên Error prevention cho bộ tự chọn và bản lưu, Visual hierarchy cho hành động tiếp theo, Focus order cho bàn phím. Kiểm tra hồ sơ mới và đang chơi dở bằng bản Windows ở nhiều kích thước và 11 ngôn ngữ. Quay Vòng 5 có tiếng và mốc cảnh từ thao tác thật trên bản dựng. Cho tôi xem cả lần quay lại đúng bước lẫn cách hủy trước khi thay một ván để tôi góp ý theo thời điểm.
