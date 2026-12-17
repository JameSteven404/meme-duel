import { roomInput } from './room-input';
import { normalizeCode } from '../src/net/room-code';
import { mountNav } from './shared';
import './screens.css';
import { renderCard } from '../src/ui/card';
import { parseCatalog } from './data/catalog-md';
import { publishedImage } from '../src/cards/published-art';
import baseSet from '../docs/card-list-v1.md?raw';

mountNav();

const fan = document.getElementById('fan')!;
// Dùng cùng ấn bản và hiệu ứng đã dịch với Kho bài. Các mẫu để thử
// khuôn in có thể có ID, tranh và lời hiệu ứng khác bản thực tế.
const { cards } = parseCatalog([{ file: 'docs/card-list-v1.md', md: baseSet }]);
const ids = ['AH-11', 'Q15', 'LK-01', 'AH-E4', 'Q16'];
ids.forEach((code, i) => {
  const card = cards.find(c => c.code === code);
  if (!card) return;
  const el = renderCard({ ...card, image: publishedImage(card.id, import.meta.env.BASE_URL) }, { size: 'lg' });
  const angle = (i - (ids.length - 1) / 2) * 11;
  el.style.transform = `translateX(-50%) rotate(${angle}deg)`;
  fan.append(el);
});

const $ = (id: string) => document.getElementById(id)!;
// Phòng thật nằm ở trang chơi (kết nối PeerJS không sống qua chuyển trang), nên trang chủ chỉ chuyển sang đó.
$('create').onclick = () => { location.href = './play.html?net=host'; };
$('copy').onclick = async () => {
  const b = $('copy');
  try {
    await navigator.clipboard.writeText($('code').textContent ?? '');
    b.textContent = 'Đã chép ✓';
  } catch {
    b.textContent = 'Không chép được, hãy chép tay';
  }
  setTimeout(() => (b.textContent = 'Chép mã'), 1800);
};

// mã phòng: 6 ký tự chữ/số, tự viết hoa, báo lỗi ngay dưới ô thay vì hộp thoại
const input = $('join-code') as HTMLInputElement;
const msg = $('join-msg');
input.oninput = () => {
  input.value = normalizeCode(input.value).slice(0, 6);
  msg.textContent = '';
  input.removeAttribute('aria-invalid');
};
($('join-form') as HTMLFormElement).onsubmit = (e) => {
  e.preventDefault();
  const { code, error } = roomInput(input.value);
  if (error) {
    msg.textContent = error;
    msg.className = 'join-msg is-bad';
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  location.href = `./play.html?room=${encodeURIComponent(code)}`;
};
$('rules').onclick = () => ($('rules-dlg') as HTMLDialogElement).showModal();
