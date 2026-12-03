import './base.css';

const PAGES = [
  ['index.html', 'Mục lục + bảng mẫu'],
  ['home.html', 'Trang chủ'],
  ['play.html', 'Chơi thử'],
  ['catalog.html', 'Kho bài'],
  ['qa.html', 'Kiểm tra'],
  ['frames.html', 'Khung lá'],
  ['duel.html', 'Trận đấu'],
  ['deck.html', 'Xây bộ'],
  ['creator.html', 'Tạo bài'],
] as const;

/** Thanh điều hướng giữa các mockup (chỉ có trong bản design). */
export function mountNav(): void {
  const here = location.pathname.split('/').pop() || 'index.html';
  const nav = document.createElement('nav');
  nav.className = 'topnav';
  nav.setAttribute('aria-label', 'Điều hướng chính');
  nav.innerHTML =
    `<b>Meme Duel</b>` +
    PAGES.map(([href, label]) => `<a href="./${href}"${href === here ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const main = document.querySelector<HTMLElement>('[data-skip-target]') ?? document.querySelector('main');
  if (main) {
    main.id ||= 'main';
    main.tabIndex = -1;
    const skip = h<HTMLAnchorElement>(`<a class="md-skip-link btn btn--primary">Đến nội dung chính</a>`);
    skip.href = `#${main.id}`;
    skip.addEventListener('click', () => {
      const destination = main.hidden ? document.querySelector('main') : main;
      if (destination) {
        destination.id ||= 'main';
        destination.tabIndex = -1;
        skip.href = `#${destination.id}`;
      }
    });
    document.body.prepend(skip, nav);
  } else {
    document.body.prepend(nav);
  }
}

/** Tạo phần tử từ chuỗi HTML (1 phần tử gốc). */
export function h<T extends HTMLElement = HTMLElement>(html: string): T {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as T;
}

/** Vùng nhấn phủ lên khung lá hoặc chồng bài. */
export function cardAction(label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'card-action-hit';
  button.setAttribute('aria-label', label);
  return button;
}
