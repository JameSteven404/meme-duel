// Trang demo gacha: nạp kho bài thật từ docs/ (Markdown, qua `?raw` của Vite) rồi gắn ứng dụng.
import '../base.css';
import { buildCatalog } from '../../src/ui/gacha/catalog';
import { mountGachaApp } from '../../src/ui/gacha/app';
import v1 from '../../docs/card-list-v1.md?raw';
import e1 from '../../docs/cards/expansion-01.md?raw';
import e2 from '../../docs/cards/expansion-02.md?raw';
import e3 from '../../docs/cards/expansion-03.md?raw';
import e4 from '../../docs/cards/expansion-04.md?raw';
import s1 from '../../docs/balance/scores-v1.md?raw';
import s2 from '../../docs/balance/scores-expansion.md?raw';

const catalog = buildCatalog(
  [{ set: 'v1', md: v1 }, { set: 'exp-01', md: e1 }, { set: 'exp-02', md: e2 }, { set: 'exp-03', md: e3 }, { set: 'exp-04', md: e4 }],
  [s1, s2],
);
mountGachaApp(document.getElementById('app')!, catalog);
