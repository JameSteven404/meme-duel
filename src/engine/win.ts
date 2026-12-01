import type { GameState } from './types';

export function checkWin(s: GameState): void {
  if (s.winner !== null) return;
  const lost = [0, 1].map(p => s.players[p].lp <= 0 || s.drewFromEmpty[p]);
  if (lost[0] && lost[1]) {
    s.winner = 'draw';
    s.log.push('Hai bên cùng thua: hoà!');
  } else if (lost[0] || lost[1]) {
    s.winner = lost[0] ? 1 : 0;
    s.log.push(`Người chơi ${s.winner + 1} thắng!`);
  }
}
