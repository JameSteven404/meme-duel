# Meme Duel · hoạt ảnh (`src/ui/fx`)

Prototype hoạt ảnh trận đấu: đủ 9 kiểu triệu hồi, cut-in cho quái mạnh, lật, kích hoạt, chain, tấn công, sát thương, phá huỷ, rút bài, lượt/pha, "DUEL!", thắng/thua, cùng bản "meme hoá" bật tắt được. Không thêm thư viện: CSS + Web Animations API + một canvas hạt tự viết (`particles.ts`). Nhịp và thứ tự pha lấy cảm hứng từ Master Duel, xem [`RESEARCH.md`](./RESEARCH.md).

## Xem demo

```
npm run dev
```

Mở `/design/fx/`. Mỗi nút diễn một hoạt ảnh trên sân giả. Tuỳ chọn: Meme hoá, Bật hoạt ảnh, Tốc độ (0,25× để soi từng pha), Giảm chuyển động. URL `?meme` bật sẵn meme, `?play=Fusion` tự bấm nút "Fusion".

Lưu ý: nếu máy bật "giảm chuyển động" thì trang chạy bản rút gọn (chỉ mờ dần). Chọn "Giảm chuyển động: không" để xem bản đầy đủ.

## API

```ts
import { setFxConfig, playSummonFx, playChainFx /* … */ } from '../src/ui/fx';
```

Mọi hàm `play*Fx` trả `Promise` xong khi phần chính diễn xong. Hạt và chữ meme có thể còn bay thêm một chút sau đó, nhưng không chặn. UI nên `await` rồi mới xử lý event kế tiếp của engine. Lớp hiệu ứng (`.fx-layer`, `position: fixed`, `pointer-events: none`) tự tạo và gắn vào `<html>`.

### Cấu hình

```ts
setFxConfig({
  enabled: true,          // false: bỏ hết, Promise trả ngay (vẫn đặt trạng thái cuối, ví dụ số LP)
  speed: 1,               // 2 = nhanh gấp đôi
  meme: false,            // rung mạnh, chữ to bay ra, deep-fry, kính râm 😎, "EMOTIONAL DAMAGE"
  reducedMotion: 'auto',  // 'auto' theo prefers-reduced-motion | 'always' | 'never'
  shakeTarget: null,      // phần tử bị rung; mặc định <body>. Nên trỏ vào khung sân.
});
getFxConfig();
```

Khi giảm chuyển động: triệu hồi và rút bài chỉ mờ dần ~200 ms. Kích hoạt và tấn công chỉ viền màu, sát thương chỉ hiện số. Badge chain vẫn hiện nhưng không bay. Không rung, không hạt, không cut-in.

### Triệu hồi

```ts
playSummonFx(kind: SummonKind, cardEl: HTMLElement, opts?: SummonFxOpts): Promise<void>
type SummonKind = 'normal' | 'tribute' | 'special' | 'fusion' | 'ritual' | 'synchro' | 'xyz' | 'pendulum' | 'link';
```

UI vẽ state **mới** trước, tức lá đã nằm ở ô đích. Sau đó gọi hàm này với phần tử lá đó. Hàm ẩn lá trong pha dồn rồi cho lá đáp xuống ở cuối. Nguyên liệu truyền phần tử của state **cũ** (vẫn còn trên màn). Hàm tạo bản sao để diễn, rồi đặt `opacity: 0` cho bản gốc. Vẽ lại sau khi `await` là sạch.

| `opts` | Dùng cho |
|---|---|
| `materials: HTMLElement[]` | nguyên liệu / lá hiến tế. Synchro: phần tử đầu là Tuner |
| `card: CardView` | vẽ cut-in cỡ `lg` cho nét; đọc `level`, `monsterType`, `linkArrows` |
| `name`, `level`, `extraDeck` | thay cho `card` nếu không có |
| `cutIn: boolean` | ép bật/tắt cut-in. Mặc định: **cấp ≥ 7 hoặc quái Extra Deck** (đọc từ `card`, không có thì đếm sao và xem class khung của `cardEl`) |
| `tunerLevel` | Synchro: số vòng xanh (mặc định 3) |
| `scales: [el, el]` | Pendulum: hai ô Scale; thiếu thì cột sáng ở hai mép màn hình |
| `targets: HTMLElement[]` | Pendulum: các lá khác được triệu hồi cùng lúc |
| `linkArrows` | Link: mũi tên sáng lên; mặc định lấy từ `card` |
| `stage: HTMLElement` | tâm diễn cho Fusion / Xyz / Link; mặc định giữa màn |

Thời lượng ở 1×: Normal 0,6 s · Tribute 1,1 s · Special 0,8 s · Fusion ~2,2 s · Ritual ~1,8 s · Synchro ~2,2 s · Xyz ~2,3 s · Pendulum ~2,2 s · Link ~1,6 s (với 3 nguyên liệu) · cut-in thêm ~1,4 s.

