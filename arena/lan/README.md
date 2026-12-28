# Phòng LAN cho hai người

Máy chủ giữ ván đấu trong RAM và gọi `meme-duel-room`. Hai máy cần cùng giao thức, phiên bản gói, `RULESET` và bản băm BLAKE2s của toàn bộ catalog tuần tự hóa, kể cả thứ tự lá, bộ mẫu và chiến thuật. Hai bên đối chiếu trước khi phát bài. Máy khách chỉ nhận quan sát của ghế 1, từ chối gói có ghế, ô, mã lá không tồn tại, và tự dựng lại lời từ `words` nên chủ phòng không chèn được chữ của mình. Seed, băng đấu và quan sát của ghế 0 ở lại máy chủ. **Chọn người mình tin làm chủ phòng** vì người kiểm soát máy đó có thể đọc bộ nhớ hoặc thay phần mềm.

Dùng IPv4 cụ thể thuộc 10/8, 172.16/12, 192.168/16 hoặc `127.0.0.1` khi thử trên một máy. Phần kết nối Rust dùng trực tiếp IPv4. Unity có thể tra địa chỉ máy cục bộ theo tên máy khi không tìm thấy giao diện mạng. Trò chơi không dò mạng, không sửa tường lửa và không cần máy trung gian. Giới hạn địa chỉ không chứng minh hai máy ở cùng Wi-Fi vì mạng riêng có thể được định tuyến qua VPN.

## Giao diện Unity

**Giao thức LAN 8** gửi riêng bệ linh thú và mộ của mỗi ghế. Bản 7 đã có tung xu, bản 6 có đồng hồ, bản 5 dùng lõi luật mới và số riêng cho từng ghế, bản 4 thêm Sân meme. Hai gói v0.2.0 và v0.3.0-beta.1 dùng giao thức 3. Khi ghép phòng với giao thức 1–7, khách nhận lỗi `version` trước khi trao đổi lựa chọn và chia bài. Cần dựng lại cả thư viện LAN cho Unity và `lan_peer`. Định dạng lời mời giữ nguyên.

Tên thư viện là `meme_duel_lan`. Gọi theo Cdecl, dùng `uint` cho handle, `Encoding.UTF8.GetBytes(json + '\0')` cho đầu vào và `Marshal.PtrToStringUTF8` cho đầu ra. Mỗi chuỗi gửi vào dài tối đa 4.096 byte trước NUL. Chỉ gửi các trường của lệnh tương ứng.

| Hàm C | Hợp đồng |
| --- | --- |
| `uint32_t lan_protocol(void)` | Trả phiên bản giao thức, hiện là 8. Unity kiểm tra trước khi mở phòng để nhận ra DLL cũ ngay cả khi danh mục giống nhau. |
| `int64_t lan_local_version(const uint8_t *library, int32_t length)` | Nhận đúng phản hồi UTF-8 của `library` từ lõi, không tính NUL. Trả mã **BẢN** 32 bit nếu khớp danh mục hoặc −1 khi lỗi. |
| `uint32_t lan_open(const char *json)` | Tạo một phiên nền. Trả 0 nếu sai cấu trúc hoặc hết chỗ. Lỗi kết nối đến sau qua sự kiện. |
| `int32_t lan_send(uint32_t id, const char *json)` | 1 khi xếp hàng thành công. 0 nếu chưa kết nối, sai cấu trúc, hàng đợi đầy hoặc phiên đã đóng. Chỉ xác nhận nước đi sau khi nhận trạng thái mới. |
| `char *lan_poll(uint32_t id)` | Lấy tối đa một sự kiện. Trả null khi trống, không cấp phát trong trường hợp đó. |
| `void lan_release(char *p)` | Trả đúng một lần mỗi con trỏ sự kiện trong `finally`, bằng chính DLL LAN. Không gọi `md_release` cho sự kiện LAN. |
| `void lan_close(uint32_t id)` | Hủy phiên ngay, gọi lặp được. Nếu muốn đầu hàng, gửi lệnh và đợi kết quả trước khi đóng. |
| `uint32_t lan_running(void)` | Số luồng còn chạy. Đóng mọi phiên và kiểm tra về 0 trước khi dỡ DLL. Không quay vòng chờ trên luồng giao diện. |

### Mở phòng và tham gia

```json
{"op":"host","ip":"192.168.1.5","port":0,"deck":"meo","skin":3,"familiar":6,"stand":0,"ring":4}
```

