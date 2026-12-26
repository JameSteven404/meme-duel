# Đọc nhịp triệu hồi và đòn đánh

Đối chiếu từng tình huống trong [bảng trước khi chỉnh](TRIEU-HOI-TRUOC.md). Các thay đổi chỉ nằm ở phần trình bày. Không thay thứ tự lượt, vật liệu, kết quả, ảnh lá hay quyết định của máy.

## Đọc đến đâu, nghe đến đó

Bộ đếm chạy theo giây của sân. Bảng dùng khung quy ước ở 30 hình/giây, tính từ khi chính cảnh bắt đầu sau phản hồi. Thời gian thực của đoạn phim còn có lúc người chơi xem bài, nhập lệnh và tạm dừng. Các giá trị này dành cho lá tĩnh ở cảnh đầy đủ.

| Cảnh | Mở mặt | Giữ đọc | Hạ | Chạm |
| --- | ---: | ---: | ---: | ---: |
| Cắt ghép | 38 | 45 | 14 | 97 |
| Remix | 35 | 42 | 15 | 92 |
| Xếp chồng | 40 | 39 | 17 | 96 |
| Kịch bản | 44 | 49 | 18 | 111 |
| Lập group | 32 | 41 | 12 | 85 |
| Hai thang | 36 | 44 | 14 | 94 |
| Đặc biệt, cấp cao | 31 | 40 | 13 | 84 |
| Tế, cấp cao | 43 | 44 | 18 | 105 |

- Trên sân, thẻ ngoài nhỏ hơn, góc và tâm lệch nhau. Giữ thứ tự trái sang phải, chỉ đọc mặt đã công khai. Chữ cấp sao tách khỏi mép thẻ trong lúc gập. Ở Xếp chồng, bảng tên gọn còn hai dòng với hạng, mã và chỉ số hiện tại.
- Các điểm nhấn cho người xem biết nguồn và hướng di chuyển. Lúc đọc mặt, tia nền, hạt sáng và các vòng lặp không còn đè vào tranh. Hình tĩnh luôn giữ nguyên. Đoạn động của lá GIF vẫn dùng đồng hồ gốc.
- Hạ xuống có âm riêng theo động tác. Các bản dùng lại ba mẫu chạm bàn đã duyệt, điều chỉnh độ trầm, phần bật lại, thời gian tắt và thời gian hạ nhạc. Bản ngắn vẫn dùng một tiếng. Không phát thêm tiếng chạm vào chuỗi đó.

## Bốn mức đòn

| Tình huống | Dấu hiệu trên sân | Thời gian tới 95% năng lượng âm sau va |
| --- | --- | ---: |
| Hai lá chạm nhau | Vệt ngắn dọc trục lực, số ở bên bị mất điểm | 56–82 ms |
| Đánh thẳng đối thủ | Đỏ về phía đối thủ, nhả nhạc sớm | 121–137 ms |
| Bị đánh thẳng | Viền đỏ rộng, bàn nghiêng theo mức rung đã chọn | 170–191 ms |
| Một bên về 0 do đòn đánh ở chế độ đầy đủ | Dải báo thu vào rồi tắt trước va, viền lan cả sân đúng một lần | 296–337 ms |

Các khoảng trên đo với mẫu gốc riêng từng hiệu ứng đã xử lý, hai kênh lấy trung bình. Tính tổng bình phương từ 2 ms trước điểm chạm dự kiến. Đoạn lấy đà 190 ms vẫn giữ nguyên độ dài. Không đưa nhạc, tiếng trừ điểm, tiếng linh thú hoặc tiếng reo vào phép đo này. Không báo trước khi phản hồi chưa xong, khi hòa, thắng bằng Phong Ấn hoặc giảm chuyển động.

## Kiểm lại

1. Chạy `./scripts/arena/check-arrivals.ps1` bằng PowerShell 7. Thêm `-AudioRoot <thư mục WAV>` để đo thẳng trên năm mẫu nguồn. Kiểm hai kênh, mức đỉnh, vị trí va, đuôi âm, lặp lại cùng kết quả và sáu tốc độ khung ở bốn mức phát.
2. Chạy Player với `-Scenario impact`, `sounds`, `feedback`, `names`, `performance` và mỗi lần một nhãn QA mới. Kiểm đòn trúng hai bên, ba mức rung, giảm chuyển động, độ rõ tên chữ dài và thời điểm phát âm.
3. Quay `-Scenario movie -Take impact` hai lần trên hai bản dùng chung bộ dữ liệu và cấu hình. Dùng mốc cảnh và khung tiếp đất riêng của từng bên. So sánh nguyên tốc độ, cho người xem chọn nghe một bên tại một thời điểm. Xem thêm cảnh có tạm dừng và tua riêng để kiểm âm đi theo hình.

