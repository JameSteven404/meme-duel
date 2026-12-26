# Meme Duel · Bớt mùi AI

Bạn của chủ dự án chơi thử ngày 26/12/2026 và thấy âm thanh, hình và hiệu ứng triệu hồi còn giống đồ AI làm. Tệp này đổi nhận xét đó thành những thứ kiểm được. Nguồn đối chiếu là bản soi từng khung hình của Codex `TRIEU-HOI-TRUOC.md` (đang ở nhánh `codex/dem-trieu-hoi`) và [số đo Master Duel](HO-SO-MASTER-DUEL.md).

## Dấu hiệu và cách sửa

| Dấu hiệu | Bằng chứng đang có | Cách sửa | Kiểm bằng |
| --- | --- | --- | --- |
| Cách triệu hồi nào cũng kết thúc giống nhau | Quầng tròn, tia sáng, khung tên lặp ở cả năm cách | Mỗi cách giữ một động tác riêng tới lúc chạm bàn, bỏ quầng chung | Đặt năm khung chạm bàn cạnh nhau, che chữ vẫn phân biệt được |
| Cú hạ nào cũng cùng nhịp | Bảy cú cách đỉnh mở 2,325–2,340 giây | Độ dài theo số nguyên liệu và hạng quái | Đo lại mốc chạm bàn |
| Cú hạ nào cũng cùng tiếng | Đường bao âm giống nhau 0,964 | Đổi cách mở tiếng và dải trung, không chỉ đổi cao độ | Đo lại độ giống, rồi **chủ dự án nghe** |
| Việc nhỏ cũng làm to | Tế quái nhỏ đã nứt nhiều ô sân | Ba mức: nhỏ, vừa, lớn. Rung mạnh và nứt sân chỉ dành cho mức lớn | Bảng sự kiện ghi rõ mức |
| Phủ hạt, tia, chớp cùng lúc | Tia sáng đè lên thẻ và chữ | Mỗi cảnh một ý chính. Bỏ lớp nào mà tắt đi không ai thấy thiếu | Chụp có và không có từng lớp |
| Sân nhiều màu tranh với lá bài | Cạnh neon và phím màu nổi hơn thẻ nhỏ | Sân mặc định ít màu, sân sặc sỡ thành đồ mở khoá | Thu ảnh còn 25%, mắt vẫn thấy lá bài trước |
| Tiếng lặp y hệt | – | Tiếng hay gặp có vài bản thay nhau, lệch nhẹ độ to | Nghe mười lần liền |

## Những thứ không phải nguyên nhân

- **Âm lượng chung.** Bảy trong tám phim gần nhất đo từ −25,1 đến −25,3 LUFS, một phim −19,7. Mức tham chiếu cho máy tính là −24 ± 2.
- **Độ rung.** Master Duel rung mọi cú hạ gần như nhau, khoảng 0,45 giây. Khác biệt nằm ở phần trước cú hạ.

## Công cụ đã cài cho cả Claude và Codex

- `game-feel`: chia mức phản hồi, rung, khựng, tuỳ chọn giảm rung và giảm chớp.
- `audio-design`: phân kênh, nhạc nhường tiếng động, đo độ to, chống lặp tiếng.

Hai kỹ năng lấy từ [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills), giấy phép Apache-2.0, chỉ gồm tệp chữ và đã đọc hết trước khi cài. Con số trong đó là gợi ý chung. Khi khác số đo Master Duel thì theo số đo.

Bộ Unity đã có sẵn phần hiệu ứng, ánh sáng và chấm điểm hình, nên không cài thêm bộ nào cho các phần đó.

## Giới hạn

Công cụ đo được nhịp, độ to và độ lặp. Hay hay dở thì phải có người nghe và nhìn: mỗi đợt sửa cần chủ dự án hoặc bạn bè xem bản trước và sau mà không biết bản nào mới.
