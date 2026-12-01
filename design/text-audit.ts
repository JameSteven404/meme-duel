/// <reference types="vite/client" />
// Kiểm chữ toàn kho: vẽ MỌI lá trong docs/ (cùng nguồn với trang Kho bài) ở cỡ phóng to, chờ fitCards co xong,
// rồi liệt kê lá phải dùng tới bậc chặt / dưới cỡ tối thiểu, tên hoặc dòng loại phải giảm cỡ (ép ngang dưới 0,55),
// và mọi chỗ còn bị che. Kết quả: bảng trên trang, bản markdown (chép vào design/text-overflow-report.md), window.__textAudit.
import { mountNav } from './shared';
import { renderCard, textOverflows, MIN_SCALE_X } from '../src/ui/card';
import { EFF_STEPS } from '../src/ui/card/spec';
import { parseCatalog } from './data/catalog-md';

mountNav();

const mdFiles = import.meta.glob<string>(['../docs/card-list-v1.md', '../docs/cards/expansion-*.md'], { query: '?raw', import: 'default', eager: true });
const files = Object.entries(mdFiles)
  .map(([p, md]) => ({ file: p.replace('../', ''), md }))
  .sort((a, b) => (a.file.includes('card-list') ? -1 : b.file.includes('card-list') ? 1 : a.file.localeCompare(b.file, 'en', { numeric: true })));
const { cards } = parseCatalog(files);

const board = document.getElementById('board')!;
const els = cards.map((c) => {
  const el = renderCard(c, { size: 'lg' });
  board.append(el);
  return { c, el };
});

type Row = { name: string; file: string; code: string; what: string; detail: string; chars: number };
const rows: Row[] = [];
const hidden: Row[] = [];

await document.fonts.ready;
// fitCards chạy theo khung hình; đợi tới khi không còn lá nào đổi cỡ
await new Promise((r) => setTimeout(r, 1500));
for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r));

