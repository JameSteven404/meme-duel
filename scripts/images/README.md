# Ảnh lá bài: ứng viên và duyệt

Trang duyệt `design/images-review.html` gộp mọi `public/cards/_candidates/manifest*.json` lúc build. Lá trùng id thì file đứng sau theo thứ tự tên ghi đè.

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