Người thắng [tung xu](#tung-xu) chọn lượt. Cổng 0 để hệ điều hành cấp, hoặc chọn 1024–65535. Mỗi bên chọn bộ mẫu qua ID, nửa sân `skin`, bệ linh thú `stand` và khung mộ cùng khu loại `ring` từ 0 đến 4, linh thú `familiar` từ 0 đến 7. Khi gọi `lan_open`, trường trang trí bỏ trống mặc định là 0. Trên đường truyền, bắt buộc có đủ bốn mã trong `style` và đủ tám mã ở cả `toss` và `state`. Mã 0 luôn chỉ món đầu tiên.

Chọn mỗi cột độc lập. Hai cột sân cùng dùng một mã `skin` tùy cách hiển thị trên máy.

| Mã | Sân đá | Sân in | Bệ `stand` | Mộ và khu loại `ring` |
| --- | --- | --- | --- | --- |
| 0 | Sân meme | Toàn cầu | Phím F | Popcat |
| 1 | Sa thạch | Phố đèn lồng | Bệ máy thùng | Vòng đồng |
| 2 | Đá đêm | Vịnh san hô | Trống hội | Giếng cổ |
| 3 | Ngọc bích | Trạm quỹ đạo | Bệ vỏ sò | Cổng sao |
| 4 | Gạch bông | Toàn cầu | Bệ quỹ đạo | Nắp cống |

| `familiar` | Linh thú | `familiar` | Linh thú |
| --- | --- | --- | --- |
| 0 | Mướp | 4 | Turbo |
| 1 | Bit | 5 | Lân |
| 2 | Yuzu | 6 | Mực |
| 3 | Quạc | 7 | Luna |

Ví dụ, chủ phòng chọn Ngọc bích, Mực, Phím F và Nắp cống. Khách chọn Đá đêm, Luna, Bệ máy thùng và Popcat. Các mã `home*` luôn thuộc chủ phòng, `away*` thuộc khách. Nối lại và tái đấu giữ nguyên hai bộ trang trí, kể cả khi đổi người đi trước. Nếu hai người đổi vai chủ và khách, họ tạo phòng mới. Mỗi máy tự đưa người đang chơi về phía dưới và chỉ phát hiệu ứng chạm tại chỗ.

Mã bàn tính theo thứ tự ghế gốc, gồm cả bệ và mộ. Máy đang cất một kiểu trang trí vẽ kiểu mặc định qua `StoneArt.Shown`, vẫn đối chiếu mã gốc. Khung mộ và khu loại tùy chọn chỉ hiện trên sân đá. Xem [đánh giá kết nối điện thoại và máy tính](../../docs/rust/LAN-DIEN-THOAI.md).

Chỉ máy chủ nhận `{kind:"hosting",seat:0,ip,port,code,invite}`. Lời mời dạng `IPv4:cổng/mã` có hiệu lực tối đa 10 phút và hết hiệu lực sau lần vào phòng thành công. Mã gồm 52 ký tự Crockford ngẫu nhiên, chia 13 nhóm bốn ký tự. Chấp nhận viết thường, khoảng trắng và gạch nối. Không đưa lời mời, mã, nội dung gói tin hoặc ảnh chụp còn mã vào nhật ký. Khách dùng một trong hai cách sau và thay phần giữ chỗ bằng mã riêng.

```json
{"op":"join","invite":"192.168.1.5:41234/<mã>","deck":"ai-hoi","skin":2,"familiar":7,"stand":1,"ring":0}
```

```json
{"op":"join","ip":"192.168.1.5","port":41234,"code":"<mã>","deck":"ai-hoi"}
```

### Tung xu

Trước ván đầu và trước mỗi ván đấu lại, cả hai nhận `toss` thay cho `state`:

```json
{"kind":"toss","seat":1,"round":1,"stage":"order","faces":[0,1],"side":1,"chooser":1,"remainingMs":25000,"resumed":false,"homeSkin":3,"awaySkin":2,"homeFamiliar":6,"awayFamiliar":7,"homeStand":0,"awayStand":1,"homeRing":4,"awayRing":0}
```

1. `stage` là `face`: `faces`, `side`, `chooser` đều là -1 và cả hai được gửi `{"op":"face","round":1,"face":0}` (hoặc 1). Ai tới trước lấy mặt đó, người kia nhận mặt còn lại, và máy chủ tung ngay.
2. `stage` là `order`: `faces` là mặt của hai ghế, `side` là mặt ngửa, `chooser` là ghế thắng. Chỉ ghế đó gửi `{"op":"order","round":1,"first":true}`; ghế kia nhận lỗi `turn`.
3. Máy chủ chia bài và gửi `state` đầu tiên, có `first` là ghế đi trước.

Mỗi bước có 20 giây, bước hai thêm 5 giây cho cảnh xu bay. Hết giờ thì máy chủ chọn hộ: mặt ngẫu nhiên, rồi người thắng đi trước. Bấm muộn hơn người kia hoặc hơn đồng hồ thì bị bỏ qua, không báo lỗi. Đứt mạng thì kết quả tung giữ nguyên và có lại đủ giờ sau khi nối lại. Gói `toss` không mang tên bộ bài: biết bộ của đối thủ rồi mới chọn lượt là lợi thế.

### Trong ván

| Lệnh | Kết quả |
| --- | --- |
| `{"op":"play","round":1,"rev":0,"index":2}` | Máy chủ kiểm ván, phiên bản bàn, lượt phản ứng và chỉ mục trong danh sách lệnh hợp lệ. |
| `{"op":"surrender","round":1,"rev":0}` | Dùng được cả khi đối thủ đang đi. Bên kia thắng với lý do `surrender`, giữ nguyên `rev`, xóa câu hỏi, lựa chọn và chuỗi đang chờ. |
| `{"op":"rematch","round":1,"deck":"meo"}` | Mỗi bên đồng ý một lần sau khi kết thúc. Đủ hai phiếu thì tăng round và tung xu lại. Bộ mới chỉ lật khi chia bài. |
| `{"op":"seen","round":1,"serial":4}` | Người đang được hỏi đã chiếu xong gói số `serial`, giờ bắt đầu trừ. Số cũ hoặc ghế không được hỏi thì bỏ qua. |
| `{"op":"sync"}` | Gửi lại trạng thái riêng cho người yêu cầu. |
| `{"op":"drop"}` | Chỉ dùng trong QA để ngắt kết nối của chính bên gọi. |

- `kind="state"` có `seat, round, first, home, away, homeReady, awayReady, homeSkin, awaySkin, homeFamiliar, awayFamiliar, homeStand, awayStand, homeRing, awayRing, serial, resumed, clock, ticking, grace, packet`. Round bắt đầu từ 1. `packet.rev` là số câu **chính ghế nhận** đã trả lời và chỉ dùng để gửi kèm lệnh. `serial` tăng 1 mỗi khi nội dung gói của đúng ghế đó đổi, gửi lại gói cũ thì giữ số cũ. Ghế nào không thấy gì đổi thì không nhận gói. Sự kiện trong gói tính từ câu trả lời gần nhất của ghế nhận. `home` và `away` là ID bộ đang dùng. Hai bên cùng dùng hệ tọa độ máy chủ. Áp dụng `RoomPerspective.ForTable(packet, seat)` một lần, giữ nguyên thứ tự lệnh và gửi đúng `index`. Xử lý cả trạng thái cùng `serial` khi có phiếu tái đấu, `sync` hay nối lại. Tránh chạy lại hiệu ứng cũ.
- **Đồng hồ** theo WIN-13 trong [bản đặc tả](../../docs/rust/LUAT-DAC-TA.md), chỉ máy chủ giữ ([clock.rs](src/clock.rs)). `clock` là số mili giây còn lại của ghế 0 và ghế 1 lúc gửi gói. `ticking` là ghế đang phải trả lời, -1 khi hết ván. `grace` là số mili giây chờ chiếu phim trước khi giờ bắt đầu trừ: 2 giây mỗi sự kiện, tối đa 30 giây; đầu hiệp và sau khi nối lại là 30 giây. Không gửi `seen` thì giờ vẫn chạy khi hết `grace`.
- Đồng hồ không sinh gói riêng, vì gói thừa cho biết đối thủ vừa chọn mấy lần. Mỗi máy tự đếm từ gói gần nhất, về 0 thì giữ ở 0 và chờ máy chủ. Hết giờ thì ván kết thúc với lý do `time`, giữ nguyên `rev` như xin thua.
- Máy chủ chỉ xử thua khi vừa nghe được máy khách sau lúc hết giờ. Mất kết nối thì đồng hồ dừng. Rút mạng nhiều lần vẫn câu được giờ, cần chặn nếu sau này có đấu xếp hạng.
- Chỉ chủ phòng nhận `{"kind":"resultAck","round":1,"rev":49,"winner":0}`. Khách tự gửi xác nhận sau khi `lan_poll` lấy trạng thái kết thúc ván. `winner` là 0 nếu chủ thắng, 1 nếu khách thắng và -1 khi hòa. Chủ giữ phòng tới khi cả ba trường khớp kết quả đang xem. Lưu xác nhận ngay cả khi hiệu ứng cuối ván còn chạy. Sự kiện xác nhận ứng dụng khách đã lấy gói, chưa cho biết người chơi đã xem xong.
- `kind="ping"` có `ms` đo khứ hồi, tối đa khoảng một mẫu mỗi 4 giây nếu hàng đợi đang trống. Hết 10 giây sau yêu cầu ping mà chưa có đáp thì coi kết nối đã gián đoạn.
- `kind="reconnecting"` có `remainingMs` tính từ lúc đọc hàng đợi đến hạn nối lại của luồng Rust trên máy này. `seconds` làm tròn lên, từ 0 đến 45. Khi đọc muộn, thời gian đã nằm trong hàng đợi được trừ đi. Hai trường này là thông tin cục bộ. Khóa thao tác và bỏ lệnh đang chờ. Khách tự nối bằng vé riêng trong RAM rồi hai bên nhận `toss` hoặc `state` với `resumed=true`. Có thể rev đã tăng nếu máy chủ nhận nước trước khi đường truyền đứt. Không tự gửi lại nước cũ. Tắt ứng dụng làm mất vé hoặc ván đấu.
- `kind="error"` có `error` và `fatal`. Khi `fatal=true`, đóng handle. Nhóm thiết lập gồm `ip, port, code, deck, bind, connect, full, version, request`. Nhóm nước đi gồm `round, rev, turn, index, over, playing, ready`. Nhóm vận hành gồm `busy, offline, timeout, closed, protocol, internal`. Lỗi version ở khách kết thúc kết nối đó, chủ vẫn có thể đón khách cùng bản.

## Truyền tin và giới hạn

Mở đầu TCP có chỉ báo ngắn chưa xác thực cho trạng thái phòng. Sau đó [Snow](https://docs.rs/snow/0.10.3/snow/) chạy [Noise NNpsk0](https://noiseprotocol.org/noise.html#pre-shared-symmetric-keys) với 25519, ChaChaPoly và BLAKE2s. PSK được dẫn xuất từ 52 ký tự ngẫu nhiên độc lập do [getrandom](https://docs.rs/getrandom/latest/getrandom/) cấp. Vé nối lại là 32 byte ngẫu nhiên khác, chỉ trao trong kênh đã mã hóa. Mỗi lần nối bắt tay mới. Chủ chào mọi kết nối ngay, chỉ bắt tay với kết nối đã gửi đủ bản ghi đầu, và bỏ kết nối im lặng quá 3 giây, nên nó không chặn được khách thật. Giao thức bảo vệ nội dung khi truyền, vẫn có thể quan sát địa chỉ, kích thước và thời điểm gửi.

Mỗi bản ghi có độ dài u16 theo thứ tự byte mạng. Phần mã hóa chứa loại, cờ nối và tối đa 60 KiB dữ liệu. Trạng thái tối đa 4 MiB, lệnh tối đa 4 KiB. Có thời hạn 3 giây cho một thông điệp hoàn chỉnh. Mỗi tiến trình có tối đa bốn worker. Mỗi phiên giữ tối đa 16 lệnh và 64 sự kiện đang chờ, với tổng dung lượng sự kiện tối đa 8 MiB. Khi một sự kiện bắt buộc vượt giới hạn, phiên kết thúc với lỗi `busy`.

### Từng nước đi

```text
Unity chủ  → lan_send ──────────────────────┐ ghế 0
Unity khách → lan_send → TCP qua Noise ────┤ ghế 1
                                           ↓
                         Duel kiểm round, rev và kết quả
                         Room kiểm rev, người đi và index
                                           ↓
                              Game sinh hai góc nhìn
                        ┌──────────────────┴───────────────────┐
                   packets[0]                              packets[1]
                        ↓                                      ↓
              chủ đọc lan_poll                           TCP qua Noise
                                                               ↓
                                                 kiểm ghế 1 và vùng bài ẩn
                                                               ↓
                                                       khách đọc lan_poll
```

Mỗi lệnh `play` hợp lệ tăng `rev` của ghế gửi đúng một lần; số của ghế kia giữ nguyên. Tại máy chủ, ghế do đầu kết nối xác định. Người gửi không tự khai ghế trong lệnh. Khi lệnh bị từ chối, chỉ bên gửi nhận lỗi. Máy khách có thể gửi `sync` để lấy lại trạng thái của mình.

Nếu đường truyền đứt ở nước cuối, khách gửi lại xác nhận khi lấy kết quả từ kết nối mới. Chủ phát sự kiện đúng một lần mỗi ván, kể cả khi có yêu cầu `sync`, nối lại hay bỏ phiếu tái đấu. Khi khách lấy kết quả rồi rời ngay, luồng nền ưu tiên gửi xác nhận trước lúc đóng và không chặn giao diện. Nếu mạng đã mất hoặc ứng dụng bị tắt đột ngột, xác nhận có thể chưa đến chủ phòng.

Mỗi phiên dùng một bộ đợi sự kiện [polling](https://docs.rs/polling/3.12.0/polling/) cho socket, lệnh từ giao diện và tín hiệu đóng. Luồng đang chờ sẽ thức dậy khi có công việc hoặc tới hạn kiểm tra kết nối. Chương trình không thay đổi độ phân giải đồng hồ hệ thống hay gửi thêm gói đánh thức.

## Đối chứng bằng hai tiến trình

Từ thư mục gốc, đặt thư mục tải, build và tạm ở ổ dữ liệu. Ví dụ PowerShell sau dùng ổ E.

```powershell
$qa = 'E:\MemeDuel-QA'
$env:CARGO_HOME = Join-Path $qa 'cargo'
$env:CARGO_TARGET_DIR = Join-Path $qa 'target'
$env:TEMP = Join-Path $qa 'tmp'
$env:TMP = $env:TEMP
New-Item -ItemType Directory -Path $env:TEMP -Force | Out-Null
cargo test --locked -p meme-duel-lan
cargo build --release --locked -p meme-duel-lan --lib --example lan_peer
$exe = Join-Path $env:CARGO_TARGET_DIR 'release\examples\lan_peer.exe'
```

Trên máy chủ, thay IPv4 ví dụ bằng địa chỉ máy. Ví dụ QA ghi tạm lời mời vào **tệp mới trong thư mục riêng** và gỡ tệp khi vào trận hoặc khi thoát bình thường. DLL trong game không ghi tệp này. Nếu tiến trình bị buộc tắt, kiểm tra và dọn bản tạm còn sót.

```powershell
& $exe host 192.168.1.5 0 meo E:\MemeDuel-QA\invite.txt 9
```

Đưa lời mời tới máy khách qua kênh riêng. Trên máy khách, dùng cùng bản `lan_peer`, nhận lời mời qua stdin và xóa bản sao trên máy đó sau khi dùng. Với hai cửa sổ chạy trên một máy, chọn `127.0.0.1` và đọc chính tệp của chủ phòng.

```powershell
Get-Content -LiteralPath 'E:\MemeDuel-QA\invite.txt' -Raw | & $exe join ai-hoi 1
```

Số cuối là mốc thử đứt đường truyền ở nước đầu tiên bên đó có quyền đi từ rev tương ứng. Bỏ số cuối nếu muốn đấu liên tục. Hai tiến trình tự chọn nước gợi ý đến khi hết ván. Mỗi dòng `step` có `position` (dấu băm phần công khai của bàn) và `asked` (ghế này đang được hỏi và không có gì chọn dở). Mọi `position` có `asked` của một bên phải xuất hiện đúng thứ tự ở bên kia. `ackMs` đo từ lúc gửi tới lúc nhận bàn mới, gồm xử lý luật và nhịp đọc gói. Ở máy chủ đây là thời gian xử lý cục bộ. `stateBytes` đếm số byte JSON trạng thái giao cho ứng dụng, chưa gồm TCP hay mã hóa.

### Mẫu tự động trên một máy

Các lệnh sau dùng Python 3 với thư viện chuẩn, hai đầu kết nối ở `127.0.0.1`. Chỉ nạp tệp thực thi và thư viện do mình tin cậy.

```powershell
python -B scripts/arena/check_peer.py loopback $exe
python -B scripts/arena/check_peer.py loopback $exe --matches 100
$dll = Join-Path $env:CARGO_TARGET_DIR 'release\meme_duel_lan.dll'
python -B arena/lan/examples/latency_ab.py $dll --idle
```

- `check_peer.py loopback` chạy từng ván bằng hai tiến trình riêng, `--matches N` đi lần lượt qua mọi bộ mẫu. Ván nào cũng thử ngắt kết nối ở phía khách. Chương trình kiểm ghế, thứ tự `serial`, vị trí công khai của hai bên, số lần nối lại và kết quả hai đầu. Không ghi lời mời ra màn hình. Hai người chơi thật trong Unity dùng cùng phép so ở `scripts/arena/public-trace.ps1`.
- `latency_ab.py` gọi thẳng C ABI. Khi kiểm hai bản, chạy `python -B arena/lan/examples/latency_ab.py $dllCu $dll --idle` sau khi đặt `$dllCu` là đường dẫn bản cũ. Chương trình chạy luân phiên A B B A B A A B. Mỗi lượt mở phòng mới với bộ Mèo gặp Ai Hỏi, chủ đi trước, bỏ 5 mẫu làm nóng rồi đo 50 yêu cầu `sync` từ khách tại rev 0. Mẫu tính đến sau khi Python đọc và giải mã JSON, có chờ 1 ms giữa hai lần đọc rỗng. Nếu chạy một bản, kết quả mang nhãn A.
- `cargo test --locked -p meme-duel-lan` còn kiểm riêng góc nhìn của khách, đổi ghế nhầm, bài ẩn, sai mã, lệch phiên bản, khung lớn, nước trùng, đầu hàng, đổi bộ khi tái đấu, đóng luồng và cấp phát khi đọc hàng đợi rỗng.
- `cargo test --locked -p meme-duel-lan stalled_host` kiểm tình huống máy chủ ngừng đọc sự kiện trong lúc khách trả lời liên tiếp nhiều câu. Khi đọc lại, chủ phải nhận đủ trạng thái, `serial` tăng đúng 1 mỗi gói.
- `cargo test --locked -p meme-duel-lan --test receipt -- --include-ignored --nocapture` kiểm cả 12 ván tái đấu nhanh, lấy kết quả sau nối lại rồi rời ngay và chờ đủ 45 giây khi khách chưa lấy kết quả. Số đo từ lúc khách lấy gói đến khi chủ đọc xác nhận gồm cả nhịp đọc sự kiện trên cùng máy.

### Kết quả tham khảo trên Windows

Một lượt kiểm với bản release dùng bộ đợi sự kiện đã hoàn thành **35 ván, 2.324 nước, 18 lần nối lại**. Hai tiến trình khớp cả 2.377 trạng thái quan sát ở mỗi bên, tính cả lúc chia bài và khi nối lại. Trên 1.107 nước của khách, trung vị `ackMs` là 1,452 ms, p95 là 1,943 ms, lớn nhất 2,104 ms. Số nước thay đổi do mỗi ván dùng seed ngẫu nhiên.

| Bản so sánh | Mẫu sync | Trung vị | p95 | p99 | Lớn nhất | Trung vị vào phòng |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A · chờ định kỳ 3 ms | 200 | 31,416 ms | 32,697 ms | 33,290 ms | 33,620 ms | 94,476 ms |
| B · đợi sự kiện | 200 | 1,537 ms | 2,033 ms | 2,073 ms | 2,083 ms | 2,159 ms |

Hai bản đều có ba mẫu ping ở mỗi bên trong khoảng 12,75 giây không thao tác. Ping của B hiển thị 0 khi ít hơn 1 ms vì số đo làm tròn xuống. Thử riêng khi khách không trở lại, máy chủ từ chối mã mời cũ và kết thúc chờ sau 45,01 giây. Cũng đã thử hai chiều giữa hai DLL khác dữ liệu bộ mẫu. Khách nhận lỗi `version` và chủ phòng vẫn đón được khách đúng bản.

Các số đo này chỉ phản ánh hai đầu trên cùng máy. Thời gian thực tế còn phụ thuộc vào Wi-Fi, tải máy và nhịp khung hình Unity. Nếu gặp `connect`, kiểm lại IPv4 đang dùng, cổng, hạn mời và việc hai máy có thể kết nối trực tiếp hay không. Có thể đổi bên làm chủ phòng. Không cần mở cổng ra Internet.
