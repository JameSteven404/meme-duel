# Có thể chọn dùng hiệu ứng trong lượt đối thủ không?

**Có, trong ván thường.** Khi thấy **Đến lượt bạn đáp trả**, chọn một lá trong khay ở mép dưới rồi bấm **Kích hoạt**. Khi bảng **Xem luồng rep** hiện bên phải, bấm vào đó để đọc từng lá. Bấm **Về bàn đấu** để trở lại đúng nước đang chờ. Chọn **Không đáp trả** để bỏ qua cơ hội này. Luồng bắt đầu giải quyết khi **hai bên liên tiếp bỏ qua**. Nếu có thêm lá kích hoạt, hai bên lại có cơ hội đáp trả.

Trong ván tự do, bấm **Đáp trả** ở góc dưới bên phải để đổi chế độ. **Tự động** hỏi khi có lá dùng được, trừ lúc hết pha và ngay sau nước đi của chính bạn nếu bỏ qua không mất gì. **Luôn hỏi** cho bạn cơ hội đáp cả lúc hết pha. **Không hỏi** tự bỏ qua các lần đáp sau. Đổi chế độ vẫn giữ câu hỏi đang mở. Ván mới trở về **Tự động**.

## Thử nhìn đúng một đòn đánh

Đối thủ dùng **Counter-Terrorists Win** có 2.200 Gắt để đánh **Cứu** có 800 Gắt của bạn đang ngửa ở thế công. Khay ở mép dưới hiện **Hộp Các-tông**, một phép rep ngay bạn đã úp từ lượt trước. Lúc này cả hai bên có 8.000 Fan. Việc bấm tên lá chỉ mở lệnh. Bạn vẫn có thể đổi ý.

- **Chọn Hộp Các-tông → Kích hoạt.** **Cứu** được một khiên và không bị phá trong lần này. Bạn vẫn mất 1.400 Fan, còn **6.600 Fan**, và **Hộp Các-tông** xuống mộ.
- **Chọn Không đáp trả.** Bạn giữ **Hộp Các-tông** úp trên sân. **Cứu** bị phá và bạn mất 1.400 Fan, còn **6.600 Fan**. Bạn chỉ từ chối cơ hội này. Ở cả hai nhánh, đối thủ đã dùng đòn và tiếp tục lượt.

`InteractionAudit.cs` kiểm tra khi `Board.active == 1`, `Board.actor == 0` và có lựa chọn `pass`. Bài kiểm tra thu khay, chọn lại lá đang sáng, mở trạng thái đối thủ rồi trở về đúng nước trước khi xác nhận. Ảnh kiểm tra có tên `reply-prompt`, `reply-folded`, `status-away` và `resolved`.

## Ba điều dễ nhầm

**Lượt và quyền đáp trả** có thể thuộc hai người khác nhau. Lá phải thỏa điều kiện kích hoạt và đúng thời điểm. Một số lá dùng được từ tay trong lượt đối thủ.

**Chọn dùng hay bỏ qua** diễn ra ngay trên bàn. Trong [turn.rs](../../arena/core/src/duel/turn.rs), nhánh `Win::Chain` chuyển quyền sau lần bỏ qua đầu tiên. Một kích hoạt mới đặt `passes` về 0. Hai lần bỏ qua liên tiếp mới chuyển sang `Win::Resolve`. Nếu không có phản ứng hợp lệ, game có thể tự bỏ qua.

**Hiệu ứng tự áp dụng** không chờ lựa chọn. Muốn biết điều kiện, bấm vào lời hiệu ứng ở bảng đọc lá.

Trong [danh sách bài](../../arena/data/academy.json), **bài 12** tập đáp trả bằng lá trên tay ngay trong lượt đối thủ. **Bài 13** tập nối luồng rep.

Đối thủ dùng **Cà khịa** (1). Bấm **Kích hoạt** để dùng **Phản Đối!** (2). Đối thủ cũng dùng Phản Đối! (3). Mở **Xem luồng rep** để đọc ba lá rồi bấm **Về bàn đấu**. Bấm **Kích hoạt** lần nữa để dùng Phản Đối! thứ hai của bạn (4).

**Giải quyết từ 4 về 1.** Lá 4 chặn lá 3 nên lá 2 vẫn chặn được Cà khịa. Bạn còn đủ 8.000 Fan. Trong bài học, game đợi bạn đi đúng nước mẫu. Trong ván tự do, bạn có thể giữ bẫy cho lần sau.

## Tám thuật ngữ theo mức ưu tiên

| Thuật ngữ và nguồn | Nghĩa và việc cần kiểm |
| --- | --- |
| 1 · [Turn player · KONAMI](https://www.yugioh-card.com/en/play/fast-effect-timing/) | Chủ lượt vẫn là đối thủ. Giữ tên họ khi bạn được hỏi. |
| 2 · [Fast Effect Timing · KONAMI](https://www.yugioh-card.com/en/play/fast-effect-timing/) | Thời điểm được phản ứng phụ thuộc tình huống. Chỉ hiện lá Rust cho dùng. |
| 3 · [Activation Confirmation · Master Duel](https://outof.games/realms/yugioh/guides/225-activation-confirmation-toggle-function-how-to-make-the-most-of-master-duels-prompts/) | Trò chơi hỏi người chơi có dùng hiệu ứng hay không. Đặt hai lựa chọn cạnh nhau. |
| 4 · [Chain Link · KONAMI](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf) | Một rep là một lần nối vào luồng rep. Chỉ thêm sau khi chốt lệnh. |
| 5 · [Targeting · KONAMI](https://www.yugioh-card.com/en/play/psct/psct-4/) | Chọn đúng đối tượng chịu tác dụng. Chỉ rõ Cứu đang bị đánh. |
| 6 · [Resolution · KONAMI](https://www.yugioh-card.com/en/play/psct/psct-3/) | Lúc xử lý mới biết kết quả. Chờ giải xong để biết meme có về tay hay không. |
| 7 · [UI context · Xbox](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/114) | Người chơi biết bấm sẽ mở lệnh hay chốt nước. Phân biệt hai bước này. |
| 8 · [Guided practice · Giáo dục New South Wales](https://education.nsw.gov.au/teaching-and-learning/curriculum/explicit-teaching/explicit-teaching-strategies/gradual-release-of-responsibility) | Tập với trợ giúp rồi tự làm. Sau bài mẫu, thử một ván được quyền bỏ qua. |

**Hai lĩnh vực gần.** Thiết kế giao diện dùng *UI context* để báo ai cần hành động, nhưng quyền chơi vẫn do luật quyết định. Sư phạm dùng *Guided practice* để tập một nước, trong khi người chơi thật có thể chủ động giữ lá cho lần sau.

**Yêu cầu viết lại.** Trong lượt đối thủ, cho tôi thấy khi nào mình được đáp trả, lá nào dùng được và chuyện gì sẽ xảy ra nếu tôi giữ lá. Cho đọc trước khi chốt và phân biệt rõ hiệu ứng tự áp dụng.
