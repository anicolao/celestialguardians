import { test, expect } from 'bun:test';
import { fixture, reorderWall } from './fixtures';
import {
  applyCommand,
  claimOptions,
  legalActions,
  assertInvariants,
} from '../../src/lib/engine/engine';
import { scorePlayer, scoreHand } from '../../src/lib/scoring';
import { face } from '../../src/lib/engine/tiles';
import type { State } from '../../src/lib/engine/types';
function claimFixture(rule: number) {
  const s = fixture(rule, 0, [1, 1, 1, 12, 12, 12, 23, 23, 23, 25, 25, 30, 30], [30]);
  s.phase = 'claim';
  s.turn = 1;
  s.drawn = null;
  s.winningTiles = [];
  s.claim = {
    id: s.revision + 1,
    tile: s.discards[0].tile,
    actor: 1,
    eligible: [0, 2, 3],
    responses: {},
    robbing: false,
    kongMeld: null,
    lastWall: false,
  };
  assertInvariants(s);
  return s;
}
function takePung(s: State) {
  const window = s.claim!.id,
    response = claimOptions(s, 0).find((r) => r.kind === 'pung')!;
  expect(response).toBeTruthy();
  s = applyCommand(s, 'a', { type: 'claim', window, response });
  for (const id of ['c', 'd'])
    s = applyCommand(s, id, { type: 'claim', window, response: { kind: 'pass', tiles: [] } });
  return s;
}
test('ordinary pung claim cannot become a self-draw win without a new acquisition', () => {
  const s = takePung(claimFixture(3));
  expect(s.phase).toBe('discard');
  expect(s.players[0].hand.length + s.players[0].melds.length * 3).toBe(14);
  expect(scorePlayer(s, 0).valid).toBe(false);
  expect(legalActions(s, 0).some((c) => c.type === 'win')).toBe(false);
  expect(() => applyCommand(s, 'a', { type: 'win' })).toThrow('newly acquired');
});
test('Rebirth can win on its actual replacement, not an arbitrary high tile in the hand', () => {
  let s = takePung(claimFixture(4));
  expect(s.phase).toBe('rebirth');
  reorderWall(s, [23]);
  const acquired = s.wall[0],
    outgoing = s.players[0].hand.find((t) => face(t) === 23)!;
  s = applyCommand(s, 'a', { type: 'rebirth', tile: outgoing });
  expect(s.drawn).toBe(acquired);
  expect(s.winningTiles).toEqual([acquired]);
  expect(s.provenance).toBe('power');
  const score = scorePlayer(s, 0);
  expect(score.valid).toBe(true);
  expect(score.total).toBe(25); // North is this seat’s wind in the South hand.
  expect(score.awards.map((a) => a.name)).toContain('Seat Wind');
  expect(score.awards.some((a) => a.name === 'Single Wait')).toBe(false);
  s = applyCommand(s, 'a', { type: 'win' });
  expect(s.results[0].score!.winningTile).toBe(acquired);
});
test('Dominion keeps its newly exposed group fixed while scoring the acquired public tile', () => {
  let s = fixture(9, 0, [1, 1, 1, 12, 12, 12, 23, 23, 23, 25, 25, 30, 30], [30]);
  const tile = s.discards[0].tile;
  s = applyCommand(s, 'a', {
    type: 'guardian',
    discard: tile,
    tiles: s.players[0].hand.filter((t) => face(t) === 30),
  });
  expect(s.drawn).toBe(tile);
  expect(s.players[0].melds[0].tiles).toContain(tile);
  const score = scorePlayer(s, 0);
  expect(score.valid).toBe(true);
  expect(score.total).toBe(24);
  expect(score.winningTile).toBe(tile);
  expect(score.awards.map((a) => a.name)).not.toContain('Four Concealed Pungs');
  expect(score.awards.map((a) => a.name)).not.toContain('Last Tile');
  s = applyCommand(s, 'a', { type: 'win' });
  expect(s.results[0].method).toBe('Self draw');
  expect(s.results[0].deltas).toEqual([96, -32, -32, -32]);
});
for (const mystic of [4, 5])
  test(`${mystic === 4 ? 'Abundance' : 'Reserve'} preserves actual acquired candidates after burying/setting aside`, () => {
    let s = fixture(3, mystic, [1, 1, 1, 12, 12, 12, 30, 30, 30, 33, 33, 23, 23]);
    reorderWall(s, mystic === 4 ? [23, 15, 16] : [23, 15]);
    const acquired = s.wall[0],
      others = s.wall.slice(1, mystic === 4 ? 3 : 2);
    s = applyCommand(s, 'a', { type: 'power' });
    expect(s.winningTiles).toContain(acquired);
    s = applyCommand(s, 'a', { type: 'keep', tiles: others });
    expect(s.winningTiles).toEqual([acquired]);
    expect(s.drawn).toBe(acquired);
    const score = scorePlayer(s, 0);
    expect(score.valid).toBe(true);
    expect(score.total).toBe(75);
    expect(score.awards.some((a) => a.name === 'Single Wait')).toBe(false);
    expect(score.winningTile).toBe(acquired);
  });
test('historical exposure excludes Nine Gates before ordinary full-flush exclusions are resolved', () => {
  const tiles = [0, 1, 2, 4, 8, 12, 16, 20, 24, 28, 32, 33, 34, 35],
    score = scoreHand({ tiles, melds: [], winning: 35, selfDraw: true, exposure: true });
  expect(score.awards.map((a) => a.name)).not.toContain('Nine Gates');
  expect(score.awards.map((a) => a.name)).not.toContain('Fully Concealed Hand');
  expect(score.awards.map((a) => a.name)).toContain('Full Flush');
  expect(score.awards.map((a) => a.name)).toContain('Self-drawn');
});
