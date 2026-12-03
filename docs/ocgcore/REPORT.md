# Kết quả thử nghiệm ocgcore WASM

**Khuyến nghị giữ engine TypeScript cho Meme Duel.** Thử nghiệm EDOPro API 11.0 chạy được từ lúc chia bài đến thắng bằng LP trong Node và Edge. Có thể dùng lõi thử nghiệm để đối chiếu các tình huống luật cụ thể. Năm lá đối chiếu cho thấy có thể viết Lua từ đầu, đồng thời còn nhiều công việc ở giao thức, dữ liệu và kiểm thử trước khi cân nhắc thay lõi.

## Ván mẫu và hiệu năng

Chạy cùng seed `27`, hai bộ Trạm Đèn và Bến Gió có 42 lá mỗi bộ, 8.000 LP và 5 lá mở đầu. Mỗi bộ có sẵn một lá Phép mẫu Đèn báo trong tay đầu để thử việc nạp Lua, kích hoạt và gây sát thương qua lõi.

| Số đo | Kết quả |
| --- | --- |
| Kết quả ở cả hai môi trường | Bến Gió thắng sau 6 lượt, LP 0–7.700 theo thứ tự Trạm Đèn – Bến Gió |
| Hoạt động báo qua giao thức lõi | 361 lần xử lý, 186 prompt, 6 lượt triệu hồi thường, 7 đòn tấn công, 2 lần kích hoạt Phép Lua |
| Tệp `ocgcore.wasm` | 1.137.658 byte, khoảng 1,085 MiB. Gzip mặc định của Node cho 355.053 byte |
| Tệp nạp `ocgcore.mjs` | 11.884 byte, gzip 4.050 byte |
| Node 26.12.1 | Một lượt seed 27 mất 112,34 ms sau khi khởi tạo mô-đun, kể cả dựng duel |
| Edge 158.0.4370.45 | Nạp và khởi tạo WASM 120,5 ms trên localhost. Ván đầu 36,4 ms. 60 ván tiếp theo trong cùng Web Worker có trung vị 3,4 ms và P95 6,3 ms |
| Benchmark Node | 1.200/1.200 ván, seed `270001–271200`, trên 12 worker. 268.620 prompt, 6,00 giây tổng thời gian, khoảng 200 ván/giây |
| Thời gian từng ván trong benchmark | Trung vị 3,81 ms và P95 39,64 ms. Ván dài nhất 14 lượt. Cả 1.200 ván kết thúc khi một bên hết LP |

SHA-256 của WASM đo ở trên là `7a23812ab9dd358623eb22b54e649e19c952eb691d33af475cf3b42301ec51f0`. Bản Edge lấy WASM qua HTTP 200, kiểu `application/wasm`. Kiểm thử trình duyệt so từng giá trị trong kết quả ván với Node và thu được 0 lỗi hoặc cảnh báo. Số đo lấy trên máy Windows dùng chung cho các task, vì vậy phụ thuộc tải lúc chạy. Benchmark Node hạ ưu tiên tiến trình khi hệ điều hành cho phép và nhường CPU sau mỗi tám ván trên mỗi worker. Mẫu đo chỉ dùng các bộ bài thử nghiệm.

## Năm lá Meme Duel

Bộ so sánh đọc định nghĩa gốc từ `docs/balance/effects-v1.json` và đưa qua validator hiện tại. Hai engine nhận cùng trạng thái đầu và lựa chọn tương đương. WASM chạy năm script Lua tự viết với mã lá cục bộ. Engine TypeScript chạy qua `applyAction` và các API kiểm hành động hợp lệ. Cả 7 bài kiểm, gồm 9 tình huống, đạt trên snapshot `86b51ff` với các file lô đối chiếu.

| Lá | Kết quả tại cả hai engine |
| --- | --- |
| Ối dồi ôi · Quái hiệu ứng | Triệu hồi thường gây 500 sát thương. Một bản đặt sẵn trên sân không phát sinh sát thương. |
| Hóng biến · Phép | Chọn quái Ai Hỏi trong bộ và đưa đúng lá lên tay. Hai engine đều từ chối kích hoạt khi bộ không có mục tiêu hợp lệ. |
| Ét ô ét · Bẫy | Khi đối thủ tuyên bố tấn công trực tiếp, chặn đòn, giữ LP người phòng thủ và gây 500 sát thương cho bên tấn công. Bẫy xuống mộ. |
| Đông như kiến · Xyz | Hai quái Cấp 4 ghép thành Xyz có 2 nguyên liệu và 2.800 ATK. Tháo 1 để phá lá đối thủ, còn 2.500 ATK và hết lượt dùng hiệu ứng. Cặp chứa quái Cấp 3 không đủ điều kiện. |
| Rep tin nhắn · Link | Hai quái vào mộ và Link-2 vào Extra Monster Zone. Có nguyên liệu Ai Hỏi thì bốc đúng 1 lá. Hai nguyên liệu ngoài hệ thì không bốc. |

