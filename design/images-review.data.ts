/// <reference types="vite/client" />
import type { CardView } from '../src/ui/card';
import type { CatCard } from './data/catalog-md';

export const CARDS = `${import.meta.env.BASE_URL}cards/`;
export const IMAGES = `${CARDS}_candidates/`;

export const CROPS = {
  center: 'Cắt giữa', top: 'Giữ phần trên', bottom: 'Giữ phần dưới',
  left: 'Giữ bên trái', right: 'Giữ bên phải', contain: 'Vừa khung',
} as const;
export type Crop = keyof typeof CROPS;

export interface Candidate {
  file: string;
  source?: 'Codex' | 'Downloader' | 'Fill';
  audit: boolean;
  lowRes: boolean;
  unseen: boolean;
  duplicate?: string;
}

interface IndexRow {
  id: string;
  code: string;
  name: string;
  sys: string;
  src: string;
  m: string;
  skip?: string;
  c: [file: string, flags?: string, duplicate?: string][];
}

export interface Entry extends Omit<IndexRow, 'c'> {
  official: boolean;
  rejected: string[];
  candidates: Candidate[];
  search: string;
}

export interface Hint {
  file: string;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
  crop?: Crop;
}

export const searchKey = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/g, 'd');

const official = new Set(
  Object.keys(import.meta.glob('../public/cards/*.webp')).map((p) => p.split('/').pop()!.slice(0, -5)),
);
const available = new Set(
  Object.keys(import.meta.glob('../public/cards/_candidates/*.webp')).map((p) => p.split('/').pop()!),
);

async function json<T>(url: string, fallback?: T): Promise<T> {
  const response = await fetch(url);
  if (response.status === 404 && fallback !== undefined) return fallback;
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export async function loadReview() {
  const [rows, rejected, hints] = await Promise.all([
    json<IndexRow[]>(`${IMAGES}review-index.json`),
    json<Record<string, string[]>>(`${CARDS}rejected.json`, {}),
    json<Record<string, Hint>>(`${IMAGES}review-hints.json`, {}).catch(() => ({} as Record<string, Hint>)),
  ]);
  const entries: Entry[] = rows.map(({ c, ...e }) => {
    const history = rejected[e.id] ?? [];
    const activeFiles = new Set(c.map(([file]) => file));
    const old = history.filter((file) => !activeFiles.has(file)).map<IndexRow['c'][number]>((file) => [file]);
    return {
      ...e,
      official: official.has(e.id),
      rejected: history,
      search: searchKey(`${e.name} ${e.code} ${e.id}`),
      candidates: c.concat(old).filter(([file]) => available.has(file)).map(([file, flags = '', duplicate]) => ({
        file, duplicate, audit: flags.includes('r'), lowRes: flags.includes('l'), unseen: flags.includes('u'),
        // Tên file là dữ liệu dự phòng cho chỉ mục đã lưu từ trước khi có cờ nguồn.
        source: flags.includes('d') || /-d\d+\.webp$/.test(file) ? 'Downloader'
          : flags.includes('c') || /-c\d+\.webp$/.test(file) || e.src === 'expansion-33.md' ? 'Codex'
            : flags.includes('f') || /-f\d+\.webp$/.test(file) ? 'Fill' : undefined,
      })),
    };
  });
  return { entries, hints };
}

interface ManifestCandidate {
  file: string;
  note?: string;
  page?: string | null;
  context?: string | null;
  url?: string | null;
  license?: string | null;
}

interface ManifestEntry {
  id: string;
  view?: CardView;
  meme?: string | null;
  origin?: string | null;
  candidates?: ManifestCandidate[];
}

const docs = import.meta.glob<string>(['../docs/card-list-v1.md', '../docs/cards/expansion-*.md'], { query: '?raw', import: 'default' });
const catalogs = new Map<string, Promise<CatCard[]>>();
const manifests = new Map<string, Promise<Map<string, ManifestEntry>>>();

function loadCatalog(file: string) {
  if (!catalogs.has(file)) {
    const raw = docs[`../docs/${file}`] ?? docs[`../docs/cards/${file}`];
    catalogs.set(file, raw
      ? Promise.all([raw(), import('./data/catalog-md')]).then(([md, parser]) => parser.parseCatalog([{ file, md }]).cards).catch(() => [])
      : Promise.resolve([]));
  }
  return catalogs.get(file)!;
}

export async function loadContext(e: Entry) {
  if (!manifests.has(e.m)) {
    manifests.set(e.m, json<{ cards: ManifestEntry[] }>(`${IMAGES}${encodeURIComponent(e.m)}`)
      .then(({ cards }) => new Map(cards.map((card) => [card.id, card])))
      .catch(() => new Map()));
  }
  const [manifest, cards] = await Promise.all([manifests.get(e.m)!, loadCatalog(e.src)]);
  const source = manifest.get(e.id);
  let card = cards.find((c) => c.id === e.id) ?? cards.find((c) => c.name.toLowerCase() === e.name.toLowerCase());
  // Một số tiêu đề trong tài liệu có thêm nguyên văn tiếng Trung. Khi tên không khớp, tìm mã duy nhất trong file.
  if (!card && e.code) {
    const matches = cards.filter((c) => c.code === e.code);
    if (matches.length === 1) [card] = matches;
  }
  return {
    card: card ?? source?.view,
    meme: card?.meme ?? source?.meme,
    origin: source?.origin,
    text: [card?.pendulumText ?? source?.view?.pendulumText, card?.text ?? card?.flavor ?? source?.view?.text ?? source?.view?.flavor]
      .filter(Boolean).join('\n\n'),
    candidates: source?.candidates ?? [],
  };
}
