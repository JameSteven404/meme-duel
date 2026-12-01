import { describeCard } from '../../src/cards/describe';
import type { CardDef } from '../../src/cards/schema';
import data from '../../docs/balance/effects-v1.json';

// effects-v1.json rộng hơn schema.ts (linkArrows, materials…), describeCard đọc lỏng.
const CARDS = data as unknown as CardDef[];
const byId = new Map(CARDS.map((c) => [c.id, c]));
const nameOf = (id: string) => byId.get(id)?.name;
const describe_ = (id: string) => {
  const c = byId.get(id);
  if (!c) throw new Error(`thiếu lá ${id}`);
  return describeCard(c, nameOf);
};

describe('describeCard trên effects-v1.json', () => {
  // kho bài còn lớn dần (phiên balance thêm lá), nên chỉ chặn dưới; từng lá được kiểm tra ở test bên dưới
  it('đọc được ít nhất 165 lá', () => expect(CARDS.length).toBeGreaterThanOrEqual(165));

  it.each(CARDS.map((c) => [c.id, c] as const))('%s: không ném lỗi, không còn khoá thiếu câu', (_id, c) => {
    const r = describeCard(c, nameOf);
    const all = `${r.text ?? ''} ${r.pendulumText ?? ''}`;
    expect(all).not.toMatch(/⟨|undefined|NaN|\[object/);
    if (c.effects.length || (c as { materials?: unknown }).materials) expect(r.text).toBeTruthy();
    else expect(r.text).toBeUndefined();
  });
});

describe('describeCard: câu mong đợi', () => {
  it.each<[string, { text?: string; pendulumText?: string }]>([
    // Quái thường: không có chữ, UI hiện flavor.
    ['hoi-gi-noi-nay', {}],
    // Trigger "khi" + target.
    ['ai-hoi', { text: 'Khi lá này được triệu hồi: chọn 1 lá Phép/Bẫy úp của đối thủ; lá đó không thể kích hoạt cho tới hết lượt kế tiếp.' }],
    // Trigger từ tay + điều kiện lượng.
    ['an-hanh', { text: 'Từ tay, khi bạn nhận sát thương chiến đấu, nếu lượng đó từ 1000 trở lên: có thể triệu hồi đặc biệt lá này.' }],
    // Quick 1 lần/lượt.
    ['seen-khong-rep', { text: 'Nhanh (1 lần/lượt): khi đối thủ kích hoạt hiệu ứng của quái trên tay: vô hiệu hiệu ứng đó, rồi trả lá này về tay.' }],
    // Cost payLP.
    ['y-kien-hay-day-nhung', { text: 'Khi đối thủ triệu hồi quái: trả 1000 LP; vô hiệu lần triệu hồi đó, rồi phá lá đó.' }],
    // Link.
    ['rep-tin-nhan', { text: '2 quái. Khi lá này được triệu hồi Link, nếu nguyên liệu có quái Ai Hỏi: bốc 1 lá.' }],
    ['hoi-dong-khong-ai-hoi', { text: '3+ quái, trong đó có 1 quái Link Ai Hỏi. Khi lá này được triệu hồi Link: chọn tối đa 2 lá của đối thủ; trả lá đó về tay.' }],
    // Xyz + modifier theo số nguyên liệu + cost detach.
    ['dong-nhu-kien', { text: '2 quái 4 sao. Lá này +300 ATK cho mỗi nguyên liệu đang gắn. 1 lần/lượt: tháo 1 nguyên liệu khỏi lá này; chọn 1 lá của đối thủ; phá lá đó.' }],
    // Synchro.
    ['deadline-vo-tan', { text: '1 quái Tuner + 2+ quái Toang không phải Tuner. Lá này +100 ATK cho mỗi quái trong mộ bạn (tối đa 1500).' }],
    // Fusion.
    ['bao-thu-vo-doi', { text: '"Báo thủ" + 1 quái thuộc tính Lửa. Khi lá này bị phá: gây 1500 sát thương cho đối thủ.' }],
    ['lat-keo-vuong', { text: '"Uno Reverse" + "Plot twist". Triệu hồi bằng cách đưa các nguyên liệu trên sân hoặc ô Pendulum của bạn về Extra Deck ngửa (không cần phép Dung hợp). Lần đầu bạn nhận sát thương mỗi lượt, đối thủ nhận thay (1 lần/lượt).' }],
    // Nghi lễ.
    ['cot-song-cua-team', { text: 'Phải triệu hồi Nghi lễ bằng "Lễ cúng deadline". 1 lần/lượt: triệu hồi đặc biệt 1 quái Toang từ mộ.' }],
    // Pendulum hai ô.
    ['quay-xe', {
      text: 'Khi lá này bị phá, nếu lúc đó lá này ở trên sân: có thể đặt lá này vào ô Pendulum.',
      pendulumText: '1 lần/lượt: nếu LP bạn thấp hơn đối thủ: chọn 1 quái ngửa; hoán đổi ATK/DEF gốc của lá đó cho tới hết lượt.',
    }],
    // Pendulum, phần quái là quái thường.
    ['toi-biet-nhung-khong-the-chung-minh', { pendulumText: '1 lần/lượt: xem 1 lá trên cùng bộ đối thủ, rồi đặt lại trên cùng hoặc dưới cùng bộ.' }],
    // Static + modifier cùng một hiệu ứng.
    ['phong-tro-8-met-vuong', { text: 'Đối thủ không thể loại bỏ lá trong mộ của bạn; mọi quái Toang ngửa của bạn +300 ATK.' }],
    // Xúc xắc + action.condition.
    ['6-7', {
      text: 'Khi lá này được triệu hồi: tung xúc xắc, nếu ra 6, phá 1 lá của đối thủ, rồi nếu ra 1, phá lá này.',
      pendulumText: 'Scale phải của lá này là 7.',
    }],
    // 1 lần/trận, điều kiện LP, skipPhase, grantStatic theo side.
    ['doi-trang-thay-den', { text: 'Nếu LP hai bên chênh nhau từ 3000 trở lên và LP bạn thấp hơn đối thủ: hoán đổi LP của hai người chơi, bạn bỏ qua Battle Phase ở lượt kế tiếp, rồi đối thủ không nhận sát thương hiệu ứng cho tới hết lượt kế tiếp (1 lần/trận).' }],
    // Amount per < 1.
    ['stonks', { text: 'Khi vào Standby Phase của bạn: đặt 1 counter lên lá này. Đưa lá này vào mộ; bốc 1 lá cho mỗi 2 counter trên lá này (tối đa 2).' }],
  ])('%s', (id, expected) => {
    expect(describe_(id)).toEqual(expected);
  });

  it('timing "if" ra "Nếu", thiếu nameOf thì in id', () => {
    const c: CardDef = {
      id: 't', name: 'T', kind: 'monster', monsterType: 'effect', level: 4, atk: 0, def: 0, tags: [],
      effects: [{ type: 'trigger', timing: 'if', when: { event: 'sentToGrave', card: 'self' }, actions: [{ type: 'search', target: { select: 'chosen', filter: { id: 'thi', zone: 'deck' }, count: 1 } }] }],
    };
    expect(describeCard(c)).toEqual({ text: 'Nếu lá này vào mộ: thêm 1 "thi" từ bộ lên tay.' });
  });
});

// TODO mẫu câu chưa đẹp (đúng nghĩa nhưng đọc còn cứng):
// - Nhiều action nối ", rồi" kể cả khi không có thứ tự ("hồi 500 LP, đối thủ hồi 500 LP, rồi …"; 6-7: "…, rồi nếu ra 1, …").
// - Event nằm trong "Nhanh: khi …: …" ra hai dấu hai chấm liền nhau.
// - "Từ tay, Nhanh: nếu … : triệu hồi đặc biệt lá này" (Bộ trưởng trả lời?) — bản viết tay là "Có thể triệu hồi đặc biệt từ tay nếu …".
// - "(1 lần/lượt)" của hiệu ứng duy trì có câu "lần đầu … mỗi lượt" bị lặp nghĩa (Uno Reverse, Lật Kèo Vương).
// - "lá đó" dùng chung cho quái/Phép/Bẫy; chưa đổi theo kind của target ("quái đó").
// - "Khi quái (lần thứ 2 trong lượt) được triệu hồi đặc biệt" — nthThisTurn chèn ngoặc giữa câu.
// - "1 quái Cà Khịa + 1 quái Cà Khịa + 1 quái Cà Khịa" chưa gộp thành "3 quái Cà Khịa".
// - "lá đó mất ATK bằng một nửa ATK của chính nó" (Ratio) — nên là "ATK lá đó giảm một nửa".
// - "Gây cho đối thủ 200 sát thương cho mỗi lá trên tay đối thủ (tối đa 1000) (1 lần/lượt)" — hai ngoặc liền.
// - Tag in tên hệ ("Mặt Cười"), bản viết tay dùng `mat-cuoi`; tên hệ lấy từ bảng TAG cứng trong describe.ts.
