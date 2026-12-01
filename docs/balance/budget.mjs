// Ngân sách + bảng giá dùng chung cho build.mjs (bộ v1) và score-expansion.mjs. Giải thích: budget.md.
// ───────────────────────── Ngân sách ─────────────────────────
// BM: ngân sách quái Main Deck theo sao (đã gồm chi phí tế ở 5+ sao). Đơn vị = điểm ATK.
export const BM = { 0: 0, 1: 700, 2: 1300, 3: 1900, 4: 2500, 5: 3000, 6: 3400, 7: 3800, 8: 4200, 9: 4500, 10: 4800, 11: 5100, 12: 5400 };
export const K = 0.85;           // hiệu suất quy đổi nguyên liệu -> quái Extra Deck
export const NAMED = 1.15;       // nguyên liệu chỉ định đích danh tên lá
export const SPELL_TRAP = {
  spell: { normal: 500, quickplay: 450, continuous: 650, field: 650, equip: 500, ritual: 700, fusion: 700 },
  trap: { normal: 550, continuous: 650, counter: 500 },
};
export const LINK = { 1: 1100, 2: 2200, 3: 3300, 4: 4400, 5: 5500 };
export const GENERIC_LV = 3;     // "1 quái bất kỳ" làm nguyên liệu tính như quái 3 sao

export const splitLv = (L, n) => Array.from({ length: n }, (_, i) => Math.floor(L / n) + (i < L % n ? 1 : 0));
export const sumBM = (lvs) => lvs.reduce((a, l) => a + BM[l], 0);
export const B = {
  main: (L) => BM[L],
  synchro: (L, n = 2) => Math.round(sumBM(splitLv(L, n)) * K),
  xyz: (R, n = 2) => Math.round(n * BM[R] * K),
  fusion: (lvs, named = false, contact = false) => Math.round((sumBM(lvs) + (contact ? 0 : SPELL_TRAP.spell.fusion)) * K * (named ? NAMED : 1)),
  ritual: (L) => Math.round((BM[L] + SPELL_TRAP.spell.ritual + 400) * K),
  link: (n) => LINK[n],
};

// ───────────────────────── Bảng giá (điểm) ─────────────────────────
export const it = (label, pts) => [label, Math.round(pts)];
export const P = {
  draw: (n = 1) => it(`bốc ${n}`, 400 * n),
  search: (n = 1) => it(`tìm ${n} lá từ bộ`, 450 * n),
  recover: (n = 1) => it(`lấy ${n} lá từ mộ/Extra`, 350 * n),
  ssSelf: (ease) => it(`tự triệu hồi đặc biệt (khả năng ${ease})`, 500 * ease),
  ssHand: () => it('gọi thêm 1 quái từ tay', 350),
  ssDeck: () => it('gọi 1 quái từ bộ', 600),
  ssGY: (n = 1) => it(`hồi sinh ${n}`, 450 * n),
  token: (n, each = 300) => it(`${n} token`, n * each),
  destroy: (n = 1) => it(`phá ${n} lá`, 550 * n),
  banishGY: (n = 1) => it(`loại bỏ ${n} lá trong mộ`, 150 * n),
  bounce: (n = 1) => it(`trả ${n} lá về tay`, 450 * n),
  negSpell: () => it('vô hiệu Phép', 450),
  negMon: () => it('vô hiệu hiệu ứng quái', 600),
  negSummon: () => it('vô hiệu triệu hồi', 700),
  negAny: () => it('vô hiệu 1 hiệu ứng bất kỳ', 750),
  negAttack: () => it('vô hiệu đòn tấn công', 300),
  negEffTurn: () => it('vô hiệu hiệu ứng 1 quái tới hết lượt', 350),
  burn: (n) => it(`đốt ${n}`, 0.6 * n),
  heal: (n) => it(`hồi ${n} LP`, 0.25 * n),
  pay: (n) => it(`trả ${n} LP`, -0.25 * n),
  atkTurn: (n) => it(`+${n} ATK tới hết lượt`, 0.3 * n),
  atkSelf: (n) => it(`+${n} ATK lâu dài`, 0.7 * n),
  atkTeam: (n) => it(`+${n} ATK cho cả hệ`, 0.8 * n),
  taunt: () => it('khiêu khích (taunt)', 300),
  untargetable: () => it('không bị chọn làm mục tiêu', 300),
  unaffTrap: () => it('miễn Bẫy', 250),
  unaffOpp: () => it('miễn hiệu ứng đối thủ', 500),
  unaffOtherMon: () => it('miễn hiệu ứng quái khác', 300),
  battleInd1: () => it('không bị phá do chiến đấu 1 lần/lượt', 250),
  effInd: () => it('không bị phá bởi hiệu ứng', 400),
  noDmgDef: () => it('không nhận sát thương ở thế thủ', 100),
  pierce: () => it('xuyên thủ', 200),
  discardOpp: (n = 1) => it(`đối thủ bỏ ${n} lá`, 450 * n),
  reveal: () => it('xem tay đối thủ', 150),
  control: () => it('cướp quái tới hết lượt', 500),
  pos: () => it('đổi thế 1 quái', 200),
  mill: (n) => it(`gửi ${n} lá trên cùng bộ của mình xuống mộ (nhiên liệu)`, 150 * n),
  millOpp: (n) => it(`đối thủ gửi ${n} lá từ bộ xuống mộ`, 100 * n),
  discardSelf: (n = 1) => it(`bỏ ${n} lá (chi phí)`, -300 * n),
  pend: () => it('Pendulum: bị phá thì về Extra Deck', 200),
  x: (label, pts) => it(label, pts),
};
export const rep = ([l, v], k, why = '') => it(`${l} ×${k}${why ? ` (${why})` : ''}`, v * k);

