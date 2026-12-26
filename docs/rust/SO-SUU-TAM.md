# Sổ sưu tầm · Dữ liệu thử của Vòng 5

## Người chơi nhận được gì

Bản thử cho **50 Cá khô** khi thắng một ván tự do với máy. Chơi lại đúng lượt chia chỉ tính một lần. Mỗi chương thắng lần đầu cũng thưởng 50 Cá khô. Bốn chương đầu kèm lần lượt bộ Mèo Meme, Ai Hỏi, Đấu Đồ và Phong Ấn đủ ảnh. Các bản tặng giữ nguyên trong sổ. Giá và phần thưởng này là đề xuất tạm để thử đường lưu. Quay lại xem băng, tập nước, LAN và trận chưa kết thúc đều không tạo thu nhập.

Tiền chỉ do chơi. Mực in thu được khi phân rã được giữ riêng theo bậc N, R, SR và UR. Không có mua bằng tiền thật hoặc chuyển đổi giữa hai loại điểm. Các bộ và quyền chơi sẵn có giữ nguyên. Sổ chưa dùng để chặn lá trong trình ghép bộ.

## Bảng có thể điều chỉnh

[AlbumPolicy.json](../../unity/MemeDuel/Assets/Resources/AlbumPolicy.json) là tệp nguồn. Unity đóng tệp vào Resources. Đổi tệp rồi dựng lại, không cần sửa hàm bốc. Đợt đầu dùng 94 lá thuộc bốn bộ đã duyệt ảnh, chung một kho và bốn gói theo chủ đề. Các lá còn lại chờ duyệt bậc. Mỗi mã phải có luật, có đối chiếu ảnh và đang mở. Không tạo lá. Mã ổn định trong bản lưu là `original.id`. Lưu nguyên bậc tại lúc nhận. `groups[].power` là bậc sức mạnh tạm phục vụ sổ, độc lập với `PrintInfo.rarity` của lớp trang trí cũ. `coat` của từng bản in có ba mức Giấy mộc, Ánh tơ, Vân sao. Sổ chưa thay hình trên bàn.

Số liệu do Claude chuyển ngày 26/12 đang chờ đối chiếu. Tổng mỗi hàng cân nặng là 10.000. Các giá trị dưới đây chỉ mô tả cấu hình hiện tại.

| Vị trí trong lượt mở | N | R | SR | UR |
| --- | ---: | ---: | ---: | ---: |
| Lá 1 đến 7 | 55% | 35% | 7,5% | 2,5% |
| Lá cuối mỗi gói lẻ | 0% | 90% | 7,5% | 2,5% |
| Lá cuối của hộp 10 gói | 0% | 0% | 80% | 20% |
| Lá cuối hộp đã có bảo đảm | 0% | 0% | 0% | 100% |

- 100 Cá khô mỗi gói. Chỉ cho mở một gói hoặc nguyên hộp mười gói. Với gói theo chủ đề, bốn ô đầu bốc từ kho chung và bốn ô sau từ danh sách riêng. Bốc bậc trước rồi chọn đều giữa các lá cùng bậc trong nhóm được phép.
- Hộp không có UR thì hộp kế tiếp của cùng loại hưởng bảo đảm. Mở lẻ không tạo hay xóa bảo đảm. Hộp đã hứa vẫn trả UR ở ô cuối ngay cả khi bốc được UR trước ô đó.
- Giấy mộc, Ánh tơ, Vân sao có tỷ lệ 90%, 10%, 0% ở N/R và 90%, 9%, 1% ở SR/UR. Chế một lá dùng 30 Mực in đúng bậc. Phân rã nhận lần lượt 10, 15 và 30. Bản tặng và bản tự kiếm của cùng một lá, cùng bậc, cùng lớp in có thể ở cùng chồng nhưng chỉ số bản tự kiếm được phân rã.
- Đổi chính sách cần tăng `table`. Giữ mã gói khi chỉ chỉnh tỷ lệ để lời hứa cũ còn hiệu lực. Tên mới có bản dịch trong `arena/data/i18n/album-ledger.json`.

## Ghép vào giao diện

Từ mã máy khách, lấy `CardAlbum.Read()` khi vào màn, giữ `revision` của ảnh chụp. Gọi `Open(packKey,quantity,revision)`, `Salvage(id,power,coat,quantity,revision)`, `Craft(id,revision)` hoặc `Unlock(prices,revision)` sau xác nhận. Đọc lại khi thành công hoặc gặp sổ vừa đổi ở cửa sổ khác. Hiện đã nối thưởng vào ván thật và chuẩn bị giao diện lập trình cho mở gói, lịch sử, phân rã và chế. Chưa có màn mở gói hoàn chỉnh. Phần trang trí dùng chung ví ở C5.

`collection.json` nằm trong hồ sơ cùng `player.json`. Mỗi thao tác khóa riêng sổ, đọc lại, kiểm phiên, đổi số dư và vật phẩm trong một lần thay tệp. Trước khi ghi, kiểm chồng, giá, lịch sử và bảo đảm. Khi tệp chính hỏng, Journal đọc bản dự phòng và giữ tệp hỏng khi ghi lần sau. Nếu cả hai hỏng thì báo lỗi, giữ nguyên. Kết quả ván được ghi trước. Khi đọc lại kết quả hợp lệ, khoản chưa ghi được thử lại theo cùng biên nhận. Một lần đọc lại không trả thưởng hai lần.

Đây là sổ cục bộ. Giới hạn mỗi tệp của Journal là 4 MiB. Lịch sử giữ đủ các lần mở, chưa phân trang trên đĩa. Chạm giới hạn thì từ chối ghi, không tự xóa lịch sử. Trước khi phát hành dài hạn cần phân trang và thử di chuyển hồ sơ lớn. Chưa có đồng bộ tài khoản hay đối chiếu ví qua mạng.

## Kiểm

- `./scripts/arena/check-collection.ps1` dùng Roslyn đi kèm Unity, chạy mã giao dịch và Journal thật trong thư mục thử. Thay hai lời gọi JsonUtility bằng System.Text.Json cho kiểm ngoài Player. Quét các ngưỡng tỷ lệ, nhận lại, tranh chấp hai cửa sổ, bảo đảm gói, tệp chỉ đọc, phục hồi và cả hai tệp cùng hỏng.
- `node scripts/arena/languages.mjs --unity` kiểm bản dịch, ký tự và gói dữ liệu.
- Trong ca được dùng game, chạy `./scripts/arena/check-player.ps1 -Player <đường-dẫn> -Scenario ledger -Label <nhãn-mới>`. Lượt này thắng thật chương đầu, thử đọc lại, sau đó cấp các biên nhận giả lập riêng trong hồ sơ QA để thử cả hộp với JsonUtility thật. Xem `ledger.log`.
