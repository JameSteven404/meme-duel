import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../../design/data/catalog-md';
import { buildCatalog, systemNames } from '../../src/ui/gacha/catalog';
import { fresh, openPack, packsFor, PACKS } from '../../src/ui/gacha/gacha';
import { HIDDEN_SYSTEMS, REMOVED, isHidden } from '../../src/cards/hidden';
import { CARD_DB, DECKS } from '../../src/game/decks';

const MD = import.meta.glob<string>(['../../docs/card-list-v1.md', '../../docs/cards/expansion-*.md'], { query: '?raw', import: 'default', eager: true });
const files = Object.entries(MD).map(([p, md]) => ({ file: p, set: p, md }));

describe('hệ tạm ẩn', () => {
  it('không còn trong kho bài, gacha và danh sách pack', () => {
    const cat = parseCatalog(files);
    expect(cat.cards.length).toBeGreaterThan(1000);
    expect(cat.cards.filter((c) => HIDDEN_SYSTEMS.has(c.system))).toEqual([]);
    expect(cat.systems.filter((s) => HIDDEN_SYSTEMS.has(s.key))).toEqual([]);
    expect(cat.cards.filter((c) => /^(TT|ACN)\d|^(TT|ACN)-|^CE1-TT/.test(c.code)).map((c) => c.code)).toEqual([]);
    expect(buildCatalog(files).filter(isHidden).map((c) => c.code)).toEqual([]);
    expect(PACKS.filter((p) => /tong-tai|acn/.test(p.id))).toEqual([]);
  });
});

describe('lá loại theo đối soát meme', () => {
  it('dùng mã đối soát và id ổn định, kể cả khi bảng kho chỉ ghi số thứ tự', () => {
    expect(REMOVED.size).toBeGreaterThan(0);
    for (const [code, id] of REMOVED) {
      expect(isHidden({ code }), code).toBe(true);
      expect(isHidden({ code: '1', id }), code).toBe(true);
    }
    expect(isHidden({ code: '1', id: 'ai-hoi' })).toBe(false);
    expect(REMOVED.get('RL9')).toBe('nhung-reels-bi-toi-lang-quen-tu-2-thang-truoc');
  });

  it('ẩn khỏi kho, bộ sưu tập gacha và nguồn thẻ của mọi pack', () => {
    const catalog = parseCatalog(files);
    const gacha = buildCatalog(files);
    const removed = new Set(REMOVED.values());
    expect(catalog.cards.filter(card => removed.has(card.id))).toEqual([]);
    expect(gacha.filter(card => removed.has(card.id))).toEqual([]);

    const packs = packsFor(gacha, systemNames(files.map(file => file.md)));
    for (const pack of packs) {
      const pulls = openPack(fresh(), pack, gacha, () => 0.5);
      expect(pulls?.some(({ card }) => removed.has(card.id)), pack.id).toBe(false);
    }
  });

  it('ẩn khỏi dữ liệu chơi và giữ bộ mẫu trong giới hạn số bản', () => {
    const removed = new Set(REMOVED.values());
    expect(Object.keys(CARD_DB).filter(id => removed.has(id))).toEqual([]);
    for (const deck of DECKS) {
      const cards = [...deck.list.main, ...deck.list.extra];
      expect(deck.list.main, deck.id).toHaveLength(40);
      expect(deck.list.extra.length, deck.id).toBeLessThanOrEqual(15);
      const copies = new Map<string, number>();
      for (const id of cards) copies.set(id, (copies.get(id) ?? 0) + 1);
      for (const [id, count] of copies) {
        expect(removed.has(id), `${deck.id}/${id}`).toBe(false);
        expect(CARD_DB[id], `${deck.id}/${id}`).toBeDefined();
        expect(count, `${deck.id}/${id}`).toBeLessThanOrEqual(CARD_DB[id]!.limit ?? 3);
      }
    }
  });
});
