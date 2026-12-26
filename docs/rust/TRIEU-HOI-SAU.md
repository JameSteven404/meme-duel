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
