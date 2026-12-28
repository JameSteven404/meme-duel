# Meme Duel · Luật chung cho agent

Game thẻ bài meme cho Windows: Unity 6000.3.30f1 (giao diện) gọi lõi luật Rust qua C ABI. Bản web đã dừng, đừng phát triển thêm. Đang làm gì và còn gì: [docs/rust/DAI-TU.md](docs/rust/DAI-TU.md). Đọc tệp đó trước khi bắt tay vào việc.

## Luật cứng của chủ dự án

- Không bao giờ có nạp tiền, quy đổi tiền thật sang tiền ảo, hay pay to win. Mọi thứ trong game kiếm bằng chơi.
- Luật đấu theo Master Duel, không thêm luật nhà.
- Có ảnh rồi mới làm lá. Không trùng tên, không trùng ảnh, không trùng hiệu ứng.
- Học cách làm của Master Duel, không lấy tranh, chữ, logo hay âm thanh của Konami.
- Cái gì 2D thì 2D hẳn, cái gì 3D thì 3D hẳn. Ảnh tĩnh đứng yên; chỉ lá GIF mới động.
- Không câu hỏi trắc nghiệm trong phần hướng dẫn chơi.

## Việc lặp lại thì chạy script, đừng làm tay

| Việc | Lệnh | Agent chỉ cần |
| --- | --- | --- |
| Kiểm công cụ | `. .\scripts\tools\env.ps1` | đọc dòng cuối |
| Đo ba mức máy | `cmd /c "cargo run --release --locked -p meme-duel-core --example bot_ladder -- 156 20261227 4 > arena\out\bot-ladder.json"` | so tỷ lệ thắng, khoảng tin cậy và độ trễ theo [BOT-C3](docs/rust/BOT-C3.md) |
| Đo vòng rút và ảnh hưởng tới 39 bộ | `python scripts/arena/draw_options.py` rồi thêm `--study burn`, `--study search` hoặc `--study league --out arena/out/<nhãn mới>` | so cùng hạt theo [CAN-BANG-RUT-BAI](docs/rust/CAN-BANG-RUT-BAI.md), kiểm công cụ bằng `python scripts/arena/test_draw_options.py` |
| Soát lỗi trước khi commit | `node scripts/check.mjs` | đọc phần HỎNG, nếu có |
| Tìm và tải ảnh, GIF | `python scripts/memes/find.py search <danh sách.tsv>` | nhìn tấm chọn, ghi số |
| Cất ảnh chủ dự án lưu tay | `python scripts/memes/find.py drop <thư mục>` | xử lý dòng bị từ chối |
| Cất ảnh đã chọn | `python scripts/memes/find.py take <tệp chọn>` | xử lý dòng bị từ chối |
| Tải kho meme dự trữ, chỉ cất chứ chưa làm lá | `python scripts/memes/bulk.py get arena/data/meme-lists/kho-du-tru.tsv --want <số>`, `sheet`, `reject <số…>` | nhìn tấm ảnh, ghi số ảnh hỏng |
| Kiểm kho ảnh | `python scripts/memes/store.py check` | đọc dòng cuối |
| Tách nền nhân vật trong GIF để nhảy ra khỏi lá, xem tấm ảnh kiểm, đóng gói | `python scripts/arena/cutouts.py [mã…]`, `--sheet <ảnh.jpg>`, `--pack` | nhìn tấm ảnh, ghi lá bỏ vào `arena/data/cutouts.json` |
| Kiểm bản nháp lá mới | `python scripts/memes/draft.py` | sửa dòng HỎNG |
| Kiểm giao dịch trong Sổ sưu tầm và quay lại đường mở hộp | `./scripts/arena/check-player.ps1 -Scenario book -Label <nhãn>` rồi `-Scenario movie -Take book -Label <nhãn-mới> -Timeout 1800` | kiểm ảnh, `book-sizes.tsv`, lịch sử và số dư. Mỗi lượt dùng hồ sơ QA mới. |
| Kiểm giao diện ngoài trận và quay đúng đường đã thử | `./scripts/arena/check-player.ps1 -Scenario menus -Label <nhãn>` rồi `-Scenario movie -Take menus -Label <nhãn-mới> -Timeout 1800` | xem ảnh các bước, kiểm mốc phim và âm, giữ riêng hồ sơ QA |
| Kiểm nút, điều chỉnh âm, quyết định, dừng và tua theo hình | `./scripts/arena/check-player.ps1 -Scenario feedback -Label <nhãn>` rồi `-Scenario movie -Take feedback -Label <nhãn-mới> -Timeout 1800` | chạy thêm `-Scenario sounds`, so các mốc AV direct ở bốn tốc độ và nghe bản xuất |
| Cắt phim ngắn và giữ mốc về đúng khung nguồn | `node scripts/review/highlights.mjs <mốc.json> <tệp-mới.mp4>` | đặt phim gốc cạnh phim đích, dùng cùng danh sách mốc cho trang góp ý, thử bằng `node --test scripts/review/highlights.test.mjs` |
| Kiểm nhịp triệu hồi, bốn mức va chạm và đỉnh âm | `./scripts/arena/check-arrivals.ps1` | thêm `-AudioRoot <thư mục WAV>` để kiểm ba mẫu chạm bàn và hai mẫu đánh thẳng đã duyệt |
| Xuất phim từ lần quay QA có âm và mốc cảnh | `node scripts/review/reel.mjs <thư-mục-movie-hoặc-ZIP> <tệp-mới.mp4>` | dùng ZIP từ `frames.ps1` để xuất lại trực tiếp, tiếng tự nâng tới −16 LUFS, kiểm mốc, xem và nghe bản xuất |
| Nối nhiều phần phim thành một tệp, cộng đúng mốc chương | `node scripts/review/join.mjs <tệp-mới.mp4> <phần-1.mp4> <phần-2.mp4> …` | xuất từng phần bằng `reel.mjs` trước để các phần to bằng nhau, đọc dòng cuối, thử bằng `node --test scripts/review/join.test.mjs` |
| Lưu khung hình một lần quay QA vào ZIP riêng | `./scripts/review/frames.ps1 -Label <nhãn> -Destination <thư-mục-lưu>` | mặc định giữ gốc, thêm `-RemoveFrames -WhatIf` để xem trước, bỏ `-WhatIf` khi cần dọn JPG đã kiểm chứng |
| Kiểm phối chủ đề và mở từng món | `./scripts/arena/check-player.ps1 -Scenario themes -Label <nhãn mới>` | hồ sơ QA riêng, quay cùng thao tác bằng `-Scenario movie -Take themes` |
| Kiểm ba sân thử và ảnh chọn | `node scripts/arena/check-tabletops.mjs` | `--from <thư mục Blender>` nhập lần đầu, từ chối ghi đè |
| Xem ba dáng mèo trên từng sân | `./scripts/arena/check-player.ps1 -Scenario candidates -Label <nhãn>` | kiểm chín cặp rồi quay bằng `-Scenario movie -Take candidates` trong ca được dùng Player |
| Kiểm ví, dữ liệu gói, lá thưởng, phân rã và chế lá | `./scripts/arena/check-collection.ps1` | kiểm thêm `-Scenario ledger` trong ca được dùng Player |

