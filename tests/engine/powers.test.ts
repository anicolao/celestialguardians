import { test, expect } from 'bun:test';
import { fixture, reorderWall } from './fixtures';
import { applyCommand, assertInvariants, claimOptions } from '../../src/lib/engine/engine';
import { face } from '../../src/lib/engine/tiles';
import type { State, Command } from '../../src/lib/engine/types';
function execute(s: State, c: Command) {
  const next = applyCommand(s, 'a', c);
  assertInvariants(next);
  return next;
}
for (let rule = 0; rule < 16; rule++)
  for (let mystic = 0; mystic < 12; mystic++)
    test(`mystic ${mystic} with guardian rule ${rule}: isolated legal activation and conservation`, () => {
      let s = fixture(rule, mystic);
      switch (mystic) {
        case 0:
        case 1: {
          const n = mystic === 0 ? 4 : 8,
            top = s.wall.filter((t) => t < 136).slice(0, n);
          s = execute(s, { type: 'power' });
          expect(s.buffer?.tiles).toEqual(top);
          s = execute(s, { type: 'keep', tiles: mystic === 0 ? [...top].reverse() : [top[2]] });
          expect(s.players[0].used).toBe(true);
          if (!mystic) expect(s.wall.slice(0, 3)).toEqual([...top].reverse().slice(1));
          else expect(s.wall.slice(-7)).toEqual(top.filter((t) => t !== top[2]));
          break;
        }
        case 2:
          s = fixture(rule, mystic, undefined, [20]);
          {
            const t = s.discards[0].tile;
            s = execute(s, { type: 'power', discards: [t] });
            expect(s.players[0].hand).toContain(t);
            expect(s.provenance).toBe('recovered');
          }
          break;
        case 3: {
          const tiles = s.players[0].hand.slice(0, 4);
          s = execute(s, { type: 'power', tiles });
          expect(s.wall.slice(-4)).toEqual(tiles);
          expect(s.phase).toBe('pre-draw');
          s = execute(s, { type: 'draw' });
          expect(s.phase).toBe(rule === 0 ? 'draw-choice' : 'discard');
          break;
        }
        case 4:
          s = execute(s, { type: 'power' });
          expect(s.players[0].hand).toHaveLength(16);
          s = execute(s, { type: 'keep', tiles: s.players[0].hand.slice(0, 2) });
          expect(s.players[0].hand).toHaveLength(14);
          break;
        case 5:
          s = execute(s, { type: 'power' });
          if (rule === 0) s = execute(s, { type: 'keep', tiles: [s.buffer!.tiles[0]] });
          expect(s.buffer?.kind).toBe('reserve');
          s = execute(s, { type: 'keep', tiles: [s.players[0].hand[0]] });
          expect(s.players[0].reserve).not.toBeNull();
          expect(s.players[0].hand).toHaveLength(14);
          break;
        case 6:
          s = fixture(rule, mystic, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20], [20, 20, 25]);
          {
            const ds = s.discards.map((d) => d.tile),
              ts = s.players[0].hand.slice(0, 3),
              one = s.players[0].hand.find((t) => face(t) === 20)!;
            s = execute(s, { type: 'power', tiles: ts, discards: ds, order: [one, ds[0], ds[1]] });
            expect(s.phase).toBe('pre-draw');
            expect(s.turn).toBe(1);
            expect(s.players[0].hand.length + s.players[0].melds.length * 3).toBe(13);
          }
          break;
        case 7:
          s = fixture(rule, mystic, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [], [[20, 20, 20]]);
          s = execute(s, { type: 'power', melds: [0] });
          expect(s.players[0].melds).toHaveLength(0);
          expect(s.players[0].exposure).toBe(true);
          expect(s.phase).toBe('pre-draw');
          break;
        case 8:
          s = fixture(
            rule,
            mystic,
            [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20],
            [25, 25, 25, 26, 27, 20, 20],
          );
          {
            const ds = s.discards.slice(-2).map((d) => d.tile),
              one = s.players[0].hand.find((t) => face(t) === 20)!,
              out = s.players[0].hand.slice(0, 2);
            s = execute(s, { type: 'power', tiles: [one, ...out], discards: ds });
            expect(s.claim?.tile).toBe(out[1]);
            expect(s.discards.slice(-2).map((d) => d.tile)).toEqual(out);
          }
          break;
        case 9: {
          const target = face(s.wall.find((t) => t < 136)!);
          s = execute(s, { type: 'power', target });
          expect(s.players[0].hand).toHaveLength(14);
          expect(s.phase).toBe('discard');
          expect(s.provenance).toBe('power');
          break;
        }
        case 10:
          s = execute(s, { type: 'draw' });
          if (s.phase === 'draw-choice')
            s = execute(s, { type: 'keep', tiles: [s.buffer!.tiles[0]] });
          s = execute(s, { type: 'discard', tile: s.players[0].hand[0], swift: true });
          for (const p of ['b', 'c', 'd'])
            s = applyCommand(s, p, {
              type: 'claim',
              window: s.claim!.id,
              response: { kind: 'pass', tiles: [] },
            });
          expect(s.turn).toBe(0);
          expect(s.phase).toBe('pre-draw');
          break;
        case 11: {
          // A winning exposed all-pungs hand with a one-rank shifted pair.
          s = fixture(rule, mystic, [1, 1, 1, 12, 12, 12, 23, 23, 23, 25], [], [[30, 30, 30]]);
          const t = s.wall.find((t) => face(t) === 26)!;
          s.wall.splice(s.wall.indexOf(t), 1);
          s.players[0].hand.push(t);
          s.drawn = t;
          s.phase = 'discard';
          s = execute(s, { type: 'win', illusion: { tile: t, delta: -1 } });
          expect(s.phase).toBe('hand-end');
          expect(s.results[0].score?.illusion).toBeTruthy();
          break;
        }
      }
    });
