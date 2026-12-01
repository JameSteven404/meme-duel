# Meme Duel · hoạt ảnh (`src/ui/fx`)

Prototype hoạt ảnh trận đấu: đủ 9 kiểu triệu hồi, cut-in cho quái mạnh, lật, kích hoạt, chain, tấn công, sát thương, phá huỷ, rút bài, lượt/pha, "DUEL!", thắng/thua, cùng bản "meme hoá" bật tắt được. Không thêm thư viện: CSS + Web Animations API + một canvas hạt tự viết (`particles.ts`). Nhịp và thứ tự pha lấy cảm hứng từ Master Duel, xem [`RESEARCH.md`](./RESEARCH.md).

## Xem demo

```
npm run dev
```

Mở `/design/fx/`. Mỗi nút diễn một hoạt ảnh trên sân giả. Tuỳ chọn: Meme hoá, Bật hoạt ảnh, Splash quái ace (tắt để xem nhanh), Tốc độ (0,25× để soi từng pha), Giảm chuyển động. URL: `?meme` bật sẵn meme, `?speed=0.5&rm=never&nocut` giữ tuỳ chọn qua lần tải lại, `?play=Fusion` tự bấm nút "Fusion". Trong console có `fxPress('Tên nút')` (đợi nút rảnh rồi bấm).

Lưu ý: nếu máy bật "giảm chuyển động" thì trang chạy bản rút gọn (chỉ mờ dần). Chọn "Giảm chuyển động: không" để xem bản đầy đủ.

## API

```ts
import { setFxConfig, playSummonFx, playChainFx /* … */ } from '../src/ui/fx';
```

Mọi hàm `play*Fx` trả `Promise` xong khi phần chính diễn xong. **Bỏ qua:** triệu hồi Extra, Nghi lễ, Pendulum và cut-in tự đặt lớp bắt chạm: chạm, bấm, `Esc`, `Space` hoặc `Enter` là tua tới trạng thái cuối và Promise trả ngay. UI gọi `skipFx()` để làm việc này theo ý mình, ví dụ khi người chơi thao tác hoặc khi hàng đợi event bị dồn. Hạt và chữ meme có thể còn bay thêm một chút sau đó, nhưng không chặn. UI nên `await` rồi mới xử lý event kế tiếp của engine. Lớp hiệu ứng (`.fx-layer`, `position: fixed`, `pointer-events: none`) tự tạo và gắn vào `<html>`.

### Cấu hình

