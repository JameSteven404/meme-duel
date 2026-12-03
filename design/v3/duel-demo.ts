import type { CardView } from '../../src/ui/card';
import type { SummonSigil } from '../../src/ui/fx/sigils';
import { sample } from './cards';
import { attacker, summonCard } from './table';

export const smile = sample('mat-cuoi');
export const sixSeven = sample('sau-bay');
export const stanceCard = sample('thi');
export const scaleCards = [sample('quay-xe'), sample('uno-reverse')];

type FieldSample = { zone: string; card: CardView; materials?: number };
const monster = (slot: number, card: CardView): FieldSample => ({ zone: 'you-monster-' + slot, card });
const sampleH = sample('hoi-gi-noi-nay');

export const summonDemos: Record<SummonSigil, { inputs: FieldSample[]; outputs: FieldSample[] }> = {
  fusion: { inputs: [monster(3, stanceCard), monster(5, smile)], outputs: [monster(1, sample('thi-cuoi'))] },
  ritual: {
    inputs: [monster(3, stanceCard), monster(4, sampleH), { zone: 'you-spell-3', card: sample('le-cung-deadline') }],
    outputs: [monster(1, sample('cot-song'))],
  },
  synchro: {
    inputs: [monster(3, smile), monster(5, sample('thi-max-cap'))],
    outputs: [monster(1, sample('toang-toan-tap'))],
  },
  xyz: {
    inputs: [monster(3, stanceCard), monster(4, sampleH)],
    outputs: [{ ...monster(1, sample('dong-nhu-kien')), materials: 2 }],
  },
  pendulum: { inputs: [], outputs: [monster(1, summonCard), monster(5, sixSeven)] },
  link: {
    inputs: [{ zone: 'extra-left', card: attacker }, monster(2, summonCard), monster(3, stanceCard), monster(5, smile)],
    outputs: [{ zone: 'extra-right', card: sample('hoi-dong-kah') }],
  },
};

export const demoGroups = {
  'Lá bài': {
    draw: 'Rút bài', summon: 'Triệu hồi thường', set: 'Đặt quái úp', flip: 'Triệu hồi lật',
    position: 'Đổi thế', grave: 'Đưa xuống Mộ', banish: 'Loại bỏ',
  },
  'Triệu hồi đặc biệt': {
    special: 'Triệu hồi đặc biệt', fusion: 'Dung hợp', ritual: 'Nghi lễ', synchro: 'Synchro',
    xyz: 'Xyz', pendulum: 'Pendulum', link: 'Link',
  },
  'Hiệu ứng và chuỗi': {
    spell: 'Kích hoạt Phép', trap: 'Kích hoạt Bẫy', 'chain-add': 'Xếp chuỗi', 'chain-resolve': 'Giải chuỗi',
  },
  'Chiến đấu và LP': {
    attack: 'Tấn công', impact: 'Trúng đòn', destroy: 'Phá hủy', 'lp-loss': 'Mất LP', 'lp-gain': 'Hồi LP',
  },
  'Lượt và kết quả': {
    phase: 'Chuyển pha', turn: 'Đổi lượt', win: 'Thắng', lose: 'Thua',
  },
};

type DemoGroups = typeof demoGroups;
type Keys<T> = T extends object ? keyof T : never;
export type DemoId = Keys<DemoGroups[keyof DemoGroups]>;
