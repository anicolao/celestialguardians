import { patternHints } from '../scoring/hints';
import type { State } from '../engine/types';
export function projectForPlayer(s: State, uid: string) {
  const index = s.players.findIndex((p) => p.id === uid);
  return {
    suggestions:
      s.hints && index >= 0 ? patternHints(s.players[index].hand, s.players[index].melds) : [],
    phase: s.phase,
    revision: s.revision,
    handNumber: s.handNumber,
    turn: s.turn,
    wallCount: s.wall.length,
    market: s.market,
    discards: s.discards,
    results: s.results,
    log: s.log,
    hints: s.hints,
    rules: s.rules.map((r, i) => (i <= s.handNumber ? r : null)),
    players: s.players.map((p, i) => ({
      id: p.id,
      name: p.name,
      bot: p.bot,
      handCount: p.hand.length,
      hand: i === index ? p.hand : null,
      melds: p.melds.map((m) =>
        m.exposed
          ? { kind: m.kind, tiles: m.tiles, exposed: true }
          : { kind: m.kind, tiles: i === index ? m.tiles : null, exposed: false },
      ),
      flowers: p.flowers,
      mystic: p.mystic,
      offers: i === index ? p.offers : [],
      used: p.used,
      reserve: i === index ? p.reserve : null,
      hasReserve: p.reserve !== null,
      score: p.score,
      phoenix: p.phoenix,
    })),
    buffer: s.turn === index ? s.buffer : null,
    selected: s.choices[uid] ?? null,
    openingDone: s.opening[uid] !== undefined,
    claim: s.claim
      ? {
          id: s.claim.id,
          tile: s.claim.tile,
          actor: s.claim.actor,
          robbing: s.claim.robbing,
          responded: s.claim.eligible
            .filter((i) => s.claim!.responses[s.players[i].id])
            .map((i) => s.players[i].id),
          ownResponse: s.claim.responses[uid] ?? null,
        }
      : null,
    ready: s.ready,
  };
}
