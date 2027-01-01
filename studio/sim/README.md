# Thử một lá bằng luật Rust

Studio so sánh **một mã mẫu trước và sau khi sửa**. Chọn bộ có sẵn rồi thay từng bản của mã đó theo tỉ lệ 1:1 trong bản sao bộ thử. Ví dụ, cả hai bản MM-01 trong Mèo Meme đều được thay. Đối thủ vẫn dùng bài gốc kể cả khi hai bên chọn cùng bộ.

Lõi thử gọi thẳng [lõi luật](../../arena/core/src/duel/) qua API công khai, không cần tính năng biên dịch riêng. Lá thử là một dòng luật mang mã tạm `STUDIO`, chèn ngay sau lá mẫu trong bản sao của kho; lá mẫu vẫn còn nguyên nên bộ đối thủ không đổi. Kho có 885 mã. Bốn mã lưu trữ vẫn xem được trong Studio và đã rút khỏi các bộ thử. Không ghi băng đấu thử, sửa bộ người chơi, lưu lá mới vào game hay chạy mã do người dùng nhập. Ý tưởng vượt ngoài hiệu ứng sẵn có chỉ nên lưu dưới dạng đề xuất.

## Dựng và kiểm tra

Chạy ở thư mục gốc với Rust có đích `wasm32-unknown-unknown` và Node.js. Dùng thư mục công cụ trên ổ dữ liệu. Nếu đã đặt các biến môi trường cho toolchain di động, giữ nguyên chúng.

```powershell
$tools = Join-Path (Get-Location) 'target\studio-tools'
$env:CARGO_HOME = Join-Path $tools 'cargo'
$env:CARGO_TARGET_DIR = Join-Path $tools 'sim-target'
$env:TEMP = Join-Path $tools 'sim-tmp'
$env:TMP = $env:TEMP
New-Item -ItemType Directory -Path $env:TEMP -Force | Out-Null
cargo test --locked --manifest-path studio/sim/Cargo.toml
node studio/sim/build.mjs --offline
node studio/sim/tests/wasm.mjs --all
```

[build.mjs](build.mjs) xuất `buildEngine({output, offline, env})` và trả đường dẫn tuyệt đối. Đích mặc định là `arena/out/studio/engine.wasm`. Có thể bỏ `--offline` khi cần tải thư viện vào bộ đệm lần đầu. Bản dựng kiểm tra WASM không cần hàm nhập và thử đọc MM-01 trước khi thay tệp. Từ nguồn Rust hoặc dữ liệu mới, dựng lại WASM rồi nhúng lại vào HTML.

- [Kiểm thử Rust](tests/contract.rs) đọc lại cả 885 mã, danh sách bộ, giới hạn, lỗi nhập, mã khóa, và kiểm rằng lá thử không đổi thì hai loạt ván giống hệt nhau.
- [Kiểm thử Node](tests/wasm.mjs) kiểm tra ABI thật, lỗi UTF-8, hai phiên độc lập, mượn hiệu ứng, hai mức máy và một Worker riêng. Bỏ `--all` nếu chỉ cần kiểm tra nhanh.
- Với `--all`, cứ mười mã lấy một: một lần giữ nguyên mẫu và một lần đổi tên cùng công, đấu với chính bộ đó ở cả hai thứ tự đi trước. Hiện là **704 ván** cho 88 mã. Việc máy có thật sự dùng lá còn phụ thuộc đường đi của từng ván.

## Nhúng vào Worker

[bridge.mjs](bridge.mjs) xuất hàm độc lập `runStudio(moduleOrBytes, request)`. Chỉ truyền WASM do dự án build. Giữ lại `WebAssembly.Module` đã biên dịch để gọi nhiều lần. Mỗi lần gọi tạo instance mới. Ví dụ bên trong Worker nhận lần lượt các yêu cầu từ giao diện, với `bytes` là dữ liệu đã nhúng.

```js
const engine = await WebAssembly.compile(bytes)
self.onmessage = async ({ data }) => {
  const result = await runStudio(engine, data.request)
  self.postMessage({ id: data.id, result })
}
```

Dùng `id` để bỏ phản hồi cũ khi người soạn đổi lá nhanh. Chỉ chèn tên lá, nhật ký và lỗi dưới dạng văn bản thuần. Nếu gọi trực tiếp ABI, lấy địa chỉ bằng `sim_input(n)`, ghi đúng n byte UTF-8, gọi `sim_run()`, đọc `sim_size()` byte từ con trỏ trả về. Lấy lại `memory.buffer` sau lời gọi cấp phát. Con trỏ đầu vào 0 báo kích thước sai hoặc instance đã dùng. Giới hạn là 4.096 byte vào, 65.536 byte ra và 64 MiB bộ nhớ tuyến tính mỗi instance.

### Xem trước

