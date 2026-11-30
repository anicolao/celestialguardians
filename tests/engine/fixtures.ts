import { initialState, applyCommand, assertInvariants } from '../../src/lib/engine/engine';
import { deck, face, meldKind } from '../../src/lib/engine/tiles';
import type { State, Meld } from '../../src/lib/engine/types';
export function fixture(
  rule = 3,
  mystic = 0,
  hand = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  pool: number[] = [],
  meldFaces: number[][] = [],
): State {
  let s = initialState('a', 'Azure');
  for (const id of ['b', 'c', 'd']) s = applyCommand(s, id, { type: 'join', name: id });
  s = applyCommand(s, 'a', { type: 'start', seed: 'fixture', rules: [3, 3, 3, 3] });
  s.handNumber = Math.floor(rule / 4);
  s.rules[s.handNumber] = rule % 4;
  s.phase = 'pre-draw';
  s.turn = 0;
  s.turnNumber = 1;
  s.claim = null;
  s.buffer = null;
  s.market = [];
  s.opening = {};
  s.choices = {};
  s.drawn = null;
  s.winningTiles = [];
  s.swift = null;
  const remaining = deck(),
    alloc = (f: number) => {
      const i = remaining.findIndex((t) => face(t) === f);
      if (i < 0) throw Error(`Fixture has too many copies of ${f}`);
      return remaining.splice(i, 1)[0];
    };
  s.players.forEach((p) =>
    Object.assign(p, {
      hand: [],
      melds: [],
      flowers: [],
      offers: [],
      mystic: 1,
      used: false,
      reserve: null,
      reserveTurn: 0,
      exposure: false,
      phoenix: false,
    }),
  );
  const p = s.players[0];
  p.mystic = mystic;
  p.hand = hand.map(alloc);
  p.melds = meldFaces.map((fs) => {
    const tiles = fs.map(alloc);
    return { kind: meldKind(tiles)!, tiles, exposed: true };
  });
  p.exposure = p.melds.length > 0;
  s.discards = pool.map((f, i) => ({ tile: alloc(f), actor: 1, sequence: i, claimed: false }));
  for (let i = 1; i < 4; i++) s.players[i].hand = remaining.splice(0, 13);
  s.wall = remaining;
  assertInvariants(s);
  return s;
}
export function reorderWall(s: State, faces: number[]) {
  const order = faces.map((f) => {
    const i = s.wall.findIndex((t) => face(t) === f);
    if (i < 0) throw Error(`Missing wall face ${f}`);
    return s.wall.splice(i, 1)[0];
  });
  s.wall.unshift(...order);
}
