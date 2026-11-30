import { face, combinations } from './tiles';
import { legalActions } from './engine';
import type { State, Command } from './types';
/** Public and own-seat information only. No wall or opponent hand inspection. */
export function botCommand(s: State, index: number): Command | null {
  const p = s.players[index];
  if (s.phase === 'opening' && !s.opening[p.id])
    return { type: 'opening', tiles: p.hand.slice(0, 3) };
  const actions = legalActions(s, index);
  if (!actions.length) return null;
  const win = actions.find(
    (a) => a.type === 'win' || (a.type === 'claim' && a.response.kind === 'win'),
  );
  if (win) return win;
  if (s.phase === 'claim')
    return actions.find((a) => a.type === 'claim' && a.response.kind === 'pung') ?? actions[0];
  if (s.phase === 'discard') {
    const utility = (t: number) => {
      const f = face(t);
      return (
        p.hand.filter((x) => face(x) === f).length * 4 +
        (f < 27
          ? p.hand.filter(
              (x) => Math.floor(face(x) / 9) === Math.floor(f / 9) && Math.abs(face(x) - f) <= 2,
            ).length
          : 0)
      );
    };
    const tile = [...p.hand].sort((a, b) => utility(a) - utility(b) || a - b)[0];
    return { type: 'discard', tile };
  }
  return actions[0];
}
