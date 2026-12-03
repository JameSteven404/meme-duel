import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../../design/data/catalog-md';
import { buildCatalog } from '../../src/ui/gacha/catalog';
import { PACKS } from '../../src/ui/gacha/gacha';
import { HIDDEN_SYSTEMS, isHidden } from '../../src/cards/hidden';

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
