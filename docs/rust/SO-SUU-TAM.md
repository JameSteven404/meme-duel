# Sổ sưu tầm · Giao diện và dữ liệu thử của Vòng 6

Từ sảnh, mở **Sổ sưu tầm** ở cạnh **Kho bài**. Kho bài quản lý bộ để chơi. Sổ theo dõi từng bản in đã nhận. [Hướng dẫn mở gói và chế lá](CHOI-NGAY.md#mở-gói-và-chế-lá) trình bày đường đi bằng chuột.

| Vị trí | Phím |
| --- | --- |
| Ba mục trong sổ | Tab hoặc Shift + Tab đổi mục. Esc đóng lớp trên cùng rồi mới về sảnh. |
| Gói bài | Lên và xuống chọn gói. Trái hoặc 1 chọn gói lẻ. Phải hoặc B chọn hộp. I xem danh sách, R xem tỉ lệ. Enter đi theo nút chính. |
| Đang mở | Enter mở và lật lần lượt. Space lật cả gói. Tab tìm gói tiếp theo còn SR hoặc UR chưa lật. Esc chuyển tới tổng kết. |
| Tổng kết | Tab đổi bộ lọc bậc, mũi tên chọn lá, Enter xem gần. Esc trở về. |
| Thẻ của tôi | F lọc sở hữu, R lọc bậc, mũi tên chọn lá, Page Up và Page Down đổi trang. Dấu [ và ] đổi chồng bản in. Enter đọc, C chế, D phân rã. |
| Xác nhận phân rã | Trái và phải chỉnh số bản. Enter xác nhận, Esc hủy. |
| Đã mở | Lên và xuống chọn lần mở. Enter xem lại đúng biên nhận. |

## Người chơi nhận được gì

Bản thử cho **50 Cá khô** khi thắng một ván tự do với máy. Chơi lại đúng lượt chia chỉ tính một lần. Mỗi chương thắng lần đầu cũng thưởng 50 Cá khô. Bốn chương đầu kèm lần lượt bộ Mèo Meme, Ai Hỏi, Đấu Đồ và Phong Ấn đủ ảnh. Các bản tặng giữ nguyên trong sổ. Giá và phần thưởng này là đề xuất tạm để thử đường lưu. Quay lại xem băng, tập nước, LAN và trận chưa kết thúc đều không tạo thu nhập.

Tiền chỉ do chơi. Mực in thu được khi phân rã được giữ riêng theo bậc N, R, SR và UR. Không có mua bằng tiền thật hoặc chuyển đổi giữa hai loại điểm. Các bộ và quyền chơi sẵn có giữ nguyên. Sổ chưa dùng để chặn lá trong trình ghép bộ.

## Bảng có thể điều chỉnh

[AlbumPolicy.json](../../unity/MemeDuel/Assets/Resources/AlbumPolicy.json) là tệp nguồn. Unity đóng tệp vào Resources. Đổi tệp rồi dựng lại, không cần sửa hàm bốc. Đợt đầu dùng 94 lá thuộc bốn bộ đã duyệt ảnh, chung một kho và bốn gói theo chủ đề. Các lá còn lại chờ duyệt bậc. Mỗi mã phải có luật, có đối chiếu ảnh và đang mở. Không tạo lá. Mã ổn định trong bản lưu là `original.id`. Lưu nguyên bậc tại lúc nhận. `groups[].power` là bậc của lá. Kho bài, hộp chi tiết và sổ đều ghi bậc này qua `GradeOf`. Lá chưa có bậc trong sổ vẫn ghi `PrintInfo.rarity`. Lớp nhũ cũ trên mặt lá vẽ theo `PrintInfo.rarity` nên có thể khác bậc: các trang của sổ vẽ mặt lá không kèm lớp này. `coat` của từng bản in có ba mức Giấy mộc, Ánh tơ, Vân sao. Sổ chưa thay hình trên bàn.

Lúc 21:23 ngày 26/12/2026, Claude xác nhận đã đối chiếu bảng tỷ lệ gói 8 lá, bảo đảm UR và lớp in trong Master Duel. Xem mục 7 của hồ sơ đối chiếu `HO-SO-MASTER-DUEL.md` trong thư mục làm chung. Mỗi hàng tỷ lệ có tổng trọng số 10.000. Giá, thưởng và cách xếp bậc cho 94 mã của Meme Duel vẫn là đề xuất thử nghiệm.

| Vị trí trong lượt mở | N | R | SR | UR |
| --- | ---: | ---: | ---: | ---: |
| Lá 1 đến 7 | 55% | 35% | 7,5% | 2,5% |
| Lá 8 của gói lẻ và chín gói đầu hộp | 0% | 90% | 7,5% | 2,5% |
| Lá cuối của hộp 10 gói | 0% | 0% | 80% | 20% |
| Lá cuối hộp đã có bảo đảm | 0% | 0% | 0% | 100% |

- 100 Cá khô mỗi gói. Chỉ cho mở một gói hoặc nguyên hộp mười gói. Với gói theo chủ đề, bốn ô đầu bốc từ kho chung và bốn ô sau từ danh sách riêng. Bốc bậc trước rồi chọn đều giữa các lá cùng bậc trong nhóm được phép.
- Hộp không có UR thì hộp kế tiếp của cùng loại hưởng bảo đảm. Mở lẻ không tạo hay xóa bảo đảm. Hộp đã hứa vẫn trả UR ở ô cuối ngay cả khi bốc được UR trước ô đó.
- Giấy mộc, Ánh tơ, Vân sao có tỷ lệ 90%, 10%, 0% ở N/R và 90%, 9%, 1% ở SR/UR. Chế một lá dùng 30 Mực in đúng bậc. Phân rã nhận lần lượt 10, 15 và 30. Bản tặng và bản tự kiếm của cùng một lá, cùng bậc, cùng lớp in có thể ở cùng chồng nhưng chỉ số bản tự kiếm được phân rã.
- Đổi chính sách cần tăng `table`. Giữ mã gói khi chỉ chỉnh tỷ lệ để lời hứa cũ còn hiệu lực. Tên mới có bản dịch trong `arena/data/i18n/album-ledger.json`.

Gói tham khảo 85 mã chia thành 25 N, 25 R, 22 SR và 13 UR. Kho 94 mã của Meme Duel hiện có 34 N, 26 R, 22 SR và 12 UR. Tỷ lệ bốc theo bậc độc lập với số mã trong mỗi bậc. Vé một lá 70% SR và 30% UR là ý tưởng từ hồ sơ tham khảo, chưa phát hành ở Meme Duel. Chưa có nguồn cấp vé hoặc giao dịch dùng vé.

## Tiến độ từng tộc và từng hệ

Một ô trong sổ ứng với một `original.id` đã có bậc. Mỗi ô tính 0 hoặc 1. Chỉ cần giữ một bản, kể cả bản tặng bị khóa. Lá Q8 có trong cả bộ Ai Hỏi và bộ Đấu Đồ vẫn chỉ chiếm một ô. Bản khác lớp in hoặc từng nhận ở bậc khác cũng dùng chung ô đó. Lịch sử mở gói không chứng minh còn sở hữu lá.

[Clans.Name](../../unity/MemeDuel/Assets/Scripts/Client/Clans.cs) xếp mỗi quái vào một trong [hai tộc meme](HAI-TOC-MEME.md). Phép và bẫy không thuộc tộc. Hệ dùng trường `original.family` của từng lá trong kho. Ngày 26/12/2026, cả 94 mã được chia vào 11 hệ. Kho còn 24 hệ chưa có lá nào được đưa vào đợt này. Tên gói, tên lá, bộ đang dùng và tệp GIF đều không quyết định cách chia sổ.

| Nhóm lá | Có trong đợt này | Đang mở ngoài đợt | Tổng đang mở | Đã cất |
| --- | ---: | ---: | ---: | ---: |
| Meme GIF | 14 | 151 | 165 | 20 |
| Meme tĩnh | 38 | 265 | 303 | 32 |
| Phép | 25 | 258 | 283 | 0 |
| Bẫy | 17 | 113 | 130 | 0 |
| Toàn kho | 94 | 787 | 881 | 52 |

Đọc `var book=CardAlbum.Read()` rồi `var pages=CardAlbum.Progress(book,db.cards)`. Truyền toàn bộ kho vào hàm trước khi lọc để tính được những mã ngoài đợt. Giữ kết quả theo `pages.Version` và đọc lại sau giao dịch hoặc khi cửa sổ khác thay sổ. Mỗi mục trong `pages.ByClan`, `pages.ByFamily` và phần tổng `pages.All` có cùng cách tính.

- `Cards` giữ các ô của đợt theo thứ tự kho. Dùng `id` để tìm đúng mặt lá và `owned` để biết ô nào cần hiện màu xám.
- Hiện `Collected / Total` cho đợt đang thu thập. `Missing` là số mã còn cần tìm trong đợt. `Active` gồm cả `OutsidePool` đang mở ngoài đợt. `Shelved` là số mã đã cất, không yêu cầu người chơi tìm.
- Khi `PoolComplete` bật, người chơi đã gom đủ phần phát hành trong đợt này. `ActiveComplete` chỉ bật khi đã gom đủ và toàn bộ mã đang mở của nhóm đã có mặt trong đợt.

| Trạng thái `Cover` | Ý nghĩa |
| --- | --- |
| `Unavailable` | Nhóm chưa có ô được phát hành. Không tính 0/0 là hoàn tất. |
| `Hidden` | Còn thiếu ít nhất một mã của đợt. |
| `CurrentPool` | Đủ đợt này. Chẳng hạn đủ 14/14 Meme GIF vẫn còn 151 mã đang mở ngoài sổ. |
| `AllActive` | Đủ cả nhóm đang mở. Hệ Phong Ấn có 5/5 mã, riêng X6 đã cất. |

Bìa phản ánh số lá **đang giữ**. Phân rã bản cuối làm ô đó trở về trạng thái thiếu và ẩn bìa. Khi có lại lá, bìa hiện trạng thái đủ nếu các ô khác còn đủ. Việc này không tạo tiền, vật phẩm hay biên nhận. Trạng thái được tính từ sổ khi đọc, không thêm trường vào hồ sơ cũ. Dữ liệu hiện chưa kèm tranh bìa mới hoặc màn lật sổ.

## Ghép vào giao diện

Khi vào màn, đọc `var book=CardAlbum.Read()` và giữ `var version=book.Version` cùng giá, số dư, vật phẩm và bảo đảm đang hiển thị. Khi người chơi xác nhận, truyền đúng giá trị đã giữ cho `Open(packKey,quantity,version)`, `Salvage(id,power,coat,quantity,version)`, `Craft(id,version)` hoặc `Unlock(prices,version)`. Nếu sổ thay đổi, hiển thị lại thông tin mới và chờ xác nhận mới. Đọc lại sổ sau giao dịch thành công. Thưởng đã nối vào ván thật. Sổ và Bộ chủ đề dùng chung ví. Lượt mở ghi đủ cả hộp trước khi lật lá đầu. Xem lại chỉ đọc lịch sử, kể cả khi một lá vừa được phân rã. Khi sổ đang dùng bản dự phòng, giao diện tạm khóa giao dịch, cho tải lại và ghi rõ một ván thắng mới với máy sẽ mở khóa.

`Version` gồm số thứ tự `revision` và mã riêng `stamp` cho từng lần ghi thành công. Sau phục hồi, hai sổ cùng số thứ tự có thể khác số dư hoặc khác lời hứa UR. Lệnh dùng xác nhận cũ sẽ bị từ chối trước khi trừ tiền hay đổi vật phẩm. Sổ cũ thiếu `stamp` vẫn đọc được, dùng chuỗi rỗng cho tới giao dịch mới đầu tiên.

`ledger.json` nằm cạnh `player.json`. `collection.json` là tệp khác, giữ bộ bài đã lưu và lá đã ghim. Mỗi thao tác khóa riêng sổ, đọc lại, kiểm phiên, đổi số dư và vật phẩm trong một lần thay tệp. Trước khi ghi, kiểm chồng, giá, lịch sử và bảo đảm. Khi tệp chính hỏng, Journal đọc bản dự phòng và giữ tệp hỏng khi ghi lần sau. Nếu cả hai hỏng thì báo lỗi, giữ nguyên, và trang sổ ghi rõ thư mục cùng cách lập sổ mới. Bản dự phòng chỉ đang bận hoặc của bản game mới hơn thì báo riêng, không bảo người chơi dời tệp đi. Tệp chỉ đang bị cửa sổ khác giữ có lời báo riêng. Kết quả ván được ghi trước. Mỗi lần đọc lại kết quả thắng hợp lệ, game đối chiếu biên nhận đang có trên đĩa dưới khóa. Nhờ vậy có thể cấp lại khoản còn thiếu sau phục hồi, kể cả trong cửa sổ đã nhận khoản đó trước khi tệp hỏng. Biên nhận còn trên đĩa sẽ chặn cấp trùng.

Đây là sổ cục bộ. Giới hạn mỗi tệp của Journal là 4 MiB. Lịch sử giữ đủ các lần mở, chưa phân trang trên đĩa. Chạm giới hạn thì từ chối ghi, không tự xóa lịch sử. Trước khi phát hành dài hạn cần phân trang và thử di chuyển hồ sơ lớn. Chưa có đồng bộ tài khoản hay đối chiếu ví qua mạng.

## Kiểm

- `./scripts/arena/check-player.ps1 -Scenario book -Label book-01` kiểm luồng giao diện bằng hồ sơ mới. Kịch bản kiểm cả ví trống, đường đến ván tự do, hủy trước khi trừ, chống xác nhận lặp, duyệt lịch sử, chế, phân rã, bấm đúp ở góc trên phải khi lật gói, một bậc cho mỗi lá ở Kho bài, hộp chi tiết và sổ, cùng 11 ngôn ngữ. Ảnh nằm ở `arena/out/qa/book-01`. `book-labels.tsv` ghi chữ đã đo, `book-sizes.tsv` ghi các chỗ vượt khung. Phần thử gián đoạn nằm trong `profile/book-recovery` của chính lượt đó.
- `./scripts/arena/check-player.ps1 -Scenario movie -Take book -Label book-film-01 -Timeout 1800` quay luồng chơi bằng nút thật. Dùng `node scripts/review/reel.mjs arena/out/qa/book-film-01 book.mp4` để xuất kèm âm và chương. Đổi nhãn và tên tệp ở lượt tiếp theo. Đầu phim đã có 1.200 Cá khô do kịch bản QA chuẩn bị riêng, hạt ngẫu nhiên 607. Ván chơi thường không nhận khoản này.

- `./scripts/arena/check-collection.ps1` dùng Roslyn đi kèm Unity, chạy mã giao dịch và Journal thật trong thư mục thử. Kiểm ngoài Player dùng System.Text.Json và chỉ đọc các trường cần thiết từ kho. Dùng chính Clans.cs để chia tộc. Thử bốn bộ tặng, bỏ lần lượt từng mã trong 94 mã, mất bản cuối rồi chế lại, kiểm không trả thưởng lặp. Quét các ngưỡng tỷ lệ, nhận lại, tranh chấp hai cửa sổ, bảo đảm gói, tệp chỉ đọc, phục hồi và cả hai tệp cùng hỏng. Kiểm thêm sổ cũ thiếu mã phiên. Khi khôi phục làm trùng số thứ tự, cả bốn lệnh từ xác nhận cũ phải bị từ chối và giữ nguyên từng byte của sổ.
- `node scripts/arena/languages.mjs --unity` kiểm bản dịch, ký tự và gói dữ liệu.
- Trong ca được dùng game, chạy `./scripts/arena/check-player.ps1 -Player <đường-dẫn> -Scenario ledger -Label <nhãn-mới>`. Lượt này thắng thật chương đầu, thử đọc lại và khôi phục từ bản dự phòng trước khi nhận thưởng. Kiểm biên nhận và đủ lá tặng sau hai lần đọc lại trong cùng cửa sổ. Sau đó cấp các biên nhận giả lập riêng trong hồ sơ QA để thử cả hộp với JsonUtility thật. Xem `ledger.log` để đối chiếu tiến độ từng tộc sau bộ tặng đầu tiên. Dự kiến đủ 22 mã riêng, gồm 6 Meme GIF, 12 Meme tĩnh cùng 1 phép và 3 bẫy.

## Khi ghi thưởng bị gián đoạn

Một ván thắng lưu thành công trong ô chơi cục bộ có thể gặp lỗi ghi sổ. Trước khi cho đấu lại, trò chơi thử ghi biên nhận lần nữa. Người chơi có thể thử lại, về sảnh sau khi xác nhận hoặc thoát. Màn kết quả vẫn giữ ván vừa chơi.

Nếu thư mục hồ sơ còn ghi được, trò chơi giữ riêng bản ván thắng đang chờ. Khi mở lại hoặc về sảnh, lõi kiểm loại ván, bộ bài, mã, kết quả và độ dài băng trước khi trả thưởng. Hai cửa sổ xử lý cùng một ván dùng chung khóa sổ và mã biên nhận. Sau khi có biên nhận, chỉ bản chờ đúng băng mới được dọn. Tệp sai được giữ riêng. Nếu cả thư mục mất quyền ghi hoặc đầy ổ, giữ nguyên ô lưu tới khi đã nhận thưởng.

Chạy `./scripts/arena/check-player.ps1 -Scenario ledger -Label ledger-01` với nhãn mới. Kịch bản lấy một ván thắng chương thật, thử sổ chỉ đọc trong thư mục riêng và phục hồi ở nơi không còn ô chơi hay tệp xem lại. Cửa sổ QA không đọc hồ sơ của người chơi.
