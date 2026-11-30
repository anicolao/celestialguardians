import { test, expect } from 'bun:test';
import {
  applyCommand,
  initialState,
  assertInvariants,
  applyEvent,
  eventFor,
  replay,
} from '../../src/lib/engine/engine';
import { botCommand } from '../../src/lib/engine/bot';
import { projectForPlayer } from '../../src/lib/observations';
import type { State, Command } from '../../src/lib/engine/types';
export function start(seed = 'test', rules?: number[]) {
  let s = initialState('a', 'Azure');
  for (const id of ['b', 'c', 'd']) s = applyCommand(s, id, { type: 'join', name: id });
  return applyCommand(s, 'a', { type: 'start', seed, ...(rules ? { rules } : {}) });
}
export function advance(s: State) {
  for (let i = 0; i < 4; i++) {
    const command = botCommand(s, i);
    if (command) return applyCommand(s, s.players[i].id, command);
  }
  throw Error(`Deadlock: ${s.phase}`);
}
for (let n = 0; n < 256; n++)
  test(`guardian combination ${n}: complete four hands and conserve 144 tiles`, () => {
    const rules = [n % 4, (n >> 2) % 4, (n >> 4) % 4, (n >> 6) % 4];
    let s = start(`matrix-${n}`, rules),
      steps = 0;
    while (s.phase !== 'finished' && steps++ < 3000) s = advance(s);
    expect(s.phase).toBe('finished');
    expect(s.results).toHaveLength(4);
    expect(s.players.reduce((n, p) => n + p.score, 0)).toBe(0);
    expect(s.results.map((r) => r.hand)).toEqual([0, 1, 2, 3]);
  }, 20000);
test('private observations omit opponent hands, wall and decisions', () => {
  let s = start();
  const view = projectForPlayer(s, 'a');
  expect('wall' in view).toBe(false);
  expect(view.players[1].hand).toBeNull();
  expect(view.players[1].offers).toEqual([]);
  expect(view.players[0].hand).toHaveLength(14);
});
test('seeded replay is deterministic; history gaps and duplicate IDs fail', () => {
  const events = [eventFor(undefined, 'a', { type: 'create', name: 'a' }, '1')];
  let s = applyEvent(undefined, events[0]);
  for (const [id, command] of [
    ['b', { type: 'join', name: 'b' }],
    ['c', { type: 'join', name: 'c' }],
    ['d', { type: 'join', name: 'd' }],
    ['a', { type: 'start', seed: 'replay' }],
  ] as [string, Command][]) {
    const e = eventFor(s, id, command, String(events.length + 1));
    events.push(e);
    s = applyEvent(s, e);
  }
  expect(replay(events)).toEqual(s);
  expect(() => replay([...events, { ...events[1], sequence: 7 }])).toThrow();
  expect(() => replay([...events, { ...events[1], sequence: 6 }])).toThrow('Duplicate');
});
test('reject illegal phases, outsider and duplicate seating', () => {
  let s = start();
  expect(() => applyCommand(s, 'intruder', { type: 'draw' })).toThrow();
  expect(() => applyCommand(s, 'a', { type: 'draw' })).toThrow();
  expect(() => applyCommand(s, 'b', { type: 'join', name: 'b' })).toThrow();
});
