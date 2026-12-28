# Đại tu Meme Duel · Lộ trình và bàn giao

Cập nhật 28/12/2026. Đọc [AGENTS.md](../../AGENTS.md) trước. Tệp này ghi việc đang đứng ở đâu để Claude hoặc Codex làm tiếp được mà không cần cuộc trò chuyện cũ.

Từ chuyên môn của đợt này, kèm cách dùng để ra lệnh cho agent: [REFRAME-DAI-TU.md](REFRAME-DAI-TU.md).

## Đang làm

| Việc | Bên giữ | Tệp |
| --- | --- | --- |
| Frontend, ranh giới ở [RANH-GIOI.md](RANH-GIOI.md). Lõi luật mới đã xong bước 1–29 của [LUAT-LOI-MOI.md](LUAT-LOI-MOI.md) mục 7: Lab, Studio và mặt lá đều theo luật mới; 48 lá chưa có luật mới (47 lá Pendulum và X6) được cất khỏi kho, giữ tên và ảnh. Unity đã hết gọi lõi cũ (nửa đầu bước 30); lõi Rust cũ do phiên backend xoá. Đồng hồ mỗi bên, tung xu, chữ luật mới ở 11 ngôn ngữ và bàn mặc định dịu màu đã xong; năm bộ trong **Bộ chủ đề** đã mở cho người chơi, bốn sân cũ còn ẩn, muốn thử thì thêm `-allDecor`. Bộ âm và bốn bài nhạc chủ dự án duyệt ngày 26/12 đã vào game ([AM-THANH.md](AM-THANH.md)). Tên lá và tên hệ đã có đủ 11 ngôn ngữ ([KIEM-NGON-NGU.md](KIEM-NGON-NGU.md)); lá GIF có cảnh triệu hồi riêng: nhân vật nhảy ra khỏi lá (`Studio/Breakout.cs`, tách nền từng khung bằng `cutouts.py`), lá ảnh tĩnh đứng yên hoàn toàn. Đang làm: các gói giao diện của đợt đại tu | Claude (phiên frontend) | `unity/MemeDuel/**`, `arena/print/**`, `arena/data/i18n/**`, `studio/ui/**`, `studio/test/**` và các đường dẫn frontend khác trong RANH-GIOI.md |
| Backend, ranh giới ở [RANH-GIOI.md](RANH-GIOI.md). Đang làm: kiểm lõi luật với bản đặc tả, nguồn luật gốc và ocgcore; săn lỗi; đo tốc độ lõi và bot. Bước 30 nửa Rust đã xong, lõi cũ không còn. Chủ dự án chốt 25/12: luật theo Master Duel, tức theo trả lời chính thức của Konami, chỗ Konami chưa trả lời thì theo ocgcore ([SOAT-LOI-LUAT.md](SOAT-LOI-LUAT.md)); giữ lõi Rust, chỉ đổi khi phần nền sai; luật chưa xây thì bộ kiểm lá từ chối; lỗi có phép thử và nguồn thì sửa luôn, báo sau; bản lưu được hỏng tới lúc phát hành | Claude (phiên backend), nhánh `claude/backend`, thư mục `F:/worktrees/backend/meme-duel` | Theo RANH-GIOI.md. Phép thử: `arena/core/src/duel/tests/` |
| Tạm dừng: hiệu ứng, bậc và hệ cho đợt meme đầu. Đã có công cụ kiểm bản nháp và ba khung đề xuất cho 58 meme mới; chưa thêm lá vào kho chơi | Claude (phiên backend) | `scripts/memes/draft.py`, `arena/data/meme-lists/dot-1.khung.json`, `docs/rust/REFRAME-DOT-MEME.md` |

## Lộ trình

Mỗi chặng một PR. Chặng sau chỉ bắt đầu khi chặng trước qua cửa.

