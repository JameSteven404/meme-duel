# Việc giao cho Codex

Quy trình làm việc từ 2026-12-02: **Codex làm phần code chính để tiết kiệm chi phí, Claude điều phối và review.** Từ hôm nay tới thứ Ba 2026-12-08 chỉ Codex làm; Claude quay lại từ thứ Ba để review và soát luật.

## Quy tắc chung cho mọi task

- Repo: `H:\nghịch ngợm linh tinh\meme-duel` (nhánh `main`, public, AGPL-3.0). Đọc `README.md`, `CONTRIBUTING.md`, và với engine thì đọc thêm `docs/superpowers/plans/*.md`.
- TypeScript strict, không dùng framework UI. `src/engine/` là luật thuần: không DOM, không mạng, tất định theo seed (không gọi `Math.random`). Engine dùng prompt + `respond`, có hàng đợi event; mục tiêu kiểm theo `moveSeq`/`targetSeqs`.
- Mỗi task: viết test trước nếu là sửa luật, chạy `npm test && npm run typecheck && npx vite build --config vite.pages.config.ts` cho xanh, rồi mới commit. Mỗi task một hoặc vài commit nhỏ, message tiếng Việt kèm prefix `feat`/`fix`/`test`. Chỉ commit file của task.
- Không commit code làm dở làm đỏ test. Push lên `main` khi task xanh.
- Không thêm dependency nếu không thật cần. Không dùng asset, hình ảnh hay client của Master Duel/MDPro3/YgoMaster.
- Làm xong một task thì đánh dấu `[x]` trong file này kèm commit hash.

## Hàng đợi (làm theo thứ tự)

