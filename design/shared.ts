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

const PHRASES = ['Ai hỏi?', 'Thì?', 'Toang rồi', 'Ối dồi ôi', 'Còn cái nịt', 'Quay xe', 'Đã xem', 'Gét gô', ':)', 'Tôi ổn :)', 'Ủa alo?', 'Cạn lời', 'Khum quan tâm', 'Hóng drama', 'Anh em ơi'];

/** Bong bóng chat meme trôi mờ làm nền (môi trường sân). Vị trí cố định theo chỉ số để lần nào vẽ cũng giống nhau. */
export function mountAmbience(host: HTMLElement, count = 18, rightOnly = false): void {
  const amb = document.createElement('div');
  amb.className = 'amb';
  for (let i = 0; i < count; i++) {
    const r = (k: number) => ((i * 9301 + k * 49297) % 233280) / 233280; // giả ngẫu nhiên tất định
    const b = document.createElement('span');
    b.className = `bub${i % 3 === 0 ? ' is-gold' : ''}`;
    b.textContent = PHRASES[i % PHRASES.length]!;
    // tránh vùng giữa (sân): dồn bong bóng ra hai bên
    const x = !rightOnly && r(1) < 0.5 ? 2 + r(2) * 20 : 72 + r(2) * 22;
    b.style.cssText = `--x:${x}%;--y:${5 + r(3) * 85}%;--fs:${12 + r(4) * 12}px;--o:${0.3 + r(5) * 0.35};--b:${r(6) < 0.4 ? 1.5 : 0}px;--t:${18 + r(7) * 24}s;--d:${-r(8) * 20}s;--dx:${(r(9) - 0.5) * 60}px;--dy:${-20 - r(10) * 50}px`;
    amb.append(b);
  }
  host.prepend(amb);
}
