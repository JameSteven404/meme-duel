/// <reference types="vite/client" />
// Kho bài và Xây bộ cần cùng thứ tự ưu tiên khi có hai ấn bản trùng tên.
export function catalogSources(sources: Record<string, string>) {
  const base = 'docs/card-list-v1.md';
  return Object.entries(sources).map(([path, md]) => {
    const file = /^\.\.\/(docs\/(?:card-list-v1|cards\/expansion-[\w-]+)\.md)$/.exec(path)?.[1];
    if (!file) throw new Error('Đường dẫn nguồn bài không hợp lệ ' + path);
    return { file, md };
  }).sort((a, b) => a.file === base ? -1 : b.file === base ? 1 : a.file.localeCompare(b.file, 'en', { numeric: true }));
}

export const catalogFiles = catalogSources(import.meta.glob<string>(
  ['../docs/card-list-v1.md', '../docs/cards/expansion-*.md'],
  { query: '?raw', import: 'default', eager: true },
));
