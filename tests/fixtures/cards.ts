// Bộ lá test cho engine, lấy từ docs/card-list-v1.md (+ vài lá chỉ dùng cho test).
// Phần hiệu ứng mà schema hiện chưa diễn tả được ghi chú "chưa diễn tả" ngay tại lá.
import type { CardDef } from '../../src/cards/schema';

const AI_HOI = { tags: ['ai-hoi'], attribute: 'Ánh sáng', race: 'Người Hóng' };
const LAT_KEO = { tags: ['lat-keo'] };
const CA_KHIA = { tags: ['ca-khia'], attribute: 'Lửa', race: 'Anh Hùng Bàn Phím' };
const TOANG = { tags: ['toang'], attribute: 'Nước', race: 'Dân Văn Phòng' };

const PIECES = ['phong-an-dau', 'phong-an-tay-phai', 'phong-an-tay-trai', 'phong-an-chan-phai', 'phong-an-chan-trai'];
const piece = (id: string, name: string): CardDef => ({
  id, name, kind: 'monster', monsterType: 'normal', level: 1, atk: 200, def: 300, tags: [], limit: 1,
  flavor: 'Mảnh phong ấn.', effects: [],
});

export const CARDS: CardDef[] = [
  // ---- Quái thường
  { id: 'vo-tri', name: 'Vô tri', kind: 'monster', monsterType: 'normal', level: 4, atk: 1900, def: 0, ...TOANG,
    flavor: 'Không nghĩ gì cả.', effects: [] },
  { id: 'hoi-gi-noi-nay', name: 'Hỏi gì nói nấy', kind: 'monster', monsterType: 'normal', level: 4, atk: 1900, def: 1200, ...AI_HOI,
    flavor: 'Người duy nhất trả lời khi không ai hỏi.', effects: [] },

  // ---- Quái hiệu ứng
  { id: 'oi-doi-oi', name: 'Ối dồi ôi', kind: 'monster', monsterType: 'effect', level: 3, atk: 1200, def: 800, ...CA_KHIA,
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'summoned', card: 'self' },
      actions: [{ type: 'damage', amount: 500, side: 'opponent' }] }] },
  { id: 'bao-thu', name: 'Báo thủ', kind: 'monster', monsterType: 'effect', level: 2, atk: 500, def: 500, ...CA_KHIA,
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'destroyed', card: 'self' },
      actions: [{ type: 'damage', amount: 800, side: 'opponent' }] }] },
  { id: 'toang-roi', name: 'Toang rồi', kind: 'monster', monsterType: 'effect', tuner: true, level: 2, atk: 800, def: 400, ...TOANG,
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'sentToGrave', card: 'self' },
      actions: [{ type: 'draw', amount: 1, side: 'self' }] }] },
  { id: 'thi', name: 'Thì?', kind: 'monster', monsterType: 'effect', level: 4, atk: 1000, def: 2000, ...CA_KHIA,
    effects: [
      { type: 'continuous', static: ['taunt'] },
      { type: 'continuous', modifiers: [{ stat: 'atk', amount: 2000, filter: { self: true },
        condition: { control: { filter: { side: 'self', zone: 'mmz', faceUp: true, tag: 'mat-cuoi' }, min: 1 } } }] },
    ] },
  // "Thêm 1 lá nhắc tới mat-cuoi": schema không có "nhắc tới", nên tách 2 chế độ: lá tag mat-cuoi, hoặc "Thì?".
  { id: 'mat-cuoi', name: 'Mặt cười :)', kind: 'monster', monsterType: 'effect', tuner: true, level: 1, atk: 300, def: 300,
    tags: ['mat-cuoi'],
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'summoned', card: 'self' }, modes: [
      { label: 'Thêm 1 lá mat-cuoi', actions: [{ type: 'search', target: { select: 'chosen', count: 1,
        filter: { side: 'self', zone: 'deck', tag: 'mat-cuoi' } } }] },
      { label: 'Thêm "Thì?"', actions: [{ type: 'search', target: { select: 'chosen', count: 1,
        filter: { side: 'self', zone: 'deck', id: 'thi' } } }] },
    ] }] },
  { id: 'khum-quan-tam', name: 'Khum quan tâm', kind: 'monster', monsterType: 'effect', level: 4, atk: 1800, def: 0, ...AI_HOI,
    effects: [{ type: 'continuous', static: ['cannotBeTargetedByOpponent'] }] },
  // Chưa diễn tả: "lượt này đối thủ không thể kích hoạt hiệu ứng trong mộ" (chưa có action trao static theo lượt).
  { id: 'chan-luon', name: 'Chặn luôn', kind: 'monster', monsterType: 'effect', level: 5, atk: 2100, def: 1200, ...AI_HOI,
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'summoned', card: 'self' },
      target: { select: 'chosen', count: 1, filter: { side: 'opponent', zone: 'gy' } },
      actions: [{ type: 'banish', target: { select: 'chosen' } }] }] },
  { id: 'seen-khong-rep', name: 'Seen không rep', kind: 'monster', monsterType: 'effect', level: 3, atk: 1200, def: 1400, ...AI_HOI,
    effects: [{ type: 'quick', speed: 2, oncePerTurn: true,
      when: { event: 'activateMonsterEffect', by: 'opponent', card: { zone: 'hand' } },
      actions: [{ type: 'negate', target: { select: 'chainLink' } }, { type: 'bounce', to: 'hand', target: { select: 'self' } }] }] },
  { id: 'test-flip', name: 'Quái lật thử', kind: 'monster', monsterType: 'effect', level: 3, atk: 1000, def: 1000, tags: [],
    effects: [{ type: 'flip', target: { select: 'chosen', count: 1, filter: { side: 'any', zone: 'mmz', kind: 'monster' } },
      actions: [{ type: 'destroy', target: { select: 'chosen' } }] }] },

  // ---- Bộ Bị Phong Ấn
  { id: 'phong-an-dau', name: 'Kẻ Nhảy Múa Bị Phong Ấn', kind: 'monster', monsterType: 'effect', level: 3, atk: 1000, def: 1000,
    tags: [], limit: 1,
    effects: [{ type: 'continuous', checkAlways: true, condition: { handHasAll: PIECES },
      actions: [{ type: 'winGame', side: 'self' }] }] },
  piece('phong-an-tay-phai', 'Tay Phải của Kẻ Nhảy Múa'),
  piece('phong-an-tay-trai', 'Tay Trái của Kẻ Nhảy Múa'),
  piece('phong-an-chan-phai', 'Chân Phải của Kẻ Nhảy Múa'),
  piece('phong-an-chan-trai', 'Chân Trái của Kẻ Nhảy Múa'),

  // ---- Phép
  // Chưa diễn tả: "1600 nếu bạn điều khiển quái Dung hợp Cà Khịa" (action chưa có điều kiện, Filter chưa có monsterType).
  { id: 'khau-nghiep', name: 'Khẩu nghiệp', kind: 'spell', subtype: 'normal', tags: ['ca-khia'],
    effects: [{ type: 'activate', actions: [{ type: 'damage', amount: 800, side: 'opponent' }] }] },
  { id: 'tuyet-doi-dien-anh', name: 'Tuyệt đối điện ảnh', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', actions: [{ type: 'draw', amount: 2, side: 'self' }, { type: 'discard', count: 1, side: 'self' }] }] },
  { id: 'dinh-noc', name: 'Đỉnh nóc kịch trần bay phấp phới', kind: 'spell', subtype: 'quickplay', tags: ['ca-khia'],
    effects: [{ type: 'activate', speed: 2,
      target: { select: 'chosen', count: 1, filter: { side: 'any', zone: 'mmz', kind: 'monster', faceUp: true } },
      actions: [{ type: 'changeStat', stat: 'atk', amount: 1000, duration: 'turn', target: { select: 'chosen' } },
        { type: 'grantStatic', static: 'piercing', duration: 'turn', target: { select: 'chosen', filter: { tag: 'ca-khia' } } }] }] },
  { id: 'block', name: 'Block', kind: 'spell', subtype: 'quickplay', tags: ['ai-hoi'],
    effects: [{ type: 'activate', speed: 2,
      target: { select: 'chosen', count: 1, filter: { side: 'opponent', zone: 'mmz', kind: 'monster', faceUp: true } },
      actions: [{ type: 'negateEffect', duration: 'turn', target: { select: 'chosen' } }] }] },
  { id: 'group-anti-fan', name: 'Group anti-fan', kind: 'spell', subtype: 'field', tags: ['ca-khia'],
    effects: [
      { type: 'activate' },
      { type: 'continuous', modifiers: [{ stat: 'atk', amount: 200, filter: { side: 'any', zone: 'mmz', kind: 'monster', faceUp: true, tag: 'ca-khia' } }] },
      { type: 'trigger', timing: 'if', when: { event: 'endPhase', by: 'self' }, actions: [{ type: 'damage', amount: 200, side: 'opponent' }] },
    ] },
  { id: 'luong-ve', name: 'Lương về', kind: 'spell', subtype: 'quickplay', tags: ['toang'],
    effects: [{ type: 'activate', speed: 2,
      target: { select: 'chosen', count: 1, filter: { side: 'self', zone: 'gy', kind: 'monster', tag: 'toang' } },
      actions: [{ type: 'search', to: 'hand', target: { select: 'chosen' } }] }] },
  { id: 'cuoi-trong-dau-kho', name: 'Cười trong đau khổ', kind: 'spell', subtype: 'continuous', tags: ['toang'],
    effects: [
      { type: 'activate' },
      { type: 'trigger', timing: 'if', when: { event: 'destroyed', card: { side: 'any', kind: 'monster', tag: 'toang' } },
        actions: [{ type: 'heal', amount: 500, side: 'self' }] },
    ] },
  // Chưa diễn tả: "lượt này đối thủ không thể chọn quái của bạn làm mục tiêu" (chưa có action trao static theo lượt).
  { id: 'ight-imma-head-out', name: 'Ight imma head out', kind: 'spell', subtype: 'quickplay', tags: ['ai-hoi'],
    effects: [{ type: 'activate', speed: 2,
      target: { select: 'chosen', count: 1, filter: { side: 'self', zone: 'mmz', kind: 'monster' } },
      actions: [{ type: 'bounce', to: 'hand', target: { select: 'chosen' } }] }] },
  { id: 'test-cost-spell', name: 'Phép trả máu thử', kind: 'spell', subtype: 'normal', tags: [],
    effects: [{ type: 'activate', cost: [{ type: 'payLP', amount: 1500, side: 'self' }],
      actions: [{ type: 'damage', amount: 500, side: 'opponent' }] }] },

  // ---- Bẫy
  { id: 'ai-hoi-trap', name: 'Ai hỏi', kind: 'trap', subtype: 'counter', tags: ['ai-hoi'],
    flavor: 'Ý kiến hay đấy nhưng có vấn đề là ai hỏi',
    effects: [{ type: 'activate', speed: 3, when: { event: 'activateSpell', by: 'opponent' },
      actions: [{ type: 'negate', target: { select: 'chainLink' } }, { type: 'destroy', target: { select: 'eventCard' } }] }] },
  { id: 'y-kien-hay', name: 'Ý kiến hay đấy nhưng…', kind: 'trap', subtype: 'counter', tags: ['ai-hoi'],
    effects: [{ type: 'activate', speed: 3, cost: [{ type: 'payLP', amount: 1500, side: 'self' }],
      when: { event: 'summoning', by: 'opponent' },
      actions: [{ type: 'negate', target: { select: 'eventCard' } }, { type: 'destroy', target: { select: 'eventCard' } }] }] },
  { id: 'ai-muon', name: 'Ai mượn?', kind: 'trap', subtype: 'normal', tags: ['ai-hoi'],
    effects: [{ type: 'activate', speed: 2, when: { event: 'attackDeclared', by: 'opponent' },
      actions: [
        { type: 'negateAttack' },
        { type: 'specialSummon', target: { select: 'chosen', count: 1, min: 0,
          filter: { side: 'self', zone: 'hand', kind: 'monster', tag: 'ai-hoi' } } },
      ] }] },
  { id: 'et-o-et', name: 'Ét ô ét', kind: 'trap', subtype: 'normal', tags: ['ca-khia'],
    effects: [{ type: 'activate', speed: 2, when: { event: 'attackDeclared', by: 'opponent' }, target: { select: 'eventCard' },
      actions: [{ type: 'negateAttack' }, { type: 'damage', side: 'opponent', amount: { per: 'targetAtk', value: 1, half: true } }] }] },
  // Chưa diễn tả: "Mỗi trận chỉ kích hoạt được 1 lá có tên này" (chưa có giới hạn 1 lần/trận).
  { id: 'doi-trang-thay-den', name: 'Đổi trắng thay đen', kind: 'trap', subtype: 'normal', ...LAT_KEO,
    effects: [{ type: 'activate', speed: 2, condition: { lpLowerThanOpponent: true, lpDiffAtLeast: 3000 },
      actions: [{ type: 'swapLP' }] }] },
  // Chưa diễn tả: chỉ khi đòn trực tiếp "sẽ khiến LP về 0" và "trực tiếp" (EventPattern chưa có); hiện bắt mọi đòn tấn công.
  { id: 'to-be-continued', name: 'To be continued', kind: 'trap', subtype: 'normal', ...LAT_KEO,
    effects: [{ type: 'activate', speed: 2, when: { event: 'attackDeclared', by: 'opponent' },
      actions: [{ type: 'negateAttack' }, { type: 'endBattlePhase' }] }] },

  // ---- Dung hợp / Nghi lễ (kế hoạch 2)
  { id: 'ca-khia-fusion', name: 'Cà khịa', kind: 'spell', subtype: 'normal', tags: ['ca-khia'],
    effects: [{ type: 'activate', actions: [{ type: 'fusionSummon', fusion: { filter: { tag: 'ca-khia' }, afterDamagePerMaterial: 300 } }] }] },
  { id: 'ga', name: 'Gà', kind: 'monster', monsterType: 'effect', level: 1, atk: 300, def: 300, ...CA_KHIA,
    effects: [{ type: 'continuous', static: ['fusionSubstitute'] }] },
  { id: 'thi-max', name: 'Thì? Max cấp', kind: 'monster', monsterType: 'fusion', level: 7, atk: 2500, def: 2000, ...CA_KHIA,
    fusionMaterials: [{ id: 'thi' }, { filter: { tag: 'ca-khia' } }],
    effects: [{ type: 'continuous', static: ['taunt'] }] },
  { id: 'thi-mat-cuoi', name: 'Thì? :)', kind: 'monster', monsterType: 'fusion', level: 8, atk: 3000, def: 3000,
    attribute: 'Lửa', race: 'Anh Hùng Bàn Phím', tags: ['ca-khia', 'mat-cuoi'],
    fusionMaterials: [{ id: 'thi' }, { id: 'mat-cuoi' }],
    effects: [{ type: 'continuous', static: ['taunt', 'cannotBeDestroyedByEffect'] }] },
  { id: 'bao-thu-vo-doi', name: 'Báo thủ vô đối', kind: 'monster', monsterType: 'fusion', level: 6, atk: 2300, def: 1500, ...CA_KHIA,
    fusionMaterials: [{ id: 'bao-thu' }, { filter: { attribute: 'Lửa' } }],
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'destroyed', card: 'self' },
      actions: [{ type: 'damage', amount: 1500, side: 'opponent' }] }] },
  { id: 'le-cung-deadline', name: 'Lễ cúng deadline', kind: 'spell', subtype: 'ritual', tags: ['toang'],
    effects: [{ type: 'activate',
      actions: [{ type: 'ritualSummon', ritual: { filter: { tag: 'toang' }, levelMode: 'atLeast', banishFromGy: true } }] }] },
  { id: 'cot-song', name: 'Cột sống của team', kind: 'monster', monsterType: 'ritual', level: 8, atk: 2800, def: 2600, ...TOANG,
    ritualSpell: 'le-cung-deadline',
    effects: [{ type: 'ignition', oncePerTurn: true,
      target: { select: 'chosen', count: 1, filter: { side: 'self', zone: 'gy', kind: 'monster', tag: 'toang' } },
      actions: [{ type: 'specialSummon', target: { select: 'chosen' } }] }] },
  { id: 'hoi-sinh-sau-deadline', name: 'Hồi sinh sau deadline', kind: 'monster', monsterType: 'ritual', level: 6, atk: 2400, def: 2000,
    ...TOANG, ritualSpell: 'le-cung-deadline',
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'ritualSummoned', card: 'self' },
      target: { select: 'chosen', count: 1, filter: { side: 'self', zone: 'gy', kind: 'monster', tag: 'toang' } },
      actions: [{ type: 'search', to: 'hand', target: { select: 'chosen' } }] }] },
  { id: 'hoi-sinh', name: 'Hồi sinh', kind: 'trap', subtype: 'normal', tags: ['toang'],
    effects: [{ type: 'activate', speed: 2,
      target: { select: 'chosen', count: 1, filter: { side: 'self', zone: 'gy', kind: 'monster' } },
      actions: [{ type: 'specialSummon', target: { select: 'chosen' } }] }] },

  // ---- Synchro / Xyz (kế hoạch 3)
  // Hiệu ứng ở mộ của Chằm Zn và Standby của Thứ Hai chưa diễn tả: hai lá này chỉ dùng làm nguyên liệu.
  { id: 'chan-zn', name: 'Chằm Zn', kind: 'monster', monsterType: 'effect', tuner: true, level: 3, atk: 1000, def: 1200, ...TOANG,
    effects: [] },
  { id: 'thu-hai', name: 'Thứ Hai', kind: 'monster', monsterType: 'effect', level: 4, atk: 1400, def: 1600, ...TOANG, effects: [] },
  { id: 'toang-toan-tap', name: 'Toang Toàn Tập', kind: 'monster', monsterType: 'synchro', level: 8, atk: 2800, def: 2200, ...TOANG,
    synchroMaterials: {},
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'synchroSummoned', card: 'self' },
      target: { select: 'chosen', count: 1, filter: { side: 'self', zone: 'gy', kind: 'monster', tag: 'toang' } },
      actions: [{ type: 'specialSummon', target: { select: 'chosen' } }] }] },
  { id: 'on-ma', name: 'Ổn mà :)', kind: 'monster', monsterType: 'synchro', level: 4, atk: 1800, def: 1500, tags: ['mat-cuoi'],
    synchroMaterials: { nonTuner: { tag: 'mat-cuoi' }, nonTunerMax: 1 },
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'destroyed', card: 'self' },
      actions: [{ type: 'draw', amount: 1, side: 'self' }] }] },
  { id: 'dong-nhu-kien', name: 'Đông như kiến', kind: 'monster', monsterType: 'xyz', rank: 4, atk: 2200, def: 1800, tags: ['hoi-ae'],
    xyzMaterials: { count: 2 },
    effects: [
      { type: 'continuous', modifiers: [{ stat: 'atk', amount: { per: 'overlayCount', value: 300 }, filter: { self: true } }] },
      { type: 'ignition', cost: [{ type: 'detachMaterial', count: 1 }],
        target: { select: 'chosen', count: 1, filter: { side: 'any', zone: ['mmz', 'stz', 'field'] } },
        actions: [{ type: 'destroy', target: { select: 'chosen' } }] },
    ] },
  { id: 'hoi-ae-cot-cheo', name: 'Hội Anh Em Cột Chèo', kind: 'monster', monsterType: 'xyz', rank: 3, atk: 1800, def: 1500, tags: ['hoi-ae'],
    xyzMaterials: { count: 2 },
    effects: [{ type: 'ignition', cost: [{ type: 'detachMaterial', count: 1 }],
      actions: [{ type: 'summonToken', count: 2, side: 'self', token: { name: 'Thằng bạn', level: 3, atk: 0, def: 0 } }] }] },
  // Hiệu ứng tháo nguyên liệu của Tổng tài chưa diễn tả: lá này chỉ dùng để kiểm thủ tục Xyz.
  { id: 'tong-tai', name: 'Tổng tài', kind: 'monster', monsterType: 'xyz', rank: 4, atk: 2400, def: 2000, tags: [],
    xyzMaterials: { count: 2 }, effects: [] },
  { id: 'dai-dai-di', name: 'Đại đại đi', kind: 'monster', monsterType: 'effect', level: 4, atk: 1600, def: 800, tags: ['hoi-ae'],
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'usedAsMaterial', card: 'self', materialFor: 'xyz' },
      actions: [{ type: 'changeStat', stat: 'atk', amount: 500, duration: 'permanent', target: { select: 'summonedWithMaterial' } }] }] },
  { id: 'thang-ban-than', name: 'Thằng bạn thân', kind: 'monster', monsterType: 'effect', level: 3, atk: 1200, def: 1200, tags: ['hoi-ae'],
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'usedAsMaterial', card: 'self', materialFor: 'xyz' },
      actions: [{ type: 'summonToken', count: 1, side: 'self', token: { name: 'Thằng bạn', level: 3, atk: 0, def: 0 } }] }] },
  // Lá gốc chỉ tính là 2 nguyên liệu cho quái Xyz tag ckg; schema đơn giản hoá: materialCountAs áp cho mọi quái Xyz.
  { id: 'ck10', name: 'CK10', kind: 'monster', monsterType: 'effect', level: 2, atk: 500, def: 500, tags: ['ckg', 'toang'],
    materialCountAs: 2,
    effects: [{ type: 'trigger', timing: 'when', when: { event: 'detached', card: 'self' },
      actions: [{ type: 'draw', amount: 1, side: 'self' }] }] },
  // Điều kiện gốc "có 3 Bàn Thắng" cần counter chưa có; tạm thay bằng "điều khiển 1 quái Bóng Đá".
  { id: 'bd-e5', name: 'BĐ E5', kind: 'monster', monsterType: 'xyz', rank: 5, atk: 2600, def: 2000, tags: ['bong-da'],
    xyzMaterials: { count: 2, alt: { onTopOf: { tag: 'bong-da' }, condition: { control: { filter: { tag: 'bong-da' }, min: 1 } } } },
    effects: [] },
];
