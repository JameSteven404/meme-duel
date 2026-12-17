import { expect, it } from 'vitest';
import { catalogFiles, catalogSources } from '../../design/catalog-sources';
import { parseCatalog } from '../../design/data/catalog-md';

it('ưu tiên bản gốc rồi sắp các bản mở rộng theo số', () => {
  expect(catalogSources({
    '../docs/cards/expansion-10.md': '10',
    '../docs/card-list-v1.md': 'base',
    '../docs/cards/expansion-2.md': '2',
  }).map(e => e.md)).toEqual(['base', '2', '10']);
  const cards = parseCatalog(catalogFiles).cards;
  expect(cards.find(c => c.code === 'AH-01')?.file).toBe('docs/card-list-v1.md');
  expect(cards.find(c => c.code === 'BR-01')?.file).toBe('docs/cards/expansion-01.md');
});

it.each(['../../docs/card-list-v1.md', '../docs/cards/expansion-01.md?raw', '../docs/cards/expansion-../a.md',
  '../docs/cards/expansion-01.md#abc', '../docs/card-list-v1.md/../a.md', 'https://example.org/docs/cards/expansion-01.md'])(
  'từ chối đường dẫn không thuộc bộ nguồn %s', path => {
    expect(() => catalogSources({ [path]: 'body' })).toThrow('Đường dẫn nguồn bài không hợp lệ');
  },
);