`playCutIn(cardEl, { card?, name? }, kind)`: gọi riêng cut-in, ví dụ khi ace tấn công.

### Các hoạt ảnh khác

| Hàm | Ghi chú |
|---|---|
| `playFlipFx(cardEl, { reveal? }) → Promise<HTMLElement>` | `reveal()` chạy giữa chừng (lá nghiêng 90°): UI đổi lá úp sang ngửa, trả phần tử mới nếu đã thay. Trả về phần tử cuối. |
| `playActivateFx(cardEl, { type? })` | `type`: `spell` / `quickplay` / `trap` / `counter` / `monster`. Không truyền thì đoán theo class khung. Lá úp thì lật trước bằng `playFlipFx`. |
| `playChainFx(cardEl, link, { waiting? })` | Badge số link + xích nối link trước. `waiting` cho badge nhấp nháy (chờ phản hồi). Badge sống tới khi giải. |
| `playChainResolveFx(link)` | Giải từ link cao nhất xuống: badge loé rồi vỡ. |
| `clearChainFx()` | Xoá mọi badge (ví dụ khi chain bị huỷ hay vẽ lại toàn bộ). |
| `playAttackFx(attacker, target \| null, { direct? })` | Tấn công trực tiếp: `target` là khung LP / avatar đối thủ, hoặc `null` (lao về mép màn). |
| `playDamageFx(lpEl, amount, { valueEl?, from?, to? })` | `amount < 0` mất LP, `> 0` hồi. Có `valueEl` + `from` + `to` thì đếm số chạy và đặt số cuối. |
| `playDestroyFx(cardEl)` | Vỡ thành 12 mảnh. Lá gốc để `opacity: 0`; UI vẽ lại (đưa xuống Mộ) sau khi xong. |
| `playDrawFx(deckEl, cardEls)` | Thêm lá vào tay trước rồi gọi hàm này. Lá bay từ Deck về chỗ, nhiều lá lệch nhau 120 ms. |
| `playTurnFx('me' \| 'opp', { turn?, text? })` | Dải "Lượt của bạn" / "Lượt đối thủ". |
| `playPhaseFx(label)` | Dải nhỏ khi đổi pha. |
| `playDuelStartFx({ me?, opp? })` | Màn "DUEL!". |
| `playResultFx('win' \| 'lose' \| 'draw') → Promise<HTMLElement>` | Lớp phủ còn lại (nhận click) sau khi diễn; UI gắn nút rồi tự `remove()`. |
| `shake(power)` | Rung `shakeTarget`. |

## Nối vào event của engine (gợi ý cho kế hoạch UI)

Engine chưa có tên event chốt. Ánh xạ dự kiến:

| Event | Gọi |
|---|---|
| `summoned` (normal / tribute) | `playSummonFx(tributes.length ? 'tribute' : 'normal', el, { materials, card })` |
| `specialSummoned` | `playSummonFx(method ?? 'special', el, { materials, card, … })`, với `method` lấy từ cách triệu hồi (fusion/synchro/…) |
| `flipped` / lá úp được lật | `playFlipFx` |
| `activated` | `playActivateFx` rồi `playChainFx(el, chainLink)` |
| `chainResolved(link)` | `playChainResolveFx(link)` |
| `attackDeclared` | `playAttackFx` |
| `destroyed` | `playDestroyFx` |
| `battleDamage` / `effectDamage` / `lpGained` | `playDamageFx` |
| `drew` | `playDrawFx` |
| `turnStarted` / `phaseChanged` | `playTurnFx` / `playPhaseFx` |
| bắt đầu / kết thúc trận | `playDuelStartFx` / `playResultFx` |

Cách chạy gợi ý: một hàng đợi event. Với mỗi event: render state sau event → `await` hoạt ảnh tương ứng → event kế tiếp. Event không có hoạt ảnh thì render luôn.

## Giới hạn đã biết

- Toạ độ đo bằng `getBoundingClientRect` lúc bắt đầu. Nếu bố cục đổi giữa chừng (cuộn, đổi cỡ) thì hiệu ứng lệch tới khi diễn xong. Badge chain không tự bám theo khi cuộn.
- Sân Trận đấu (`design/duel.html`) nghiêng 3D: quãng lao khi tấn công tính theo toạ độ màn hình nên hơi lệch. Bóng ma nguyên liệu vẽ phẳng, không nghiêng theo sân.
- Hoạt ảnh lá dùng các thuộc tính `translate` / `scale` / `rotate` riêng, nên không đè `transform` của trang (ví dụ lá đối thủ xoay 180°, lá thế thủ xoay 90°).
- Chưa có âm thanh và chưa có tuỳ chọn "chỉ xem lần đầu".
- Kiểm tra trong Chromium (trình duyệt của app) ở 1440×900 và 390×844. Chưa thử Firefox / Safari.
