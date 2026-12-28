# Âm thanh trong game

Chủ dự án nghe bộ mẫu 1 và duyệt ngày 26/12/2026: cả bốn bài nhạc lấy **Mẫu A**, cả 27 dòng tiếng động đều **Lấy**. Game phát đúng các bản đó. So với trang nghe thử chỉ có ba thay đổi: mọi tiếng động to thêm cùng một mức, nhạc về đúng độ to của nhạc cũ, và tiếng tung xu tách làm hai ở chỗ lặng để tiếng rơi khớp với đồng xu.

## Nhạc

| Lúc | Bài |
| --- | --- |
| Sảnh và mọi màn ngoài trận | `nhac-sanh` |
| Trong trận | `nhac-tran` |
| Một bên còn 2000 LP trở xuống; thôi khi cả hai trên 3000 | `nhac-cang` |
| Trận cuối của mùa truyện | `nhac-boss`, giữ tới hết trận |
| Cảnh thắng Vũ Công Người Brazil | `nhac-vu-cong`, 9,65 giây, cắt đúng nhịp của cảnh |

Luật chọn bài nằm ở `TuneFor` trong [DuelAudio.Files.cs](../../unity/MemeDuel/Assets/Scripts/Sound/DuelAudio.Files.cs) và `FollowMusic` trong [DuelClient.cs](../../unity/MemeDuel/Assets/Scripts/Client/DuelClient.cs).

## Tiếng triệu hồi

Mỗi cách triệu hồi một tiếng riêng, làm sau góp ý ngày 26/12/2026 rằng dùng chung một tiếng nghe nhàm. Bộ này và `nhac-vu-cong` **chưa được chủ dự án nghe duyệt**. Nguồn: `mau-1/tieng/trieu_hoi/build.py`.

| Cách | Cảnh lớn | Không có cảnh lớn |
| --- | --- | --- |
| Triệu hồi thường | `goi-boss` (cấp 7 trở lên) | `goi-thuong`, ba bản thay nhau |
| Triệu hồi tế | `goi-boss` (cấp 7 trở lên) | `goi`, hai bản |
| Triệu hồi đặc biệt | `goi-db-lon` (cấp 7 trở lên) | `goi-dac-biet`, ba bản |
| Triệu hồi lật | không có | `lat-len`, ba bản |
| Cắt ghép (fusion) | `dung-hop` | `dung-hop-ngan` |
| Kịch bản (ritual) | `nghi-le` | `nghi-le-ngan` |
| Remix (synchro) | `dong-bo` | `dong-bo-ngan` |
| Xếp chồng (xyz) | `xep-chong` | `xep-chong-ngan` |
| Lập group (link) | `lien-ket` | `lien-ket-ngan` |

- Cú chạm nằm ở 0,96 giây trong tệp cảnh lớn và 0,22 giây trong tệp ngắn. Tệp `-ngan` soạn riêng, giữ một nét nhận ra của tệp lớn: cắt ngắn từ tệp lớn thì năm tiếng nghe gần như nhau (đo được 0,25).
- Mọi tiếng triệu hồi dùng chung một kênh: lá sau tới thì tiếng lá trước nhường, không chồng lên nhau.
- Luật chọn tiếng là `Arrival` trong `DuelAudio.Files.cs`. `mau-1/tieng/do_khac.py <thư mục>` đo độ khác nhau giữa các tiếng.

**Làm lại ngày 27/12/2026.** Chủ dự án chê bộ cũ nghe "đần". Đo ra thì tiếng cũ gần như không có trầm (0–5% năng lượng dưới 120 Hz) và có tiếng dồn tới 90% năng lượng vào ba nốt, nên nghe như chuông báo. Bộ mới ở `mau-1/tieng/trieu_hoi_2` (kho ảnh và âm riêng): không giai điệu, có đoạn dồn, một nhịp nín, cú đập nhiều lớp rồi đuôi vụn. `kiem.py` ở cùng thư mục kiểm trầm từ 42%, nốt không quá 22%, nhịp nín sâu ít nhất 28 dB. Thêm `vot-ra` cho lúc nhân vật GIF bật khỏi lá. Bộ này **chưa được chủ dự án nghe duyệt**.

## Tiếng vào trận

`vao-tran` phát khi lá bài bắt đầu lao ra che màn hình, `mo-san` phát khi lỗ tròn mở ra mặt bàn, tiếng khai trận (`start`) đợi tới lúc chia bài. Gió trong `vao-tran` tự tắt dần, nên chờ lâu hay mau đều không bị cắt cụt. Nguồn: `mau-1/tieng/vao_tran`. **Chưa được chủ dự án nghe duyệt.**