| # | Chặng | Cửa phải qua |
| --- | --- | --- |
| 0 | Công cụ, script, kho ảnh | `env.ps1` đủ món, `check.mjs` xanh |
| 1 | Lõi luật theo Master Duel: chuỗi thật, cửa sổ đáp trả, hiệu ứng nhanh, hand trap | Bộ tình huống luật chạy đúng, bot đánh hết ván |
| 2 | Kho bài từ ảnh: chọn meme, phân bậc, hiệu ứng, cân bằng, hệ, bộ bài | Không lá nào thiếu ảnh, trùng tên hay trùng hiệu ứng |
| 3 | Âm thanh và nhạc (làm song song với 1 và 2) | Chủ dự án nghe và duyệt bộ mẫu |
| 4 | Bàn mặc định: sàn trầm, mèo mới, viền sáng lá dùng được, chuỗi kiểu Master Duel | Đọc được bàn trong một cái nhìn, chụp ở 3 cỡ màn hình |
| 5 | Triệu hồi bốn bậc, bàn nứt theo LP, sập khi thua, bộ Ricardo | Không lẫn 2D với 3D, giữ được 60 khung mỗi giây |
| 6 | Trang chủ, cấp người chơi, tiền tệ, gói bài, phân rã và chế lá | Mọi thứ kiếm được bằng chơi |
| 7 | Hướng dẫn chơi từ dễ tới khó, bỏ trắc nghiệm | Người chưa biết chơi đi hết bài đầu không cần hỏi |
| 8 | Linh thú mèo, mặt sau lá, rồi tới theme khác | Chủ dự án chọn trong vài mẫu |

## Quyết định đã chốt

**Luật.** Bỏ hết luật nhà. Main Deck 40–60 lá, Extra Deck 0–15, tối đa 3 lá cùng tên, 8000 LP, 5 lá đầu, người đi trước không rút và không tấn công. Pendulum tắt, dữ liệu 47 lá giữ lại.

**Kho bài.** Đích 500–1000 lá, chủ yếu meme Việt Nam và meme nước ngoài ai cũng biết. Bốn bậc quái: con, lớn, boss, siêu boss. Lá có GIF là boss. Meme chỉ cộng đồng nhỏ biết thì chuyển ảnh và tên vào `E:\MemeDuel\assets\shelved` (kho riêng tư), bỏ hiệu ứng. Không có ảnh thì xoá. Lá có người thật được đánh dấu `person` để duyệt sau. Không dùng meme chế giễu trẻ em, nạn nhân, hay nội dung khiêu dâm.

**Tiền tệ.** Một loại mua gói bài, combo sân và linh thú lẻ. Một loại riêng có từ phân rã lá thừa, dùng để chế lá mình chọn. Cả hai chỉ kiếm bằng chơi.

**Âm thanh.** Dàn nhạc lai điện tử, tiếng rơi nặng. Tiếng meme chỉ chêm vào lúc đặc biệt.

**Hình.** Màu mè chỉ ở viền bàn, trong lòng bàn trầm và dễ đọc. LP càng thấp bàn càng nứt và thỉnh thoảng rung; thua thì sập hẳn. Bỏ sân Gạch bông và Phố đèn lồng. Linh thú mặc định là mèo.

## Claude tự chọn, chủ dự án đổi được

- Bộ Ricardo còn 5 mảnh như Exodia, bỏ X6 "Phần Giữa". GIF lấy từ thắt lưng trở lên.
- Giữ và nâng lõi Rust. ocgcore chỉ dùng để đối chiếu kết quả.
- Viết tiếng Việt trước, các ngôn ngữ khác dịch khi chữ đã ổn định.
- Người chơi mở được năm bộ trong **Bộ chủ đề**: Hẻm mèo, Mái phố, Phố đêm, Vũ điệu ngọc và Phím kẹo ([BO-CHU-DE.md](BO-CHU-DE.md)). Bốn sân cũ Toàn cầu, Phố đèn lồng, Vịnh san hô và Trạm quỹ đạo vẫn ẩn, chỉ hiện với `-allDecor`.

## Đang vướng

- Reddit và Know Your Meme từ chối script ngay ở máy chủ của họ; đổi DNS không giúp được. Không lách. Ảnh từ hai nơi này do người lưu vào `E:\MemeDuel\inbox-tay`, rồi chạy `find.py drop`.
- Agent chỉ được dùng Unity qua Unity CLI, xem [CONG-CU.md](CONG-CU.md). Dựng game: `. .\scripts\tools\env.ps1` rồi `.\scripts\arena\build.ps1`, mất khoảng 3 phút.
