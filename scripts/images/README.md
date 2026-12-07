# Ảnh lá bài: ứng viên và duyệt

`node scripts/images/build-index.mjs` gộp các file `public/cards/_candidates/manifest*.json` thành chỉ mục cho game và trang `design/images-review.html`. Nếu một lá có trong nhiều manifest, dữ liệu từ file đứng sau theo thứ tự tên được dùng. GitHub Pages chạy lệnh này trước khi build.

## Duyệt và gắn ảnh theo đợt

- Trang mở ở **Cần duyệt**. Chọn một hệ để duyệt hàng loạt các gợi ý chắc chắn của hệ đó. Trong **Duyệt từng lá**, dùng `1`–`9` để chọn ảnh, `Enter` hoặc `A` để duyệt, `R` để loại cả lượt ứng viên của lá, `S` để bỏ qua và `←` / `→` để chuyển lá.
- **Cần ảnh mới** hiện các lá chưa có ảnh chính thức và đã hết ứng viên để duyệt. **Bạn đã loại ảnh** lọc theo lịch sử loại, kể cả khi lá đã nhận ứng viên mới. Thanh tiến độ hiển thị số lá đã gắn ảnh chính thức trên tổng số lá của hệ hoặc toàn kho.
- **Xuất kết quả** tạo một file theo thời điểm xuất và ghi nhớ các quyết định đã xuất trong trình duyệt. Để xuất lại một lựa chọn, dùng **Mở lại** rồi xác nhận lại ảnh. Các lựa chọn từ bản cũ chỉ ghi số thứ tự ảnh nên cần xác nhận lại khi sang trang mới.
- Dùng **Đổi ảnh đã duyệt** để so ứng viên với ảnh chính thức hiện tại và chọn ảnh thay thế. File xuất mang SHA-256 của ảnh hiện tại để lần gắn chỉ thay đúng phiên bản đã xem.

```sh
node scripts/images/apply-approved.mjs approved-dot-1.json approved-dot-2.json
node scripts/images/apply-approved.mjs approved-dot-1.json approved-dot-2.json --out ./thu-gan-anh
node --test scripts/images/apply-approved.test.mjs
```

Script cần `ffmpeg` trong `PATH`. Truyền các đợt theo thứ tự xuất. Nếu lá đã có ảnh chính thức, chỉ quyết định thay thế có SHA-256 khớp mới ghi được. Một lượt loại mới liệt kê đúng tên file đã xem để các ứng viên thêm sau vẫn xuất hiện. File cũ có `rejected: [id, ...]` vẫn dùng được và lấy danh sách ứng viên từ manifest hiện tại. `--clean` dọn các ứng viên của những lá vừa gắn sau khi xử lý tất cả các đợt.

Kết quả **Căn ảnh chính thức** cũng xuất trong file này. Khi đợt chỉ có bản căn ảnh chính thức, script chỉ cập nhật `public/cards/art-adjust.json` và có thể chạy với `ffmpeg` vắng mặt. Script kiểm SHA-256 của ảnh đang gắn, cập nhật đúng mã lá và dùng `Đặt lại` để gỡ bản ghi. Ứng viên đã căn tự do đi kèm quyết định duyệt của chính ảnh đó. Script chép nguyên tệp WebP ứng viên và ghi bản căn vào JSON trong cùng lượt. Ảnh chỉ dùng kiểu cắt cố định vẫn đi qua quy trình cũ. Khi thay ảnh, thông số gắn với ảnh trước được gỡ.

`review-hints.json` lưu theo id lá. Mỗi dòng gợi ý có `file`, `confidence` (`high`, `medium` hoặc `low`), `reason` và `crop` nếu cần. Khi rà, xem ảnh gốc và bản cắt giữa, đối chiếu dòng meme trong tài liệu bài, rồi so pHash với ảnh của các lá khác. Trang bỏ qua gợi ý nếu file đã biến mất hoặc bị loại.

## Phiên mở rộng tự thêm ứng viên
- **Ảnh:** đặt ở `public/cards/_candidates/<id>-<n>.webp`, với n = 1..3, ảnh tốt nhất là số 1. Chuẩn ảnh:
  - WebP rộng ≤ 840px, giữ tỉ lệ, không crop, không phóng to;
  - quality 85–90, ≤ ~250KB;
  - đã kiểm magic bytes là JPEG/PNG/GIF/WEBP.
- **Manifest:** mỗi file bài một manifest `public/cards/_candidates/manifest-expansion-XX.json`.

Cách dễ nhất là dùng script, nó lo tải, kiểm tra, chuyển đổi và ghi manifest:

    node scripts/images/fetch.mjs <cards.json> <research-dir> <raw-dir-ngoài-repo> manifest-expansion-XX.json

- `cards.json`: `[{ code, meme, system, file, view: CardView }]`. `view` là dữ liệu vẽ lá (`src/ui/card/types.ts`), tối thiểu `{ id, name, kind, tags: [] }`.
- `research-dir/out*-*.json`: `[{ id, code, origin, candidates: [{ url, page, context, license, note, width, height, seen }], skip }]`.

## Cấu trúc manifest
```json
{ "cards": [ {
  "id": "slug-la", "code": "XX1", "name": "Tên lá", "meme": "meme gốc", "origin": "nguồn gốc (1 câu) | null",
  "system": "Tên hệ", "file": "expansion-XX.md", "view": { "id": "slug-la", "name": "Tên lá", "kind": "monster", "tags": [] },
  "candidates": [ { "file": "slug-la-1.webp", "url": "ảnh gốc", "page": "trang nguồn", "context": "link pin / trang ngữ cảnh",
    "license": null, "note": "thấy gì, vì sao đúng meme", "width": 1280, "height": 720, "lowRes": false, "seen": true, "dupOf": null } ],
  "skip": null
} ] }
```
`skip` là lý do khi không có ảnh. `lowRes` = cạnh ngắn của ảnh gốc < 840px.
