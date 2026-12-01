import { describeCard, TAG } from '../../src/cards/describe';
import { parseCatalog } from '../../design/data/catalog-md';
import type { CardDef } from '../../src/cards/schema';
import data from '../../docs/balance/effects-v1.json';

// effects-v1.json rộng hơn schema.ts (linkArrows, materials…), describeCard đọc lỏng.
const CARDS = data as unknown as CardDef[];
const byId = new Map(CARDS.map((c) => [c.id, c]));
const nameOf = (id: string) => byId.get(id)?.name;
const describeHasMaterials = (c: CardDef) => ['materials', 'fusionMaterials', 'synchroMaterials', 'xyzMaterials', 'ritualSpell', 'materialCountAs'].some((k) => k in c);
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
    if (c.effects.length || describeHasMaterials(c)) expect(r.text).toBeTruthy();
    else expect(r.text).toBeUndefined();
  });
});

describe('bảng TAG', () => {
  const MD = import.meta.glob<string>(['../../docs/card-list-v1.md', '../../docs/cards/expansion-*.md'], { query: '?raw', import: 'default', eager: true });
  const files = Object.entries(MD).map(([file, md]) => ({ file, md }));
  const tags = new Set<string>();
  // tag trong dữ liệu engine (thẻ lá + filter)
  for (const c of CARDS) {
    c.tags.forEach((t) => tags.add(t));
    JSON.stringify(c).replace(/"tag":"([^"]+)"/g, (_, t: string) => (tags.add(t), ''));
  }
  // tag hệ chính của mọi lá trong file bài
  for (const c of parseCatalog(files).cards) (c.tags ?? []).forEach((t) => tags.add(t));
  // tag con ghi sau chữ "tag"/"Tag:" trong file bài: "tag con `vat`", "Q (tag `mat-cuoi`)"
  for (const { md } of files) for (const m of md.matchAll(/tag[^|\n]{0,40}/gi)) for (const x of m[0].matchAll(/`([a-z0-9-]+)`/g)) tags.add(x[1]!);

  it('mọi tag trong dữ liệu lá và file bài đều có tên hệ', () => {
    expect([...tags].filter((t) => !TAG[t])).toEqual([]);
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
    // Fusion.
    ['bao-thu-vo-doi', { text: '"Báo thủ" + 1 quái thuộc tính Lửa. Khi lá này bị phá: gây 1500 sát thương cho đối thủ.' }],
    ['lat-keo-vuong', { text: '"Uno Reverse" + "Plot twist". Triệu hồi bằng cách đưa các nguyên liệu trên sân hoặc ô Pendulum của bạn về Extra Deck ngửa (không cần phép Dung hợp). Lần đầu bạn nhận sát thương mỗi lượt, đối thủ nhận thay (1 lần/lượt).' }],
    // Phép Dung hợp: dạng action.fusion, sát thương theo số nguyên liệu.
    ['ca-khia', { text: 'Triệu hồi Dung hợp 1 quái Cà Khịa từ Extra Deck dùng nguyên liệu từ tay hoặc sân, rồi gây cho đối thủ 200 sát thương cho mỗi nguyên liệu đã dùng.' }],
    // Phép Nghi lễ: dạng action.ritual.
    ['le-cung-deadline', { text: 'Triệu hồi Nghi lễ 1 quái Nghi lễ Toang, hiến tế quái trên tay hoặc sân có tổng sao bằng hoặc lớn hơn sao của quái đó; có thể loại bỏ quái Toang trong mộ thay cho vật tế.' }],
    // usedAsMaterial + summonedWithMaterial.
    ['dai-dai-di', { text: 'Khi lá này vào mộ làm nguyên liệu Xyz: quái được triệu hồi bằng lá này +500 ATK.' }],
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

  // Lá đang được phiên balance chỉnh liên tục: dùng bản cố định để câu mong đợi không vỡ theo số liệu.
  it.each<[string, Record<string, unknown>, string]>([
    ['Synchro', {
      monsterType: 'synchro', materials: { tuner: { count: 1 }, nonTuner: { min: 2, filter: { tag: 'toang' } } },
      effects: [{ type: 'continuous', modifiers: [{ stat: 'atk', amount: { per: 'monstersInMyGY', value: 100, max: 1500 }, filter: { select: 'self' } }] }],
    }, '1 quái Tuner + 2+ quái Toang không phải Tuner. Lá này +100 ATK cho mỗi quái trong mộ bạn (tối đa 1500).'],
    ['Dung hợp, nguyên liệu lặp lại được gộp', {
      monsterType: 'fusion', materials: { fusion: [{ tag: 'ca-khia' }, { tag: 'ca-khia' }, { tag: 'ca-khia' }] },
      effects: [
        { type: 'trigger', when: { event: 'fusionSummoned', card: 'self' }, actions: [{ type: 'discard', target: { select: 'random', filter: { side: 'opponent', zone: 'hand' }, count: 2 } }] },
        { type: 'trigger', when: { event: 'battleDamageDealt', card: 'self' }, actions: [{ type: 'discard', target: { select: 'random', filter: { side: 'opponent', zone: 'hand' }, count: 1 } }] },
      ],
    }, '3 quái Cà Khịa. Khi lá này được triệu hồi Dung hợp: bỏ 2 lá trên tay đối thủ ngẫu nhiên. Khi lá này gây sát thương chiến đấu cho đối thủ: bỏ 1 lá trên tay đối thủ ngẫu nhiên.'],
  ])('%s', (_k, part, expected) => {
    const c = { id: 'x', name: 'X', kind: 'monster', level: 8, atk: 0, def: 0, tags: [], ...part } as unknown as CardDef;
    expect(describeCard(c).text).toBe(expected);
  });

  it('trường schema (xyzMaterials.alt, materialCountAs, fusionMaterials, synchroMaterials), detached, attachMaterial', () => {
    const x = {
      id: 'x', name: 'X', kind: 'monster', monsterType: 'xyz', rank: 4, tags: [],
      effects: [{ type: 'trigger', when: { event: 'detached', card: 'self' }, actions: [{ type: 'attachMaterial', target: { select: 'chosen', filter: { kind: 'monster', zone: 'gy' }, count: 1 } }] }],
      xyzMaterials: { count: 2, alt: { onTopOf: { tag: 'hoi-ae', monsterType: 'xyz' }, condition: { lpLowerThanOpponent: true } } }, materialCountAs: 2,
    } as unknown as CardDef;
    expect(describeCard(x).text).toBe('2 quái 4 sao. Cũng có thể triệu hồi Xyz bằng cách chồng lên 1 quái Xyz Hội Anh Em bạn điều khiển, nếu LP bạn thấp hơn đối thủ. Khi làm nguyên liệu Xyz, lá này được tính là 2 nguyên liệu. Khi lá này bị tháo khỏi quái Xyz: gắn 1 quái trong mộ vào lá này làm nguyên liệu.');
    const f = { id: 'f', name: 'F', kind: 'monster', monsterType: 'fusion', tags: [], effects: [], fusionMaterials: [{ id: 'thi' }, { filter: { tag: 'ca-khia' }, count: 2 }] } as unknown as CardDef;
    expect(describeCard(f, nameOf).text).toBe('"Thì?" + 2 quái Cà Khịa.');
    const s = { id: 's', name: 'S', kind: 'monster', monsterType: 'synchro', tags: [], effects: [], synchroMaterials: { nonTuner: { tag: 'toang' }, nonTunerMin: 2 } } as unknown as CardDef;
    expect(describeCard(s).text).toBe('1 quái Tuner + 2+ quái Toang không phải Tuner.');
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
// - "lá đó mất ATK bằng một nửa ATK của chính nó" (Ratio) — nên là "ATK lá đó giảm một nửa".
// - "Gây cho đối thủ 200 sát thương cho mỗi lá trên tay đối thủ (tối đa 1000) (1 lần/lượt)" — hai ngoặc liền.
