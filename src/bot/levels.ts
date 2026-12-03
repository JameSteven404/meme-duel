export const BOT_LEVELS = [
  { level: 1, name: 'Thằng Đần' },
  { level: 2, name: 'Gà Mờ' },
  { level: 3, name: 'Bình Thường' },
  { level: 4, name: 'Cao Thủ' },
  { level: 5, name: 'Trùm Cuối' },
] as const;

export type BotLevel = (typeof BOT_LEVELS)[number]['level'];
export const DEFAULT_BOT_LEVEL: BotLevel = 3;
