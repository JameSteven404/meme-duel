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

1. Ở sảnh, bấm **Hướng dẫn chơi**. Trong bài đầu, bấm **Triệu hồi thường** cạnh **Where Banana** rồi chọn **Kết thúc lượt**. Trên màn tổng kết, chọn **Bài tiếp theo**.
2. Ở bài 2, đối thủ có 3.250 Điểm sống. Bấm nút tròn bên phải bàn rồi chọn **Vào Pha Chiến đấu**. Bấm **Where Banana** (2.000 Công), chọn **Tấn công** rồi bấm **Mèo Xoay Ú Ì Á** (300 Công). Đối thủ mất 1.700 Điểm sống, còn 1.550. Chọn **Mèo Trọc Bingus** rồi **Đánh trực tiếp** để kết thúc ván. Nhấn **H** để xem gợi ý và **F1** để mở luật chơi.
3. Trong **Pha Chính 1** hoặc **Pha Chính 2**, **kéo lá vào ô sáng rồi thả**. Chọn lệnh, chẳng hạn **Triệu hồi thường** hoặc **Úp quái ở thế thủ**. Nhấn **Esc** hoặc bấm chuột phải để hủy trước khi xác nhận.
4. Bạn cũng có thể **bấm lá, chọn lệnh hiện ngay trên lá rồi bấm một ô sáng**. Khi chỉ còn một ô dùng được, game đặt luôn vào đó. Muốn chọn cả lệnh và ô cùng lúc, kéo chính nút lệnh vào ô sáng.
5. Nhìn **Lượt của bạn** hoặc **Lượt đối thủ** để biết ai đang đi. Khi thấy **Đến lượt bạn đáp trả**, game đang chờ bạn chọn dùng lá hoặc bỏ qua. Nút tròn bên phải sân luôn mang màu của người giữ lượt. Trỏ vào lá rồi bấm **Đọc toàn bộ** nếu lời hiệu ứng dài.
6. Đấu tự do bắt đầu bằng **Tung đồng xu**: chọn **Mặt mèo** hoặc **Đuôi mèo**. Người đoán đúng chọn đi trước hay đi sau. Khi bật đồng hồ, mỗi bên có 5 phút suy nghĩ và được cộng thêm thời gian vào đầu mỗi lượt. Hết giờ là thua. Nếu đi trước, hãy ra bài rồi bấm **Kết thúc lượt**. Từ lượt 2, khi đến lượt bạn, chọn **Vào Pha Chiến đấu**. Kéo Quái ở thế công đến Quái của đối thủ. Nếu đối thủ không có Quái, kéo đến linh thú dưới thanh Điểm sống của họ để đánh trực tiếp. Đưa Điểm sống của đối thủ từ 8.000 về 0 để thắng.
7. Sau ván, vào **Ván đã chơi** ở sảnh. Dùng **←** và **→** để xem lại từng nước. Ván LAN không được ghi lại.

## Triệu hồi hiến tế

Mỗi lượt, bạn được Triệu hồi thường hoặc úp Quái từ tay một lần, trừ khi có hiệu ứng cho phép thêm. Quái Cấp 1–4 không cần hiến tế. Với Quái Cấp 5–6, bạn cần hiến tế một Quái trên sân. Từ Cấp 7 trở lên, bạn cần hiến tế hai Quái. Quái Nghi thức và Quái chỉ được Triệu hồi đặc biệt không thể ra sân theo cách này.

Ví dụ, bạn có ba Quái trên sân. Bấm Quái Cấp 5 trên tay rồi chọn **Triệu hồi hiến tế** để đặt ngửa ở thế công hoặc **Hiến tế và úp** để đặt úp ở thế thủ. Khi thấy **Chọn quái hiến tế**, bấm một Quái của bạn để đánh dấu, bấm lần nữa để chốt. Hai Quái còn lại vẫn ở trên sân.

- **Kiểm tra trước khi xác nhận lệnh.** Nếu sân chỉ có vừa đủ Quái, các lá sẽ bị hiến tế sáng viền và hiện chữ **Hiến tế**. Khi chỉ còn một lựa chọn hợp lệ, game có thể chọn luôn. Ở bài 4, bạn chỉ có **Mèo Xoay Ú Ì Á** để hiến tế.
- Bấm chuột phải để đọc lá. Bấm Quái khác để đổi lựa chọn. Khi còn nút **Chọn lại**, bạn có thể bỏ lệnh và chọn từ đầu.
- Nếu cần hai Quái, **1/2** nghĩa là còn thiếu một. Dù trên sân chỉ có hai Quái, bạn vẫn có thể phải chọn lá đầu tiên. Khi các ô Quái chính đã đầy, ít nhất một Quái hiến tế phải ở ô chính để nhường ô cho lá mới.
- Khi cần chọn vị trí, dòng **Chọn một ô sáng** hiện ra. Bấm một ô sáng để chốt nước.
- Trong các bài học về Triệu hồi Dung hợp và Triệu hồi Nghi thức, hãy kích hoạt lá Phép trên tay hoặc trên sân trước. Khi Phép có hiệu lực, bạn mới chọn Quái cần triệu hồi và nguyên liệu. Nếu Phép bị vô hiệu, bạn vẫn giữ nguyên liệu.

