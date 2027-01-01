# Kiểm tra ngôn ngữ trên bản phát triển

Bản Windows 0.2.0 có 11 lựa chọn, mặc định tiếng Việt. Chọn **VI · Tiếng Việt** ở sảnh hoặc mở **Tạm dừng → Tùy chọn** trong ván để đổi ngôn ngữ. Bản Windows lưu lựa chọn trong hồ sơ. Bản web lưu trong trình duyệt.

## Khi sửa lời trong game Windows

1. Tìm cụm từ trong [bảng chung](../../arena/data/i18n/common.json), [giao diện](../../arena/data/i18n/unity-ui.json) hoặc [các câu của trận đấu](../../arena/data/i18n/events.json). Mỗi dòng theo thứ tự mã trong `locales`. Khi sửa một câu trong `academy.json`, sửa cả dòng tương ứng trong [bảng bài học](../../arena/data/i18n/lessons.json). Chữ hiệu ứng của lá được dịch theo cụm từ trong [card-words.json](../../arena/data/card-words.json), xem mục dưới.
2. Với một câu thay đổi theo trận, thêm trọn câu và khai báo kiểu từng tham số trong `parameters`. Tiếng Việt đánh số từ `{0}` theo thứ tự xuất hiện. Các tiếng khác có thể đảo vị trí nhưng phải giữ đủ biến. Chỉ dùng `raw` cho tên meme, tên bộ do người chơi đặt hoặc mã cần giữ nguyên. Dùng `num` cho số, `label` cho nhãn đã có bản dịch, `zone` cho ô trên bàn và `coin` cho kết quả tung đồng xu.
3. Chạy `node scripts/arena/languages.mjs`. Kiểm thư viện hiệu ứng sau khi đã dựng dữ liệu thẻ. Khi đổi ký tự, xem [cách tạo lại bộ phông](../../scripts/arena/fonts/README.md). Bản dựng Windows tự gọi `--unity` và chỉ nạp từ điển của tiếng được chọn.
4. Chạy bài thử dưới đây trên máy đã cài Unity và Rust.

```powershell
.\scripts\arena\build.ps1
.\scripts\arena\check-player.ps1 -Scenario languages -Label languages-review -Width 1366 -Height 768
```

Trong `arena/out/qa/languages-review`, xem `messages.tsv` để kiểm câu ghép, `labels.tsv` để so văn bản đầu vào và đầu ra, `overflow.tsv` để tìm nhãn quá chỗ. Đọc lại các ảnh chụp, nhất là đoạn chữ trên hình thẻ và nút tiếng Đức, Pháp. Bài thử tự đổi qua 11 ngôn ngữ, mở bài học, vào trận, chọn cách ra bài và kéo nút xuống sân. Nó còn kiểm tên thẻ trong nhật ký, hiệu ứng và công thức ghép. Các phép đo chỉ đại diện cho những màn đã mở.

## Khi sửa chữ hiệu ứng của lá

Lõi gửi mỗi câu hiệu ứng kèm một cây cụm từ (`words`). [CardWords.cs](../../unity/MemeDuel/Assets/Scripts/Client/CardWords.cs) ghép cây đó bằng bảng `card-words.json`, nên sửa một cụm là sửa mọi lá dùng cụm đó. Thiếu một cụm thì cả câu hiện bằng tiếng Việt, không trộn hai thứ tiếng.

- `{0}` là chỗ của mảnh con thứ nhất. Chữ ngay sau số đổi dạng của mảnh con: `s` số ít, `p` số nhiều, `d` tặng cách hoặc dạng riêng của tiếng đó, `m1`, `m2` là các dạng động từ, `<1` hợp giống và số với mảnh 1.
- `[n:một|nhiều]` chọn theo số, `[g:đực|cái|trung]` theo giống, `[m:…|…]` theo dạng động từ, `[c:…|…]` theo cách, `[e2:…|…]` theo việc mảnh 2 trống hay có chữ. Có thể thêm số mảnh, ví dụ `[g1:…|…]`.
- Mở đầu bằng `@1`, `@2`, `@3` để chọn lựa chọn thứ hai, thứ ba, thứ tư của `[g:…]` (giống cái, giống trung, hoặc loại từ trong tiếng Nhật, Hàn, Trung), `@p` cho số nhiều, `@<1` để lấy theo mảnh 1.
- Cột tiếng Việt phải trùng câu trong `arena/core/src/duel/phrase.rs`. Khi lõi thêm cụm mới, `cargo nextest run -p meme-duel-core --test words` báo tên cụm còn thiếu.

Tên hệ lấy từ bảng dịch chung.

## Khi thêm lá hoặc đổi tên lá

Mỗi lá có tên riêng ở từng ngôn ngữ, ghi theo mã trong [card-names.json](../../arena/data/card-names.json). Cột đầu là tên tiếng Việt đang dùng trong game, nên đổi tên ở `effects.jsonl` mà quên bảng này thì `languages.mjs` báo lỗi.

- Meme đã có tên quen ở nước đó thì dùng đúng tên ấy. Câu tiếng Anh mà người ở đó vẫn nói bằng tiếng Anh thì để nguyên. Câu đùa chỉ người Việt hiểu thì viết lại cho người bản xứ cười được, không dịch từng chữ.
- Tối đa 46 cột chữ Latin hoặc 20 chữ Đông Á. Hai lá không trùng tên trong cùng một tiếng, và không lấy tên tiếng Việt của lá khác.
- Lõi, bản lưu, bộ bài và mạng LAN vẫn dùng mã và tên tiếng Việt. Game chỉ đổi tên lúc vẽ, qua `DuelLanguage.CardName`. Chỗ nào vẽ nguyên văn (`verbatim`) thì gọi `db.Shown(id)`.
- Câu dịch cứ ghi tên lá, tên hệ bằng tiếng Việt như câu gốc. `languages.mjs` tự thay bằng tên của ngôn ngữ đó lúc đóng gói, kể cả trợ từ tiếng Hàn đi sau, và đánh dấu tên lá để `SummonNames.Apply` không đổi chữ bên trong tên. Thêm `--quoted` để liệt kê câu có tên chưa khớp.
- Ô tìm kiếm nhận cả tên đang hiện lẫn tên tiếng Việt.
- Thêm chữ Nhật, Hàn, Trung mới thì dựng lại phông. Mặt lá in sẵn tiếng Việt: các tiếng khác phủ nền trống `Studio/plate-*.bytes` do `print.mjs` tạo rồi viết tên mới lên.

## Khi sửa bản web

Giữ thuật ngữ chung với Windows. Văn bản thẻ riêng của web nằm trong [src/i18n](../../src/i18n). Khi đối chiếu mô tả, dùng đúng luật và chỉ số của từng phiên bản. Một số lá có chỉ số khác nhau giữa hai máy luật. Tên meme, mã thẻ, chữ trong ảnh và tên bộ người dùng tự đặt luôn giữ cách viết ban đầu.

```sh
npm run build:pages
node design/check-languages.mjs
node design/check-foil.mjs
node design/check-play.mjs
npm test
```

Các phép kiểm trình duyệt dùng Playwright. Bài kiểm ngôn ngữ mở trang đã đóng gói ở hai kích thước. Bài kiểm nhũ so lớp nền và chủ thể khi kéo, thả và bật giảm chuyển động. Bài kiểm chơi thử cả chuột và mô phỏng cảm ứng. Trước khi phát hành, cần người đọc thành thạo từng tiếng rà thêm lời ghép ít gặp, thử trên điện thoại thật và thử LAN giữa hai máy dùng hai ngôn ngữ khác nhau.
