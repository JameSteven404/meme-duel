# Mở ván đầu tiên

Tải tệp **Meme-Duel-Windows-x64** có đuôi ZIP từ [bản phát hành trên GitHub](https://github.com/JameSteven404/meme-duel/releases/latest). Từ bản 0.2.0, bạn có thể chọn **VI · Tiếng Việt** ở sảnh để đổi ngôn ngữ. Hai bên cần dùng cùng phiên bản khi chơi LAN.

1. Nhấp phải vào **Meme-Duel-Windows-x64-…zip**, chọn **Extract All / Giải nén tất cả** và chọn thư mục mới mà bạn có quyền ghi, chẳng hạn `D:\Game\MemeDuel`.
2. Chờ giải nén hoàn tất. Dù bạn đã thấy biểu tượng game, hãy đợi cửa sổ tiến trình đóng.
3. Trong thư mục vừa giải nén, mở **MemeDuel.exe**. Giữ **UnityPlayer.dll**, **MemeDuel_Data**, **MonoBleedingEdge** và các tệp khác cùng chỗ. Muốn mở nhanh ở màn hình nền, hãy tạo lối tắt cho `MemeDuel.exe`.

Mở **Choi-ngay.html** để xem hướng dẫn có hình khi ngoại tuyến.

## Khi Windows báo thiếu UnityPlayer.dll

- Bấm **OK**, đợi giải nén xong, nhấn **F5** trong thư mục đích và tìm `UnityPlayer.dll` ngay cạnh `MemeDuel.exe`. Nếu mở từ bên trong tệp ZIP hoặc đã kéo riêng file chạy ra ngoài, hãy mở lại từ thư mục đã giải nén.
- Nếu thiếu, giải nén **toàn bộ ZIP** vào một thư mục trống có đường dẫn ngắn. Không cần cài Unity hay tải DLL lẻ. Nếu có lỗi khi giải nén, kiểm tra dung lượng trống và tải lại gói từ GitHub. Có thể dùng `Get-FileHash` trong PowerShell để so mã SHA-256 của ZIP với `SHA256SUMS.txt` cùng phiên bản.
- Nếu tệp xuất hiện rồi biến mất, xem **Windows Security → Protection history** và giữ nguyên cài đặt bảo vệ. Khi [báo lỗi](https://github.com/JameSteven404/meme-duel/issues/new/choose), gửi phiên bản, kết quả kiểm tra và ảnh thông báo, che đường dẫn riêng tư.

## Thử trong vài phút

1. Ở sảnh, bấm **Hướng dẫn chơi**. Trong bài đầu, bấm **Đăng meme** cạnh **Where Banana** rồi chọn **Kết thúc lượt**. Trên màn tổng kết, chọn **Bài tiếp theo**.
2. Ở bài 2, chọn **Vào khẩu chiến** rồi bấm **Tấn công**. Where Banana có 2.000 Gắt, đánh bại **Mèo Xoay Ú Ì Á** có 300 Gắt. Đối thủ mất 1.700 Fan, còn 6.300. Cho **Mèo Trọc Bingus** đánh thẳng thêm 1.550, đối thủ còn 4.750 Fan. Nhấn **H** để xem gợi ý và **F1** để mở luật chơi.
3. Trong pha đăng bài, **kéo lá vào ô sáng rồi thả**, sau đó chọn một trong các lệnh vừa hiện ra. Khi đăng meme, bạn có thể đăng ngửa ở thế gắt hoặc úp ở thế lì. Nhấn **Esc** hoặc bấm chuột phải để hủy trước khi xác nhận.
4. Bạn cũng có thể **bấm lá, chọn lệnh hiện ngay trên lá rồi bấm một ô sáng**. Khi chỉ còn một ô dùng được, game đặt luôn vào đó. Muốn chọn cả lệnh và ô cùng lúc, kéo chính nút lệnh vào ô sáng.
5. Nhìn **Lượt của bạn** hoặc **Lượt đối thủ** để biết ai đang đi. Khi thấy **Đến lượt bạn đáp trả**, game đang chờ bạn chọn dùng lá hoặc bỏ qua. Nút tròn bên phải sân luôn mang màu của người giữ lượt. Trỏ vào lá rồi bấm **Đọc toàn bộ** nếu lời hiệu ứng dài.
6. Đấu tự do bắt đầu bằng **Tung đồng xu**: chọn **Mặt mèo** hoặc **Đuôi mèo**, ai có mặt nằm trên thì được chọn đi trước hay đi sau. Mỗi bên có 5 phút suy nghĩ, đầu mỗi lượt được cộng lại một phần, hết giờ là thua. Nếu đi đầu, sau khi ra bài hãy bấm **Kết thúc lượt**. Từ lượt 2, khi đến lượt bạn, chọn **Vào khẩu chiến**. Kéo meme thế gắt đến meme địch. Khi sân bên kia trống meme, kéo đến linh thú dưới thanh Fan để đánh trực tiếp. Hạ Fan đối thủ từ 8.000 về 0 để thắng.
7. Sau ván, vào **Ván đã chơi** ở sảnh. Dùng **←** và **→** để xem lại từng nước. Ván LAN không được ghi lại.

## Nhường chỗ một meme

Nếu trên sân có ba meme và bạn muốn đăng một meme độ hot 5, hãy bấm lá trên tay rồi chọn **Triệu hồi nhường chỗ** ngay trên lá. Dòng **Chọn meme nhường chỗ** hiện ra. Bấm meme bạn muốn dùng để đánh dấu, rồi bấm lần nữa để chốt. Hai meme còn lại ở lại sân. Nếu sân chỉ có vừa đủ meme phải nhường, game không hỏi thêm: những meme sẽ mất sáng viền và ghi **Nhường chỗ** ngay khi bạn mở lệnh.

- Bấm chuột phải vào một lá để đọc. Khi đã đánh dấu, bấm meme khác để đổi. Bấm **Chọn lại** để bỏ lệnh và chọn từ đầu, chưa mất meme nào.
- Nếu cần hai meme, bạn phải tự chọn cả hai. Số cạnh câu hỏi cho biết đã chọn mấy lá: **1/2** nghĩa là còn thiếu một meme.
- Khi cần chọn vị trí, dòng **Chọn một ô sáng** hiện ra. Bấm một ô sáng để chốt nước.
- Với Cắt ghép hoặc Kịch bản, kích hoạt đúng bản phép ở tay hay trên sân trước. Khi phép có hiệu lực, game mới hỏi meme đích và nguyên liệu. Nếu phép bị chặn, nguyên liệu vẫn còn nguyên.

## Đọc luồng rep

Viền vàng báo lá có hiệu ứng dùng được ngay. Viền xanh báo bạn có thể gọi, úp hoặc đánh. Khi bảng **Xem luồng rep** hiện bên phải, bấm vào đó để đọc từng lá. Bấm **Về bàn đấu** để trở lại đúng nước đang chờ. Chọn **Không đáp trả** để bỏ qua cơ hội này. Luồng bắt đầu giải quyết khi **hai bên liên tiếp bỏ qua**. Nếu có thêm lá kích hoạt, hai bên lại có cơ hội đáp trả.

Trong ván tự do, bấm **Đáp trả** ở góc dưới bên phải để đổi chế độ. **Tự động** hỏi khi có lá dùng được, trừ lúc hết pha và ngay sau nước đi của chính bạn nếu bỏ qua không mất gì. **Luôn hỏi** cho bạn cơ hội đáp cả lúc hết pha. **Không hỏi** tự bỏ qua các lần đáp sau. Đổi chế độ vẫn giữ câu hỏi đang mở. Ván mới trở về **Tự động**.

### Vì sao Cà khịa không làm bạn mất 700 Fan?

Trong một bài học, mở **Tạm dừng → Danh sách bài → Nâng cao → Bài 13**. Chọn **Vào bài học** hoặc **Tập lại bài này**. Nếu đang ở màn tổng kết, bạn có thể chọn thẳng **Nâng cao**.

Đối thủ dùng **Cà khịa** (1). Bấm **Kích hoạt** để dùng **Phản Đối!** (2). Đối thủ cũng dùng Phản Đối! (3). Mở **Xem luồng rep** để đọc ba lá rồi bấm **Về bàn đấu**. Bấm **Kích hoạt** lần nữa để dùng Phản Đối! thứ hai của bạn (4).

**Giải quyết từ 4 về 1.** Lá 4 chặn lá 3 nên lá 2 vẫn chặn được Cà khịa. Bạn còn đủ 8.000 Fan. Trong bài học, game đợi bạn đi đúng nước mẫu. Trong ván tự do, bạn có thể giữ bẫy cho lần sau.

Bấm một lá lúc đang lập hoặc giải luồng rep để tạm dừng và đọc hiệu ứng. Đóng phần chi tiết để trở lại đúng rep đó. Sau khi giải xong, bấm **Đã giải luồng rep** ở bên phải bàn để xem nguyên nhân.

Mở **Nhật ký** rồi bấm dòng ghi **Luồng rep** để phân biệt **Bị vô hiệu** (lá khác vô hiệu nó), **Đã bị chặn** (gặp lá chắn không vỡ), **Không xử lý được** (thường vì đích không còn hợp lệ) và **Ván đấu đã kết thúc** (chưa kịp xử lý). **Chuyển động → Giảm** tắt phim luồng rep nhưng vẫn giữ nhật ký.

Từ sảnh, bạn cũng có thể chọn **Xem triệu hồi → Khẩu chiến và đáp trả → Tập đáp trả** để mở thẳng bài 13.

## Tra cứu ngay trên bàn

- Trong **Trạng thái sân**, chọn meme ngửa để so chỉ số **Gốc** và **Hiện tại**. Mục **Giới hạn và hiệu ứng** cho biết vì sao meme chưa thể đánh. Bấm tên lá làm thay đổi chỉ số để đọc hiệu ứng của nó. Phần tăng giảm không còn gắn với lá nào có dòng riêng, ghi **Đã giải xong**.
- Trong **Nhật ký**, bấm mũi tên ở cuối dòng để mở **Nguyên liệu đã dùng** và xem từng lá đến từ tay hay từ ô nào trên sân.
- Khi đấu với máy, **Tạm dừng → Xem bộ của bạn** hiện bộ chính và xưởng chế lúc vào trận, không theo thứ tự rút.

## Điều chỉnh cho dễ chơi

Để tắt rung và rút ngắn hoạt ảnh ngay khi đấu với máy, chọn **Tạm dừng → Giảm chuyển động**. Trong ván với bạn, mở **Phòng LAN** hoặc **Internet** rồi bật **Giảm chuyển động**. Lựa chọn chỉ thay đổi màn hình của bạn và được lưu cho các ván sau.

Mở **Cài đặt** ở góc trên bên phải sảnh. Trong trận với máy, bạn cũng có thể vào **Tạm dừng → Cài đặt**.

- Trong **Trận đấu → Cỡ chữ hiệu ứng**, chọn **Thường (18)**, **Lớn (21)** hoặc **Rất lớn (24)**. Hàng **Giới hạn giờ với máy** tắt hoặc bật đồng hồ khi đấu với máy. Bạn cũng có thể bật **Gợi ý trên bàn**, chỉnh **Rung bàn** hoặc chọn **Chuyển động → Giảm** để tắt rung và rút gọn hoạt ảnh.
- Từ sảnh, vào **Linh thú** để xem bạn đồng hành. Mở **Bộ chủ đề** để xem trang trí của bộ bài đang chọn và số Cá khô còn lại.
- Chọn **Dùng trọn bộ** để phối cùng chủ đề. Muốn đổi một chi tiết, chọn sân, bọc bài, linh thú, bệ, mộ, khu loại hoặc ảnh sảnh rồi bấm **Dùng riêng món**. Thắng máy để kiếm Cá khô. Với món cần mở, đọc yêu cầu thắng tập hoặc kiểm tra phí rồi xác nhận **Mở và dùng**. Chỉ tính phí những món còn thiếu.
- Khi dùng mộ Popcat, rê chuột vào mèo để xem lá trên cùng. Bấm vào mèo để mở danh sách. Nếu game báo đang chờ ghi thưởng, hãy về sảnh và kiểm tra lại số Cá khô trước khi đổi phiên bản.
- Trên sân, bạn có thể bấm vào linh thú. Nếu bảng thông tin che mất một góc, bấm nút **Tạm dừng** ở góc trên bên trái rồi chọn **Góc toàn sân**. Bấm **Trở về sân** để hiện lại các bảng. Âm thanh và phản ứng khi bấm chỉ phát trên máy của bạn.
- **Âm thanh** có thanh riêng cho âm lượng tổng, nhạc và hiệu ứng. Bấm **Lật bài** để nghe thử.
- **Hiển thị** cho phép chỉnh kích thước cửa sổ, chất lượng đồ họa và giới hạn FPS. Nhấn **F11** để đổi chế độ toàn màn hình.

## Mở gói và chế lá

Ở sảnh, chọn **Sổ sưu tầm**. Trong bản thử, thắng một ván tự do mới với máy hoặc thắng lần đầu một tập sẽ nhận 50 Cá khô. Bạn vẫn có thể chơi mọi bộ mẫu ngay từ đầu.

1. Vào **Gói bài**, chọn một chủ đề rồi xem **Danh sách lá** và **Tỉ lệ rút**. Gói lẻ có 8 lá, giá 100 Cá khô. Hộp 10 gói có 80 lá, giá 1.000 Cá khô. Bấm **Kiểm tra và mở** để xem số dư dự kiến. Bạn có thể hủy ở bước này.
2. Bấm **Xác nhận mở** để lưu lá vào sổ. Chọn **Xé gói** để lật từng lá hoặc **Lật cả gói**. Bạn có thể xem thẳng tổng kết. Nếu thoát giữa chừng, mở mục **Đã mở** để xem lại miễn phí.
3. Ở **Thẻ của tôi**, chọn **Có thể rã**. Chọn lá, kiểm tra lớp in và số lượng trước khi xác nhận **Phân rã**. Bạn giữ được mọi bản tặng. Ba bản Giấy mộc cùng bậc cho 30 Mực in, đủ chế một lá cùng bậc.
4. Lọc theo bậc vừa nhận mực, chọn **Còn thiếu**, chọn lá muốn có rồi bấm **Chế lá**. Khi đang lọc lá còn thiếu, lá vừa chế sẽ chuyển sang danh sách **Đã có**.

Nếu sổ vừa thay đổi trong cửa sổ khác, hãy xem lại số dư và chọn lại. Khi game báo đã ghi giao dịch nhưng chưa đọc lại được, hãy tải lại sổ và kiểm tra mục **Đã mở** trước khi mở thêm.

## Thử một bộ khác

- Vào **Đấu tự do → 4 bộ đủ ảnh**. Thử Mèo Meme đấu với Ai Hỏi ở mức **Tập sự**. Bốn bộ này đã được đối chiếu cả hình và nguồn. Muốn theo cốt truyện, chọn **Chơi cốt truyện** ở sảnh.
- Vào **Đấu tự do → 35 bộ mẫu**, chọn bộ của bạn rồi bấm **Học cách đánh**. Mở Bộ Tộc Mixi để tập lượt mở màn đưa Bảnh Ơi ra sân, hoặc chọn Chicken Gang để tập gọi Sangtraan Phán Xét Bạn. Tự đổi nước, xem xưởng chế hoặc chơi tiếp có thể gặp những lá còn chờ ảnh.
- Ở **Bộ của bạn**, chọn một trong **4 bộ đủ ảnh** rồi bấm **Chỉnh bộ trong kho bài**. Chọn **Rút thử 5 lá** và **Rút lại** để so các tay mở đầu. Để trở lại bộ cá nhân, mở **35 bộ mẫu** rồi bấm **Chỉnh bộ trong kho bài**.
- Trong **Kho bài**, bấm kính lúp hoặc **Ctrl+F** rồi thử tìm “rút 1 lá”. Nhấn **Esc** để rời ô tìm kiếm, **F** để ghim lá đang xem. Hai thẻ **Meme tĩnh** và **Meme GIF** tách riêng hai tộc meme. Chọn **Xem trên sân** để xem ví dụ của lá đó.
- Chọn **Sửa bộ → Tủ bộ bài** để mở bộ khác hoặc tạo bộ trống. **Chờ ảnh** tính từng bản của lá trong cả bộ chính và xưởng chế. Bộ chính có từ 40 đến 60 lá, xưởng chế tối đa 15 lá. Bấm **Lưu bản sao** để giữ bộ cũ.
- Chọn **Xem triệu hồi → Remix** để xem cảnh gọi Deadline Vô Tận. Muốn xem hết cảnh, vào **Cài đặt → Trận đấu** và chọn **Đầy đủ** cho cả **Chuyển động** và **Triệu hồi 2D**.
- Chọn **Kho bài → Phóng to**. Bấm ngắn để lật hoặc giữ và kéo chuột lên xuống, sang trái, sang phải để soi mặt thẻ. R có tên bạc, SR có ánh lam và UR có viền cầu vồng. Chọn **Chuyển động → Giảm** nếu bạn chỉ muốn soi bằng tay.
- Trong **Kho bài**, tìm “Kẻ Nhảy Múa” hoặc “Vũ Công Người Brazil” để thấy X1–X5. Tên cũ có thể gõ không dấu. **Ricardo Milos** còn trả về Phép Đạo Cụ US18.
- Bấm **Xem triệu hồi → Xem Phá Đảo** để xem đủ năm mặt gốc của Vũ Công Người Brazil. Trong trận thật, bạn cần đủ năm mã X1–X5 trên tay cùng lúc.
- Muốn ghép clip thật, chọn **Xem triệu hồi → Clip X1 của bạn**. Gói này không kèm video cá nhân. Bạn có thể mở MP4 có sẵn trên máy, dừng ở đúng nhịp ra đòn rồi chọn **Áp dụng và xem**. Tiếng clip chỉ bật khi bạn chọn.

## Đấu với bạn

1. Hai máy Windows giải nén cùng bản, dùng chung mạng riêng. Mỗi người vào **Linh thú** để chọn bạn đồng hành, sau đó vào **Đấu với bạn** chọn bộ. So tám ký tự sau chữ **BẢN** trên hai máy. Để xem đủ ảnh, cả hai cùng dùng nhóm 4 bộ.
2. Chủ phòng chọn **Tạo phòng**, chọn đúng Wi-Fi hoặc Ethernet rồi bấm **Tạo phòng LAN**. Sao chép lời mời và gửi riêng cho bạn.
3. Khách chọn **Vào phòng**, dán nguyên dòng bằng **Ctrl+V**. Mỗi ván đều tung xu. Người thắng chọn đi trước hoặc đi sau. Giữ cả hai game mở tới khi cả hai bên thấy kết quả. Sau khi nối lại, chờ bàn cập nhật rồi cùng mở **Phòng LAN** để đối chiếu **Ván**, **Lượt** và **Mã bàn**. Nếu mất kết nối, xem mục **Đấu LAN trên hai máy** trong **Choi-ngay.html**. Không cần mở cổng ra Internet.

## Tra cứu và gửi tư liệu

| Tệp bên cạnh game | Việc bạn có thể làm |
| --- | --- |
| [Luật chơi](LUAT.md) | Xem điều kiện thắng, cách gọi meme, cách đáp trả và xử lý khẩu chiến. |
| `Bo-bai.html` | Tra mã in, xem từng bộ và những lá phối hợp. |
| `Doi-chieu-meme.html` | Xem bằng chứng, ghi góp ý và xuất ra tệp riêng. |
| `Gom-anh.html` | Lấy danh sách đã đánh số, kiểm trước ảnh và gửi chung một ZIP. Có thể bỏ qua số chưa tìm thấy. |

Các trang hướng dẫn mở được ngoại tuyến. Những đường dẫn đến tư liệu bên ngoài cần kết nối Internet.
