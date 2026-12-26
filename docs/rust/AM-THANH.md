# Âm thanh trong game

Chủ dự án nghe bộ mẫu 1 và duyệt ngày 26/12/2026: cả bốn bài nhạc lấy **Mẫu A**, cả 27 dòng tiếng động đều **Lấy**. Game phát đúng các bản đó. So với trang nghe thử chỉ có ba thay đổi: mọi tiếng động to thêm cùng một mức, nhạc về đúng độ to của nhạc cũ, và tiếng tung xu tách làm hai ở chỗ lặng để tiếng rơi khớp với đồng xu.

## Nhạc

| Lúc | Bài |
| --- | --- |
| Sảnh và mọi màn ngoài trận | `nhac-sanh` |
| Trong trận | `nhac-tran` |
| Một bên còn 2000 LP trở xuống; thôi khi cả hai trên 3000 | `nhac-cang` |
| Trận cuối của mùa truyện | `nhac-boss`, giữ tới hết trận |

Luật chọn bài nằm ở `TuneFor` trong [DuelAudio.Files.cs](../../unity/MemeDuel/Assets/Scripts/Sound/DuelAudio.Files.cs) và `FollowMusic` trong [DuelClient.cs](../../unity/MemeDuel/Assets/Scripts/Client/DuelClient.cs).

## Tiếng meme

Bốn tiếng `m-doong`, `m-xuoc`, `m-quac`, `m-coi` dùng chung một kênh và cách nhau ít nhất 8 giây; riêng tiếng còi luôn được phát.

| Tiếng | Lúc |
| --- | --- |
| `m-doong` | Lá từ 3000 tấn công hoặc từ cấp 8 ra sân bằng cảnh lớn, mỗi lá một lần mỗi trận; hoặc bên đang kém từ 2000 LP vượt lên |
| `m-xuoc` | Hiệu ứng của một lá như vậy bị vô hiệu |
| `m-quac` | Bên tấn công tự mất LP vì đòn của mình |
| `m-coi` | Đòn kết liễu |
| `m-meo` | Đánh thẳng vào bên có linh thú Mướp (theo đòn đánh, không tính 8 giây) |

## Đổi một tiếng

1. Chỉnh nguồn trong `E:\MemeDuel\assets\audio` rồi chạy `dong_goi.py` ở thư mục `game` để ghi lại tệp WAV và `arena/assets/sounds.json`.
2. `node scripts/arena/audio.mjs` chép bộ âm vào Unity và từ chối tệp khác bản đã ghi. `build.ps1` tự chạy bước này.
3. `check-player.ps1 -Scenario sounds` kiểm từng tiếng, từng bài và mốc khớp với hình.

Tiếng nào chưa có tệp thì bộ tổng hợp nhỏ trong `DuelAudio.cs` vẫn phát: rê chuột, mở trận, mất hiệu ứng, linh thú khác Mướp, đồ trang trí và nhạc cảnh Vũ Công Người Brazil.

Ghi công và giấy phép: [AM-THANH.txt](../../arena/assets/AM-THANH.txt), được chép vào thư mục `Licenses` của bản chơi và nhắc ở Cài đặt, thẻ Âm thanh.