test('powers are atomic: second use rejected, cancellation is local, zero exchanges do not consume', () => {
  let s = fixture(0, 3);
  expect(() => execute(s, { type: 'power', tiles: [] })).toThrow();
  expect(s.players[0].used).toBe(false);
  s = execute(s, { type: 'power', tiles: [s.players[0].hand[0]] });
  expect(() => execute(s, { type: 'power', tiles: [s.players[0].hand[0]] })).toThrow();
});
test('Still Waters rejects recovered chow; Reclamation rejects ordinary discard and kong dismantling', () => {
  let s = fixture(14, 8, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 18], [19, 20]);
  expect(() =>
    execute(s, {
      type: 'power',
      tiles: [s.players[0].hand.at(-1)!, ...s.players[0].hand.slice(0, 2)],
      discards: s.discards.map((d) => d.tile),
    }),
  ).toThrow('Still Waters');
  s = fixture(3, 7, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [], [[20, 20, 20, 20]]);
  expect(() => execute(s, { type: 'power', melds: [0] })).toThrow();
});
test('short-wall powers do not recycle their own buried tiles or consume on failure', () => {
  let s = fixture(3, 1);
  s.wall = s.wall.filter((t) => t < 136).slice(0, 7);
  expect(() => execute(s, { type: 'power' })).toThrow('Not enough');
  expect(s.players[0].used).toBe(false);
});
test('Reserve redeems exactly once on a later normal turn and buries the displaced tile', () => {
  let s = fixture(3, 5);
  s = execute(s, { type: 'power' });
  s = execute(s, { type: 'keep', tiles: [s.players[0].hand[0]] });
  const reserved = s.players[0].reserve!;
  s = execute(s, { type: 'discard', tile: s.players[0].hand[0] });
  for (const id of ['b', 'c', 'd'])
    s = applyCommand(s, id, {
      type: 'claim',
      window: s.claim!.id,
      response: { kind: 'pass', tiles: [] },
    });
  for (let i = 1; i < 4; i++) {
    s = applyCommand(s, s.players[i].id, { type: 'draw' });
    s = applyCommand(s, s.players[i].id, { type: 'discard', tile: s.players[i].hand[0] });
    const window = s.claim!.id;
    for (const p of s.players.filter((_, j) => j !== i))
      s = applyCommand(s, p.id, { type: 'claim', window, response: { kind: 'pass', tiles: [] } });
  }
  const displaced = s.players[0].hand[0];
  s = execute(s, { type: 'reserve', tile: displaced });
  expect(s.players[0].hand).toContain(reserved);
  expect(s.players[0].reserve).toBeNull();
  expect(s.wall.at(-1)).toBe(displaced);
  expect(() => execute(s, { type: 'reserve', tile: s.players[0].hand[0] })).toThrow();
});
test('Treasure Hunt stops at the first match; failure returns eight misses then draws normally', () => {
  let s = fixture(0, 9);
  const candidates = s.wall.filter((t) => t < 136),
    target = face(candidates[2]);
  s = execute(s, { type: 'power', target });
  expect(s.provenance).toBe('power');
  expect(s.players[0].hand).toContain(candidates.find((t) => face(t) === target)!);
  expect(s.phase).toBe('discard');
  s = fixture(0, 9);
  s = execute(s, { type: 'power', target: 0 });
  expect(s.phase).toBe('draw-choice');
  expect(s.buffer?.kind).toBe('spring');
});

test('a claimed Swift Wind discard spends the power and cancels the bonus turn', () => {
  let s = fixture(3, 10);
  s = execute(s, { type: 'draw' });
  s = execute(s, { type: 'discard', tile: s.players[0].hand[0], swift: true });
  const window = s.claim!.id;
  const claim = claimOptions(s, 1).find((r) => r.kind === 'pung')!;
  expect(claim).toBeTruthy();
  for (const [i, id] of ['b', 'c', 'd'].entries())
    s = applyCommand(s, id, {
      type: 'claim',
      window,
      response: i === 0 ? claim : { kind: 'pass', tiles: [] },
    });
  expect(s.turn).toBe(1);
  expect(s.players[0].used).toBe(true);
  expect(s.swift).toBeNull();
  expect(s.log).toContain('Swift Wind was canceled by a claim.');
});
