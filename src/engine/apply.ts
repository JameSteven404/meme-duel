import { advancePhase } from './phases';
import { changePosition, flipSummon, normalSummon } from './summon';
import type { Action, GameEvent, GameState, PlayerId } from './types';
import { checkWin } from './win';
import { moveCard } from './zones';

export class IllegalActionError extends Error { name = 'IllegalActionError'; }

/** Clone state, chạy handler theo a.type, rồi checkWin. State gốc không bị sửa. */
export function applyAction(s0: GameState, p: PlayerId, a: Action): { state: GameState; events: GameEvent[] } {
  if (s0.winner !== null) throw new IllegalActionError('Ván đấu đã kết thúc.');
  const s = structuredClone(s0);
  if (s.prompt && a.type !== 'respond') throw new IllegalActionError('Đang chờ trả lời lựa chọn.');
  let events: GameEvent[];
  switch (a.type) {
    case 'nextPhase':
      if (p !== s.turnPlayer) throw new IllegalActionError('Chỉ người chơi lượt này mới được chuyển pha.');
      events = advancePhase(s);
      break;
    case 'normalSummon':
    case 'set':
      events = normalSummon(s, p, a.uid, a.tributes, a.type === 'set');
      break;
    case 'flipSummon':
      events = flipSummon(s, p, a.uid);
      break;
    case 'changePosition':
      events = changePosition(s, p, a.uid);
      break;
    case 'respond':
      events = respond(s, p, a.promptId, a.choice);
      break;
    default:
      throw new IllegalActionError(`Hành động "${a.type}" chưa được hỗ trợ.`);
  }
  // Trigger xử lý ở Task 8.
  checkWin(s);
  return { state: s, events };
}

function respond(s: GameState, p: PlayerId, promptId: number, choice: number[]): GameEvent[] {
  const pr = s.prompt;
  if (!pr || pr.id !== promptId || pr.player !== p) throw new IllegalActionError('Không có lựa chọn nào đang chờ người chơi này.');
  if (choice.length < pr.min || choice.length > pr.max || new Set(choice).size !== choice.length || choice.some(c => !pr.options.includes(c)))
    throw new IllegalActionError('Lựa chọn không hợp lệ.');
  s.prompt = null;
  switch (pr.kind) {
    case 'discard': {
      const events = choice.flatMap(u => moveCard(s, u, 'gy'));
      s.log.push(`Người chơi ${p + 1} bỏ ${choice.length} lá.`);
      return [...events, ...advancePhase(s)];
    }
    default:
      throw new IllegalActionError(`Loại lựa chọn "${pr.kind}" chưa được hỗ trợ.`);
  }
}
