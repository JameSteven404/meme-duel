# Bảng quyết định cần bạn duyệt · 2026-12-04

Gồm các việc Codex và Claude không tự quyết được. Mỗi dòng có lý do, số liệu và đề xuất của Claude. Chọn trả lời ở cột cuối rồi báo lại. Số liệu lấy từ `docs/cards/MEME-AUDIT.md`, `docs/balance/meta-v2.md`, `docs/review/2026-W49.md`, chưa được Claude chạy lại.

## A. Kho bài: loại và đổi tên

| # | Câu hỏi | Lý do và số liệu | Đề xuất của Claude | Bạn chọn |
|---|---|---|---|---|
| A1 | **Hệ Wrapped** (25 lá, mới duyệt ở task 7 và cân bằng ở task 10): ẩn cả hệ hay giữ? | Đối soát ghi 0 Đạt, 25 Loại: tên lá là nhãn kết quả của tính năng Spotify, không phải meme có thật. Nhưng bạn vừa phá lệ đóng băng để thêm hệ này. Hệ nối với Ngọt (The Devotee) và Vocaloid (The Fan Clubber). Ảnh Wrapped còn vướng nguồn press kit Spotify. | Ẩn bằng `REMOVED` (hoàn tác được, không xoá ảnh và dòng markdown). Làm lại hệ này theo meme có thật nếu bạn vẫn muốn một hệ Wrapped. | Ẩn / Giữ / Giữ và đổi tên lá |
| A2 | **Ẩn cả hệ** 500BRO, ACN, AI & Công Nghệ, Hallyu, Ngọt, Project Sekai? | Tỷ lệ lá Đạt tối đa nếu mọi lá chờ tra tay đều đạt: 500BRO 14,3%, ACN 25,7%, Project Sekai 33,3%, Ngọt 40,6%, Hallyu 44%, AI & CN 46,2%. Đều dưới ngưỡng 50% của tiêu chí. Riêng **Ngọt** là hệ ban nhạc (bạn từng chốt "kẹo con là fan của Ngọt"), nên đây là chuyện loại hệ nhạc thật chứ không phải loại meme kẹo. | Ẩn 500BRO, ACN, Project Sekai. Với Ngọt, Hallyu, AI & CN: chờ task 33 tra nốt trước khi chốt. | Ẩn hết / Ẩn theo đề xuất / Giữ hết / Từng hệ |
| A3 | **Tổng Tài** (đang ẩn từ 03/12): tiếp tục ẩn, hiện lại hay loại? | 42 lá, 2 Đạt, 12 Loại, 28 cần tra tay. Trần 71,4% nên chưa thể kết luận. Hệ này còn chặn việc nạp hiệu ứng ở task 13. | Giữ ẩn tới khi task 33 tra xong 28 lá, rồi chốt. | Giữ ẩn / Hiện lại / Loại |
| A4 | **Mức nghiêm khi loại lá**: hiện "Loại" là 383/1.366 lá (28%), trong đó 152 đã ẩn và 231 chờ áp. Có chấp nhận không? | Tiêu chí nghiêm: một video YouTube không đủ làm bằng chứng. Nhiều hệ có 0 Đạt vì chưa tìm đủ nguồn, không phải vì đã chứng minh không phải meme (Toang 0 Loại, 42 chờ tra). Loại hàng loạt sẽ đổi số lá, bộ mẫu và cân bằng vừa chốt. | Chỉ loại lá có bằng chứng không phải meme. Lá chưa tìm được nguồn ghi "Chưa xác nhận" và giữ lại. Task 33 đã viết theo cách này. | Đồng ý / Loại cả lá chưa xác nhận / Khác |
| A5 | **23 lá đề xuất đổi tên**: duyệt hàng loạt hay từng lá? | Đổi tên làm thay đổi ảnh khớp, chữ lá và có thể cả danh sách bộ bài đã lưu. Mỗi lá có nguồn xác nhận câu meme gốc. Danh sách nằm trong `MEME-AUDIT.md` (cột Kết luận = Đổi tên). | Bạn xem danh sách rồi duyệt nguyên đợt. Claude hoặc Codex áp trong một commit. Tên cũ giữ làm bí danh để tránh làm hỏng bộ đã lưu. | Duyệt hết / Duyệt từng lá / Không đổi |

## B. Cân bằng

| # | Câu hỏi | Lý do và số liệu | Đề xuất của Claude | Bạn chọn |
|---|---|---|---|---|
| B1 | **Giới hạn Đông Như Kiến còn 1 bản mỗi bộ** có áp không? | Với 1 bản thắng 25/52, với 3 bản thắng 28/52. Chỉ 3 ván đổi kết quả, trong biên sai số. Hội Anh Em hiện đã trong khoảng 45–55% ở vòng chốt task 24. Brainrot Hợp Thể không đổi kết quả (0 ván). | Chưa áp. Đo lại ở task 36 trên kho sau khi loại lá, vì số liệu có thể đổi. | Áp / Chưa áp / Áp thử một tuần |

## C. Giao diện và game

