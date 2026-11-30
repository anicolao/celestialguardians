import { face } from '../engine/tiles';
import type { Player } from '../engine/types';
/** Suggestions use the player's own tiles only; they are possibilities, not scores. */
export function patternHints(hand: number[], melds: Player['melds']): string[] {
  const fs = [...hand, ...melds.flatMap((m) => m.tiles)].map(face),
    suits = new Set(fs.filter((f) => f < 27).map((f) => Math.floor(f / 9))),
    honors = fs.some((f) => f >= 27),
    counts = new Map<number, number>();
  for (const f of fs) counts.set(f, (counts.get(f) ?? 0) + 1);
  const hints: string[] = [];
  if (suits.size === 1)
    hints.push(
      honors
        ? 'Half Flush: keep one numbered suit with honors; worth 6 fan if completed.'
        : 'Full Flush: keep one numbered suit without honors; worth 24 fan if completed.',
    );
  if (!melds.length && [...counts.values()].filter((n) => n >= 2).length >= 4)
    hints.push('Seven Pairs: build seven pairs for 24 fan; exposing a meld ends this path.');
  if (
    [...counts.values()].filter((n) => n >= 2).length >= 3 &&
    melds.every((m) => m.kind !== 'chow')
  )
    hints.push(
      'All Pungs: complete four pungs/kongs for 6 fan; find additional compatible points.',
    );
  if (fs.every((f) => f < 27 && f % 9 > 0 && f % 9 < 8))
    hints.push('All Simples: avoid terminals and honors; worth 2 fan when complete.');
  if (!hints.length)
    hints.push(
      'Explore related chows, pungs and suit patterns in the scoring reference. A complete shape still needs eight qualifying fan.',
    );
  return hints;
}
