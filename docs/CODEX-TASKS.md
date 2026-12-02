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
- [ ] **4. Nút Pendulum và Link trên trang chơi** (`design/play.ts`): engine đã có `placePendulum`/`pendulumSummon` và triệu hồi Link (kế hoạch 4, commit tới a377075). Thêm thao tác đặt Scale, nút Pendulum Summon (chọn nhiều quái), Link Summon (chọn nguyên liệu, chọn ô theo mũi tên), và vẽ mũi tên Link trên sân. Bật Extra Deck Link cho bộ mẫu Ai Hỏi, bật bộ mẫu Lật Kèo (Pendulum) trong `src/game/decks.ts`. Kiểm bot đấu bot không treo.
- [ ] **5. Hiệu năng trang chơi:** có phần làm dở chưa commit trong working tree (`design/play.*`, `design/PERF.md`, `tests/game/match.test.ts`) của phiên demo-bot. Đọc `design/PERF.md`, hoàn tất theo mục tiêu trong đó (chỉ vẽ lại lá thay đổi, gom vào `requestAnimationFrame`, bot không chặn UI, 60fps), test xanh rồi commit.

## Để dành cho Claude (từ thứ Ba)

- Review toàn bộ commit của Codex trong tuần (soát luật, chất lượng).
- Thử nghiệm chạy game trên lõi ocgcore (YGOPro/EDOPro) bản WASM: đã có báo cáo dở trong phiên thử nghiệm, chưa có code trong repo.
- Soát lại giao diện kiểu Master Duel và hoạt ảnh sau khi người dùng duyệt.