## Đọc Chuỗi

Viền vàng báo lá có hiệu ứng dùng được ngay. Viền xanh báo bạn có thể triệu hồi, úp hoặc tấn công. Bấm **Xem chuỗi** để đọc từng Mắt xích rồi **Về bàn đấu** để trở lại đúng nước đang chờ. Chọn **Không đáp trả** để bỏ qua cơ hội này. Nếu có thêm hiệu ứng kích hoạt, hai bên lại có cơ hội đáp trả. Khi **hai bên liên tiếp bỏ qua**, Chuỗi được giải quyết từ Mắt xích cuối về đầu.

Trong ván tự do, bấm **Đáp trả** ở góc dưới bên phải để đổi chế độ. **Tự động** hỏi khi có lá dùng được, trừ lúc hết pha và ngay sau nước đi của chính bạn nếu bỏ qua không mất gì. **Luôn hỏi** cho bạn cơ hội đáp cả lúc hết pha. **Không hỏi** tự bỏ qua các lần đáp sau. Đổi chế độ vẫn giữ câu hỏi đang mở. Ván mới trở về **Tự động**.

### Vì sao Cà khịa không làm bạn mất 700 Điểm sống?

Trong một bài học, mở **Tạm dừng → Danh sách bài → Nâng cao → Bài 13**. Chọn **Vào bài học** hoặc **Tập lại bài này**. Nếu đang ở màn tổng kết, bạn có thể chọn thẳng **Nâng cao**.

Đối thủ dùng **Cà khịa** (1). Bấm **Kích hoạt** để dùng **Phản Đối!** (2). Đối thủ cũng dùng Phản Đối! (3). Bấm **Xem chuỗi** để đọc ba Mắt xích rồi **Về bàn đấu**. Bấm **Kích hoạt** lần nữa để dùng Phản Đối! thứ hai của bạn (4).

**Giải quyết từ 4 về 1.** Mắt xích 4 vô hiệu Mắt xích 3 của đối thủ. Nhờ vậy, lá Phản Đối! ở Mắt xích 2 vẫn vô hiệu được Cà khịa. Bạn còn đủ 8.000 Điểm sống. Trong bài học, game đợi bạn đi đúng nước mẫu. Trong ván tự do, bạn có thể giữ Bẫy cho lần sau.

Bấm một lá khi đang lập hoặc giải quyết Chuỗi để tạm dừng và đọc hiệu ứng. Đóng phần chi tiết để trở lại đúng Mắt xích đó. Sau khi giải xong, bấm **Đã giải chuỗi** ở bên phải bàn để xem nguyên nhân.

Mở **Nhật ký** rồi bấm dòng ghi **Chuỗi** để phân biệt **Bị vô hiệu** (lá khác vô hiệu nó), **Đã bị chặn** (gặp lá chắn không vỡ), **Không xử lý được** (thường vì đích không còn hợp lệ) và **Ván đấu đã kết thúc** (chưa kịp xử lý). **Chuyển động → Giảm** tắt hoạt ảnh Chuỗi nhưng vẫn giữ nhật ký.

Từ sảnh, bạn cũng có thể chọn **Xem triệu hồi → Pha Chiến đấu và đáp trả → Tập đáp trả** để mở thẳng bài 13.

## Tra cứu ngay trên bàn