Các phép thử xác nhận LP, vùng bài, số nguyên liệu, ATK, điều kiện kích hoạt và lá được lấy lên tay. Độ phủ hiện tại tập trung vào các nhánh trong bảng. Các nhánh như vô hiệu trong chain phức tạp, đổi mục tiêu, nhiều hiệu ứng đồng thời, thời điểm trigger của Flip/Special Summon với Ối dồi ôi và cách xáo bộ sau tìm bài cần kịch bản riêng để kết luận tương đương.

Trên cùng snapshot, bộ test repo đạt 905 bài, bỏ qua 2 bài opt-in khi chạy `npm test -- --pool=threads --maxWorkers=5 --testTimeout=30000`. Lượt forks mặc định hết thời gian ở 5 bài có sẵn trên máy đang chạy nhiều task. Typecheck repo, typecheck thử nghiệm và build Pages đều đạt.

## Khó khăn khi chuyển lõi

- **Giao thức.** ocgcore gửi thông điệp nhị phân theo từng loại prompt. Độ rộng chỉ số ô và trường dữ liệu thay đổi theo thông điệp. Chẳng hạn, prompt đổi tư thế mã hoá ô bằng 1 byte trong khi nhiều lựa chọn ở Main Phase dùng 4 byte. Truy vấn lá còn gửi cờ công khai mặc định. Cầu nối hiện tại xử lý các prompt dùng trong ván mẫu và năm lá. Giao diện thật, replay và đối kháng cần đọc đầy đủ giao thức, che dữ liệu ẩn theo từng người chơi và đối chiếu hành động.
- **Luật và dữ liệu.** Lõi làm phần đấu và gọi Lua, còn game phải đưa vào dữ liệu lá, mã lá, tham số hiệu ứng, họ lá và script. Thử nghiệm chỉ ánh xạ đồ hình mũi tên và nhóm của các lá được chọn. Xyz và Link cần script thủ tục chọn nhóm nguyên liệu và ô hợp lệ. Trigger và cost phải được đọc lại theo ngữ cảnh của từng lá.
- **Vận hành.** Build ghim phiên bản lõi và Lua, tạo WASM từ mã nguồn và dùng SDK cục bộ. Bản chạy thử giả định hỗ trợ WebAssembly exception handling trên Node và trình duyệt hiện đại. Khi cân nhắc phân phối, cần chuẩn hoá build tự động và đi kèm nguồn tương ứng. [Nguồn và giấy phép](SOURCES.md)

## Ước lượng chuyển 1.300 lá sang Lua

Ước lượng sơ bộ tính cả viết hoặc tạo Lua, kiểm tra dữ liệu và một tình huống hồi quy cho từng lá. Tỷ trọng là giả định để dự trù, dựa trên các dạng hiệu ứng đã gặp trong thử nghiệm.

| Nhóm giả định | Số lá | Công mỗi lá | Tổng |
| --- | ---: | ---: | ---: |
| Quái thường và hiệu ứng dùng được mẫu đơn giản | 780 | 20–45 phút | 260–585 giờ |
| Hiệu ứng có nhiều điều kiện, cost hoặc chọn mục tiêu | 390 | 1–2 giờ | 390–780 giờ |
| Triệu hồi riêng, nhiều bước hoặc ngoại lệ luật | 130 | 3–6 giờ | 390–780 giờ |

Cộng khoảng 25% cho chuẩn hoá dữ liệu và kiểm thử chéo ra **1.300–2.680 giờ**, tương đương **8–17 tháng-người** ở 160 giờ/tháng. Đây là ước lượng cho kho bài và kiểm luật. Phần giao diện, bot, mạng và replay cần dự toán riêng. Lấy mẫu nhiều hệ và đo thời gian theo từng nhóm sẽ thu hẹp khoảng này.

## Chạy lại

```sh
node experiments/ocgcore/build.mjs
node experiments/ocgcore/run-node.mjs
npx vite build --config experiments/ocgcore/vite.config.mjs
node experiments/ocgcore/verify-browser.mjs
node experiments/ocgcore/bench.mjs
npx vitest run --config experiments/ocgcore/vitest.config.mjs
npx tsc -p experiments/ocgcore/tsconfig.json
```

Xem hướng dẫn trình duyệt và vị trí file build trong [README của thử nghiệm](../../experiments/ocgcore/README.md).