```json
{"op":"preview","code":"MM-01","draft":{"name":"Mèo xin thêm 5 phút","atk":900,"def":1200}}
```

Bỏ `draft` để lấy bản gốc. Trường bỏ trống kế thừa lá mẫu. `null` hoặc giá trị sai kiểu là lỗi. Tên mới dài 1–80 ký tự, một dòng và tránh trùng tên lá khác.

| Trường kết quả | Cách dùng |
| --- | --- |
| `ok, issues` | Khi `ok=false`, hiển thị lỗi `{field,message}` cạnh trường tương ứng. Yêu cầu sai cấu trúc hoặc mã lạ có thể chỉ trả hai trường này. |
| `base, card` | Bản gốc và bản in dự kiến gồm `code, name, text, kind, style, theme, role, speed, level, atk, def, tuner, extra, arrows`. Chữ `text` do Rust sinh từ hiệu ứng. |
| `original` | Bảy trường của lá mẫu, để biết bản nháp đổi những gì. |
| `suggested` | Bảy trường hợp lệ cho `draft`: `name, theme, level, atk, def, tuner, effect`. `effect` là mã của lá cho mượn hiệu ứng; để nguyên mã mẫu là giữ hiệu ứng gốc. Khi có lỗi, chờ người soạn chọn áp dụng gợi ý. |
| `options` | `level, atk, def` là khoảng `[min,max]`, gồm cả hai đầu. `tuner` cho biết có được bật tùy chọn này. `themes` là danh sách chủ đề. |
| `locked, warnings, decks` | Chuỗi `locked` khác rỗng chỉ cho xem. Mảng `warnings` giải thích rủi ro của bản thử. Mỗi phần tử trong `decks` có `id, copies`. |

Mượn hiệu ứng của lá khác loại có thể làm số liệu cũ không còn đúng. Ví dụ, mượn hiệu ứng của một phép thì cấp, công, thủ phải về 0 và bỏ Tuner. Quái ở bộ chính được thử cấp 1–12, công và thủ từ 0 đến 5.000. Lá ở Extra Deck giữ cách gọi, cấp hoặc hạng, nguyên liệu và mũi tên, và chỉ mượn được hiệu ứng của lá cùng loại. Link giữ thủ 0. Đổi chủ đề vẫn giữ mã gốc.

**Năm mã chỉ đọc** là X1–X5, năm mảnh của bộ thắng đặc biệt. [draft.rs](src/draft.rs) khóa mọi lá được một hiệu ứng thắng gọi tên, nên thêm bộ thắng mới thì khóa tự theo.

### So sánh

```json
{"op":"simulate","code":"MM-01","home":"meo","away":"ai-hoi","seed":"0123456789abcdef","pairs":4,"bot":1,"draft":{"name":"Mèo chấm công","level":4,"atk":3600,"effect":"MM-02"}}
```

Bản nháp trên cố ý tăng mạnh công và mượn hiệu ứng của MM-02 để kiểm đường mô phỏng. Bốn cặp ở dữ liệu hiện tại cho 4/8 ván thắng trước và 4/8 sau, hai cặp đổi kết quả. Mẫu nhỏ này không đủ kết luận cân bằng.

- `home` thuộc `decks` của mã mẫu, luôn ở ghế 0. `away` là một bộ dựng sẵn bất kỳ. Seed là chuỗi đúng 16 chữ số hệ 16 để giữ đủ 64 bit. Cặp tiếp theo tăng seed thêm 1, quay về 0 sau giá trị lớn nhất.
- `pairs` từ 1–16. Mỗi seed chạy hai thứ tự đi trước trên bản gốc và bản thử, tổng 4 ván. Cả hai bên dùng `bot` 0 (Mới) hoặc 1 (Thường).
- `before` và `after` có `games, wins, losses, draws, errors, meanTurns`. `firstWins` và `secondWins` đếm thắng khi bộ thử đi trước và đi sau. `turn1Wins` đếm thắng ngay trong lượt mở màn. `changed` đếm cặp kết quả khác nhau khi so cùng seed và cùng bên đi trước, kể cả hòa.
- `plays` đếm lần bộ thử gọi thường, tự gọi, gọi từ Extra Deck, lật hoặc kích hoạt lá thử. Việc úp được tính riêng ở `sets`. Đánh, đổi thế hoặc dùng làm nguyên liệu không tăng `plays`. `playedGames` là số ván có ít nhất một lần như vậy.
- `examples` giữ hai mẫu đối ứng, mỗi thứ tự đi trước một ván. Ưu tiên ván có dùng lá. Mỗi mẫu có `seed, first, winner, turns, moves, plays, sets, log`. Ghế thắng là 0 hoặc 1; giá trị khác là hòa hoặc ván bị gián đoạn. Ván gián đoạn tính vào `errors`, và khi có lỗi thì bỏ kết quả so sánh. Giới hạn là 60.000 câu trả lời cho cả yêu cầu.