| # | Câu hỏi | Lý do và số liệu | Đề xuất của Claude | Bạn chọn |
|---|---|---|---|---|
| C1 | **Chốt v3 (kiểu Master Duel) làm giao diện chính** để làm task 29? | Task 15 đề xuất v2 "Kho Lưu Truyền" và ghi cần bạn chốt hướng. Task 16 làm v3 theo phản hồi "bản kiểu web phẳng bị chê" và đã tự chấm trong `MD-FEEL.md`. Task 29 (nối engine) cần biết hướng nào trước khi làm. | Chốt v3. Giữ v2 chỉ để tham khảo. Giữ trang `design/play.*` cũ để vẫn chơi được tới khi v3 nối xong. | v3 / v2 / Trộn |
| C2 | **Hướng ocgcore**: chốt giữ engine TypeScript? | Báo cáo task 27: lõi chạy được (WASM 1,1 MB, 200 ván/giây) nhưng chuyển 1.300 lá sang Lua tốn 8–17 tháng-người. Codex khuyến nghị giữ engine hiện tại. | Giữ engine TypeScript. Dùng ocgcore chỉ để đối chiếu luật khi nghi ngờ. | Giữ TS / Lai / Chuyển hẳn |

## D. Ảnh và bản quyền

| # | Câu hỏi | Lý do và số liệu | Đề xuất của Claude | Bạn chọn |
|---|---|---|---|---|
| D1 | **Mức chấp nhận rủi ro bản quyền ảnh**. Repo công khai, AGPL-3.0. | 77/79 ảnh chính thức mới thiếu giấy phép, 208 ứng viên chưa có nhãn, 59 ứng viên và 8 ảnh chính thức trỏ tới YouTube. Ảnh meme thường là ảnh chế từ nội dung có bản quyền. | Giữ ảnh meme có ghi nguồn. Thay hoặc bỏ ảnh có người thật chưa xác minh, ảnh press kit, ảnh chứa khung hay biểu tượng Yu-Gi-Oh (như PN20). Task 35 làm danh sách. | Theo đề xuất / Thay hết ảnh không rõ giấy phép / Giữ nguyên |
| D2 | **9 lá chưa có ảnh** và **14 lá cần duyệt**: xử lý thế nào? | Đổi trắng thay đen chờ bạn tự gắn. O Algo Keys đã gỡ vì biếm hoạ sắc tộc. Phản Dame chỉ có ảnh chụp người chưa xác minh được. Một Ngày Trăm Họ, Một Đời Đôi Ta chưa có ảnh đúng trào lưu. | Duyệt 14 lá trên `design/images-review.html`. Lá không có ảnh đúng thì để placeholder và không đưa vào gacha, hoặc loại ở task 33. | Bạn duyệt 14 lá / Placeholder / Loại lá thiếu ảnh |

## E. Vận hành

| # | Câu hỏi | Lý do và số liệu | Đề xuất của Claude | Bạn chọn |
|---|---|---|---|---|
| E1 | **Bật `allowEdits` cho cầu nối Codex?** | Hiện Codex qua cầu chỉ đọc, giới hạn 300 giây, tối đa 2 việc. Bật thì Claude giao việc sửa file trực tiếp được nhưng Codex có quyền ghi vào repo từ phiên của Claude, tăng rủi ro ghi đè khi cả hai cùng làm. | Giữ tắt. Codex lấy việc từ `CODEX-TASKS.md` trong phiên riêng như hiện nay. | Giữ tắt / Bật |
| E2 | **Commit và push các thay đổi tài liệu của Claude** (task 33–36 và file này)? | Repo công khai, push làm lộ ngay hàng đợi và tài liệu. Hiện thay đổi chưa commit, Codex vẫn thấy trong cùng thư mục. | Commit riêng các file này. Chỉ push khi bạn đồng ý. | Commit / Commit + push / Để nguyên |

## Thứ tự làm sau khi bạn trả lời

1. A1–A5 và D2 quyết định phạm vi task 33. Trả lời xong thì task 33 chạy được ngay.
2. B1 và C1 quyết định task 36 và task 29.
3. D1 quyết định phạm vi task 35.

## Kết quả duyệt (người dùng trả lời 2026-12-04)

| # | Quyết định |
|---|---|
| A1 | Ẩn Wrapped |
| A2 | Ẩn Hallyu, AI & Công Nghệ, ACN. Không ẩn cả hệ 500BRO, Project Sekai, Ngọt |
| A3 | Loại hẳn Tổng Tài |
| A4 | Không loại hàng loạt; đào sâu thêm nguồn để tìm ảnh và ngữ cảnh khớp meme |
| A5 | Duyệt cả đợt 23 lá đổi tên |
| B1 | Chưa áp |
| C1 | Để sau; tạm dùng bản ổn định hiện có |
| C2 | Cần báo cáo phân tích lợi hại để người dùng chốt (task 37) |
| D1 | Giữ hết ảnh; không hỏi lại tới khi dự án bắt đầu kiếm tiền |
| D2 | Codex tìm thêm ảnh, thiếu thì để chờ |
| E1 | Bật `allowEdits` |
| E2 | Commit, chưa push |
