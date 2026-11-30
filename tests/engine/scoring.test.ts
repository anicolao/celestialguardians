import { writeFileSync } from 'node:fs';
import { test, expect } from 'bun:test';
import { scoreHand, payments, catalogue, type ScoreInput } from '../../src/lib/scoring';
import { winningShape } from '../../src/lib/scoring/shape';
import { descriptions } from '../../src/lib/scoring/descriptions';
import fixtures from './scoring-fixtures.json';
import { face, meldKind } from '../../src/lib/engine/tiles';
import type { Meld } from '../../src/lib/engine/types';
const honors = ['東', '南', '西', '北', '中', '發', '白'];
function f(id: string) {
  return /[mps]$/.test(id)
    ? ['m', 'p', 's'].indexOf(id[1]) * 9 + Number(id[0]) - 1
    : 27 + honors.indexOf(id);
}
function allocator() {
  const used = new Map<number, number>();
  return (id: string) => {
    const n = f(id),
      copy = used.get(n) ?? 0;
    expect(copy).toBeLessThan(4);
    used.set(n, copy + 1);
    return n * 4 + copy;
  };
}
const covered = new Set<string>();
const visualExamples: Record<string, { input: ScoreInput; pattern: string }> = {};
function remember(input: ScoreInput, names: string[]) {
  for (const name of names) {
    const entry = catalogue.find((c) => c.name === name);
    if (entry && !visualExamples[entry.id]) visualExamples[entry.id] = { input, pattern: name };
  }
}
for (const [i, fixture] of fixtures.entries())
  test(`upstream independent expected complete hand ${i + 1}`, () => {
    const raw = [
      ...fixture.hand.janpaiObjectList,
      ...fixture.hand.fixedObjectList.flatMap((m) => m.janpaiObjectList),
      { id: fixture.winning },
    ];
    if (raw.some((j) => raw.filter((x) => x.id === j.id).length > 4)) {
      // Upstream fixture 20 contains five 6-circles. The application must reject it.
      const counts = new Map<number, number>(),
        ts = raw.map((j) => {
          const n = f(j.id),
            k = counts.get(n) ?? 0;
          counts.set(n, k + 1);
          return n * 4 + (k % 4);
        });
      expect(scoreHand({ tiles: ts, melds: [], winning: ts.at(-1)!, selfDraw: false }).valid).toBe(
        false,
      );
      return;
    }
    const alloc = allocator();
    const tiles = fixture.hand.janpaiObjectList.map((j) => alloc(j.id));
    const melds = fixture.hand.fixedObjectList.map((m) => {
      const ts = m.janpaiObjectList.map((j) => alloc(j.id));
      return { tiles: ts, kind: meldKind(ts)!, exposed: !m.dark };
    });
    const winning = alloc(fixture.winning);
    tiles.push(winning);
    const input: ScoreInput = {
      tiles,
      melds,
      winning,
      selfDraw: fixture.method.tsumo,
      seat: honors.indexOf(fixture.seat),
      prevailing: honors.indexOf(fixture.prevalent),
      lastCopy: fixture.lastCopy,
      robbing: fixture.method.name === '搶槓',
      replacement: fixture.method.name.includes('槓上'),
      lastWall: fixture.method.name.includes('妙手') || fixture.method.name.includes('海底'),
    };
    const score = scoreHand(input);
    remember(
      input,
      fixture.expected.map((y) => y.englishName.replace('Cncealed', 'Concealed')),
    );
    expect(score.shape).toBe(true);
    expect(
      score.awards
        .filter((a) => a.name !== 'Guardian bonus')
        .flatMap((a) => Array.from({ length: a.count }, () => a.name))
        .sort(),
    ).toEqual(fixture.expected.map((y) => y.englishName.replace('Cncealed', 'Concealed')).sort());
    fixture.expected.forEach((y) => covered.add(y.englishName.replace('Cncealed', 'Concealed')));
  });