- Làm một việc giống nhau tới lần thứ ba thì viết script, kèm một phép thử, rồi thêm vào bảng này.
- Script in ngắn khi đạt và in đúng chỗ hỏng khi lỗi. Nhật ký dài ghi ra tệp, đừng đổ vào cuộc trò chuyện.
- Chỉ gọi nhiều agent cho việc cần suy nghĩ: thiết kế, cân bằng, soi lỗi khó. Đừng dùng agent để tải tệp hay dò trang web.
- Gửi agent đường dẫn tệp, đừng chép lại nội dung.

Python cho ảnh: `E:\MemeDuel\tools\venv-cutout\Scripts\python.exe`. Dùng đúng tệp này thay chữ `python` ở các dòng `find.py`, `bulk.py`, `store.py` và `cutouts.py` trong bảng trên; `python` của máy không có Pillow, NumPy và SciPy.

## Làm chung trong một thư mục

- Claude và Codex có thể sửa cùng lúc. Chạy `git status` trước khi sửa; tệp lạ là của bên kia, đừng hoàn tác hay ghi đè.
- Mỗi bên một nhóm tệp. Ghi tên việc đang giữ vào bảng "Đang làm" ở `docs/rust/DAI-TU.md`, xong thì xoá.
- Xong một bước thì commit và đẩy lên. Chỉ chủ dự án quyết định gộp vào `main`.
- Đừng commit `unity/MemeDuel/ProjectSettings/ProjectSettings.asset` khi nó chỉ thêm mã tổ chức Unity: kho này công khai.
- Ảnh meme và âm gốc nằm ở `E:\MemeDuel\assets` (kho riêng tư `meme-duel-assets`). Kho này chỉ giữ danh sách nguồn.
- Không gửi khoá, mật khẩu hay tệp `.env` cho agent khác.

Tiếng Việt trong game và tài liệu luôn đủ dấu.
