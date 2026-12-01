# Meme Duel

Game đấu bài **meme** chạy trên web, theo đúng luật Yu-Gi-Oh! (Master Rule), chơi với bạn bè qua mạng bằng mã phòng. Mỗi lá bài là một meme Việt hoặc quốc tế, và hiệu ứng của lá chính là câu đùa của meme đó. Ví dụ "Tôi hỏi" vô hiệu hoá "Ai hỏi", còn "Thì?" đi cùng "Mặt cười :)" thì ATK tăng vọt.

> Dự án **phi lợi nhuận, mã nguồn mở**, làm để giải trí. Mời mọi người cùng góp meme, lá bài, hệ mới, hiệu ứng và giao diện.

**Chơi thử bản thiết kế:** https://jamesteven404.github.io/meme-duel/

## Đang ở đâu

| Phần | Trạng thái |
|---|---|
| Kho bài (~400 lá, 5 hệ Việt + nhiều hệ mở rộng) | ✅ có list, đã cân bằng sơ bộ: [`docs/card-list-v1.md`](docs/card-list-v1.md), [`docs/cards/`](docs/cards/) |
| Engine luật (TypeScript, có test) | 🚧 đang code: [`src/engine/`](src/engine/) |
| Giao diện (khung lá, trận đấu, xây bộ, tạo bài) | 🎨 prototype: [`design/`](design/), [`src/ui/`](src/ui/) |
| Hoạt ảnh triệu hồi kiểu Master Duel | 🚧 đang làm: `design/fx/` |
| Mở pack (gacha) + lá bóng/holo | 🔬 đang nghiên cứu: `docs/gacha/` |
| Chơi qua mạng (PeerJS + TURN) | ⏳ chưa làm |

Thiết kế tổng thể nằm ở [`docs/superpowers/specs/2026-12-01-meme-duel-design.md`](docs/superpowers/specs/2026-12-01-meme-duel-design.md).

## Chạy ở máy

Cần Node 24+.

```bash
npm install
npm test                                        # test engine
npx vite design                                 # xem prototype giao diện
npx vite build --config vite.pages.config.ts    # build bản chơi thử
```

## Đóng góp

Đọc [CONTRIBUTING.md](CONTRIBUTING.md). Muốn đề xuất lá bài mới thì cách nhanh nhất là mở một issue bằng mẫu **"Đề xuất lá bài"**.

## Lưu ý về nội dung

- Game có hài đen và cà khịa. Đây là meme, nhưng cũng đừng quá đà, xem quy tắc nội dung trong CONTRIBUTING.
- Ảnh meme **không** có trong repo. Mỗi lá chỉ ghi tên meme gốc, và người chơi tự gắn ảnh.
- Tên và nhân vật thuộc bản quyền của chủ sở hữu (Konami, các hãng phim, hoạt hình…) chỉ được nhắc tới ở mức meme chế, không dùng cho mục đích thương mại. Nếu bạn là chủ sở hữu và muốn gỡ một lá nào đó, hãy mở issue, chúng mình sẽ gỡ.
- Dự án không liên quan tới, và không được Konami hay Yu-Gi-Oh! bảo trợ.

## Giấy phép

Mã nguồn và nội dung chữ trong repo dùng [MIT](LICENSE).
