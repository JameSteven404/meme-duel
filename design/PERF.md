# Hiệu năng trang Chơi thử (`design/play.*`)

Đo ngày 2026-12-01 trên bản build Pages (`vite build --config vite.pages.config.ts`), Chromium trong Claude Desktop, máy dev, cửa sổ 1440×900. Bật `?perf` thì trang ghi thời gian mỗi lần vẽ và phần chạy đồng bộ của từng fx vào `window.__perf`.

**Giới hạn của lần đo:** panel trình duyệt bị ẩn trong lúc đo, nên `requestAnimationFrame` chỉ chạy khoảng 1 lần/giây và không đo được fps. Vì vậy số dưới đây là **thời gian JS đồng bộ + layout bị ép** của mỗi thao tác, cộng với **long task** (tác vụ ≥ 50 ms chặn luồng chính) lấy từ `PerformanceObserver('longtask')`. Chưa giả lập được 4× CPU slowdown (cần DevTools). Cột "4× ước" chỉ là số đo nhân 4.

## Mốc tham khảo ngày 2026-12-01

| Chỉ số | Trước (9679c52) | Sau | 4× ước (sau) |
|---|---|---|---|
| Click lá trên tay → menu hiện (JS, trung vị / tối đa) | 15,9 / 23,6 ms | **4,4 / 6,7 ms** | ~18 / 27 ms |
| Ảnh `<img>` bị tạo lại mỗi click | 6 (cả bàn vẽ lại) | **0** | |
| Rê chuột qua lá (JS, trung vị) | 0,4 ms | 0,8 ms | ~3 ms |
| Rê chuột: layout tối đa (khi phải vẽ lá lớn mới ở bảng chi tiết) | 19,8 ms | 22,4 ms | ~90 ms (chỉ lần đầu với mỗi lá) |
| Bấm "Vào trận" (JS) | 379 ms | **129 ms** | ~520 ms, chạy dưới màn "DUEL!" |
| Mỗi lần vẽ trong lúc chơi (trung vị / tối đa) | cả bàn mỗi lần | **2–3 / 15 ms** | ~10 / 60 ms |
| Long task trong lượt của bot (15 s) | 3 lần: 66, 79, 51 ms | **0** (chỉ còn lúc vào trận: lần vẽ đầu 85 ms + đo chữ khung lá 78 ms) | |
| Engine + bot mỗi nước (node, trung bình / tối đa) | 3,5 / 8 ms | không đổi | ~14 / 32 ms, bản đo này chạy bot trên luồng chính |

## Đã sửa

- **Không vẽ lại cả bàn.** Khung bàn (các ô, chồng bài, bảng LP) dựng một lần mỗi trận. Mỗi khung chỉ thay ô nào có lá đổi.
- **Giữ phần tử lá theo chữ ký trạng thái** (uid, mặt, thế, ATK/DEF, nguyên liệu, dùng được hay không, ảnh). Trạng thái không đổi thì trả lại đúng phần tử cũ. Nhờ vậy `renderCard` không phải tạo lại DOM, ảnh không phải giải mã lại, và khung lá không phải đo lại chữ (`fitCards`, phần tốn nhất).
- **Chọn lá / rê chuột chỉ đổi class**, không vẽ lại. Bảng chi tiết chỉ vẽ lại khi đổi sang lá khác hoặc ATK/DEF đổi.
- **Không đọc layout xen giữa các lần ghi.** `--fit` của sân chỉ tính khi dựng khung và khi đổi cỡ cửa sổ (gom vào rAF). Toast bật lại animation bằng rAF thay vì `offsetWidth`. Menu đọc vị trí một lần sau khi ghi xong.
- **Nhật ký chỉ nối dòng mới**, giữ tối đa 300 dòng.
- **Timer:** fx có hạn giờ dùng `withTimeout` (xoá timer khi xong); tự kết thúc lượt chỉ có một timer; toast một timer.
- Ảnh lá: `renderCard` đã có `loading=lazy` + `decoding=async`, kích thước ô do CSS khung lá cố định nên không nhảy layout.

## Bản Pages ngày 2026-12-02

Mỗi đợt cập nhật ghế chơi dùng chung một lần vẽ trong `requestAnimationFrame`. Bot và engine của trận cục bộ chạy trong Web Worker. Khi đổi trận, trang đóng worker cũ và bỏ qua sự kiện còn sót của trận trước. Việc đo chữ chia thành từng nhóm tối đa hai lá mỗi khung.

Đo bằng Edge headless, trang ở trạng thái hiển thị, 1440 × 900, DPR 1, có hoạt ảnh. Chọn seed 19 với hai bộ mặc định. Sau khi vào trận 2,2 giây, bấm kết thúc lượt và rê chuột 11 lần trong lúc bot chơi. Lấy hiệu giữa các mốc rAF liên tiếp trong 9 giây. DevTools áp hệ số CPU cho từng lượt đo độc lập.

| CPU | FPS trung bình | Khung trung vị | Khung P95 | Tác vụ chính ≥ 50 ms | Lần vẽ bàn lâu nhất |
|---|---:|---:|---:|---:|---:|
| 1× | 57,33 | 16,7 ms | 16,8 ms | 0 | 2,3 ms |
| Chậm 4× | 51,78 | 16,7 ms | 33,3 ms | 9, tối đa 157 ms | 28,5 ms |

Ở 1×, 95% khung đạt nhịp khoảng 60 Hz. Các đoạn hoạt ảnh dài kéo trung bình xuống 57,33 FPS. Khi giả lập CPU chậm 4×, trình duyệt còn mất khung trong lúc đo chữ và chạy hiệu ứng. Hai lượt đo này chỉ bao phủ đầu lượt bot trên máy thử.