## Ba mốc dễ nghe nhầm khi xem nhanh

Hai phim 1.600 × 900 của mẫu A (`163d6981`, 2.798 hình) và B (`3bc7c68f`, 2.746 hình) dùng cùng thế bài, 20 chương, 30 hình/giây và âm gốc hai kênh 48 kHz. Đếm khung từ 0. Thời gian ở đây thuộc về phần trình diễn sau khi nước đi đã chốt. Trừ 15 hình chờ ở đầu chương triệu hồi. Giữ riêng đồng hồ của GIF.

1. Trong bảy lần gọi lớn, A chạm ở hình thứ 123 tính từ đầu mỗi chương. B chạm ở +121, +100, +113, +127, +108, +112 và +101. Dù đã khác tiếng, sáu lần cùng phủ một mạng nứt. Đoạn Xếp chồng trong B bắt đầu gom khi mới thấy đủ hai lá khoảng 0,06 giây.
2. Ván hòa có hai mộ mở đúng một lần cập nhật. Khớp tín hiệu với một mộ thấy mức tăng xấp xỉ 6 dB. Tiếng mở còn có thể trùm lên đầu tiếng hạ lá. Một lần cập nhật giờ chỉ phát một bản của cùng tiếng mở hoặc đóng. Khi hạ lá có nguyên liệu, cặp tiếng miệng mèo đi cùng giảm 8,9 dB ngay trong mẫu, dùng cho cả loa và phim.
3. Ở B, ba đòn làm vỡ lá mất khoảng 0,10 giây sau va để tách mảnh, số Fan cũng nhảy sau 0,10 giây. Chữ thua hiện sau 3,67 giây, khi sân vẫn còn đang sập. Kiểm bằng ảnh riêng cho hai dãy điểm, ô vỡ và nửa sân thua. Không dùng âm lượng để suy ra lúc chữ xuất hiện.

### Thay đổi sau B

Các mốc tham khảo lấy từ quan sát một lần từng cảnh của Claude, bản sửa 00:15 ngày 27/12. Sai số hình khoảng 0,05–0,2 giây. Bốn bản ghi tham chiếu đều câm. Chỉ đo và nghe âm của Meme Duel.

| Tình huống | B, giây | Mốc quan sát, giây | Đồng hồ mới ở tốc độ thường, giây |
| --- | ---: | ---: | ---: |
| Triệu hồi thường có lực | 0,62 | 0,50 | 0,56 |
| Đổi pha riêng | 0,12 | 0,80 | 0,78 |
| Đổi lượt | 1,24 | 1,40 | 1,34 |
| Quái lao tới quái | 0,54 | 0,75 | 0,72 |
| Va tới tách mảnh | 0,09–0,11 | 1,10 | 1,10 |
| Va tới đếm Fan thường | 0,10 | 1,20 | 1,20 |
| Va tới đếm Fan kết liễu | 0,10 | 1,10 | 1,10 |
| Va tới chữ kết liễu | 3,65 | 5,65 | 5,96 |
| Sân đã tối tới chữ | 0 | 1,50 | 1,50 |

- Lá tĩnh có trên hai nguyên liệu nhận thêm ba hình mỗi lá sau lá thứ hai, tối đa 12 hình, vào cột mở mặt của bảng đầu. Xếp chồng giữ cả hàng rồi mới thu vào. Tại ô đáp, hướng mũi tên, số cấp, số lớp hoặc hai nửa xoáy nhắc lại cách gọi bài. Chỉ cú tế hoặc đặt thẳng rất nặng để lại vết nứt nhỏ. Mảnh bay dành cho giao chiến.
- Từ bấm ô tới chạm, bốn cảnh Cắt ghép, Remix, Xếp chồng và Kịch bản ở B lần lượt dài 3,23 / 3,07 / 3,20 / 3,70 giây. Mốc quan sát 5,50 / 6,80 / 7,10 / 7,40 giây gồm những đoạn diễn riêng mà bản này chưa có. Cảnh hai thang trong bảng đầu là cấu hình dự phòng. Không lấy nó làm bằng chứng đã đo được cả chuỗi gọi nhiều lá. Phát động 0,92 giây cũng chưa gồm hỏi đáp của chuỗi.
- Đòn cuối vẫn di chuyển khi rung. Phần sập chuyển sang khoảng lặng rồi mới tới chữ. Đuôi nhạc hạ riêng, có đặt lại khi tua hoặc thoát. Chế độ giảm chuyển động và đường rút gọn giữ riêng. Kiểm ở 24, 30, 60, 75, 120 và 144 Hz, kèm các bước thời gian thưa của Player. Kết quả băng mới cần đọc từ dòng `STRIKE` và đo lại bằng ảnh thay vì coi đồng hồ thiết kế là khung đã thấy.
