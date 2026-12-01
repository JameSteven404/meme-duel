# `src/game`: bộ điều khiển trận

Lớp nằm giữa engine (`src/engine`) và giao diện / mạng. Không đụng DOM. Bản chơi thử (`design/play.ts`) và chơi qua mạng sau này dùng chung lớp này.

## API

```ts
import { createMatch, DECKS } from '../src/game';

const m = createMatch({
  decks: [DECKS[0].list, DECKS[2].list], // DeckList { main, extra }
  seed: 42,                               // cùng seed + cùng action = cùng ván
  players: [{ kind: 'local' }, { kind: 'bot' }],
  botDelayMs: 600,                        // 0 (mặc định): bot đi ngay, đồng bộ
  // db: CARD_DB (mặc định), firstPlayer: 0 (mặc định)
});

const off = m.subscribe(0, (mv, events) => {
  mv.view;     // PlayerView = viewFor(state, 0): đã ẩn bộ bài, tay và lá úp của đối thủ
  mv.actions;  // legalActions(state, 0): rỗng nghĩa là chưa tới lượt người 0
  mv.stats;    // { [uid]: { atk, def } } ATK/DEF hiện tại của quái ngửa trên sân (khách không có engine nên host gửi kèm)
  events;      // GameEvent[] của action vừa rồi (lần gọi đầu: [])
});

m.submit(0, mv.actions[0]); // ném IllegalActionError nếu sai; trả events
m.actor();                  // 0 | 1: người đang phải đi; null khi hết ván
m.viewOf(1);                // MatchView của người 1 tại thời điểm này
m.state();                  // GameState đầy đủ: chỉ cho chủ phòng / test, ĐỪNG gửi qua mạng
m.dispose();                // dừng hẹn giờ của bot
```

| Ghế | Ai gọi `submit` |
|---|---|
| `{ kind: 'local' }` | Giao diện trên máy này |
| `{ kind: 'bot' }` | Chính bộ điều khiển (bot `src/bot/greedy.ts`). `submit` từ ngoài cho ghế bot bị từ chối |
| `{ kind: 'remote' }` | Transport mạng, khi nhận được action của máy bên kia |

Quy tắc:

- Mỗi lúc chỉ một người có action (`actor()`). Người không có action thì `mv.actions` rỗng.
- Sau mỗi action, **mọi** listener của cả hai bên được gọi (kể cả action do bot hay remote gửi).
- `subscribe` gọi listener ngay một lần với trạng thái hiện tại.
- Prompt (chọn mục tiêu, nguyên liệu, ô, phản hồi chain…) nằm ở `mv.view.prompt`; câu trả lời là các action `respond` có sẵn trong `mv.actions`. Prompt `priority` trả lời bằng `pass` hoặc `activate`.

## Màn trận (`design/play.ts`)

`export function startDuel({ match, me, names, db })`: vẽ trận từ bất kỳ object nào có `subscribe / submit / viewOf` của `Match` (không gọi `match.state()`). `me` là ghế của máy này, `names` theo ghế [0, 1], `db` là kho lá để vẽ. Trang đấu bot gọi nó với `createMatch`; `mountNetIfAsked(startDuel)` (design/net-lobby.ts) gọi khi URL có `?room=` / `?net`.

## Mô phỏng (`sim.ts`, cho cân bằng)

```ts
import { simulate, DECKS, CARD_DB } from '../src/game';
const r = simulate({ decks: [DECKS[0].list, DECKS[1].list], seed: 1 }); // db mặc định CARD_DB
r.winner; r.turns; r.seen; // seen[p]: id các lá từng lên tay người p (kể cả 5 lá đầu)
```

Decklist là `{ main: string[], extra: string[] }` (id lá, main 40–60). Lá phải có trong `db`. `createMatch({ onState })` cho state đầy đủ sau mỗi action nếu cần thống kê khác.

## Cắm transport mạng

Chủ phòng (host) giữ `Match`, máy khách chỉ là màn hình:

```ts
// Host
const m = createMatch({ decks, seed, players: [{ kind: 'local' }, { kind: 'remote' }] });
m.subscribe(1, (mv, events) => conn.send({ t: 'view', mv, events })); // chỉ gửi góc nhìn của người 1
conn.on('data', msg => { if (msg.t === 'action') try { m.submit(1, msg.action); } catch (e) { conn.send({ t: 'error', msg: String(e) }); } });

// Khách: vẽ mv nhận được, khi người chơi chọn action thì conn.send({ t: 'action', action })
```

`PlayerView` và `Action` đều là JSON thuần, gửi thẳng được. Host phải tự kiểm tra action của khách (đã có: `submit` gọi `applyAction`, action sai thì ném lỗi). Muốn khách tự tính được thì cả hai cùng `createMatch` với cùng `seed` và bộ bài rồi chỉ gửi action, nhưng khi đó khách biết hết bài của host: chỉ dùng cho bạn bè.

## Bộ bài mẫu (`decks.ts`)

`CARD_DB`: lá trong `docs/balance/effects-v1.json` qua được `validateCard` và engine chạy được (bỏ Pendulum, Link, Xyz, quái Nghi lễ không có phép Nghi lễ hợp lệ). `DECKS`: 4 bộ 40 lá Ai Hỏi, Cà Khịa, Toang, Hội Anh Em; mỗi lá của hệ 3 bản (theo `limit`), thiếu thì bù lá Trung Lập. Extra Deck lấy quái Extra của hệ có trong `CARD_DB` (hiện chưa có lá nào: quái Fusion/Synchro trong JSON chưa qua `validateCard`).

## Bot (`src/bot/greedy.ts`)

`rankActions(state, p, actions)` chấm điểm từng action (triệu hồi quái mạnh, dùng hiệu ứng có lợi, tấn công khi thắng, chain khi có lá vô hiệu / phá, còn lại pass) và xếp giảm dần; không ngẫu nhiên. `createMatch` thử lần lượt theo thứ tự đó, giới hạn mỗi hiệu ứng 3 lần/lượt và 120 nước/lượt để không kẹt vòng lặp.
