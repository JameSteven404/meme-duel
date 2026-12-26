# Vòng 5 · Nghe ra nhịp, nhìn rõ lựa chọn

## Tách ba vấn đề trước khi sửa

- **Relative timing of sound and vision** đáng nghi khi mắt thấy lá chạm bàn rồi tai mới nghe cú lấy đà. So khung chạm với phần mạnh nhất của tiếng.
- **Masking** đáng nghi khi nghe rõ tiếng riêng nhưng mất tiếng đó lúc có nhạc và tiếng meme. Thử giữ nguyên hành động, lần lượt giảm từng nhóm.
- **Focus order** đáng nghi khi tiếng chọn vẫn phát đúng lúc mà mắt phải tìm xem phím vừa đưa mình tới đâu. Thử bỏ chuột, chỉ dùng bàn phím từ đầu đến lúc xác nhận.

Ưu tiên đồng bộ. Trong đường đánh trực tiếp, mẫu lấy đà đạt đỉnh sau khoảng 230 ms, còn cảnh rút gọn chỉ mất khoảng 220 ms. Tăng âm lượng ở chỗ này làm tiếng thừa rõ hơn. Mình cũng tách đường nghe thử khỏi diễn biến trận để người chơi tự nhận ra âm nào đang bị che.

## Mười từ để mô tả đúng chỗ cần sửa

Mỗi dòng đi từ biểu hiện người chơi gặp tới một yêu cầu có thể quay lại hoặc đo được. Các thời lượng và phím trong ví dụ là quyết định của Meme Duel.

| Ưu tiên | Từ và nghĩa | Dấu hiệu trong game | Nguồn dùng từ | Có thể giao việc như sau |
| --- | --- | --- | --- | --- |
| 1 | **Relative timing of sound and vision** là độ lệch giữa tiếng và hình của cùng một sự kiện. | “Soi phách” lúc lao vào, va chạm và tụt điểm. | [ITU-R BT.1359](https://www.itu.int/rec/R-REC-BT.1359-1-199811-I/en) | Lấy khung chạm làm mốc 0, đo hai đỉnh tiếng trước và sau khi đổi tốc độ. |
| 2 | **Audio cues** là những dấu âm giúp nhận ra chuyện vừa xảy ra. | Rê qua, dừng trên, quyết định chọn. | [Xbox XAG 103](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/103) | Giữ phím hoặc để yên con trỏ rồi đếm số tiếng, kiểm tra khi tắt tiếng vẫn biết lá nào sắp dùng. |
| 3 | **Focus indicator** là dấu nhìn thấy được trên mục đang nhận phím. | Dễ nhầm giữa bỏ qua và đáp trả. | [Xbox XAG 113](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/113) | Tô đúng ô đang chọn và làm nổi cả dòng chữ của hiệu ứng tương ứng. |
| 4 | **Focus order** là thứ tự các mục nhận phím khi di chuyển. | Bàn của người chơi và đối thủ nhìn theo hai hướng. | [Xbox XAG 112](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112) | Bấm phải liên tiếp ở cả hai hàng rồi so với trật tự nhìn thấy trên màn hình. |
| 5 | **Change of context** là bước đổi tình huống khiến người dùng phải định hướng lại. | Đang xem đáp trả mà lỡ ra lệnh. | [W3C, On Focus](https://www.w3.org/WAI/WCAG22/Understanding/on-focus.html) | Đổi lựa chọn bằng Tab, mở chi tiết rồi quay lại, kiểm tra số nước chỉ tăng khi xác nhận. |
| 6 | **Independent volume controls** cho chỉnh các nhóm âm riêng. | Muốn nghe tiếng lá rõ hơn mà vẫn giữ nhạc nền. | [Xbox XAG 105](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/105) | Đổi riêng mức hiệu ứng, tắt toàn bộ rồi bật lại và đối chiếu ba mức cũ. |
| 7 | **Slider** là thanh điều khiển một giá trị trong khoảng xác định. | Thanh âm lượng khó chỉnh từng chút. | [W3C APG](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) | Dùng phím trái phải để chỉnh 5 điểm phần trăm, giữ Shift để chỉnh từng điểm, thử hai đầu thanh. |
| 8 | **Ducking** là hạ tạm nền khi âm cần nghe nổi lên. | Va chạm bị nhạc che, nhạc bật lớn giữa câu kết. | [Unity, Audio Mixer](https://docs.unity3d.com/6000.0/Documentation/Manual/AudioMixer.html) | Đo nền khi nghe thử tiếng va chạm và khi bỏ qua cảnh kết, kiểm tra lúc nào nền trở lại. |
| 9 | **Equal power crossfading** là chuyển hai nguồn theo đường cong giúp tổng công suất ổn định khi hai nguồn ít tương quan. | Nhạc mới vừa vào thì hụt một nhịp. | [Boris Smus, Web Audio API](https://webaudioapi.com/book/Web_Audio_API_Boris_Smus_html/ch03.html) | Đo hai hệ số giữa đoạn chuyển và nghe lại toàn đoạn vì hai bản thu có thể to nhỏ khác nhau. |
| 10 | **Pitch** là cao độ của tiếng. | Kéo nhanh cảnh đấu làm tiếng xác nhận chói lên. | [Unity, AudioSource.pitch](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/AudioSource-pitch.html) | Đổi tốc độ trận từ 0,75 tới 2 lần, kiểm tra tiếng bấm và nghe thử giữ nguyên. |

## Ba lĩnh vực lân cận

- Truyền hình cho cách đo **relative timing of sound and vision**. Game cho phép tạm dừng, tua và thay đổi tốc độ ngay lúc tiếng đang phát, nên phải đo lại từng lần chuyển trạng thái.
- Bàn trộn âm thanh cho **ducking** và **equal power crossfading**. Trong trận đấu, người chơi có thể bỏ qua phần kết ngay giữa một tiếng, nên quyền trả nhạc về mức cũ phải đi cùng trạng thái trận.
- Thiết kế truy cập bằng bàn phím cho **focus indicator**, **focus order** và **slider**. Mỗi lượt Rust có thể sinh hẳn một nhóm đáp trả khác, nên cần hủy điểm chọn cũ khi câu hỏi đổi.

## Những điều dễ bỏ sót

Một lá có thể cho nhiều hiệu ứng. Chỉ đánh dấu thứ tự khi người chơi có quyền biết chúng. Đừng suy ra vị trí lá úp từ âm hoặc nhãn. Sau khi tạm dừng, ảnh GIF trong cảnh và tiếng của cảnh cần giữ cùng mốc. Khi quay, cắt ở cuối tiếng ngân và kiểm cả chỗ chuyển sang im lặng. Kiểm cả bản phát qua Unity và bản thu từ trình ghi vì chúng đi hai đường riêng.

## Viết lại yêu cầu để giao vòng sau

Ưu tiên **relative timing of sound and vision** trong cảnh triệu hồi, va chạm và trừ điểm. Cho từng thao tác một **audio cue** dễ phân biệt, có **focus indicator** tương ứng và **focus order** đúng với vị trí trên bàn. Giữ quyền xác nhận cho người chơi. Cho chỉnh riêng từng nhóm âm và nghe thử cả lúc tạm dừng. Đối chiếu bản trước với bản sau bằng cùng tình huống, có mốc chạm, mức nền, trạng thái giảm chuyển động và ghi rõ chỗ nào mới đo bằng máy.