- Trong **Trạng thái sân**, chọn một Quái ngửa để so sánh Công và Thủ ở hai cột **Gốc** và **Hiện tại**. Mục **Giới hạn và hiệu ứng** cho biết vì sao Quái chưa thể đánh. Bấm tên lá làm thay đổi chỉ số để đọc hiệu ứng của nó. Phần tăng giảm không còn gắn với lá nào có dòng riêng, ghi **Đã giải xong**.
- Trong **Nhật ký**, bấm mũi tên ở cuối dòng để mở **Nguyên liệu đã dùng** và xem từng lá đến từ tay hay từ ô nào trên sân.
- Khi đấu với máy, chọn **Tạm dừng → Xem bộ của bạn** để xem Bộ bài chính và Bộ bài phụ lúc vào trận. Danh sách này không cho biết thứ tự rút.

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
- Vào **Đấu tự do → 35 bộ mẫu**, chọn bộ của bạn rồi bấm **Học cách đánh**. Mở Bộ Tộc Mixi để tập đưa Bảnh Ơi ra sân ngay lượt đầu, hoặc chọn Chicken Gang để tập triệu hồi Sangtraan Phán Xét Bạn. Khi đi nước khác, xem Bộ bài phụ hoặc chơi tiếp, bạn có thể gặp những lá còn chờ ảnh.
- Ở **Bộ của bạn**, chọn một trong **4 bộ đủ ảnh** rồi bấm **Chỉnh bộ trong kho bài**. Chọn **Rút thử 5 lá** và **Rút lại** để so các tay mở đầu. Để trở lại bộ cá nhân, mở **35 bộ mẫu** rồi bấm **Chỉnh bộ trong kho bài**.
- Trong **Kho bài**, bấm kính lúp hoặc **Ctrl+F** rồi thử tìm “rút 1 lá”. Nhấn **Esc** để rời ô tìm kiếm, **F** để ghim lá đang xem. Hai thẻ **Meme tĩnh** và **Meme GIF** tách riêng hai tộc meme. Chọn **Xem trên sân** để xem ví dụ của lá đó.
- Chọn **Sửa bộ → Tủ bộ bài** để mở bộ khác hoặc tạo bộ trống. Bộ bài chính có từ 40 đến 60 lá, Bộ bài phụ có tối đa 15 lá. Mục **Chờ ảnh** đếm từng bản của mỗi lá trong cả hai bộ. Bấm **Lưu bản sao** để giữ bộ cũ.
- Chọn **Xem triệu hồi → Đồng bộ** để xem cảnh triệu hồi **Deadline Vô Tận** (TG-E5). Muốn xem hết cảnh, vào **Cài đặt → Trận đấu** và chọn **Đầy đủ** cho cả **Chuyển động** và **Triệu hồi 2D**.
- Chọn **Kho bài → Phóng to**. Bấm ngắn để lật hoặc giữ và kéo chuột lên xuống, sang trái, sang phải để soi mặt thẻ. R có tên bạc, SR có ánh lam và UR có viền cầu vồng. Chọn **Chuyển động → Giảm** nếu bạn chỉ muốn soi bằng tay.
- Trong **Kho bài**, tìm “Kẻ Nhảy Múa” để thấy X1–X5: **Vũ Công Người Brazil**, **Vẫy Tay Phải**, **Vẫy Tay Trái**, **Đá Chân Phải** và **Đá Chân Trái**. Tên cũ có thể gõ không dấu. **Ricardo Milos** còn trả về Phép trang bị US18.
- Bấm **Xem triệu hồi → Xem Phá Phong Ấn** để xem đủ năm mặt gốc. Trong trận thật, bạn cần đủ năm mã X1–X5 trên tay cùng lúc.
- Muốn ghép clip thật, chọn **Xem triệu hồi → Clip X1 của bạn**. Gói này không kèm video cá nhân. Bạn có thể mở MP4 có sẵn trên máy, dừng ở đúng nhịp ra đòn rồi chọn **Áp dụng và xem**. Tiếng clip chỉ bật khi bạn chọn.

## Đấu với bạn

1. Hai máy Windows giải nén cùng bản, dùng chung mạng riêng. Mỗi người vào **Linh thú** để chọn bạn đồng hành, sau đó vào **Đấu với bạn** chọn bộ. So tám ký tự sau chữ **BẢN** trên hai máy. Để xem đủ ảnh, cả hai cùng dùng nhóm 4 bộ.
2. Chủ phòng chọn **Tạo phòng**, chọn đúng Wi-Fi hoặc Ethernet rồi bấm **Tạo phòng LAN**. Sao chép lời mời và gửi riêng cho bạn.
3. Khách chọn **Vào phòng**, dán nguyên dòng bằng **Ctrl+V**. Mỗi ván đều tung xu. Người thắng chọn đi trước hoặc đi sau. Giữ cả hai game mở tới khi cả hai bên thấy kết quả. Sau khi nối lại, chờ bàn cập nhật rồi cùng mở **Phòng LAN** để đối chiếu **Ván**, **Lượt** và **Mã bàn**. Nếu mất kết nối, xem mục **Đấu LAN trên hai máy** trong **Choi-ngay.html**. Không cần mở cổng ra Internet.

## Tra cứu và gửi tư liệu

| Tệp bên cạnh game | Việc bạn có thể làm |
| --- | --- |
| [Luật chơi](LUAT.md) | Xem điều kiện thắng, cách triệu hồi Quái, cách đáp trả và các bước trong Pha Chiến đấu. |
| `Bo-bai.html` | Tra mã in, xem từng bộ và những lá phối hợp. |
| `Doi-chieu-meme.html` | Xem bằng chứng, ghi góp ý và xuất ra tệp riêng. |
| `Gom-anh.html` | Lấy danh sách đã đánh số, kiểm trước ảnh và gửi chung một ZIP. Có thể bỏ qua số chưa tìm thấy. |

Các trang hướng dẫn mở được ngoại tuyến. Những đường dẫn đến tư liệu bên ngoài cần kết nối Internet.