- [x] **1. Sửa lỗi luật B-01…B-05** (`docs/rules/BUGS.md`). Bắt đầu từ đề xuất có sẵn `docs/rules/codex-proposal-B01-B05.md`: B-01 và B-05 đã chạy được; B-02/B-03 cần thêm phần chỉnh như ghi trong file; B-04 chưa thử. Test nằm ở `tests/rules/` (các test đang đánh dấu `it.fails` cho các lỗi này phải chuyển thành test thường và xanh). (`d907a07`)
- [x] **2. Sửa lỗi luật B-06…B-12** trong `docs/rules/BUGS.md`, cùng cách làm. (`bb71331`)
- [x] **3. Sửa các lỗi giao diện/bộ điều khiển** ở mục "Giao diện / bộ điều khiển" của `docs/rules/BUGS.md` (`design/play.ts`, `src/game/`). (`f74a79f`)
- [x] **4. Nút Pendulum và Link trên trang chơi** (`design/play.ts`): engine đã có `placePendulum`/`pendulumSummon` và triệu hồi Link (kế hoạch 4, commit tới a377075). Thêm thao tác đặt Scale, nút Pendulum Summon (chọn nhiều quái), Link Summon (chọn nguyên liệu, chọn ô theo mũi tên), và vẽ mũi tên Link trên sân. Bật Extra Deck Link cho bộ mẫu Ai Hỏi, bật bộ mẫu Lật Kèo (Pendulum) trong `src/game/decks.ts`. Kiểm bot đấu bot không treo. (`49489e8`)
- [x] **5. Hiệu năng trang chơi:** có phần làm dở chưa commit trong working tree (`design/play.*`, `design/PERF.md`, `tests/game/match.test.ts`) của phiên demo-bot. Đọc `design/PERF.md`, hoàn tất theo mục tiêu trong đó (chỉ vẽ lại lá thay đổi, gom vào `requestAnimationFrame`, bot không chặn UI, 60fps), test xanh rồi commit. (`97bddfd`)
- [ ] **6. Tìm ảnh cho lá còn thiếu** (luồng B, chạy song song với luồng A; chỉ đụng `public/cards/` và `scripts/images/`). Đọc `scripts/images/README.md`. Danh sách cần làm: lá trong `public/cards/_candidates/index.json` chưa có ảnh chính thức (`official` không true), gồm 37 lá người dùng đã loại ảnh (`public/cards/rejected.json`: phải tìm ảnh KHÁC ảnh đã loại) và khoảng 33 lá chưa duyệt. Với mỗi lá: đọc dòng lá trong `docs/card-list-v1.md` hoặc `docs/cards/expansion-*.md` để hiểu meme; tìm 2–3 ảnh đúng meme (Pinterest để hiểu ngữ cảnh, Wikimedia, thumbnail YouTube maxres, Imgflip, bài báo); tải về thư mục tạm ngoài repo; kiểm là file ảnh thật; tự mở xem từng ảnh; chuyển WebP rộng ≤840px (không phóng to), chất lượng 85–90, ≤250KB; lưu `public/cards/_candidates/<id>-c<n>.webp` và ghi `public/cards/_candidates/manifest.zzzzz-codex.json` theo cấu trúc trong README (ảnh mới đứng đầu, `note` bắt đầu bằng "codex: "). Cấm: ảnh khiêu dâm, máu me thật, ảnh người thường không nổi tiếng, asset của Master Duel. Chạy `node scripts/images/build-index.mjs`, build Pages, commit, push. Ghi cuối task: bao nhiêu lá có ảnh mới, lá nào vẫn không tìm được và vì sao. KHÔNG gắn ảnh chính thức: người dùng sẽ duyệt trên `images-review.html`.
- [ ] **7. Thử thêm một hệ mới** (luồng B, sau task 6; người dùng cho phép phá lệ đóng băng kho bài để thử). Đọc `CONTRIBUTING.md`, `docs/cards/NUMBERS.md` (số 33 đã giữ cho task này), `docs/cards/meme-registry.md` (không trùng meme), một file mẫu như `docs/cards/expansion-24.md`, và mục 7 của `docs/superpowers/specs/2026-12-01-meme-duel-design.md`. Chọn một chủ đề meme đang nổi chưa có trong kho, viết `docs/cards/expansion-33.md`: khoảng 20 lá Main + 5 lá Extra, lối chơi riêng, một kiểu triệu hồi chính, ít nhất 2 lá liên kết hệ khác, tên lá giữ nguyên câu meme, chỉ số theo ngân sách (`docs/balance/budget.md`), tiêu đề ghi "(bản nháp để duyệt)". Kèm ảnh ứng viên cho từng lá như task 6 (manifest `public/cards/_candidates/manifest-expansion-33.json`). Cập nhật registry. Commit, push.
- [ ] **8. Đánh bóng giao diện trang chơi** (luồng A, sau task 5; đụng `design/play.*`, `design/duel.css`, `src/ui/`). Phản hồi của người dùng: khựng và lag, khó đọc hiệu ứng, chi tiết nhỏ chưa chỉn chu, muốn bố cục và cảm giác như Master Duel (tự vẽ, không dùng asset của họ). Làm: bảng chi tiết lá cố định bên trái (chữ hiệu ứng ≥15px lấy từ `describeCard()`, cập nhật khi rê chuột hoặc chạm bất kỳ lá nào); menu hành động bật cạnh lá; hộp chọn mục tiêu dạng hàng lá cuộn ngang; trạng thái hover/active/disabled rõ; viền sáng cho lá dùng được; nút Pha rõ ràng; không lệch pixel ở 1920/1440/1280 và điện thoại dọc. Tự mở trang bằng trình duyệt để kiểm, lưu ảnh trước và sau vào `design/shots/`. Test và build xanh rồi commit, push.

## Để dành cho Claude (từ thứ Ba)

- Review toàn bộ commit của Codex trong tuần (soát luật, chất lượng).
- Thử nghiệm chạy game trên lõi ocgcore (YGOPro/EDOPro) bản WASM: đã có báo cáo dở trong phiên thử nghiệm, chưa có code trong repo.
- Soát lại giao diện kiểu Master Duel và hoạt ảnh sau khi người dùng duyệt.
