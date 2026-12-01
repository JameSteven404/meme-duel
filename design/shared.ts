import './base.css';

const PAGES = [
  ['index.html', 'Mục lục + bảng mẫu'],
  ['home.html', 'Trang chủ'],
  ['duel.html', 'Trận đấu'],
  ['deck.html', 'Xây bộ'],
  ['creator.html', 'Tạo bài'],
] as const;

/** Thanh điều hướng giữa các mockup (chỉ có trong bản design). */
export function mountNav(): void {
  const here = location.pathname.split('/').pop() || 'index.html';
  const nav = document.createElement('nav');
  nav.className = 'topnav';
  nav.innerHTML =
    `<b>Meme Duel · design</b>` +
    PAGES.map(([href, label]) => `<a href="./${href}" class="${href === here ? 'is-active' : ''}">${label}</a>`).join('');
  document.body.prepend(nav);
}

/** Tạo phần tử từ chuỗi HTML (1 phần tử gốc). */
export function h<T extends HTMLElement = HTMLElement>(html: string): T {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as T;
}
