import { test, expect } from 'bun:test';
import { fixture, reorderWall } from './fixtures';
import { applyCommand, assertInvariants, claimOptions } from '../../src/lib/engine/engine';
import { face } from '../../src/lib/engine/tiles';
import { scoreHand } from '../../src/lib/scoring';
import { projectForPlayer } from '../../src/lib/observations';
import { initialState } from '../../src/lib/engine/engine';
import type { State, Command } from '../../src/lib/engine/types';
const doA = (s: State, c: Command) => applyCommand(s, 'a', c);
function opening(rule: number) {
  let s = initialState('a', 'A');
  for (const id of ['b', 'c', 'd']) s = applyCommand(s, id, { type: 'join', name: id });
  return doA(s, { type: 'start', seed: 'opening', rules: [rule, 1, 0, 0] });
}
test('Bountiful Beginning preserves dealer size and commits selections before replacements', () => {
  let s = opening(1);
  expect(s.phase).toBe('opening');
  expect(s.players.map((p) => p.hand.length)).toEqual([17, 16, 16, 16]);
  const outgoing = s.players.map((p) => p.hand.slice(0, 3));
  for (let i = 0; i < 4; i++)
    s = applyCommand(s, s.players[i].id, { type: 'opening', tiles: outgoing[i] });
  expect(s.players.map((p) => p.hand.length)).toEqual([14, 13, 13, 13]);
  expect(s.phase).toBe('selection');
  expect(s.wall.slice(-12)).toEqual(outgoing.flat());
});
test('Passing Flame transfers privately committed triples to the player on the right', () => {
  let s = opening(3);
  s.handNumber = 1;
  s.rules[1] = 1;
  s.phase = 'opening';
  const original = s.players.map((p) => [...p.hand]),
    passing = s.players.map((p) => p.hand.slice(0, 3));
  for (let i = 0; i < 3; i++) {
    s = applyCommand(s, s.players[i].id, { type: 'opening', tiles: passing[i] });
    expect(s.players[(i + 1) % 4].hand).toEqual(original[(i + 1) % 4]);
  }
  s = applyCommand(s, 'd', { type: 'opening', tiles: passing[3] });
  for (let i = 0; i < 4; i++)
    expect(s.players[(i + 1) % 4].hand).toEqual(expect.arrayContaining(passing[i]));
});
test('Shared Harvest owns public physical tiles and replaces from the wall', () => {
  let s = opening(2);
  expect(s.market).toHaveLength(3);
  s.phase = 'pre-draw';
  const t = s.players[0].hand.pop()!;
  s.wall.push(t);
  const market = s.market[0],
    wall = s.wall.length;
  s = doA(s, { type: 'guardian', discard: market });
  expect(s.players[0].hand).toContain(market);
  expect(s.market).toHaveLength(3);
  expect(s.wall.length).toBe(wall - 1);
});
test('Second Life recovers latest available discard and Dominion requires a meld', () => {
  let s = fixture(6, 0, undefined, [24, 25]);
  const t = s.discards[1].tile;
  s = doA(s, { type: 'guardian' });
  expect(s.players[0].hand).toContain(t);
  expect(s.provenance).toBe('recovered');
  s = fixture(9, 0, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 20], [20]);
  const ds = s.discards[0].tile;
  s = doA(s, {
    type: 'guardian',
    discard: ds,
    tiles: s.players[0].hand.filter((t) => face(t) === 20),
  });
  expect(s.players[0].melds[0].kind).toBe('pung');
  expect(s.phase).toBe('discard');
});
test('Phoenix Rising can dismantle a chow/pung once and preserves exposure', () => {
  let s = fixture(7, 0, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [], [[20, 20, 20]]);
  s = doA(s, { type: 'guardian', meld: 0 });
  expect(s.players[0].hand).toHaveLength(13);
  expect(s.players[0].exposure).toBe(true);
  expect(s.players[0].phoenix).toBe(true);
  expect(() => doA(s, { type: 'guardian', meld: 0 })).toThrow();
});
function contested(rule: number) {
  let s = fixture(rule, 0, [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  // Construct legal independent claimants by exchanging physical tiles with the wall/other hands.
  function assign(index: number, desired: number[]) {
    for (const t of s.players[index].hand) s.wall.push(t);
    s.players[index].hand = [];
    for (const f of desired) {
      const source = s.wall.find((t) => face(t) === f);
      if (source === undefined) throw Error('Missing claim fixture');
      s.wall.splice(s.wall.indexOf(source), 1);
      s.players[index].hand.push(source);
    }
    while (s.players[index].hand.length < 13) s.players[index].hand.push(s.wall.shift()!);
  }
  // Free low tiles from all nonacting players before reallocation.
  for (let i = 1; i < 4; i++) {
    s.wall.push(...s.players[i].hand);
    s.players[i].hand = [];
  }
  assign(1, [3, 5]);
  assign(2, [4, 4]);
  assign(3, [18, 19]);
  const tile = s.wall.find((t) => face(t) === 4)!;
  s.wall.splice(s.wall.indexOf(tile), 1);
  s.players[0].hand.push(tile);
  s.drawn = tile;
  s.phase = 'discard';
  s = doA(s, { type: 'discard', tile });
  return s;
}
for (const rule of [3, 10])
  test(`claim priority is deterministic under rule ${rule}, independent of arrival order`, () => {
    const origin = contested(rule),
      chow = claimOptions(origin, 1).find((c) => c.kind === 'chow')!,
      pung = claimOptions(origin, 2).find((c) => c.kind === 'pung')!;
    expect(chow).toBeTruthy();
    expect(pung).toBeTruthy();
    for (const order of [
      [1, 2, 3],
      [3, 2, 1],
    ]) {
      let s = origin;
      for (const i of order)
        s = applyCommand(s, s.players[i].id, {
          type: 'claim',
          window: origin.claim!.id,
          response: i === 1 ? chow : i === 2 ? pung : { kind: 'pass', tiles: [] },
        });
      expect(s.turn).toBe(rule === 10 ? 1 : 2);
      expect(s.phase).toBe('discard');
    }
  });
test('Rebirth follows ordinary claims but never power-formed melds', () => {
  let s = contested(4),
    c = claimOptions(s, 2).find((c) => c.kind === 'pung')!,
    window = s.claim!.id;
  for (const i of [1, 2, 3])
    s = applyCommand(s, s.players[i].id, {
      type: 'claim',
      window,
      response: i === 2 ? c : { kind: 'pass', tiles: [] },
    });
  expect(s.phase).toBe('rebirth');
  const tile = s.players[2].hand[0];
  s = applyCommand(s, 'c', { type: 'rebirth', tile });
  expect(s.phase).toBe('discard');
  expect(s.wall.at(-1)).toBe(tile);
});
test('guardian scoring restrictions and qualifying bonuses are enforced', () => {
  const tiles = [0, 4, 8, 36, 40, 44, 72, 76, 80, 96, 97, 98, 120, 121];
  const input = { tiles, melds: [], winning: 121, selfDraw: true, exposure: false };
  expect(scoreHand({ ...input, rule: 11 }).valid).toBe(false);
  const normal = scoreHand(input),
    grove = scoreHand({ ...input, rule: 3 }),
    winter = scoreHand({ ...input, rule: 13 });
  expect(grove.qualifying).toBe(normal.qualifying + 6);
  expect(winter.qualifying).toBe(normal.qualifying + 4);
  expect(scoreHand({ ...input, rule: 12, exposure: true, selfDraw: false }).valid).toBe(false);
  expect(scoreHand({ ...input, rule: 15 }).minimum).toBe(12);
});
test('flowers use tail replacements; concealed kong conserves physical and effective counts', () => {
  let s = fixture(3, 0);
  const flower = s.wall.find((t) => t >= 136)!,
    replacement = s.wall.find((t) => face(t) === 25)!;
  s.wall.splice(s.wall.indexOf(flower), 1);
  s.wall.splice(s.wall.indexOf(replacement), 1);
  s.wall.unshift(flower);
  s.wall.push(replacement);
  s = doA(s, { type: 'draw' });
  expect(s.players[0].flowers).toContain(flower);
  expect(s.drawn).toBe(replacement);
  s = fixture(3, 0, [0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  s = doA(s, { type: 'draw' });
  const kong = s.players[0].hand.filter((t) => face(t) === 0);
  s = doA(s, { type: 'kong', tiles: kong });
  expect(s.players[0].melds[0].exposed).toBe(false);
  expect(s.provenance).toBe('flower');
  assertInvariants(s);
});
test('read-only player projections and hints never inspect opponent hands or wall', () => {
  const s = fixture(3, 0),
    before = projectForPlayer(s, 'a');
  const changed = JSON.parse(JSON.stringify(s)) as State;
  changed.wall.reverse();
  changed.players[1].hand.reverse();
  expect(projectForPlayer(changed, 'a')).toEqual(before);
  expect('seed' in before).toBe(false);
});

function leaveWall(s: State, remaining: number[]) {
  for (const tile of s.wall.filter((t) => !remaining.includes(t))) {
    if (tile >= 136) s.players[1].flowers.push(tile);
    else s.discards.push({ tile, actor: 1, sequence: s.discards.length, claimed: false });
  }
  s.wall = remaining;
}
for (const flowerReplacement of [false, true])
  test(`final kong replacement records exact winning provenance (flower=${flowerReplacement})`, () => {
    let s = fixture(3, 0, [0, 0, 0, 0, 1, 2, 3, 12, 13, 14, 18, 19, 20]);
    reorderWall(s, [21]);
    s = doA(s, { type: 'draw' });
    const replacement = s.wall.find((t) => face(t) === 21)!,
      flower = s.wall.find((t) => t >= 136)!;
    leaveWall(s, flowerReplacement ? [replacement, flower] : [replacement]);
    s = doA(s, { type: 'kong', tiles: s.players[0].hand.filter((t) => face(t) === 0) });
    expect(s.provenance).toBe(flowerReplacement ? 'flower' : 'replacement');
    expect(s.drawn).toBe(replacement);
    expect(s.wall).toHaveLength(0);
    s = doA(s, { type: 'win' });
    const names = s.results[0].score!.awards.map((a) => a.name);
    expect(names).toContain('Last Tile Draw');
    expect(names.includes('Out with Replacement Tile')).toBe(!flowerReplacement);
  });
test('the final discard claim window resolves before exhaustion; no power turn follows', () => {
  let s = fixture(3, 2),
    last = s.wall.find((t) => t < 136)!;
  leaveWall(s, [last]);
  s = doA(s, { type: 'draw' });
  s = doA(s, { type: 'discard', tile: s.players[0].hand[0] });
  expect(s.claim?.lastWall).toBe(true);
  const window = s.claim!.id;
  for (const id of ['b', 'c', 'd'])
    s = applyCommand(s, id, { type: 'claim', window, response: { kind: 'pass', tiles: [] } });
  expect(s.phase).toBe('hand-end');
  expect(s.results[0].winner).toBeNull();
});

test('an added kong can be robbed before the fourth tile moves, or completed after passes', () => {
  let origin = fixture(3, 0, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [], [[20, 20, 20]]);
  for (let i = 1; i < 4; i++) {
    origin.wall.push(...origin.players[i].hand);
    origin.players[i].hand = [];
  }
  const desired = [2, 3, 4, 11, 12, 13, 23, 24, 25, 27, 27, 18, 19];
  for (const f of desired) {
    const tile = origin.wall.find((t) => face(t) === f)!;
    origin.wall.splice(origin.wall.indexOf(tile), 1);
    origin.players[1].hand.push(tile);
  }
  for (let i = 2; i < 4; i++) origin.players[i].hand = origin.wall.splice(0, 13);
  reorderWall(origin, [20]);
  origin = doA(origin, { type: 'draw' });
  const fourth = origin.drawn!;
  origin = doA(origin, { type: 'kong', tiles: [fourth], meld: 0 });
  expect(origin.claim?.robbing).toBe(true);
  expect(origin.players[0].melds[0].tiles).toHaveLength(3);
  expect(origin.players[0].hand).toContain(fourth);
  for (const robbed of [false, true]) {
    let s = origin;
    const window = s.claim!.id,
      response = robbed
        ? claimOptions(s, 1).find((r) => r.kind === 'win')!
        : { kind: 'pass' as const, tiles: [] };
    expect(response).toBeTruthy();
    for (const [i, id] of ['b', 'c', 'd'].entries())
      s = applyCommand(s, id, {
        type: 'claim',
        window,
        response: i === 0 ? response : { kind: 'pass', tiles: [] },
      });
    if (robbed) {
      expect(s.results[0].winner).toBe(1);
      expect(s.results[0].score!.awards.map((a) => a.name)).toContain('Robbing the Kong');
      expect(s.players[0].melds[0].tiles).toHaveLength(3);
      expect(s.players[1].hand).toContain(fourth);
    } else {
      expect(s.phase).toBe('discard');
      expect(s.players[0].melds[0].kind).toBe('kong');
      expect(s.players[0].melds[0].tiles).toHaveLength(4);
    }
    assertInvariants(s);
  }
});
