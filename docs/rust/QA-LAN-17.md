# Kiểm một trận LAN từ hai đầu độc lập

[check_peer.py](../../scripts/arena/check_peer.py) chạy `lan_peer` ở từng máy. Mỗi đầu tự chọn nước gợi ý đến hết trận. Báo cáo chỉ giữ ghế, dấu băm công khai theo từng bước, kết quả và số lần nối lại. Hãy dùng bản mới trên cả hai máy và chạy trong thư mục riêng của tài khoản. Không dán lời mời vào dòng lệnh, ảnh chụp hay báo cáo.

## Chuẩn bị

Dùng Python 3.10 trở lên với thư viện chuẩn. Trên máy dựng, chạy từ gốc kho bằng PowerShell. Nếu đã có bản `lan_peer.exe` đáng tin cậy, chỉ cần chép cùng tệp đó và script sang máy thử rồi đặt lại hai biến đường dẫn.

```powershell
cargo build --release --locked -p meme-duel-lan --example lan_peer
$target = if ($env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR } else { "target" }
$peer = Join-Path $target "release\examples\lan_peer.exe"
$qa = "scripts\arena\check_peer.py"
python -B scripts/arena/test_check_peer.py
python -B $qa loopback $peer
```

Dòng cuối chạy hai tiến trình cùng máy, ngắt phía khách một lần rồi so bàn. Đây là bước kiểm công cụ. Để kiểm lại trường hợp gửi trùng một nước sau khi nối lại, chạy `cargo test --release --locked -p meme-duel-lan --test live`.

## Hai máy Windows cùng mạng riêng

1. Trên máy A, thay địa chỉ mẫu bằng IPv4 thuộc giao diện LAN của máy A. Dùng thư mục đầu ra riêng, tránh để báo cáo trong Git.

```powershell
python -B $qa host $peer "$HOME\a-host.json" --ip 192.168.1.5 --deck meo
```

2. Khi hiện tên thư mục `duel-…` dưới `$HOME`, chuyển riêng tệp `room.once` trong đó cho người thử trên B. Đặt bản nhận ở `$HOME\room.once` của B. Lời mời chỉ dùng một lần, tối đa 10 phút. Trên B, dùng PowerShell để gửi nội dung qua đầu vào chuẩn. Tùy chọn `--drop 1` tạo ngắt kết nối ở lần đầu khách được đi từ bước 1.

```powershell
$note = Join-Path $HOME 'room.once'
Get-Content -Raw -LiteralPath $note | python -B $qa join $peer "$HOME\b-guest.json" --deck ai-hoi --drop 1
```

3. Xóa bản sao lời mời vừa nhận trên B. Máy A tự thu hồi bản gốc khi nhận khách. Nếu bị tắt cưỡng bức, kiểm tra tệp còn sót trong thư mục tạm vừa tạo. Chuyển **chỉ báo cáo** `b-guest.json` sang thư mục người dùng của A và so hai đầu.

```powershell
python -B $qa compare "$HOME\a-host.json" "$HOME\b-guest.json"
```

4. Đổi B làm chủ và A làm khách. Đặt tên báo cáo khác rồi so theo thứ tự chủ trước, khách sau. Thử thêm một lượt không ngắt mạng bằng cách bỏ `--drop 1` và dùng `compare` với `--min-reconnects 0`.

Kết quả `PASS` yêu cầu hai ghế khác nhau, cùng trạng thái ở mọi bước, cùng người thắng, cùng số lần nối lại và đạt tối thiểu một lần theo mặc định. Khi nối lại, một bước trùng chỉ được chấp nhận nếu cả hai dấu băm vẫn khớp. Nếu nước vừa gửi đã được nhận, bước kế tiếp vẫn được tính. `winner` bằng 0 khi chủ thắng, 1 khi khách thắng và -1 khi hòa.

## Chiều Windows làm chủ, WSL2 làm khách

Dùng tệp Linux `lan_peer` dựng từ cùng mã trong WSL2. Thay đường dẫn và tên bản phân phối cho đúng máy. Tệp Linux cần quyền chạy và bản phân phối cần có `timeout` cùng `ip` khi dùng NAT.

```powershell
python -B $qa reverse-wsl $peer /home/qa/meme-duel/target/release/examples/lan_peer --distro Ubuntu
```

Script đọc chế độ mạng bằng `wslinfo --networking-mode` khi có. Với mạng mirrored, Windows mở phòng tại `127.0.0.1`. Với NAT, script đọc địa chỉ cổng mặc định từ `ip -4 route show default` trong WSL2 rồi yêu cầu Windows mở phòng tại đúng địa chỉ đó. Nếu không có `wslinfo`, script thử cách NAT. Có thể chỉ định `--mode mirrored` hoặc `--mode nat` sau khi xác nhận cấu hình hiện hành. Cả hai tùy chọn chỉ chọn cách tìm địa chỉ.

| Dấu hiệu | Cách kiểm tra |
|---|---|
| Không xác định được cổng NAT hoặc `bind` | Kiểm tra chế độ mạng, tên bản phân phối và giao diện ảo trên Windows. Nếu có nhiều tuyến mặc định, script dừng để tránh chọn nhầm mạng. |
| `connect` | Nếu `loopback` đạt, kiểm tra tuyến giữa hai máy, sự cách ly thiết bị Wi-Fi và chính sách tường lửa với chương trình. Giữ nguyên tường lửa. |
| `code` hoặc `timeout` | Mở phòng mới, chuyển lại tệp nguyên vẹn. Kiểm tra khách có vào kịp thời hạn hoặc nối lại trong 45 giây hay không. |
| `version`, `deck` hoặc `protocol` | Dựng hai đầu cùng commit và xác nhận mã bộ có trong kho. |
| Sai ở bước cụ thể | Ghi số bước, vai trò máy và hai báo cáo. Giữ riêng lời mời, IP và đường dẫn cá nhân. |

Phép thử WSL2 vẫn chỉ sử dụng một máy vật lý. Sau khi hai máy thực chạy đạt ở cả hai chiều, tiếp tục [phiếu chơi với Unity](QA.md#thử-trên-hai-máy-riêng) để kiểm tra giao diện, bài kín, hiệu ứng và tái đấu. Lưu riêng kết quả cho từng môi trường.
