// In thống kê + bảng độ hiếm cho DESIGN.md. Chạy: node design/gacha/gen-rarity.mjs [--table]
import { readFileSync, readdirSync } from 'node:fs';
import { buildCatalog, systemNames } from '../../src/ui/gacha/catalog.ts';

const r = (f) => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
// Toàn kho: card-list-v1 + mọi docs/cards/expansion-*.md (đợt = tên file).
export const FILES = [
  ['v1', 'docs/card-list-v1.md'],
  ...readdirSync(new URL('../../docs/cards/', import.meta.url)).filter((f) => /^expansion-.+\.md$/.test(f)).sort()
    .map((f) => [f.replace(/^expansion-(.+)\.md$/, 'exp-$1'), 'docs/cards/' + f]),
];
const cards = buildCatalog(
  FILES.map(([set, f]) => ({ set, md: r(f) })),
  [r('docs/balance/scores-v1.md'), r('docs/balance/scores-expansion.md')],
);

const count = (xs, k) => xs.reduce((m, x) => ((m[k(x)] = (m[k(x)] ?? 0) + 1), m), {});
const names = systemNames(FILES.map(([, f]) => r(f)));
if (process.argv.includes('--he')) {
  console.log('| Hệ | Lá | N | R | SR | UR |\n|---|---|---|---|---|---|');
  const by = {};
  for (const c of cards) (by[c.tags[0] ?? '—'] ??= []).push(c);
  for (const [t, xs] of Object.entries(by).sort((a, b) => b[1].length - a[1].length))
    console.log(`| ${t === '—' ? 'Trung lập / lá lẻ' : names.get(t) ?? t} | ${xs.length} | ${['N', 'R', 'SR', 'UR'].map((k) => xs.filter((c) => c.rarity === k).length).join(' | ')} |`);
}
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
