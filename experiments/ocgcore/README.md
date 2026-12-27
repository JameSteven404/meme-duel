# Thử nghiệm ocgcore WASM

Cần Node 24+, Git, Python và các dependency đã cài của Meme Duel. Chạy từ gốc repo.

```sh
node experiments/ocgcore/build.mjs
node experiments/ocgcore/run-node.mjs
npx vite build --config experiments/ocgcore/vite.config.mjs
npx vite preview --config experiments/ocgcore/vite.config.mjs
```

Mở địa chỉ localhost mà Vite in ra. Trang tự chạy seed `27` trong Web Worker và hiển thị bộ thắng, LP cuối ván và số lượt. Có thể truyền seed dạng uint32 vào `run-node.mjs`. Cả hai bộ có 42 lá mẫu, bắt đầu ở 8.000 LP và 5 lá trên tay. Mỗi bộ đặt một bản Đèn báo trong tay đầu để kiểm đường nạp và giải quyết script Lua.

```sh
node experiments/ocgcore/verify-browser.mjs
node experiments/ocgcore/bench.mjs
npx vitest run --config experiments/ocgcore/vitest.config.mjs
npx tsc -p experiments/ocgcore/tsconfig.json
```

`rules.test.ts` dựng lại các tình huống khó của lõi luật Rust trong ocgcore và so cùng một kết quả. Mã T... tra ở [LUAT-DAC-TA.md](../../docs/rust/LUAT-DAC-TA.md).

Benchmark mặc định dùng một worker cho mỗi CPU logic theo Node và chạy 100 ván mỗi worker. Truyền số ván mỗi worker làm đối số thứ nhất để đổi cỡ mẫu. Seed bắt đầu từ `270001` và mỗi worker nhận một dải riêng, có nhịp nghỉ ngắn để nhường CPU.

Xem [nguồn, giấy phép và phiên bản](../../docs/ocgcore/SOURCES.md) và [báo cáo kết quả](../../docs/ocgcore/REPORT.md).
