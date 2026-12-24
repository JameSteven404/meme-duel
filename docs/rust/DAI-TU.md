# Đại tu Meme Duel · Lộ trình và bàn giao

Cập nhật 25/12/2026. Đọc [AGENTS.md](../../AGENTS.md) trước. Tệp này ghi việc đang đứng ở đâu để Claude hoặc Codex làm tiếp được mà không cần cuộc trò chuyện cũ.

Từ chuyên môn của đợt này, kèm cách dùng để ra lệnh cho agent: [REFRAME-DAI-TU.md](REFRAME-DAI-TU.md).

## Đang làm

| Việc | Bên giữ | Tệp |
| --- | --- | --- |
| Viết lõi luật mới theo [LUAT-LOI-MOI.md](LUAT-LOI-MOI.md) mục 7, luật ở [LUAT-DAC-TA.md](LUAT-DAC-TA.md). Xong bước 1–27: luật, 885 lá và 39 bộ ở định dạng mới (`node scripts/arena/effects.mjs`), cầu nối (`"rules":3`), ba mức bot, và Unity đánh được trọn ván bằng luật mới khi mở game với `-newRules` (lưu ván, chơi tiếp, đánh lại và xem lại được), kể cả đấu qua mạng LAN. Phần hướng dẫn chơi có 15 bài mới trên bàn thật, không còn trắc nghiệm. Đang làm bước 28: chuyển album, bài tập, thước phim và cốt truyện. Lõi cũ chỉ nhận sửa lỗi sập | Claude | `arena/core/src/duel/`, `arena/core/src/bridge.rs`, `scripts/arena/effects.mjs`, `cs/Client/NewRules.cs`, `AskTray.cs`, `NewRulesAudit.cs` |
| Hiệu ứng, bậc và hệ cho đợt meme đầu | chưa ai | `arena/data/memes.json` (ảnh đã có), `arena/data/meme-lists/` |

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

**Kho bài.** Đích 500–1000 lá, chủ yếu meme Việt Nam và meme nước ngoài ai cũng biết. Bốn bậc quái: con, lớn, boss, siêu boss. Lá có GIF là boss. Meme chỉ cộng đồng nhỏ biết thì chuyển ảnh và tên vào `shelved/`, bỏ hiệu ứng. Không có ảnh thì xoá. Lá có người thật được đánh dấu `person` để duyệt sau. Không dùng meme chế giễu trẻ em, nạn nhân, hay nội dung khiêu dâm.

**Tiền tệ.** Một loại mua gói bài, combo sân và linh thú lẻ. Một loại riêng có từ phân rã lá thừa, dùng để chế lá mình chọn. Cả hai chỉ kiếm bằng chơi.

**Âm thanh.** Dàn nhạc lai điện tử, tiếng rơi nặng. Tiếng meme chỉ chêm vào lúc đặc biệt.

**Hình.** Màu mè chỉ ở viền bàn, trong lòng bàn trầm và dễ đọc. LP càng thấp bàn càng nứt và thỉnh thoảng rung; thua thì sập hẳn. Bỏ sân Gạch bông và Phố đèn lồng. Linh thú mặc định là mèo.

## Claude tự chọn, chủ dự án đổi được

- Bộ Ricardo còn 5 mảnh như Exodia, bỏ X6 "Phần Giữa". GIF lấy từ thắt lưng trở lên.
- Giữ và nâng lõi Rust. ocgcore chỉ dùng để đối chiếu kết quả.
- Viết tiếng Việt trước, các ngôn ngữ khác dịch khi chữ đã ổn định.
- Các sân còn lại ẩn khỏi tủ trang trí cho tới khi bộ mặc định xong.

## Đang vướng

- Reddit và Know Your Meme từ chối script ngay ở máy chủ của họ; đổi DNS không giúp được. Không lách. Ảnh từ hai nơi này do người lưu vào `E:\MemeDuel\inbox-tay`, rồi chạy `find.py drop`.
- Agent chỉ được dùng Unity qua Unity CLI, xem [CONG-CU.md](CONG-CU.md). Dựng game: `. .\scripts\tools\env.ps1` rồi `.\scripts\arena\build.ps1`, mất khoảng 3 phút.
- Kịch bản `room` chưa chạy vì cần bản dựng RoomLab.
