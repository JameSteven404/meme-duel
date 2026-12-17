# Chơi thử qua Internet với iroh

## Chế độ Unity

Chương trình phụ chỉ chuyển dữ liệu giữa phòng LAN trên 127.0.0.1 và một kết nối iroh. Hai bên cần bản thử có cùng giao thức. Phòng LAN vẫn kiểm tra mã mời, mã hóa Noise và xử lý việc nối lại. Chế độ này dùng hạ tầng khám phá địa chỉ và relay công cộng của n0. Đường truyền trực tiếp có thể để lộ địa chỉ IP cho người cùng chơi. Chỉ gửi lời mời riêng cho người tin cậy.

Dựng và kiểm tra từ thư mục dự án bằng PowerShell.

```powershell
$oldFlags = $env:CARGO_ENCODED_RUSTFLAGS
Push-Location experiments/iroh-tunnel
try {
    $cargoHome = if ($env:CARGO_HOME) { $env:CARGO_HOME } else { Join-Path $HOME '.cargo' }
    $env:CARGO_ENCODED_RUSTFLAGS = "--remap-path-prefix=$pwd=/game" + [char]31 + "--remap-path-prefix=$cargoHome=/cargo"
    cargo build --locked --release
    if ($LASTEXITCODE) { throw 'Build failed' }
    cargo test --locked --release
} finally {
    Pop-Location
    $env:CARGO_ENCODED_RUSTFLAGS = $oldFlags
}
```

Ứng dụng gọi `iroh-tunnel.exe --stdio`, chuyển một dòng lệnh ASCII vào stdin, rồi giữ luồng mở đến khi đóng phòng. Không truyền mã LAN hoặc lời mời qua dòng lệnh của tiến trình.

| Trường hợp | Dòng vào | Dòng trả về |
| --- | --- | --- |
| Chủ phòng | `host <port>` | `ready <ticket>` sau khi relay sẵn sàng |
| Khách | `join <ticket>` | `ready <port>` sau khi kết nối đến đầu iroh và mở cổng tạm trên 127.0.0.1 |
| Không khởi động được trong 20 giây hoặc dữ liệu sai | | `error` rồi thoát với mã khác 0 |

Ticket gồm 128 ký tự hex viết thường, nửa đầu là ID iroh và nửa sau là khóa ngẫu nhiên dùng riêng cho đường hầm. Khóa được kiểm tra trước khi kết nối TCP đến phòng LAN. Dòng báo sẵn sàng của khách chỉ xác nhận kênh iroh. Khi khách kết nối tới cổng tạm thì hai bên mới xác thực khóa đường hầm và mã LAN. Đầu chủ xử lý tối đa bốn kết nối iroh, mỗi kết nối tối đa bốn luồng song song. Đóng stdin sẽ dừng cả quá trình mở phòng và vòng chuyển dữ liệu.

Bản Windows x64 dựng với MSVC liên kết động cần `vcruntime140.dll`. Với máy chưa cài Visual C++ Redistributable, đặt DLL x64 từ thư mục Redist chính thức của Visual Studio cạnh `iroh-tunnel.exe` trong gói thử. Nếu thiếu, Windows có thể kết thúc tiến trình với mã `0xC0000135` trước khi đọc lệnh.

Trong máy thử có Internet, chép `test-stdio.ps1` và EXE vào cùng thư mục rồi chạy `.\test-stdio.ps1 -Exe .\iroh-tunnel.exe`. Phép thử tạo phòng giả chỉ trên loopback, kiểm hai lượt kết nối truyền dữ liệu hai chiều và xác nhận tiến trình tắt theo stdin. Vẫn cần chạy lại trên hai mạng thật và kiểm tra mã bàn trong game.

## Thử tay với lan_peer

Các lệnh sau dùng giao thức phòng thí nghiệm tách biệt, không tương thích với `--stdio`. Chỉ dùng trong thử nghiệm có giám sát. Bất kỳ ai có ID iroh của bản thử tay đều có thể mở luồng tới cổng LAN đã chỉ định.

