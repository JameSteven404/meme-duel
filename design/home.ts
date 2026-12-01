import { mountNav, mountAmbience } from './shared';
import './screens.css';
import { renderCard } from '../src/ui/card';
import { byId } from './data/sample-cards';
import { attachImages } from './data/card-images';

mountNav();
mountAmbience(document.querySelector('.home')!, 12, true); // cột trái là menu, chỉ trang trí bên phải

const fan = document.getElementById('fan')!;
const ids = ['ai-hoi-trap', 'thi', 'quay-xe', 'khong-ai-hoi', 'thi-cuoi'];
function drawFan(): void {
  fan.replaceChildren();
  ids.forEach((id, i) => {
    const el = renderCard(byId(id), { size: 'lg' });
    const a = (i - (ids.length - 1) / 2) * 11;
    el.style.transform = `translateX(-50%) rotate(${a}deg)`;
    el.style.zIndex = String(i);
    fan.append(el);
  });
}
drawFan();
attachImages(ids.map(byId), drawFan);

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
  input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  msg.textContent = '';
  input.removeAttribute('aria-invalid');
};
($('join-form') as HTMLFormElement).onsubmit = (e) => {
  e.preventDefault();
  if (input.value.length !== 6) {
    msg.textContent = `Mã phòng có 6 ký tự (mới nhập ${input.value.length}).`;
    msg.className = 'join-msg is-bad';
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  location.href = `./play.html?room=${input.value}`;
};
$('rules').onclick = () => ($('rules-dlg') as HTMLDialogElement).showModal();
