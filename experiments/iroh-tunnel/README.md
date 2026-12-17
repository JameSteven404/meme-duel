# Bản thử: đấu LAN qua Internet bằng iroh

Mục tiêu: đo xem hai máy ở **hai mạng khác nhau** có nối được không, nối thẳng (P2P) hay phải đi vòng qua relay, và độ trễ bao nhiêu. Không cài VPN, không mở cổng.

Giao thức LAN và mã hóa Noise giữ nguyên. Đường hầm chỉ chở byte giữa `127.0.0.1` của hai máy:

```
lan_peer host ──TCP──> iroh-tunnel host ══ iroh (P2P hoặc relay n0) ══ iroh-tunnel join <──TCP── lan_peer join
```

Crate này đứng riêng (`[workspace]` rỗng) nên iroh/tokio không lọt vào DLL LAN đang phát hành.

## Dựng

```powershell
cargo build --release --manifest-path experiments/iroh-tunnel/Cargo.toml
```

Trên Windows cần Visual Studio có **Windows SDK** (thiếu thì báo `LNK1181 kernel32.lib`).

## Chạy thử hai mạng (ví dụ: A dùng Wi-Fi nhà, B phát 4G)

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

`iroh-tunnel.exe` đã strip là 13,7 MB. Nếu nhúng vào DLL LAN (hiện 3,2 MB), gói game sẽ nặng thêm khoảng chừng ấy, trừ khi tối ưu kích thước.

## Giới hạn của bản thử

- Relay công cộng của n0 chỉ dành cho thử nghiệm: có giới hạn tốc độ, không có SLA. Khi phát hành phải tự chạy `iroh-relay` hoặc dùng relay trả phí.
- Ai biết ticket đều mở được luồng tới cổng LAN của chủ phòng. Phòng LAN vẫn đòi đúng mã mời nên không vào được ván, nhưng bản thật nên gộp ticket với mã thành một lời mời.
- Chưa ghép vào Unity. Người chơi thật sẽ không phải gõ lệnh nào: game tự chạy đường hầm trong DLL.
