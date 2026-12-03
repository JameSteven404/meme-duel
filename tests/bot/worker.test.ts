import { DECKS } from '../../src/game/decks';
import type { BotReply, BotRequest } from '../../src/bot/worker';

test('Worker dùng cấp đã chọn và trả lượt về trang chơi', async () => {
  const messages: BotReply[] = [];
  const worker = {
    onmessage: undefined as ((e: { data: BotRequest }) => void) | undefined,
    postMessage: (reply: BotReply) => messages.push(reply),
  };
  vi.stubGlobal('self', worker);
  // Tua khoảng nghỉ giữa các lượt, giữ đồng hồ tìm kiếm chạy thật.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    await import('../../src/bot/worker');
    for (const level of [4, 5] as const) {
      const send = (data: BotRequest) => worker.onmessage!({ data });
      send({ type: 'start', level, seed: 18, delay: 20, milliseconds: 50, decks: [DECKS[0].list, DECKS[2].list] });
      for (let i = 0; i < 50; i++) {
        const reply = messages.at(-1)!;
        if ('error' in reply) throw new Error(reply.error);
        const { actions, view } = reply.view;
        if (view.turn >= 3 && view.turnPlayer === 0) break;
        const action = actions.find(a => a.type === 'nextPhase' || a.type === 'pass') ?? actions[0];
        if (action) send({ type: 'action', action });
        else vi.advanceTimersByTime(20);
      }
      const last = messages.at(-1)!;
      if ('error' in last) throw new Error(last.error);
      expect(last.view.view.turn).toBeGreaterThanOrEqual(3);
      expect(last.view.view.turnPlayer).toBe(0);
      expect(last.view.actions.length).toBeGreaterThan(0);
    }
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
}, 30_000);