## Tiếng meme

Bốn tiếng `m-doong`, `m-xuoc`, `m-quac`, `m-coi` dùng chung một kênh và cách nhau ít nhất 8 giây; riêng tiếng còi luôn được phát.

| Tiếng | Lúc |
| --- | --- |
| `m-doong` | Lá từ 3000 tấn công hoặc từ cấp 8 ra sân bằng cảnh lớn, mỗi lá một lần mỗi trận |
| `m-xuoc` | Hiệu ứng của một lá như vậy bị vô hiệu |
| `m-quac` | Bên tấn công tự mất LP vì đòn của mình |
| `m-coi` | Đòn kết liễu |
| `m-meo` | Đánh thẳng vào bên có linh thú Mướp (theo đòn đánh, không tính 8 giây) |

## Đổi một tiếng

1. Chỉnh nguồn trong `E:\MemeDuel\assets\audio` rồi chạy `dong_goi.py` ở thư mục `game` để ghi lại tệp WAV và `arena/assets/sounds.json`.
2. `node scripts/arena/audio.mjs` chép bộ âm vào Unity và từ chối tệp khác bản đã ghi. `build.ps1` tự chạy bước này.
3. `check-player.ps1 -Scenario sounds` kiểm từng tiếng, từng bài và mốc khớp với hình.

Tiếng nào chưa có tệp thì bộ tổng hợp nhỏ trong `DuelAudio.cs` vẫn phát: rê chuột, mở trận, mất hiệu ứng, linh thú khác Mướp và đồ trang trí.

Ghi công và giấy phép: [AM-THANH.txt](../../arena/assets/AM-THANH.txt), được chép vào thư mục `Licenses` của bản chơi và nhắc ở Cài đặt, thẻ Âm thanh.

## Vòng 5 · Nghe thử và nhịp trong trận

Trong Cài đặt → Âm thanh, dùng ↑ ↓ để chọn thanh, ← → để thay đổi 5 điểm phần trăm và giữ Shift để thay đổi từng điểm. Phím M tắt hoặc bật lại toàn bộ mà giữ ba mức âm. Các phím 1, 2, 3 phát mẫu lật bài, triệu hồi và va chạm. Có thể tạm dừng trận để thử. Mẫu dừng khi đóng thẻ.

Tiếng thao tác và nghe thử đi riêng với tiếng trong trận. Đổi tốc độ hoặc tạm dừng trận giữ nhịp của tiếng thao tác. Khi đánh trực tiếp ở tốc độ thường, gọi tiếng lấy đà trước điểm chạm 300 ms và tiếng trúng đòn trước 190 ms để phần mạnh của hai mẫu đến đúng nhịp. Khi giảm chuyển động, phát cú chạm ngắn thay cho phần lấy đà dài. Đổi cảnh hoặc xem lại phải dừng tiếng đã thuộc cảnh cũ. Tệp nhạc và mẫu gốc giữ nguyên.

Tiếng úp lá gõ lúc lá chạm ô. Lá rút đầu lượt có tiếng rút riêng, sau tiếng đổi lượt. Khi giảm chuyển động, các tiếng này phát ngay vì không có đường bay để chờ. Tiếng mất điểm (`mat-diem`) được nối thêm nhịp tích lúc nạp để cú chốt rơi đúng lúc số dừng, tệp gốc không đổi. Nhạc giữ ở mức hạ từ tiếng gọi của cảnh lớn tới lúc lá chạm bàn, và từ đòn kết liễu tới lúc sân sụp. Đổi loa hay tai nghe thì mọi tiếng được nạp lại và nhạc bắt đầu lại từ đầu bài.

- Chạy `check-player.ps1 -Scenario feedback` để kiểm bàn phím, nghe thử, tạm dừng, tốc độ và nhịp đòn. Dùng nhãn hồ sơ mới ở mỗi lượt.
- Chạy `-Scenario controls`, `-Scenario sounds`, `-Scenario settings` và `-Scenario toss` để kiểm riêng lựa chọn, âm thanh, thanh chỉnh và tung xu.
- Chạy `-Scenario movie -Take feedback` để ghi hình và tiếng. Đo theo khung trong tệp chương, đối chiếu WAV và MP4. Xem thêm [cách mô tả lỗi hình và tiếng](REFRAME-AM-HINH.md).
