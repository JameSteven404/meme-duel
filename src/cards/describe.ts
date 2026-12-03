// Sinh chữ hiệu ứng tiếng Việt từ CardDef (effects / pendulumEffects / materials) cho khung lá bài.
// Dữ liệu thật (effects-v1.json) rộng hơn schema.ts, nên đọc lỏng bằng `any`.
// Khoá chưa có câu được in dạng ⟨khoá⟩ để test bắt được.
import type { CardDef } from './schema';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
type NameOf = (id: string) => string | undefined;

/** Tag → tên hệ hiển thị, đúng tên trong tiêu đề file bài (docs/card-list-v1.md, docs/cards/expansion-*.md).
 *  Thêm hệ / tag con mới thì thêm vào đây; test describe.test.ts quét các file bài và báo tag thiếu tên. */
export const TAG: Record<string, string> = {
  // 5 hệ gốc + lá lẻ
  'ai-hoi': 'Ai Hỏi', 'lat-keo': 'Lật Kèo', 'ca-khia': 'Cà Khịa', toang: 'Toang', 'hoi-ae': 'Hội Anh Em',
  'mat-cuoi': 'Mặt Cười', 'trung-lap': 'Trung Lập', 'phong-an': 'Bị Phong Ấn',
  // hệ mở rộng
  brainrot: 'Brainrot', meo: 'Mèo Meme', 'sinh-vien': 'Sinh Viên', 'tong-tai': 'Tổng Tài', doraemon: 'Túi Thần Kỳ',
  wrapped: 'Wrapped',
  mixi: 'Bộ Tộc Mixi', ckg: 'CKG', ngot: 'Ngọt', 'do-ngot': 'Đồ Ngọt', f1: 'F1', vocaloid: 'Vocaloid', chiikawa: 'Chiikawa',
  sekai: 'Project Sekai', 'dau-do': 'Đấu Đồ', jojo: 'JoJo', '500bro': '500BRO', 'one-piece': 'One Piece', acn: 'ACN',
  vtuber: 'VTuber', genshin: 'Genshin', hoyo: 'Hoyoverse', reels: 'Lướt Reels', 'bong-da': 'Bóng Đá Việt',
  pokemon: 'Pokémon', hallyu: 'Hallyu', naruto: 'Naruto', streamer: 'Giới Streamer', 'truyen-tranh': 'Truyện Tranh Mạng',
  khoi: 'Khối', 'ai-tech': 'AI & Công Nghệ', murica: 'Murica', lol: 'Liên Minh', cs: 'CS',
  // tag con
  vat: 'Con Vật', do: 'Đồ Vật', 'trieu-dinh': 'Triều Đình Mèo', 'bao-boi': 'Bảo Bối', album: 'Album', 'banh-keo': 'Bánh Kẹo',
  'bai-hat': 'Bài Hát', stand: 'Stand', 'nguoi-dung': 'Người Dùng Stand', 'mu-rom': 'Băng Mũ Rơm', luffy: 'Luffy',
  'trai-ac-quy': 'Trái Ác Quỷ', haki: 'Haki', 'hai-quan': 'Hải Quân',
  pyro: 'Hỏa', hydro: 'Thủy', anemo: 'Phong', electro: 'Lôi', dendro: 'Thảo', cryo: 'Băng', geo: 'Nham',
  hsr: 'Honkai: Star Rail', zzz: 'Zenless Zone Zero', hi3: 'Honkai Impact 3rd', jinchuriki: 'Jinchūriki',
  'tho-bay-mau': 'Thỏ Bảy Màu', 'cau-che': 'Câu Chế', fanpage: 'Fanpage', minecraft: 'Minecraft', roblox: 'Roblox', undead: 'Undead',
  top: 'Đường Trên', jungle: 'Đi Rừng', mid: 'Đường Giữa', adc: 'Xạ Thủ', support: 'Hỗ Trợ', 'phe-t': 'Phe T', 'phe-ct': 'Phe CT',
};

const ATTR: Record<string, string> = { 'anh-sang': 'Ánh Sáng', 'bong-toi': 'Bóng Tối', lua: 'Lửa', nuoc: 'Nước', dat: 'Đất', gio: 'Gió' };
const MTYPE: Record<string, string> = {
  normal: 'thường', effect: 'hiệu ứng', fusion: 'Dung hợp', ritual: 'Nghi lễ', synchro: 'Synchro', xyz: 'Xyz', link: 'Link',
};
const ZONE: Record<string, string> = {
  deck: 'bộ', hand: 'tay', mmz: 'sân', emz: 'sân', stz: 'vùng Phép/Bẫy', field: 'ô Sân', gy: 'mộ',
  banished: 'vùng loại bỏ', extra: 'Extra Deck', pendulumZone: 'ô Pendulum',
};
const IN_ZONE: Record<string, string> = { deck: 'trong', hand: 'trên', gy: 'trong', extra: 'ở', banished: 'trong' };
const PLAYER: Record<string, string> = { self: 'bạn', opponent: 'đối thủ', both: 'cả hai người chơi', any: 'một người chơi' };
const DUR: Record<string, string> = { turn: ' cho tới hết lượt', untilNextTurnEnd: ' cho tới hết lượt kế tiếp', permanent: '' };

