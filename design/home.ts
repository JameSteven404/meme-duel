import { mountNav, mountAmbience } from './shared';
import './screens.css';
import { renderCard } from '../src/ui/card';
import { byId } from './data/sample-cards';

mountNav();
mountAmbience(document.querySelector('.home')!);

const fan = document.getElementById('fan')!;
const ids = ['ai-hoi-trap', 'thi', 'quay-xe', 'khong-ai-hoi', 'thi-cuoi'];
ids.forEach((id, i) => {
  const el = renderCard(byId(id), { size: 'lg' });
  const a = (i - (ids.length - 1) / 2) * 11;
  el.style.transform = `translateX(-50%) rotate(${a}deg)`;
  el.style.zIndex = String(i);
  fan.append(el);
});

const $ = (id: string) => document.getElementById(id)!;
$('create').onclick = () => ($('room').hidden = false);
$('copy').onclick = () => navigator.clipboard?.writeText($('code').textContent ?? '');
$('join').onclick = () => {
  const v = ($('join-code') as HTMLInputElement).value.trim();
  alert(v.length === 6 ? `(mockup) Đang vào phòng ${v.toUpperCase()}…` : 'Mã phòng có 6 ký tự.');
};
$('rules').onclick = () => ($('rules-dlg') as HTMLDialogElement).showModal();