function build(groups: string[], exposed: number[] = [], kongs: number[] = []): ScoreInput {
  const alloc = allocator();
  const parse = (s: string) =>
    s.split(' ').flatMap((token) =>
      /[mps]$/.test(token)
        ? token
            .slice(0, -1)
            .split('')
            .map((n) => alloc(n + token.at(-1)))
        : token.split('').map((c) => alloc(c)),
    );
  const melds: Meld[] = [],
    tiles: number[] = [];
  groups.forEach((g, i) => {
    const ts = parse(g);
    if (exposed.includes(i) || kongs.includes(i))
      melds.push({ tiles: ts, kind: meldKind(ts)!, exposed: exposed.includes(i) });
    else tiles.push(...ts);
  });
  return { tiles, melds, winning: tiles.at(-1)!, selfDraw: false };
}
const examples: [string, string[], number[]?, number[]?, Partial<ScoreInput>?][] = [
  ['All Even Pungs', ['222m', '444p', '666s', '888m', '22p'], [0]],
  ['Four Pure Shifted Chows', ['123m', '234m', '345m', '456m', '88p']],
  ['Three Kongs', ['1111m', '3333p', '5555s', '678m', '東東'], [0, 1, 2]],
  ['Full Flush', ['123m', '345m', '678m', '999m', '55m'], [0]],
  ['Pure Triple Chow', ['123m', '123m', '123m', '678p', '55s'], [0]],
  ['Pure Shifted Pungs', ['222m', '333m', '444m', '678p', '55s'], [0]],
  ['Upper Tiles', ['777m', '888p', '999s', '789m', '88s'], [0]],
  ['Lower Tiles', ['111m', '222p', '333s', '123m', '22s'], [0]],
  ['Pure Shifted Chows', ['123m', '234m', '345m', '789p', '55s'], [0]],
  ['Three Concealed Pungs', ['222m', '444p', '666s', '789m', '55p']],
  ['Upper Four', ['678m', '678p', '678s', '999m', '77p'], [0]],
  ['Lower Four', ['123m', '234p', '234s', '111p', '44s'], [0]],
  ['Mixed Straight', ['123m', '456p', '789s', '222m', '東東'], [0]],
  ['Mixed Triple Chow', ['123m', '123p', '123s', '789m', '55p'], [0]],
  [
    'Last Tile Draw',
    ['123m', '456p', '789s', '222m', '東東'],
    [0],
    [],
    { selfDraw: true, lastWall: true },
  ],
  ['Last Tile Claim', ['123m', '456p', '789s', '222m', '東東'], [0], [], { lastWall: true }],
  [
    'Out with Replacement Tile',
    ['123m', '456p', '789s', '222m', '東東'],
    [0],
    [],
    { selfDraw: true, replacement: true },
  ],
  ['Two Concealed Kongs', ['1111m', '3333p', '567s', '678m', '東東'], [], [0, 1]],
  ['Mixed Shifted Chows', ['123m', '234p', '345s', '999m', '東東'], [0]],
  ['All Types', ['123m', '456p', '789s', '東東東', '中中'], [0]],
  ['Outside Hand', ['123m', '789p', '999s', '東東東', '中中'], [0]],
  ['Fully Concealed Hand', ['123m', '456p', '789s', '222m', '東東'], [], [], { selfDraw: true }],
  ['Two Melded Kongs', ['1111m', '3333p', '567s', '678m', '東東'], [0, 1]],
  ['Last Tile', ['123m', '456p', '789s', '222m', '東東'], [0], [], { lastCopy: true }],
  ['Double Pung', ['222m', '222p', '678s', '123m', '東東'], [0]],
  ['Pure Double Chow', ['123m', '123m', '567p', '789s', '東東'], [0]],
  ['Short Straight', ['123m', '456m', '567p', '789s', '東東'], [0]],
  ['Two Terminal Chows', ['123m', '789m', '567p', '789s', '東東'], [0]],
  ['Melded Kong', ['1111m', '345m', '567p', '789s', '東東'], [0]],
  ['No Honors', ['123m', '456p', '789s', '222m', '55p'], [0]],
  ['Edge Wait', ['456m', '555p', '789s', '東東', '123p'], [0, 1, 2]],
  ['Self-drawn', ['123m', '456p', '789s', '222m', '東東'], [0], [], { selfDraw: true }],
  ['Flower Tiles', ['123m', '456p', '789s', '222m', '東東'], [0], [], { flowers: 3 }],
];
for (const [name, groups, exposed = [], kongs = [], context = {}] of examples)
  test(`complete hand awards ${name}`, () => {
    const input = { ...build(groups, exposed, kongs), ...context };
    const score = scoreHand(input);
    remember(input, [name]);
    expect(score.shape).toBe(true);
    expect(score.awards.map((a) => a.name)).toContain(name);
    covered.add(name);
  });
test('all 81 fan have summaries and a complete-hand expected-award fixture', () => {
  expect(catalogue).toHaveLength(81);
  for (const c of catalogue) {
    expect(descriptions[c.id]).toBeTruthy();
    expect(covered.has(c.name)).toBe(true);
  }
  if (process.env.GENERATE_SCORING_EXAMPLES === '1')
    writeFileSync('src/lib/scoring/examples.json', JSON.stringify(visualExamples, null, 2) + '\n');
});
test('minimum excludes flowers, guardian bonuses qualify, payments stay zero sum', () => {
  const input = build(['123m', '456p', '789s', '222m', '東東'], [0]);
  const base = scoreHand(input),
    flower = scoreHand({ ...input, flowers: 8 });
  expect(flower.qualifying).toBe(base.qualifying);
  expect(flower.total).toBe(base.total + 8);
  expect(flower.valid).toBe(base.valid);
  for (const rule of [3, 8, 13, 15]) {
    const score = scoreHand({ ...input, rule });
    expect(score.minimum).toBe(rule === 15 ? 12 : 8);
  }
  for (let winner = 0; winner < 4; winner++)
    for (const discarder of [undefined, ...[0, 1, 2, 3].filter((i) => i !== winner)]) {
      const deltas = payments(winner, 12, discarder);
      expect(deltas.reduce((a, b) => a + b, 0)).toBe(0);
      expect(deltas[winner]).toBe(discarder === undefined ? 60 : 36);
    }
});
test('reject impossible tile identity, flowers as playable tiles and invalid Illusion', () => {
  const input = build(['123m', '456p', '789s', '222m', '東東']);
  expect(scoreHand({ ...input, tiles: input.tiles.map((t, i) => (i === 0 ? 136 : t)) }).shape).toBe(
    false,
  );
  expect(scoreHand({ ...input, illusion: { tile: input.tiles[0], delta: -1 } }).valid).toBe(false);
  expect(scoreHand({ ...input, flowers: 9 }).valid).toBe(false);
});

test('all fan fixtures map to the pinned edition and printed source pages', async () => {
  const references = await import('../../docs/scoring-references.json');
  expect(references.edition).toContain('December 2014');
  for (const [index, pattern] of catalogue.entries()) {
    const reference = (references.patterns as Record<string, { fan: number; pages: number[] }>)[
      pattern.id
    ];
    expect(reference.fan).toBe(index + 1);
    expect(reference.pages).toHaveLength(2);
    expect(reference.pages[0]).toBeGreaterThanOrEqual(29);
    expect(reference.pages[1]).toBeLessThanOrEqual(56);
  }
});
