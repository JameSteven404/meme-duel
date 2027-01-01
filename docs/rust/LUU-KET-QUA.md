# Lưu kết quả khi hai cửa sổ dùng chung hồ sơ

Mỗi ván thắng tự do chỉ có một biên nhận theo hạt của ván. Mỗi chương chỉ có
một biên nhận theo số chương. Chơi lại, xem lại, luyện tập, đấu mạng, hòa và
thua đều không tự tạo thêm phần thưởng. Gặp lỗi ghi, hãy giữ nguyên thư mục
hồ sơ để lần mở tiếp theo còn đủ dữ liệu đối chiếu.

## Cửa sổ mở sau chỉ để xem

Cửa sổ đầu tiên mở một hồ sơ sẽ giữ tệp `window.lock` trong thư mục hồ sơ tới
khi tiến trình kết thúc, kể cả khi bị tắt đột ngột. Cửa sổ mở sau trên cùng hồ
sơ đợi khoảng 1,5 giây, rồi chuyển sang chế độ chỉ xem nếu tệp vẫn bị giữ.

- `Journal` chặn mọi lần ghi. Phục hồi kết quả và trả thưởng cũng bị bỏ qua.
- Không bắt đầu hay chơi tiếp ván nào, không mở phòng. Kho bài và phim đã lưu
  vẫn xem được.
- Đóng cửa sổ đầu rồi mở lại game thì mới lưu được. Hồ sơ khác nhau vẫn chạy
  song song.

Tệp `window.lock` cũng giữ số định dạng mới nhất đã ghi vào hồ sơ. Bản game có
số `Journal.Format` thấp hơn chỉ được xem, vì nó sẽ bỏ mất phần nó không biết
khi lưu. Bản nào bắt đầu lưu thứ mà bản phát hành trước sẽ làm mất thì tăng số
này lên một. Các bản tới 0.4.0-beta.2 chưa có rào chắn này.

`./scripts/arena/check-player.ps1 -Scenario windows -Label <nhãn>` mở hai tiến
trình thật trên cùng hồ sơ và so mã băm từng tệp trước và sau. Các khóa và bản
chờ mô tả bên dưới vẫn bảo vệ hồ sơ khi bị ngắt giữa chừng.

## Từ nước cuối đến tủ phát lại

1. Luồng Unity chốt băng, số bước và kết quả. Với ván tự do bình thường,
   luồng nền nhận các byte đã chốt và đường dẫn. Mỗi khung, luồng Unity chỉ
   nhận một bước đã xong. Khi đổi ván hoặc thoát, game đợi các bước còn lại
   kết thúc để tránh một bản cũ ghi vào ván mới.
2. Tệp chính là `table.json` hoặc `chapter.json`. Bản mới được ghi ra tệp
   tạm và gọi `Flush(true)` trước khi thay tệp chính. Bản trước nằm ở
   `.bak`. Nếu đã phát hiện hỏng, game giữ riêng bản hỏng khi lưu lại.
3. Chỉ khi đã thay tệp chính thành công, game mới cập nhật tiến độ chương
   và ghi thưởng vào sổ. Trong lúc phục hồi, câu trả lời người chơi đã lưu
   ở cửa sổ khác được ưu tiên. Người chơi vẫn có thể trả lời lại khi chơi
   chương đó lần nữa.
4. Game cập nhật `last.json`, rồi giữ khóa tủ trong lúc chọn và ghi một ô
   `replay-XX.json`. Lỗi ở một bản xem lại không hủy kết quả đã lưu.
   Khi tắt tiến trình đột ngột, các bản xem lại có thể chưa kịp cập nhật.

## Nếu cửa sổ A bị tắt, cửa sổ B vẫn đang chơi

Mỗi khe có một tên chờ cố định, `table.win.wait` hoặc `chapter.win.wait`.
Với ván đủ điều kiện nhận thưởng, game chuẩn bị trước bản dành cho nút xem
ván gần nhất. Bản này và tệp chính có cùng nội dung, gồm trường
`winReceipt` để tìm đúng chứng từ. Các bản lưu cũ vẫn đọc được. Khi ghi
thành công và có biên nhận hoặc chứng từ bền, game có thể đổi tên ngay bản
đã ghi thành `last.json`. Nhờ vậy đường thắng tự do thông thường vẫn gọi
`Flush(true)` bốn lần cho ván, bản xem gần nhất, sổ và tủ.