const miss = (k: string) => `⟨${k}⟩`;
const tagName = (t: string) => TAG[t] ?? t;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const joinAnd = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} và ${xs[xs.length - 1]}`);
const quote = (id: string, nameOf: NameOf) => `"${nameOf(id) ?? id}"`;

function zones(z: string | string[] | undefined, from: boolean): string {
  if (!z) return '';
  // [mmz, stz, field] = cả sân.
  if (Array.isArray(z) && z.includes('mmz') && z.includes('stz')) z = z.filter((x) => !['stz', 'field', 'emz'].includes(x));
  if (Array.isArray(z) && z.length === 1) z = z[0];
  const list = (Array.isArray(z) ? z : [z]).map((x) => ZONE[x] ?? miss(`zone:${x}`));
  if (!Array.isArray(z) && (z === 'mmz' || z === 'emz') && !from) return '';
  const names = [...new Set(list)].join(' hoặc ');
  if (from) return `từ ${names}`;
  return `${Array.isArray(z) ? 'trên' : IN_ZONE[z] ?? 'trên'} ${names}`;
}

/** Cụm danh từ cho Filter, vd. "1 quái Ai Hỏi ngửa từ 4 sao trở xuống của đối thủ". */
function noun(f: Any = {}, nameOf: NameOf, opt: { count?: string; from?: boolean; base?: string } = {}): string {
  if (f.select === 'self' || f.self) return 'lá này';
  let head = f.kind === 'monster' ? 'quái' : f.kind === 'spell' ? 'Phép' : f.kind === 'trap' ? 'Bẫy' : opt.base ?? 'lá';
  const types: string[] = [];
  const tags: string[] = [];
  const pre: string[] = [];
  const post: string[] = [];
  let side = '';
  let zone = '';
  for (const [k, v] of Object.entries<Any>(f)) {
    switch (k) {
      case 'kind': case 'select': break;
      case 'side': side = v === 'any' ? '' : `của ${PLAYER[v] ?? miss(`side:${v}`)}`; break;
      case 'zone':
        if (v === 'stz' && !f.kind) head = 'lá Phép/Bẫy';
        else zone = zones(v, !!opt.from);
        break;
      case 'tag': tags.push(tagName(v)); break;
      case 'monsterType': head = 'quái'; types.push(MTYPE[v] ?? miss(`monsterType:${v}`)); break;
      case 'tuner': if (v) { head = 'quái'; types.push('Tuner'); } break;
      case 'pendulum': if (v) { head = 'quái'; types.push('Pendulum'); } break;
      case 'faceUp': pre.push(v ? 'ngửa' : 'úp'); break;
      case 'position': post.push(v === 'atk' ? 'ở thế công' : 'ở thế thủ'); break;
      case 'level': post.push(`${v} sao`); break;
      case 'levelMax': post.push(`từ ${v} sao trở xuống`); break;
      case 'levelMin': post.push(`từ ${v} sao trở lên`); break;
      case 'atkMin': post.push(`có ATK từ ${v} trở lên`); break;
      case 'atkMax': post.push(`có ATK từ ${v} trở xuống`); break;
      case 'sameLevel': if (v) post.push('cùng số sao'); break;
      case 'id': head = quote(v, nameOf); break;
      case 'attribute': post.push(`thuộc tính ${ATTR[v] ?? v}`); break;
      case 'race': post.push(`tộc ${v}`); break;
      case 'notSameName': if (v) post.push('khác tên'); break;
      case 'notSelf': if (v) pre.push('khác'); break;
      case 'mentions': post.push(`có nhắc tới ${tagName(v)}`); break;
      case 'hasArchetypeTag': if (v) post.push('thuộc một hệ'); break;
      case 'summonedThisTurn': post.push(v === 'special' ? 'được triệu hồi đặc biệt trong lượt này' : 'được triệu hồi trong lượt này'); break;
      default: post.push(miss(`filter.${k}`));
    }
  }
  // Có vùng thì gộp chủ vào vùng: "trong mộ đối thủ", "từ tay" (của bạn là ngầm hiểu).
  if (zone && side) {
    if (f.side === 'opponent') zone += ' đối thủ';
    side = '';
  }
  return [opt.count, head, ...types, ...tags, ...pre, ...post, side, zone].filter(Boolean).join(' ');
}

function targetText(t: Any, nameOf: NameOf, from = false): string {
  if (!t) return 'lá đó';
  const n = t.count ?? 1;
  const count = t.min === 0 ? `tối đa ${n}` : String(n);
  switch (t.select) {
    case 'self': return 'lá này';
    case 'eventCard': return 'lá đó';
    case 'chainLink': return 'hiệu ứng đó';
    case 'chainLinkCard': return 'lá đã kích hoạt';
    case 'summonedWithMaterial': return 'quái được triệu hồi bằng lá này';
    case 'summonedByThis': return 'quái vừa được triệu hồi';
    case 'battleOpponent': return 'quái đang chiến đấu với lá này';
    case 'attacker': return 'quái tấn công';
    case 'all': return `tất cả ${noun(t.filter, nameOf, { from })}`;
    case 'random': return `${noun(t.filter, nameOf, { count, from })} ngẫu nhiên`;
    case 'chosen': return noun(t.filter, nameOf, { count, from });
    default: return miss(`select:${t.select}`);
  }
}

const PER: Record<string, (s: string) => string> = {
  eventAmount: () => 'lượng đó',
  counters: () => 'counter trên lá này',
  materialsUsed: () => 'nguyên liệu đã dùng',
  materialsAttached: () => 'nguyên liệu đang gắn',
  overlayCount: () => 'nguyên liệu đang gắn',
  targetAtk: () => 'ATK của chính nó',
  eventCardBaseAtk: () => 'ATK gốc của lá đó',
  cardsInHand: (s) => `lá trên tay ${s}`,
  monstersOnMyField: () => 'quái trên sân bạn',
  monstersInMyGY: () => 'quái trong mộ bạn',
  cardsInMyGY: () => 'lá trong mộ bạn',
};

/**
 * Tách Amount: số thường → {num:"300"}; "mỗi" → {num:"300", tail:" cho mỗi counter…"};
 * lượng lấy lại (eventAmount, targetAtk…) → {scalar:"một nửa ATK của mục tiêu"}.
 */
type Amt = { sign: string; num: string; tail: string; scalar?: string };
function amountParts(a: Any): Amt {
  if (a === undefined) return { sign: '+', num: '', tail: '' };
  if (typeof a === 'number') return { sign: a < 0 ? '-' : '+', num: String(Math.abs(a)), tail: '' };
  const per = PER[a.per]?.(PLAYER[a.side ?? 'self']) ?? miss(`per:${a.per}`);
  const sign = a.value < 0 ? '-' : '+';
  const v = Math.abs(a.value);
  const max = a.max ? ` (tối đa ${a.max})` : '';
  if (['eventAmount', 'targetAtk', 'eventCardBaseAtk'].includes(a.per)) {
    const frac = a.half || v === 0.5 ? 'một nửa ' : v === 1 ? '' : `${v} lần `;
    return { sign, num: '', tail: max, scalar: `${frac}${per}` };
  }
  // value < 1 (vd. 0.5 + floor): "1 cho mỗi 2 counter".
  if (v > 0 && v < 1) return { sign, num: '1', tail: ` cho mỗi ${Math.round(1 / v)} ${per}${max}` };
  return { sign, num: String(v), tail: ` cho mỗi ${per}${max}` };
}
/** "500 LP", "LP bằng lượng đó", "200 LP cho mỗi …" — unit đặt đúng chỗ. */
function withUnit(a: Any, unit: string): string {
  const p = amountParts(a);
  return p.scalar ? `${unit} bằng ${p.scalar}${p.tail}` : `${p.num} ${unit}${p.tail}`;
}
function statChange(a: Any, stat: string): string {
  const p = amountParts(a);
  if (p.scalar) return `${p.sign === '-' ? 'mất' : 'được cộng'} ${stat} bằng ${p.scalar}${p.tail}`;
  return `${p.sign}${p.num} ${stat}${p.tail}`;
}

const ROLL: Record<string, string> = { heads: 'ngửa', tails: 'sấp' };

const COND: Record<string, (v: Any, nameOf: NameOf) => string> = {
  lpLowerThanOpponent: () => 'LP bạn thấp hơn đối thủ',
  lpAtMostHalfOpponent: () => 'LP bạn không quá một nửa LP đối thủ',
  lpDiffAtLeast: (v) => `LP hai bên chênh nhau từ ${v} trở lên`,
  control: (v, n) => {
    const who = v.filter?.side === 'opponent' ? 'đối thủ' : 'bạn';
    const { side: _s, ...f } = v.filter ?? {};
    return `${who} điều khiển ${noun(f, n, { count: v.min > 1 ? `từ ${v.min}` : undefined })}${v.min > 1 ? ' trở lên' : ''}`;
  },
  controlNone: (v, n) => {
    const who = v.filter?.side === 'opponent' ? 'đối thủ' : 'bạn';
    const { side: _s, ...f } = v.filter ?? {};
    return `${who} không điều khiển ${noun(f, n)} nào`;
  },
  gyCount: (v, n) => {
    const { side: _s, zone: _z, ...f } = v.filter ?? {};
    return `mộ ${v.filter?.side === 'opponent' ? 'đối thủ' : 'bạn'} có từ ${noun(f, n, { count: String(v.min) })} trở lên`;
  },
  handHasAll: (v: string[], n) => `trên tay bạn có đủ ${joinAnd(v.map((id) => quote(id, n)))}`,
  oppActivationsThisTurnAtLeast: (v) => `đối thủ đã kích hoạt từ ${v} hiệu ứng trở lên trong lượt này`,
  oppActivationsThisTurnEquals: (v) => `đó là lần kích hoạt thứ ${v} của đối thủ trong lượt này`,
  summonsThisTurnAtLeast: (v) => `${PLAYER[v.side]} đã triệu hồi đặc biệt từ ${v.n} lần trở lên trong lượt này`,
  oppEffectDrawsThisTurnAtLeast: (v) => `đối thủ đã bốc từ ${v} lá trở lên bằng hiệu ứng trong lượt này`,
  cardsSentToGYThisTurn: (v) =>
    `trong lượt này đã có ${v.min > 1 ? `từ ${v.min} ` : ''}lá ${tagName(v.tag)} của ${PLAYER[v.side ?? 'self']} vào mộ`,
  materialsInclude: (v, n) => `nguyên liệu có ${noun({ kind: 'monster', ...v }, n)}`,
  fromZone: (v) => `lúc đó lá này ở trên ${ZONE[v] ?? v}`,
  summonedFrom: (v) => `lá này được triệu hồi từ ${ZONE[v] ?? v}`,
  damagedPlayer: (v) => `${PLAYER[v]} là người nhận sát thương`,
  eventAmountAtLeast: (v) => `lượng đó từ ${v} trở lên`,
  moreCardsThanOpponent: () => 'bạn có nhiều lá hơn đối thủ',
  roll: (v: Any) => `ra ${[v].flat().map((x) => ROLL[x] ?? x).join(' hoặc ')}`,
  chainLinkCardKind: (v) => `lá đó là ${v === 'monster' ? 'quái' : v === 'spell' ? 'Phép' : 'Bẫy'}`,
  chainLinkCardTag: (v) => `lá đó là lá ${tagName(v)}`,
  targetFromExtra: () => 'mục tiêu được triệu hồi từ Extra Deck',
  targetTag: (v) => `mục tiêu là lá ${tagName(v)}`,
  milledTag: (v) => `trong số đó có lá ${tagName(v)}`,
};

function condText(c: Any, nameOf: NameOf, skip: string[] = []): string {
  if (!c) return '';
  return joinAnd(
    Object.entries<Any>(c)
      .filter(([k, v]) => !skip.includes(k) && v !== false)
      .map(([k, v]) => COND[k]?.(v, nameOf) ?? miss(`cond.${k}`)),
  );
}

/** Static: s = chủ ngữ (lá/quái nhận hiệu ứng), p = người chơi (bạn/đối thủ). */
const STATIC: Record<string, (s: string, p: string, a: Any) => string> = {
  taunt: (s) => `nếu có thể tấn công, quái đối thủ phải tấn công ${s}`,
  cannotBeTargetedByOpponent: (s) => `${s} không thể bị chọn làm mục tiêu bởi hiệu ứng của đối thủ`,
  myMonstersCannotBeTargetedByOpponent: (_s, p) => `quái của ${p} không thể bị chọn làm mục tiêu bởi hiệu ứng của đối thủ`,
  unaffectedByTraps: (s) => `${s} không bị ảnh hưởng bởi Bẫy`,
  unaffectedByOpponent: (s) => `${s} không bị ảnh hưởng bởi hiệu ứng của đối thủ`,
  unaffectedByOtherMonsters: (s) => `${s} không bị ảnh hưởng bởi hiệu ứng của quái khác`,
  cannotBeDestroyed: (s) => `${s} không thể bị phá`,
  cannotBeDestroyedByBattle: (s) => `${s} không bị phá bởi chiến đấu`,
  cannotBeDestroyedByBattleOncePerTurn: (s) => `1 lần/lượt, ${s} không bị phá bởi chiến đấu`,
  cannotBeDestroyedByEffect: (s) => `${s} không bị phá bởi hiệu ứng`,
  cannotBeDestroyedByEffectOncePerTurn: (s) => `1 lần/lượt, ${s} không bị phá bởi hiệu ứng`,
  tokensCannotBeDestroyedByBattle: () => 'Token của bạn không bị phá bởi chiến đấu',
  destroyTokenInstead: (s) => `nếu ${s} sắp bị phá, bạn có thể phá 1 Token của mình thay thế`,
  piercing: (s) => `${s} gây sát thương xuyên thủ`,
  noBattleDamageInDef: (s) => `bạn không nhận sát thương chiến đấu khi ${s} ở thế thủ`,
  cannotAttack: (s) => `${s} không thể tấn công`,
  cannotBeMaterial: (s) => `${s} không thể làm nguyên liệu`,
  oppCannotActivateFromGY: () => 'đối thủ không thể kích hoạt hiệu ứng của lá trong mộ',
  oppCannotBanishMyGY: () => 'đối thủ không thể loại bỏ lá trong mộ của bạn',
  cannotActivateTraps: (_s, p) => `${p} không thể kích hoạt Bẫy`,
  noEffectDamage: (_s, p) => `${p} không nhận sát thương hiệu ứng`,
  noBattleDamageToOpponent: (_s, p) => `${p} không gây sát thương chiến đấu cho đối thủ`,
  effectDamageBonus: (_s, p, a) =>
    `sát thương hiệu ứng ${p} gây ra +${a.value ?? '?'}${a.uses ? ` (${a.uses} lần đầu)` : ''}`,
  extraDeckOnlyXyz: (_s, p) => `${p} chỉ có thể triệu hồi đặc biệt quái Xyz từ Extra Deck`,
  lockOppZonesInArrowColumns: () => 'đối thủ không thể dùng các ô cùng cột với mũi tên Link của lá này',
  reflectFirstEffectDamage: () => 'lần đầu bạn nhận sát thương hiệu ứng mỗi lượt, đối thủ nhận thay',
  reflectFirstDamageEachTurn: () => 'lần đầu bạn nhận sát thương mỗi lượt, đối thủ nhận thay',
  pendulumSummonedBattleIndestructibleThisTurn: () => 'quái được triệu hồi Pendulum không bị phá bởi chiến đấu trong lượt đó',
  extraPendulumSummon: () => 'mỗi lượt bạn được triệu hồi Pendulum thêm 1 lần',
  linkedZonesAllowPendulumFromExtra: () => 'bạn có thể triệu hồi Pendulum từ Extra Deck vào ô lá này chỉ tới',
  fusionSubstitute: (s) => `${s} có thể thay thế 1 nguyên liệu Dung hợp được ghi tên`,
  rightScaleIs7: () => 'Scale phải của lá này là 7',
  extraNormalSummonLevel4OrLowerBothPlayers: () =>
    'mỗi người chơi được triệu hồi thường thêm 1 quái từ 4 sao trở xuống mỗi lượt',
};
const staticText = (k: string, s: string, p: string, a: Any = {}) => STATIC[k]?.(s, p, a) ?? miss(`static:${k}`);

const POS: Record<string, string> = { atk: 'thế công', def: 'thế thủ', faceDownDef: 'thế thủ úp' };
const MAT_FOR: Record<string, string> = { link: 'Link', xyz: 'Xyz', synchro: 'Synchro', fusion: 'Dung hợp', ritual: 'Nghi lễ' };

type Ctx = { nameOf: NameOf; hasTarget: boolean };

const ACTION: Record<string, (a: Any, t: string, c: Ctx) => string> = {
  damage: (a) => {
    const who = a.side === 'self' ? 'bạn' : a.side === 'both' ? 'cả hai người chơi' : 'đối thủ';
    return typeof a.amount === 'number' ? `gây ${a.amount} sát thương cho ${who}` : `gây cho ${who} ${withUnit(a.amount, 'sát thương')}`;
  },
  heal: (a) => `${a.side === 'opponent' ? 'đối thủ hồi' : a.side === 'both' ? 'cả hai người chơi hồi' : 'hồi'} ${withUnit(a.amount, 'LP')}`,
  payLP: (a) => `trả ${withUnit(a.amount, 'LP')}`,
  draw: (a) => `${a.side === 'opponent' ? 'đối thủ bốc' : a.side === 'both' ? 'mỗi người chơi bốc' : 'bốc'} ${withUnit(a.amount ?? a.count ?? 1, 'lá')}`,
  discard: (a, t) =>
    `${a.target ? `bỏ ${t}` : `bỏ ${a.count ?? 1} lá trên tay`}${a.chooser === 'opponent' ? ' (đối thủ chọn)' : ''}`,
  destroy: (_a, t) => `phá ${t}`,
  banish: (_a, t) => `loại bỏ ${t}`,
  sendToGrave: (_a, t) => `đưa ${t} vào mộ`,
  bounce: (_a, t) => `trả ${t} về tay`,
  returnToDeck: (_a, t) => `trả ${t} về bộ`,
  detachMaterial: (a) => `tháo ${a.count ?? 1} nguyên liệu khỏi lá này`,
  negate: (a, t) => (a.target ? `vô hiệu ${t}` : 'vô hiệu việc kích hoạt đó'),
  negateEffect: (a, t) => `vô hiệu hiệu ứng của ${t}${DUR[a.duration] ?? ''}`,
  negateSummon: () => 'vô hiệu lần triệu hồi đó',
  negateAttack: () => 'vô hiệu đòn tấn công',
  endBattlePhase: () => 'kết thúc Battle Phase',
  skipPhase: (a) =>
    `${PLAYER[a.side ?? 'self']} bỏ qua ${a.phase === 'battle' ? 'Battle Phase' : a.phase}${a.turn === 'next' ? ' ở lượt kế tiếp' : ''}`,
  cannotActivate: (a, t) => `${t} không thể kích hoạt${DUR[a.duration] ?? ''}`,
  changeStat: (a, t) => {
    return `${t} ${statChange(a.amount, (a.stat ?? 'atk').toUpperCase())}${DUR[a.duration] ?? ''}`;
  },
  setStat: (a, t) => `${(a.stat ?? 'atk').toUpperCase()} của ${t} trở thành ${amountParts(a.amount).num}${DUR[a.duration] ?? ''}`,
  swapStats: (a, t) => `hoán đổi ATK/DEF gốc của ${t}${DUR[a.duration] ?? ''}`,
  swapCurrentAtkWithTarget: (_a, t) => `hoán đổi ATK hiện tại của lá này với ${t}`,
  changePosition: (a, t) => (a.position ? `đổi ${t} sang ${POS[a.position] ?? a.position}` : `đổi tư thế của ${t}`),
  specialSummon: (a, t) => `triệu hồi đặc biệt ${t}${a.position ? ` ở ${POS[a.position]}` : ''}`,
  summonToken: (a) => {
    const k = a.token ?? {};
    const tags = k.tags?.length ? ` (${k.tags.map(tagName).join(', ')})` : '';
    return `triệu hồi đặc biệt ${a.count ?? 1} Token "${k.name}"${tags} L${k.level} ${k.atk}/${k.def}`;
  },
  search: (a, t) => `thêm ${t} lên tay`,
  mill: (a) => `đưa ${a.count ?? a.amount ?? 1} lá trên cùng bộ ${a.side === 'opponent' ? 'đối thủ' : 'bạn'} vào mộ`,
  takeControl: (a, t) => `chiếm quyền điều khiển ${t}${DUR[a.duration] ?? ''}`,
  swapLP: () => 'hoán đổi LP của hai người chơi',
  reflectDamage: () => 'đối thủ nhận sát thương đó thay bạn',
  revealHand: (a) =>
    a.side === 'both' ? 'cả hai người chơi cho xem bài trên tay' : `${PLAYER[a.side ?? 'self']} cho xem bài trên tay`,
  addCounter: (a, t) => `đặt ${a.amount ?? 1} counter lên ${t}${a.max ? ` (tối đa ${a.max})` : ''}`,
  coinFlip: () => 'tung đồng xu',
  dieRoll: () => 'tung xúc xắc',
  winGame: () => 'bạn thắng ván đấu',
  grantStatic: (a, t) => {
    const list: string[] = Array.isArray(a.static) ? a.static : [a.static];
    const p = PLAYER[a.side ?? 'self'];
    const s = a.target || !a.side ? t : `quái của ${p}`;
    const xs = list.map((k, i) => {
      const x = staticText(k, s, p, a);
      return i > 0 && x.startsWith(`${s} `) ? x.slice(s.length + 1) : x;
    });
    return `${joinAnd(xs)}${DUR[a.duration] ?? ''}`;
  },
  fusionSummon: (a, _t, c) => {
    const f = a.fusion ?? a; // dạng cũ để filter/materialsFrom ngay trên action
    const mz = f.materialZones ?? a.materialsFrom;
    const from = mz ? ` dùng nguyên liệu ${zones(mz, true)}` : '';
    const dmg = f.afterDamagePerMaterial ? `, rồi gây cho đối thủ ${f.afterDamagePerMaterial} sát thương cho mỗi nguyên liệu đã dùng` : '';
    return `triệu hồi Dung hợp 1 ${noun({ kind: 'monster', ...f.filter }, c.nameOf)} từ Extra Deck${from}${dmg}`;
  },
  ritualSummon: (a, _t, c) => {
    const parts = (a.tributesFrom ?? []).map((z: Any) =>
      typeof z === 'string'
        ? (ZONE[z] ?? z)
        : `${z.banish ? 'loại bỏ ' : ''}quái ${z.tag ? tagName(z.tag) + ' ' : ''}trong ${ZONE[z.zone] ?? z.zone}`,
    );
    const r = a.ritual ?? {};
    if (r.tributeZones) parts.push(zones(r.tributeZones, true).replace(/^từ /, 'trên '));
    const { monsterType: _m, ...f } = r.filter ?? a.filter ?? {};
    const lv = r.levelMode === 'exact' ? 'bằng đúng' : 'bằng hoặc lớn hơn';
    const head = `triệu hồi Nghi lễ 1 quái Nghi lễ ${noun(f, c.nameOf, { base: '' }).trim()}`;
    const trib = !parts.length ? '' : a.ritual ? `, hiến tế quái ${parts.join(', ')} có tổng sao ${lv} sao của quái đó` : `, hiến tế từ ${parts.join(', ')}`;
    const gy = r.banishFromGy ? `; có thể loại bỏ ${noun({ kind: 'monster', ...f, zone: 'gy' }, c.nameOf)} thay cho vật tế` : '';
    return `${head}${trib}${gy}`.replace(/\s+,/, ',');
  },
  attach: (a, t, c) => `gắn ${targetText(a.from, c.nameOf, true)} vào ${t} làm nguyên liệu`,
  attachMaterial: (_a, t) => `gắn ${t} vào lá này làm nguyên liệu`,
  extraAttack: (a, t) => `${t} được tấn công thêm ${a.count ?? 1} lần${DUR[a.duration] ?? ''}`,
  placeInPendulumZone: (_a, t) => `đặt ${t} vào ô Pendulum`,
  lookTopDeck: (a) =>
    `xem ${a.count ?? 1} lá trên cùng bộ ${a.side === 'opponent' ? 'đối thủ' : 'bạn'}${a.then === 'topOrBottom' ? ', rồi đặt lại trên cùng hoặc dưới cùng bộ' : ''}`,
};

const ACTION_KEYS = new Set([
  'type', 'amount', 'to', 'target', 'chooseOnResolve', 'stat', 'duration', 'side', 'token', 'position', 'count', 'static', 'condition',
  'optional', 'chooser', 'phase', 'turn', 'max', 'filter', 'materialsFrom', 'fusion', 'ritual', 'value', 'uses', 'tributesFrom', 'from', 'then',
]);

function actionText(a: Any, c: Ctx): string {
  const fn = ACTION[a.type];
  if (!fn) return miss(`action:${a.type}`);
  const extra = Object.keys(a).filter((k) => !ACTION_KEYS.has(k)).map((k) => miss(`action.${k}`)).join(' ');
  const t = a.target ? targetText(a.target, c.nameOf, a.type === 'specialSummon' || a.type === 'search') : c.hasTarget ? 'lá đó' : 'lá này';
  let s = fn(a, t, c);
  if (a.optional) s = `có thể ${s}`;
  if (a.condition) s = `nếu ${condText(a.condition, c.nameOf)}, ${s}`;
  return extra ? `${s} ${extra}` : s;
}

function actionsText(list: Any[] | undefined, c: Ctx): string {
  const xs = (list ?? []).map((a) => actionText(a, c));
  if (xs.length < 2) return xs.join('');
  return `${xs.slice(0, -1).join(', ')}, rồi ${xs[xs.length - 1]}`;
}

const DEFAULT_SUBJECT: Record<string, string> = {
  activated: 'lá bài hoặc hiệu ứng', activateSpell: 'Phép', activateTrap: 'Bẫy', activateMonsterEffect: 'quái', attackDeclared: 'quái', battleDamageDealt: 'quái',
};

const EVENT: Record<string, (c: string, by: string, e: Any) => string> = {
  summoning: (c, by) => `${by || 'một người chơi'} triệu hồi ${c}`,
  summonAttempt: (c, by) => `${by || 'một người chơi'} triệu hồi ${c}`,
  summoned: (c) => `${c} được triệu hồi`,
  normalSummoned: (c) => `${c} được triệu hồi thường`,
  specialSummoned: (c) => `${c} được triệu hồi đặc biệt`,
  linkSummoned: (c) => `${c} được triệu hồi Link`,
  fusionSummoned: (c) => `${c} được triệu hồi Dung hợp`,
  synchroSummoned: (c) => `${c} được triệu hồi Synchro`,
  xyzSummoned: (c) => `${c} được triệu hồi Xyz`,
  ritualSummoned: (c) => `${c} được triệu hồi Nghi lễ`,
  pendulumSummoned: (c) => `${c} được triệu hồi Pendulum`,
  flipped: (c) => `${c} bị lật ngửa`,
  destroyed: (c) => `${c} bị phá`,
  destroyedByBattle: (c) => `${c} bị phá bởi chiến đấu`,
  sentToGrave: (c) => `${c} vào mộ`,
  leftField: (c) => `${c} rời sân`,
  detached: (c) => `${c} bị tháo khỏi quái Xyz`,
  usedAsMaterial: (c, _by, e) => `${c} vào mộ làm nguyên liệu${e.materialFor ? ` ${MAT_FOR[e.materialFor] ?? e.materialFor}` : ''}`,
  activated: (c, by) => `${by || 'một người chơi'} kích hoạt ${c}`,
  activateSpell: (c, by) => `${by || 'một người chơi'} kích hoạt ${c}`,
  activateTrap: (c, by) => `${by || 'một người chơi'} kích hoạt ${c}`,
  activateMonsterEffect: (c, by) => `${by || 'một người chơi'} kích hoạt hiệu ứng của ${c}`,
  attackDeclared: (c, by) => `${c}${by ? ` của ${by}` : ''} tuyên bố tấn công`,
  attackTargeted: (c) => `${c} bị chọn làm mục tiêu tấn công`,
  battleDamage: (_c, by) => `${by || 'một người chơi'} nhận sát thương chiến đấu`,
  battleDamageDealt: (c) => `${c} gây sát thương chiến đấu cho đối thủ`,
  damageTaken: (_c, by) => `${by || 'một người chơi'} nhận sát thương`,
  effectDamage: (_c, by) => `${by || 'một người chơi'} nhận sát thương hiệu ứng`,
  effectDamageIncoming: (_c, by) => `${by || 'một người chơi'} sắp nhận sát thương hiệu ứng`,
  lpGained: (_c, by) => `${by || 'một người chơi'} hồi LP`,
  addedToHand: (c, by, e) => `${by || 'một người chơi'} thêm lá lên tay${e.when?.card?.notByDraw ? ' không phải bằng cách bốc' : ''}`,
  drew: (_c, by) => `${by || 'một người chơi'} bốc bài`,
  standby: (_c, by) => `vào Standby Phase${by && by !== 'một người chơi' ? ` của ${by}` : ''}`,
  endPhase: (_c, by) => `vào End Phase${by && by !== 'một người chơi' ? ` của ${by}` : ''}`,
  directAttackLethal: (_c, by) => `quái${by ? ` của ${by}` : ''} tấn công trực tiếp với sát thương đủ hạ gục bạn`,
};

/** Chủ thể của event từ when.card. */
function eventSubject(w: Any, nameOf: NameOf): string {
  const card = w.card;
  if (card === 'self') return 'lá này';
  const base = DEFAULT_SUBJECT[w.event] ?? 'quái';
  if (!card) return base;
  const { targets, linkRatingMin, notByDraw: _n, fromZone, nthThisTurn, isNegationEffect, byEffect, ...f } = card;
  let s = noun(f, nameOf, { base });
  if (linkRatingMin) s += ` LINK-${linkRatingMin} trở lên`;
  if (fromZone) s += ` từ ${ZONE[fromZone] ?? fromZone}`;
  if (isNegationEffect) s = s === base ? 'hiệu ứng vô hiệu' : `hiệu ứng vô hiệu của ${s}`;
  if (targets) s += ` chọn mục tiêu ${noun(targets, nameOf)}`;
  if (byEffect) s += ' bằng hiệu ứng';
  if (nthThisTurn) s += ` (lần thứ ${nthThisTurn} trong lượt)`;
  return s;
}

const EFFECT_KEYS = new Set([
  'type', 'speed', 'when', 'timing', 'optional', 'condition', 'cost', 'target', 'actions', 'modes', 'oncePerTurn', 'oncePerDuel',
  'static', 'modifiers', 'checkAlways', 'from', 'materialFor', 'filter', 'chooser',
]);

function effectText(e: Any, nameOf: NameOf): string {
  const ctx: Ctx = { nameOf, hasTarget: !!e.target };
  const out: string[] = [];
  const extra = Object.keys(e).filter((k) => !EFFECT_KEYS.has(k)).map((k) => miss(`effect.${k}`));

  // Phần mở đầu: loại hiệu ứng, thời điểm, điều kiện.
  let head = '';
  const once = e.oncePerDuel ? '1 lần/trận' : e.oncePerTurn ? '1 lần/lượt' : '';
  if (e.from) head += `Từ ${ZONE[e.from] ?? e.from}, `;
  if (e.type === 'quick') head += `Nhanh${once ? ` (${once})` : ''}: `;
  else if (e.type === 'flip') head += 'LẬT: ';
  else if (e.type === 'ignition' && once) head += `${once}: `;
  const tailOnce = once && !['quick', 'ignition'].includes(e.type) ? ` (${once})` : '';

  let skip: string[] = [];
  if (e.when) {
    let by = PLAYER[e.when.by] ?? '';
    if (e.when.by === 'any') by = '';
    if (['battleDamage', 'damageTaken', 'effectDamage', 'effectDamageIncoming'].includes(e.when.event) && e.condition?.damagedPlayer) {
      by = PLAYER[e.condition.damagedPlayer];
      skip = ['damagedPlayer'];
    }
    const subj = eventSubject(e.when, nameOf);
    const ev = EVENT[e.when.event]?.(subj, by, e) ?? miss(`event:${e.when.event}`);
    head += `${e.timing === 'if' ? 'nếu' : 'khi'} ${ev}`;
    const cond = condText(e.condition, nameOf, skip);
    head += cond ? `, nếu ${cond}: ` : ': ';
  } else if (e.condition) {
    head += `nếu ${condText(e.condition, nameOf)}: `;
  }

  if (e.cost?.length) out.push(`${actionsText(e.cost, { nameOf, hasTarget: false })};`);
  if (e.target) out.push(`chọn ${targetText(e.target, nameOf)};`);

  if (e.static?.length) {
    const forWho = e.filter ? ` của ${noun({ kind: 'monster', ...e.filter }, nameOf)}` : '';
    out.push(joinAnd(e.static.map((k: string) => staticText(k, 'lá này', 'bạn'))) + forWho);
  }
  for (const m of e.modifiers ?? []) {
    const subj = noun(m.filter, nameOf);
    const s = `${subj === 'lá này' ? subj : `mọi ${subj}`} ${statChange(m.amount, m.stat.toUpperCase())}`;
    out.push(m.condition ? `nếu ${condText(m.condition, nameOf)}, ${s}` : s);
  }
  if (e.actions?.length) {
    let s = actionsText(e.actions, ctx);
    if (e.optional) s = `có thể ${s}`;
    if (e.chooser === 'opponent') s += ' (đối thủ chọn)';
    out.push(s);
  }
  if (e.modes?.length) {
    out.push(`chọn 1: ${e.modes.map((m: Any, i: number) => `(${i + 1}) ${actionsText(m.actions, ctx)}`).join('; ')}`);
  }
  // Các vế độc lập (static, modifier…) nối bằng "; ".
  const body = [...out, ...extra].map((x, i, all) => (i < all.length - 1 && !/[;:]$/.test(x) ? `${x};` : x)).join(' ');
  return cap(`${head}${body}`.trim()).replace(/[;:,]$/, '') + tailOnce + '.';
}

/** Dựng lại dạng `materials` từ các trường của schema (fusionMaterials, synchroMaterials, xyzMaterials) khi lá không có `materials`. */
function schemaMaterials(def: Any): Any {
  if (def.fusionMaterials) {
    return { fusion: (def.fusionMaterials as Any[]).flatMap((x) => Array(x.count ?? 1).fill(x.id ? { id: x.id } : { ...x.filter })) };
  }
  const sm = def.synchroMaterials;
  if (sm) {
    const n = sm.nonTunerMin ?? 1;
    return { tuner: { count: 1, filter: sm.tuner }, nonTuner: sm.nonTunerMax === n ? { count: n, filter: sm.nonTuner } : { min: n, filter: sm.nonTuner } };
  }
  if (def.xyzMaterials) return { xyz: { level: def.rank, count: def.xyzMaterials.count, filter: def.xyzMaterials.filter } };
  return undefined;
}

function materialsText(def: Any, nameOf: NameOf): string {
  const m = def.materials ?? schemaMaterials(def);
  const parts: string[] = [];
  if (m) {
    for (const [k, v] of Object.entries<Any>(m)) {
      switch (k) {
        case 'link': {
          const n = v.max === v.min ? `${v.min}` : v.max ? `${v.min}–${v.max}` : `${v.min}+`;
          let s = `${n} ${noun({ kind: 'monster', ...v.filter, zone: undefined }, nameOf, { count: '' }).trim()}`;
          if (v.distinctArchetypeTags) s += ' thuộc các hệ khác nhau';
          if (v.include) s += `, trong đó có 1 ${noun({ kind: 'monster', ...v.include }, nameOf)}`;
          parts.push(s);
          break;
        }
        case 'tuner': parts.push(`${v.count ?? 1} ${noun({ ...v.filter, tuner: true }, nameOf)}`); break;
        case 'nonTuner': {
          const n = v.count ?? `${v.min}+`;
          parts.push(`${n} ${noun({ kind: 'monster', ...v.filter }, nameOf)} không phải Tuner`);
          break;
        }
        case 'xyz': parts.push(`${v.count} ${noun({ kind: 'monster', ...v.filter, level: v.level }, nameOf, { count: '' }).trim()}`); break;
        case 'fusion':
        {
          // gộp nguyên liệu giống nhau liền nhau: "1 quái Cà Khịa + 1 quái Cà Khịa" → "2 quái Cà Khịa"
          const g: [string, number][] = [];
          for (const f of v as Any[]) {
            const k = f.id ? quote(f.id, nameOf) : noun({ kind: 'monster', ...f }, nameOf);
            if (g.length && g[g.length - 1][0] === k) g[g.length - 1][1]++;
            else g.push([k, 1]);
          }
          parts.push(g.map(([k, n]) => (k.startsWith('"') ? Array(n).fill(k).join(' + ') : `${n} ${k}`)).join(' + '));
        }
          break;
        case 'contact': break;
        default: parts.push(miss(`materials.${k}`));
      }
    }
  }
  let s = parts.length ? `${cap(parts.join(' + '))}.` : '';
  if (m?.contact) {
    s += ` Triệu hồi bằng cách đưa các nguyên liệu ${zones(m.contact.from, true).replace('từ', 'trên')} của bạn về Extra Deck${m.contact.to === 'extraFaceUp' ? ' ngửa' : ''} (không cần phép Dung hợp).`;
  }
  const alt = def.xyzMaterials?.alt;
  if (alt) {
    const cond = alt.condition ? `, nếu ${condText(alt.condition, nameOf)}` : '';
    s += ` Cũng có thể triệu hồi Xyz bằng cách chồng lên 1 ${noun({ kind: 'monster', ...alt.onTopOf }, nameOf)} bạn điều khiển${cond}.`;
  }
  if (def.materialCountAs) s += ` Khi làm nguyên liệu Xyz, lá này được tính là ${def.materialCountAs} nguyên liệu.`;
  if (def.ritualSpell) s += ` Phải triệu hồi Nghi lễ bằng ${quote(def.ritualSpell, nameOf)}.`;
  return s.trim();
}

/**
 * Sinh chữ hiệu ứng cho khung lá bài. `nameOf` tra tên lá theo id (cho nguyên liệu Dung hợp,
 * lá Nghi lễ, handHasAll…); thiếu thì in id trong ngoặc kép.
 */
export function describeCard(def: CardDef, nameOf: NameOf = () => undefined): { text?: string; pendulumText?: string } {
  const d = def as Any;
  const text = def.text ?? [materialsText(d, nameOf), ...(d.effects ?? []).map((e: Any) => effectText(e, nameOf))].filter(Boolean).join(' ');
  const pend = def.pendulumText ?? (d.pendulumEffects ?? []).map((e: Any) => effectText(e, nameOf)).join(' ');
  return { ...(text ? { text } : {}), ...(pend ? { pendulumText: pend } : {}) };
}