Mục tiêu: đo xem hai máy ở **hai mạng khác nhau** có nối được không, nối thẳng (P2P) hay phải đi vòng qua relay, và độ trễ bao nhiêu. Không cài VPN, không mở cổng.

Giao thức LAN và mã hóa Noise giữ nguyên. Đường hầm chỉ chở byte giữa `127.0.0.1` của hai máy:

```
lan_peer host ──TCP──> iroh-tunnel host ══ iroh (P2P hoặc relay n0) ══ iroh-tunnel join <──TCP── lan_peer join
```

Crate này đứng riêng (`[workspace]` rỗng) nên iroh/tokio không lọt vào DLL LAN đang phát hành.

### Dựng

```powershell
cargo build --release --manifest-path experiments/iroh-tunnel/Cargo.toml
```

Trên Windows cần Visual Studio có **Windows SDK** (thiếu thì báo `LNK1181 kernel32.lib`).

### Chạy thử hai mạng (ví dụ: A dùng Wi-Fi nhà, B phát 4G)

**Máy A (chủ phòng)**, mở hai cửa sổ:

```powershell
# 1. Phòng LAN chỉ nghe trên máy này
cargo run --release -p meme-duel-lan --example lan_peer -- host 127.0.0.1 41234 meo $env:TEMP\room.once
# 2. Đường hầm
experiments\iroh-tunnel\target\release\iroh-tunnel.exe host 41234
```

Đường hầm in `ticket: <chuỗi>`. Gửi riêng cho B **ticket** và **lời mời** trong `room.once`. Đổi phần địa chỉ của lời mời thành `127.0.0.1:41235`, giữ nguyên `/mã`.

**Máy B (khách)**:

```powershell
experiments\iroh-tunnel\target\release\iroh-tunnel.exe join <ticket> 41235
# cửa sổ khác: dán lời mời đã sửa vào stdin
cargo run --release -p meme-duel-lan --example lan_peer -- join ai-hoi
```

## Ghi lại

Cả hai đường hầm in `path: direct|relay rtt=..ms` khi đường đi đổi và mỗi 10 giây. Với mỗi cặp mạng, ghi:

| Mạng A | Mạng B | Nối được? | Đường cuối cùng | RTT | Ván chạy hết? |
|---|---|---|---|---|---|
| | | | | | |

Nên thử ít nhất: Wi-Fi ↔ Wi-Fi khác nhà mạng, Wi-Fi ↔ 4G, 4G ↔ 4G.

## Kết quả trên một máy (17/12/2026)

Hai cặp `lan_peer` + đường hầm chạy trên cùng một máy Windows, dùng relay công cộng của n0:

| Lần chạy | Đường đi | RTT đường hầm | Kết quả |
|---|---|---|---|
| Đấu liên tục | relay suốt ván (ván kết thúc dưới 1 giây, chưa kịp đục lỗ) | 104–258 ms | 39 nước, `trace` hai bên khớp |
| Rớt mạng ở rev 9 (`lan_peer ... 9`) | direct | ~0 ms | 2 lần nối lại, 144 nước, `trace` khớp |

Kết luận lúc này: đường hầm chở đúng giao thức LAN, kể cả khi nối lại. Phép thử này **chưa** nói gì về NAT thật, vì hai đầu cùng máy. `ackMs` của `lan_peer` chỉ đo xử lý cục bộ, nên xem độ trễ mạng ở dòng `path:` của đường hầm.

## Giới hạn

Relay công cộng của n0 chỉ dành cho thử nghiệm, có giới hạn tốc độ và không có SLA. Trước khi mở dịch vụ cần chọn relay phù hợp, đo chi phí, độ trễ, khả năng khôi phục và xác nhận hoạt động trên các mạng độc lập.
