# Có thể chọn dùng hiệu ứng trong lượt đối thủ không?

**Có, trong ván thường.** Khi thấy **Đến lượt bạn đáp trả**, chọn một lá trong khay ở mép dưới rồi bấm **Kích hoạt**. Chọn **Không đáp trả** nếu muốn bỏ qua cơ hội này.

Khi thấy **Xem chuỗi**, bấm để đọc từng Mắt xích rồi **Về bàn đấu** để trở lại đúng nước đang chờ. Mỗi lần kích hoạt thêm một lá hoặc hiệu ứng, hai bên lại có cơ hội đáp trả. Khi **hai bên liên tiếp bỏ qua**, Chuỗi được giải quyết từ Mắt xích cuối về đầu.

Trong ván tự do, bấm **Đáp trả** ở góc dưới bên phải để đổi chế độ. **Tự động** hỏi khi có lá dùng được, trừ lúc hết pha và ngay sau nước đi của chính bạn nếu bỏ qua không mất gì. **Luôn hỏi** cho bạn cơ hội đáp cả lúc hết pha. **Không hỏi** tự bỏ qua các lần đáp sau. Đổi chế độ vẫn giữ câu hỏi đang mở. Ván mới trở về **Tự động**.

## Dùng Hộp Các-tông hay giữ lại?

Mỗi bên đang có 8.000 Điểm sống. Đối thủ dùng **Counter-Terrorists Win** (2.200 Công) tấn công **Cứu** (800 Công) của bạn. Cả hai Quái đều ở thế công. Khay ở mép dưới hiện **Hộp Các-tông**, một **Phép nhanh** bạn đã úp từ lượt trước. Bấm tên lá để xem lệnh. Bạn vẫn có thể đổi ý trước khi bấm **Kích hoạt**.

- **Chọn Hộp Các-tông → Kích hoạt**. Nếu game hỏi mục tiêu, chọn **Cứu**. Khiên bảo vệ Cứu khỏi bị phá lần này. **Hộp Các-tông** xuống Mộ.
- **Chọn Không đáp trả.** **Cứu** bị phá. Bạn giữ **Hộp Các-tông** úp trên sân và có thể dùng lá này khi có cơ hội khác.

Dù chọn cách nào, bạn vẫn mất 1.400 Điểm sống vì Công của hai Quái chênh nhau 1.400. Bạn còn **6.600 Điểm sống**. Đối thủ đã dùng đòn tấn công đó và tiếp tục lượt.

`InteractionAudit.cs` kiểm tra quyền đáp trả khi `Board.active == 1`, `Board.actor == 0` và có lựa chọn `pass`. Bài kiểm tra thu khay, chọn lại lá đang sáng, mở trạng thái đối thủ rồi trở về đúng nước trước khi xác nhận. Ảnh kiểm tra có tên `reply-prompt`, `reply-folded`, `status-away` và `resolved`. Phép thử tìm một tình huống hợp lệ nên các lá trong ảnh có thể khác ví dụ trên.

## Ba điều dễ nhầm

**Lượt và quyền đáp trả** có thể thuộc hai người khác nhau. Lá phải thỏa điều kiện kích hoạt và đúng thời điểm. Một số lá dùng được từ tay trong lượt đối thủ.

**Chọn dùng hay bỏ qua** diễn ra ngay trên bàn. Trong [turn.rs](../../arena/core/src/duel/turn.rs), nhánh `Win::Chain` chuyển quyền sau lần bỏ qua đầu tiên. Một kích hoạt mới đặt `passes` về 0. Hai lần bỏ qua liên tiếp mới chuyển sang `Win::Resolve`. Nếu không có phản ứng hợp lệ, game có thể tự bỏ qua.

**Hiệu ứng tự áp dụng** không chờ lựa chọn. Muốn biết điều kiện, bấm vào lời hiệu ứng ở bảng đọc lá.

Trong [danh sách bài](../../arena/data/academy.json), **bài 12** tập đáp trả bằng lá trên tay ngay trong lượt đối thủ. **Bài 13** tập nối Chuỗi bằng **Bẫy phản công**. Chỉ Bẫy phản công mới đáp trả được Bẫy phản công.

Đối thủ dùng **Cà khịa** (1). Bấm **Kích hoạt** để dùng **Phản Đối!** (2). Đối thủ cũng dùng Phản Đối! (3). Bấm **Xem chuỗi** để đọc ba Mắt xích rồi **Về bàn đấu**. Bấm **Kích hoạt** lần nữa để dùng Phản Đối! thứ hai của bạn (4).

**Giải quyết từ 4 về 1.** Mắt xích 4 vô hiệu Mắt xích 3 của đối thủ. Nhờ vậy, lá Phản Đối! ở Mắt xích 2 vẫn vô hiệu được Cà khịa. Bạn còn đủ 8.000 Điểm sống. Trong bài học, game đợi bạn đi đúng nước mẫu. Trong ván tự do, bạn có thể giữ Bẫy cho lần sau.

## Tám thuật ngữ theo mức ưu tiên

| Thuật ngữ và nguồn | Nghĩa và việc cần kiểm |
| --- | --- |
| 1 · [Turn player · KONAMI](https://www.yugioh-card.com/en/play/fast-effect-timing/) | Chủ lượt vẫn là đối thủ. Giữ tên họ khi bạn được hỏi. |
| 2 · [Fast Effect Timing · KONAMI](https://www.yugioh-card.com/en/play/fast-effect-timing/) | Thời điểm được phản ứng phụ thuộc tình huống. Chỉ hiện lá Rust cho dùng. |
| 3 · [Activation Confirmation · Master Duel](https://outof.games/realms/yugioh/guides/225-activation-confirmation-toggle-function-how-to-make-the-most-of-master-duels-prompts/) | Trò chơi hỏi người chơi có dùng hiệu ứng hay không. Đặt hai lựa chọn cạnh nhau. |
| 4 · [Chain Link · KONAMI](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf) | Mỗi lần kích hoạt một lá hoặc hiệu ứng trong Chuỗi tạo một Mắt xích. Chỉ thêm sau khi chốt lệnh. |
| 5 · [Targeting · KONAMI](https://www.yugioh-card.com/en/play/psct/psct-4/) | Chọn đúng đối tượng chịu tác dụng. Chỉ rõ Cứu đang bị đánh. |
| 6 · [Resolution · KONAMI](https://www.yugioh-card.com/en/play/psct/psct-3/) | Lúc xử lý mới biết kết quả. Chờ giải quyết xong để biết Quái có về tay hay không. |
| 7 · [UI context · Xbox](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/114) | Người chơi biết bấm sẽ mở lệnh hay chốt nước. Phân biệt hai bước này. |
| 8 · [Guided practice · Giáo dục New South Wales](https://education.nsw.gov.au/teaching-and-learning/curriculum/explicit-teaching/explicit-teaching-strategies/gradual-release-of-responsibility) | Tập với trợ giúp rồi tự làm. Sau bài mẫu, thử một ván được quyền bỏ qua. |

**Hai lĩnh vực gần.** Thiết kế giao diện dùng *UI context* để báo ai cần hành động, nhưng quyền chơi vẫn do luật quyết định. Sư phạm dùng *Guided practice* để tập một nước, trong khi người chơi thật có thể chủ động giữ lá cho lần sau.

**Yêu cầu viết lại.** Trong lượt đối thủ, cho tôi thấy khi nào mình được đáp trả, lá nào dùng được và chuyện gì sẽ xảy ra nếu tôi giữ lá. Cho đọc trước khi chốt và phân biệt rõ hiệu ứng tự áp dụng.
