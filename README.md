# Meme Duel

🇻🇳 Tiếng Việt · 🇬🇧 [English](README.en.md)

Game đấu bài **meme** chạy trên web, theo đúng luật Yu-Gi-Oh! (Master Rule), chơi với bạn bè qua mạng bằng mã phòng. Mỗi lá bài là một meme Việt hoặc quốc tế, và hiệu ứng của lá chính là câu đùa của meme đó. Ví dụ "Tôi hỏi" vô hiệu hoá "Ai hỏi", còn "Thì?" đi cùng "Mặt cười :)" thì ATK tăng vọt.

> Dự án **phi lợi nhuận, mã nguồn mở**, làm để giải trí. Mời mọi người cùng góp meme, lá bài, hệ mới, hiệu ứng và giao diện.

**Chơi thử bản thiết kế:** https://jamesteven404.github.io/meme-duel/

## Đang ở đâu

| Phần | Trạng thái |
|---|---|
| Kho bài (~1.340 lá, hơn 30 hệ) | ✅ đã chốt, đang cân bằng: [`docs/card-list-v1.md`](docs/card-list-v1.md), [`docs/cards/`](docs/cards/), [`docs/balance/`](docs/balance/) |
| Engine luật (TypeScript, có test) | ✅ lõi luật, chain/SEGOC, Dung hợp, Nghi lễ · 🚧 Synchro/Xyz · ⏳ Pendulum/Link: [`src/engine/`](src/engine/) |
| Khung lá và giao diện (trận đấu, xây bộ, tạo bài, kho bài) | 🎨 đang đánh bóng: [`design/`](design/), [`src/ui/`](src/ui/) |
| Hoạt ảnh triệu hồi kiểu Master Duel | 🎨 đang đánh bóng: `design/fx/` |
| Mở pack (gacha), độ hiếm, lá holo | ✅ prototype: `docs/gacha/`, `design/gacha/` |
| Tiền tệ trong game (không tiền thật) | ✅ prototype: `docs/economy/` |
| Đấu với bot | 🚧 đang làm: `design/play.html` |
| Chơi qua mạng (PeerJS + TURN) | 🚧 đang làm: `src/net/` |
| Ảnh lá bài | 🖼️ đang duyệt: `design/images-review.html` |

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
- Ảnh meme nằm trong `public/cards/`, nguồn ghi ở `public/cards/CREDITS.md`.
- Tên và nhân vật thuộc bản quyền của chủ sở hữu (Konami, các hãng phim, hoạt hình…) chỉ được nhắc tới ở mức meme chế, không dùng cho mục đích thương mại. Nếu bạn là chủ sở hữu và muốn gỡ một lá nào đó, hãy mở issue, chúng mình sẽ gỡ.
- Dự án không liên quan tới, và không được Konami hay Yu-Gi-Oh! bảo trợ.

## Giấy phép

Mã nguồn và nội dung chữ trong repo dùng [GNU AGPL-3.0](LICENSE) (đổi từ MIT ngày 2026-12-01 để dùng được lõi luật mã nguồn mở YGOPro/EDOPro). Ai sửa và đưa game lên mạng cũng phải công khai mã nguồn.