```ts
setFxConfig({
  enabled: true,          // false: bỏ hết, Promise trả ngay (vẫn đặt trạng thái cuối, ví dụ số LP)
  speed: 1,               // cài đặt người chơi: 1× = 1, 2× = 2; "tắt" = enabled: false
  meme: false,            // rung mạnh, chữ to bay ra, deep-fry, kính râm 😎, "EMOTIONAL DAMAGE"
  reducedMotion: 'auto',  // 'auto' theo prefers-reduced-motion | 'always' | 'never'
  shakeTarget: null,      // phần tử bị rung + "camera đẩy"; mặc định <body>. Nên trỏ vào khung sân.
  stage: null,            // tâm sân khấu cho hiệu ứng Extra; mặc định giữa màn. Nên trỏ vào khung sân.
  quality: 'auto',        // 'low': 40% số hạt, bỏ filter trên lá, canvas 1×, vạch tốc độ đứng yên | 'high' | 'auto' (low khi ≤ 4 nhân CPU hoặc ≤ 4 GB RAM)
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

> Dữ liệu engine (`CardDef`, `docs/balance/effects-v1.json`) ghi mũi tên Link dạng dài (`'bottomLeft'`…) và thuộc tính dạng slug. Luôn truyền `card: fromCardDef(def)` (từ `src/ui/card`) để đổi sang `CardView`, đừng truyền `CardDef` thẳng vào.

| `name`, `level`, `extraDeck` | thay cho `card` nếu không có |
| `cutIn: boolean` | ép bật/tắt splash ace. Mặc định: **cấp ≥ 7 hoặc quái Extra Deck** (đọc từ `card`, không có thì đếm sao và xem class khung của `cardEl`) |
| `tunerLevel` | Synchro: số vòng xanh (mặc định 3) |
| `scales: [el, el]` | Pendulum: hai ô Scale; thiếu thì cột sáng ở hai mép màn hình |
| `targets: HTMLElement[]` | Pendulum: các lá khác được triệu hồi cùng lúc |
| `linkArrows` | Link: mũi tên sáng lên; mặc định lấy từ `card` |
| `stage: HTMLElement` | tâm diễn riêng cho lần này (mặc định `cfg.stage`) |

Cấu trúc mọi kiểu Extra (Fusion, Ritual, Synchro, Xyz, Link), theo khung hình Master Duel đã soi (`RESEARCH.md`):
1. **Sân tối + vạch tốc độ** toả từ tâm sân khấu.
2. **Biểu tượng cơ chế cỡ màn hình** ở giữa sân: xoáy xoắn ốc, vòng phép + 8 cầu lửa, vòng Synchro + sao, thiên hà hạt vàng + cột sáng, mạch Link + mũi tên. Nguyên liệu bay vào.
3. **Bùng nổ**: flash lớn, hạt, loé trắng, rung.
4. **Splash ace** nếu đủ điều kiện (`playCutIn`).
5. **Lá to giữa màn**: tia sáng xoay sau lưng, tên bên dưới, giữ một nhịp, rồi bay về ô và đáp (vòng sóng + "camera đẩy").

Pendulum: hai cột sáng, hai lá Scale to hai bên kèm số Scale, vạch đỏ nối, con lắc, cổng, rồi từng lá rơi xuống ô. Normal / Tribute / Special diễn tại ô (không làm tối sân).

Thời lượng ở 1× (nhịp Master Duel, bản 5): Thường ~0,5 s · Hiến tế ~0,55 s · Đặc biệt ~0,55 s (cấp ≥ 7: thêm cut-in, tổng ~1,5 s) · Fusion / Nghi lễ / Synchro / Xyz / Link / Pendulum ~1,4–1,7 s, đã gồm khoảnh khắc lá to giữa màn (đóng vai cut-in, không chèn splash riêng trừ khi truyền `cutIn: true`) · tấn công ~0,9 s · kích hoạt ~0,8 s. Mọi thứ chia đôi ở 2×.

`playCutIn(cardEl, { card?, name? }, kind)`: splash toàn màn (nền màu cơ chế, lá lớn, thanh tên + sao/hạng/LINK + ATK/DEF). Gọi riêng được, ví dụ khi ace tấn công.

### Các hoạt ảnh khác

| Hàm | Ghi chú |
|---|---|
| `playFlipFx(cardEl, { reveal? }) → Promise<HTMLElement>` | `reveal()` chạy giữa chừng (lá nghiêng 90°): UI đổi lá úp sang ngửa, trả phần tử mới nếu đã thay. Trả về phần tử cuối. |
| `playActivateFx(cardEl, { type? })` | `type`: `spell` / `quickplay` / `trap` / `counter` / `monster`. Không truyền thì đoán theo class khung. Lá úp thì lật trước bằng `playFlipFx`. |
| `playChainFx(cardEl, link, { waiting? })` | Huy hiệu số link (vòng răng xoay) đập xuống lá, nhãn "CHAIN n", xích chạy nối link trước. `waiting` cho huy hiệu nhấp nháy (chờ phản hồi). Huy hiệu sống tới khi giải. |
| `playChainResolveFx(link)` | Giải từ link cao nhất xuống: huy hiệu nén lại, đập sáng, lá của link loé, huy hiệu vỡ. |
| `clearChainFx()` | Xoá mọi badge (ví dụ khi chain bị huỷ hay vẽ lại toàn bộ). |
| `playAttackFx(attacker, target \| null, { direct? })` | ~1,15 s. Vạch ngắm + tâm ngắm trên mục tiêu → quái nhấc lên, quay mặt về mục tiêu (tối đa 35°), lùi lấy đà → lao, dừng ở mép mục tiêu, khựng → nổ va chạm, chém chữ X, sóng, mục tiêu bật lùi và đỏ lên → quay về. Thời điểm va chạm bám theo chính hoạt ảnh (không dùng hẹn giờ) nên không lệch khi máy chậm. Tấn công trực tiếp: `target` là khung LP / avatar đối thủ, hoặc `null` (lao về mép màn); thêm loé trắng + viền màn hình đỏ. |
| `playDamageFx(lpEl, amount, { valueEl?, from?, to? })` | `amount < 0` mất LP, `> 0` hồi. Số đập xuống cạnh khung LP (cỡ chữ, độ rung, độ đậm viền đỏ màn hình tăng theo lượng, đầy ở 3000), mảnh vụn rơi. Có `valueEl` + `from` + `to` thì đếm số chạy và đặt số cuối. |
| `playDestroyFx(cardEl)` | Lá rung + vết nứt toả ra (0,26 s), rồi vỡ như kính: mảnh tam giác lật 3D văng ra rồi rơi (18 mảnh; 12 trên màn cảm ứng; 8 khi `quality: 'low'`), khói tối, tàn lửa. Lá gốc để `opacity: 0`; UI vẽ lại (đưa xuống Mộ) sau khi xong. |
| `playBanishFx(cardEl)` | Loại bỏ: khe không gian tím mở sau lá, lá xoắn lại bị hút vào, khe khép (~1 s). Lá gốc để `opacity: 0`. |
| `playDetachFx(xyzEl, { count? })` | Tháo nguyên liệu Xyz: cầu vàng bật khỏi lá, bay vòng rồi nổ. Diễn trước khi vẽ lại số nguyên liệu. |
| `playDrawFx(deckEl, cardEls, { faceDown? })` | Thêm lá vào tay trước rồi gọi. Mặt sau lá bay vòng cung từ Deck, lật giữa không trung, lá thật hiện ra với vệt sáng. `faceDown` (đối thủ rút): chỉ bay, không lật. Nhiều lá lệch nhau 130 ms. |
| `playTurnFx('me' \| 'opp', { turn?, text? })` | Dải "Lượt của bạn" / "Lượt đối thủ". |
| `playPhaseFx(label)` | Dải nhỏ khi đổi pha. |
| `playDuelStartFx({ me?, opp? })` | Màn "DUEL!". |
| `playResultFx('win' \| 'lose' \| 'draw') → Promise<HTMLElement>` | Lớp phủ còn lại (nhận click) sau khi diễn; UI gắn nút rồi tự `remove()`. |
| `shake(power)` | Rung `shakeTarget`. |

## Nối vào event của engine

Tên event lấy theo `GameEventType` (`src/cards/schema.ts`).

| Event | Gọi | Thứ tự |
|---|---|---|
| `normalSummoned` | `playSummonFx(tributes ? 'tribute' : 'normal', el, { materials, card })` | vẽ state mới → diễn |
| `specialSummoned` | `playSummonFx('special', el, { card })` | vẽ → diễn |
| `fusionSummoned` / `ritualSummoned` / `synchroSummoned` / `xyzSummoned` | `playSummonFx('fusion' \| 'ritual' \| 'synchro' \| 'xyz', el, { materials, card: fromCardDef(def) })`. `materials` = phần tử (cũ) của các lá có event `usedAsMaterial` với `host` là quái này; Synchro đặt Tuner đầu tiên. | lấy phần tử nguyên liệu → vẽ → diễn |
| `summoning` | không diễn (cửa sổ phản hồi) | |
| `flipped` | `el = await playFlipFx(el, { reveal })` | `reveal` vẽ lá ngửa |
| `activateSpell` / `activateTrap` / `activateMonsterEffect` | `playActivateFx(el, { type })` rồi `playChainFx(el, link, { waiting })` | |
| chain giải (engine không có event: dò `chain.length` giảm) | `playChainResolveFx(link)` từ link cao xuống; huỷ cả chain → `clearChainFx()` | |
| `attackDeclared` | `playAttackFx(attackerEl, targetEl \| lpPlateEl, { direct })` | diễn trên DOM cũ |
| `destroyed` / `destroyedByBattle` | `playDestroyFx(el)` | diễn → vẽ |
| `banished` | `playBanishFx(el)` | diễn → vẽ |
| `detached` | `playDetachFx(hostEl)` (`host` = quái Xyz) | diễn → vẽ |
| `battleDamage` / `effectDamage` | `playDamageFx(lpPlateEl, -e.amount, …)`: engine ghi `amount` **dương**, fx cần số âm cho mất LP | |
| `lpGained` | `playDamageFx(lpPlateEl, +e.amount, { valueEl, from, to })` | |
| `drew` | `playDrawFx(deckEl, newHandEls, { faceDown: đối thủ })` | vẽ (thêm lá vào tay) → diễn |
| đổi lượt / pha (dò state) | `playTurnFx` / `playPhaseFx` | |
| bắt đầu / kết thúc trận | `playDuelStartFx` / `playResultFx` | |

Cách chạy: một hàng đợi event. Với mỗi event: vẽ hoặc diễn trước theo cột "Thứ tự" → `await` → event kế tiếp. Event không có hoạt ảnh thì vẽ luôn.

## Hiệu năng

Bản 5 (sau phản hồi "khựng, giật"):
- `play()` lọc bỏ `filter` và `z-index` khỏi mọi keyframe: chỉ còn `transform` / `opacity` chạy trên compositor. z-index đặt tĩnh cho cả lần diễn; phần tử của trang được bật `will-change` trong lúc diễn rồi gỡ.
- Bỏ "camera đẩy" (phóng to cả sân 3D) và deep-fry (filter trên `<html>`); bỏ mọi `mix-blend-mode` và `blur`; vạch tốc độ 150vmax, không xoay vô hạn; canvas hạt luôn 1× DPR.
- Đo trong `play.html`, 1440×900, cùng kịch bản (thường, Synchro, Xyz, kích hoạt, tấn công trực tiếp, sát thương, phá huỷ), tính thời gian luồng chính từ đầu khung tới khi vẽ xong khung: trước **khung chậm nhất 17,7 ms, 1 khung > 16 ms**; sau **9,8 ms, 0 khung > 16 ms**, p95 6,9 ms. Cả kịch bản ngắn còn khoảng một nửa.

- Chỉ animate `translate` / `scale` / `rotate` / `opacity` (chạy trên compositor). `filter` (loé sáng trên lá) bị bỏ khi `quality: 'low'`.
- Hạt: một canvas duy nhất, chỉ chạy `requestAnimationFrame` khi còn hạt, trần 700 hạt sống cùng lúc, canvas tối đa 2× DPR (1× khi low). Màn cảm ứng dùng 60% số hạt, low dùng 40%.
- Mỗi hàm dọn sạch phần tử tạm khi xong (`fling` xoá sau khi diễn).
- Trang demo có đồng hồ fps và `window.fxStats` (khung chậm nhất, số khung > 33 ms); chọn "Chất lượng: thấp" để xem bản máy yếu.

## Giới hạn đã biết

- Toạ độ đo bằng `getBoundingClientRect` lúc bắt đầu. Nếu bố cục đổi giữa chừng (cuộn, đổi cỡ) thì hiệu ứng lệch tới khi diễn xong. Badge chain không tự bám theo khi cuộn.
- Sân Trận đấu (`design/duel.html`) nghiêng 3D: quãng lao khi tấn công tính theo toạ độ màn hình nên hơi lệch. Bóng ma nguyên liệu vẽ phẳng, không nghiêng theo sân.
- Hoạt ảnh lá dùng các thuộc tính `translate` / `scale` / `rotate` riêng, nên không đè `transform` của trang (ví dụ lá đối thủ xoay 180°, lá thế thủ xoay 90°).
- Chưa có hoạt ảnh Link / Pendulum trong engine (fx đã có sẵn).
- Chưa có âm thanh và chưa có tuỳ chọn "chỉ xem lần đầu".
- Kiểm tra trong Chromium (trình duyệt của app) ở 1440×900 và 390×844. Chưa thử Firefox / Safari.