Trước khi thay một khe, lúc mở game và khi về sảnh, game xử lý bản đang chờ
dưới khóa riêng của khe. Cả `table` và `chapter` dùng cùng quy tắc.

| Lúc bị ngắt | Việc xảy ra tiếp theo |
| --- | --- |
| Chưa thay tệp chính | Bỏ bản chờ nếu khác tệp chính. Tệp tạm, bản dự phòng và tủ phát lại không thể thay cho phép so này. |
| Đã thay tệp chính, chưa ghi xong thưởng | Chỉ khi khớp từng byte với tệp chính và tên chứng từ đúng dạng, game chuyển bản chờ vào hàng `pending-*.json` trước khi cho B thay khe. B có thể ghi tiếp cả hai lượt làm mất bản chính cũ và bản dự phòng cũ. |
| Đã có biên nhận, vẫn còn bản chờ | Khi thử lại, sổ đọc biên nhận dưới khóa. Không phát thêm thưởng. |
| Chứng từ đang bận và chưa thể giữ kết quả cũ | Báo lỗi lưu, giữ nguyên kết quả cũ để thử lại. Khi hết thời gian đợi khóa, game trả quyền xử lý lỗi cho người chơi. |

Khi xét chứng từ, game kiểm tên theo băng, chế độ, hai bộ bài và kết quả
chạy lại bằng `Engine.Review`. Chỉ băng thắng hợp lệ đúng số bước mới được
ghi thưởng. Chương bị lỗi ghi hồ sơ vẫn giữ chứng từ. Ván tự do khác vẫn
có thể nhận thưởng nếu sổ ghi được.

Khóa khe luôn lấy trước khóa hàng chờ hoặc khóa `last`. Không giữ khóa
hàng chờ khi chạy lại ván hay cấp thưởng. Nếu B đã dời bản chờ của A,
A quan sát nội dung `last`, ghi bản dự phòng ngoài khóa rồi kiểm lại dưới
khóa `last` trước khi thay. Kết quả B vừa ghi trong lúc A chờ được giữ
nguyên, kể cả khi B đã mở ván tiếp theo hoặc vừa đổi từ tự do sang cốt truyện.

## Kiểm lại trên hồ sơ QA mới

Dùng nhãn riêng cho mỗi lượt, trên bản Player vừa dựng từ đúng mã cần thử.

```powershell
./scripts/arena/check-player.ps1 -Scenario recovery -Label luu-ket-qua-01
./scripts/arena/check-player.ps1 -Scenario ledger -Label luu-ket-qua-02
./scripts/arena/check-player.ps1 -Scenario botframes -Rounds 2 -Label luu-ket-qua-03
```

- `recovery` dùng băng thắng thật để thử tệp chỉ đọc, khóa đang bận, ghi
  đè cả khe lẫn bản dự phòng, bỏ bản chờ chưa xác nhận, đổi lựa chọn chương
  và tránh để bản xem lại hoàn tất chậm ghi đè bản mới.
- `ledger` kiểm số dư, bộ thưởng, sổ chỉ đọc, bản dự phòng và lần thử lại.
- `botframes` ghi `bot-frames.csv`. Cột `save_ms` đo thời gian trên luồng
  hiển thị. Cần xem thêm số khung đợi ghi và kết quả đọc lại từng tệp.

Các phép thử ngắt tiến trình chỉ mô phỏng mất tiến trình. Chúng không đo
độ bền khi phần cứng mất điện. Sau khi ngắt cưỡng bức có thể còn tệp tạm
`*.new`. Game không dùng tệp này làm chứng từ. Cơ chế phục hồi dành cho
hồ sơ cục bộ cùng phiên bản, không chứng thực hồ sơ đã bị sửa tay.
