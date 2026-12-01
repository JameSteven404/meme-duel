// In thống kê + bảng độ hiếm cho DESIGN.md. Chạy: node design/gacha/gen-rarity.mjs [--table]
import { readFileSync } from 'node:fs';
import { buildCatalog } from '../../src/ui/gacha/catalog.ts';

const r = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
export const FILES = [
  ['v1', 'docs/card-list-v1.md'],
  ['exp-01', 'docs/cards/expansion-01.md'],
  ['exp-02', 'docs/cards/expansion-02.md'],
  ['exp-03', 'docs/cards/expansion-03.md'],
  ['exp-04', 'docs/cards/expansion-04.md'],
];
const cards = buildCatalog(
  FILES.map(([set, f]) => ({ set, md: r(f) })),
  [r('docs/balance/scores-v1.md'), r('docs/balance/scores-expansion.md')],
);

const count = (xs, k) => xs.reduce((m, x) => ((m[k(x)] = (m[k(x)] ?? 0) + 1), m), {});
console.log('Tổng', cards.length, count(cards, (c) => c.rarity), count(cards, (c) => c.set));
if (process.argv.includes('--table')) {
  for (const [set] of FILES) {
    console.log(`\n### ${set}\n\n| Mã | Lá | Loại | Hệ | Độ hiếm | Lý do |\n|---|---|---|---|---|---|`);
    for (const c of cards.filter((x) => x.set === set)) {
      const kind = c.kind === 'monster' ? (c.monsterType + (c.level ? ` L${c.level}` : c.rank ? ` R${c.rank}` : c.linkRating ? `-${c.linkRating}` : '')) : `${c.kind === 'spell' ? 'Phép' : 'Bẫy'} ${c.subtype}`;
      console.log(`| ${c.code} | ${c.name} | ${kind} | ${c.tags.join(', ') || '—'} | **${c.rarity}** | ${c.why} |`);
    }
  }
}
if (process.argv.includes('--debug')) for (const c of cards) console.log(c.code, c.id, c.rarity, c.kind, c.monsterType ?? c.subtype, c.level ?? c.rank ?? c.linkRating, c.atk, c.tags.join());