const minFs = EFF_STEPS.at(-1)!;
for (const { c, el } of els) {
  const base = { name: c.name, file: c.file.replace(/^docs\//, ''), code: c.code ?? '' };
  const line = (sel: string, label: string, text: string) => {
    const n = el.querySelector<HTMLElement>(sel);
    if (!n) return;
    const sx = parseFloat(n.style.getPropertyValue('--sx') || '1');
    const shrunk = !!n.style.fontSize;
    if (n.classList.contains('is-2line')) rows.push({ ...base, what: label, detail: `xuống 2 dòng, cỡ 62 %, ép ngang ${Math.round(sx * 100)} %`, chars: text.length });
    else if (shrunk) rows.push({ ...base, what: label, detail: `ép ngang ${MIN_SCALE_X} vẫn chưa vừa, phải giảm cỡ còn ${Math.round((parseFloat(n.style.fontSize) / parseFloat(n.dataset.base!)) * 100)} %`, chars: text.length });
    else if (sx < 0.7) rows.push({ ...base, what: `${label} (gần ngưỡng)`, detail: `ép ngang ${Math.round(sx * 100)} %`, chars: text.length });
  };
  line('.mc-name > span', 'tên', c.name);
  // tên (kể cả 2 dòng) phải nằm trong thanh tên, chừa chỗ cho vòng thuộc tính
  const nb = el.querySelector('.mc-name')!.getBoundingClientRect();
  const ns = el.querySelector('.mc-name > span')!.getBoundingClientRect();
  if (ns.top < nb.top || ns.bottom > nb.bottom || ns.right > el.querySelector('.mc-attr')!.getBoundingClientRect().left + 0.5)
    hidden.push({ ...base, what: 'tên', detail: 'tràn thanh tên', chars: c.name.length });
  line('.mc-type', 'dòng loại', el.querySelector('.mc-type')?.textContent ?? '');
  for (const [sel, label, text] of [['.mc-eff', 'hiệu ứng', c.text ?? c.flavor ?? ''], ['.mc-pend p', 'hiệu ứng Pendulum', c.pendulumText ?? '']] as const) {
    const p = el.querySelector<HTMLElement>(sel);
    if (!p) continue;
    const fit = p.dataset.fit;
    if (fit) rows.push({ ...base, what: label, detail: fit === 'below-min' ? `dưới cỡ tối thiểu: ${p.style.getPropertyValue('--fs')} mm (tối thiểu ${minFs})` : `cỡ tối thiểu ${minFs} mm + bậc chặt ${fit.slice(-1)}/3 (dòng sát, chữ hẹp)`, chars: text.length });
    if (textOverflows(p)) hidden.push({ ...base, what: label, detail: 'CHỮ BỊ CHE', chars: text.length });
  }
  const stats = el.querySelector<HTMLElement>('.mc-stats');
  const text = el.querySelector<HTMLElement>('.mc-text');
  if (stats && text && stats.getBoundingClientRect().left < text.getBoundingClientRect().left) hidden.push({ ...base, what: 'ATK/DEF', detail: 'tràn trái ô chữ', chars: stats.textContent!.length });
}

const order = (r: Row) => (r.detail.startsWith('dưới') ? 0 : r.what.includes('gần') ? 3 : r.detail.includes('bậc chặt') ? 1 : 2);
rows.sort((a, b) => order(a) - order(b) || b.chars - a.chars);
const esc = (s: string) => s.replace(/\|/g, '\\|');
const table = (list: Row[]) =>
  ['| Lá | Mã | File | Phần | Ký tự | Tình trạng |', '|---|---|---|---|---:|---|', ...list.map((r) => `| ${esc(r.name)} | ${r.code} | ${r.file} | ${r.what} | ${r.chars} | ${r.detail} |`)].join('\n');
const count = (f: (r: Row) => boolean) => rows.filter(f).length;
const md = `# Báo cáo chữ dài trên lá

Sinh bởi \`design/text-audit.html\`: vẽ toàn bộ ${cards.length} lá trong \`docs/card-list-v1.md\` + \`docs/cards/expansion-*.md\` (cùng nguồn với trang Kho bài) ở cỡ phóng to (300 px), sau khi phông đã tải và \`fitCards()\` co xong.

Quy tắc co (src/ui/card/render.ts):
- Tên, dòng [Tộc / Loại]: một dòng; ép ngang tới ${MIN_SCALE_X}, chưa vừa mới giảm cỡ chữ. Không cắt chữ ở cỡ md/lg. Tên phải giảm dưới 80 % thì xuống 2 dòng (cỡ 62 %) cho đọc được trên điện thoại.
- Chữ hiệu ứng: bậc ${EFF_STEPS.join(' → ')} mm → bậc chặt (dòng sát, chữ hẹp) → giảm tiếp dưới cỡ tối thiểu. Không bao giờ bị che.

## Tóm tắt

- Chữ bị che (phải là 0): **${hidden.length}**
- Hiệu ứng dưới cỡ tối thiểu ${minFs} mm: **${count((r) => r.detail.startsWith('dưới'))}**
- Hiệu ứng phải dùng bậc chặt: **${count((r) => r.detail.includes('bậc chặt'))}**
- Tên xuống 2 dòng ở md/lg (ép ${MIN_SCALE_X} vẫn phải giảm cỡ dưới 80 %): **${count((r) => r.detail.startsWith('xuống 2 dòng'))}**
- Tên / dòng loại phải giảm cỡ 80–100 % (ép ngang ${MIN_SCALE_X} chưa đủ): **${count((r) => r.detail.includes('giảm cỡ'))}**
- Tên / dòng loại ép ngang dưới 70 % (gần ngưỡng, chưa phải sửa): **${count((r) => r.what.includes('gần'))}**

Tên meme dài được giữ nguyên (người dùng đã chốt); bảng này để theo dõi cỡ chữ, không phải danh sách bắt buộc rút gọn. Chữ hiệu ứng "dưới cỡ tối thiểu" / "bậc chặt" (nếu có) thì nên rút gọn.

## Chi tiết

${table(rows)}
${hidden.length ? `\n## Chữ bị che\n\n${table(hidden)}\n` : ''}`;

document.getElementById('md')!.textContent = md;
document.getElementById('sum')!.textContent = `${cards.length} lá · bị che ${hidden.length} · dưới tối thiểu ${count((r) => r.detail.startsWith('dưới'))} · bậc chặt ${count((r) => r.detail.includes('bậc chặt'))} · tên 2 dòng ${count((r) => r.detail.startsWith('xuống 2 dòng'))} · giảm cỡ ${count((r) => r.detail.includes('giảm cỡ'))}`;
Object.assign(window, { __textAudit: { total: cards.length, rows, hidden, md } });
