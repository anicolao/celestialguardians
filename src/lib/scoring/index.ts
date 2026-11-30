import { winningShape } from './shape';
import {
  Hand,
  Janpai,
  Mentsu,
  CompleteInfo,
  COMPLETE_TYPE,
  McrUtil,
  MCR_YAKU,
  WIND,
} from '../vendor/jan-js-lib';
import {
  completable,
  completePatternList,
  janpaiListWith,
} from '../vendor/jan-js-lib/jan/hand-util';
import { sevenPairs } from '../vendor/jan-js-lib/jan/yaku-util';
import type { McrYaku } from '../vendor/jan-js-lib/jan/mcr-yaku';
import { face, faceName, meldKind, tileName, type Tile } from '../engine/tiles';
import type { Meld, Score, State } from '../engine/types';
import type { JanpaiID } from '../vendor/jan-js-lib/jan/janpai-id';
export const catalogue = Object.entries(MCR_YAKU).map(([id, x]) => ({
  id,
  name: x.englishName.replace('Cncealed', 'Concealed'),
  points: x.point,
  chinese: x.name,
}));
const ids = [
  ...Array.from({ length: 27 }, (_, f) => `${(f % 9) + 1}${['m', 'p', 's'][Math.floor(f / 9)]}`),
  '東',
  '南',
  '西',
  '北',
  '中',
  '發',
  '白',
] as JanpaiID[];
const winds = [WIND.TON, WIND.NAN, WIND.SHA, WIND.PEI];
const jp = (t: Tile) => new Janpai(ids[face(t)]);
export interface ScoreInput {
  tiles: Tile[];
  melds: Meld[];
  winning: Tile;
  selfDraw: boolean;
  seat?: number;
  prevailing?: number;
  flowers?: number;
  rule?: number;
  exposure?: boolean;
  lastWall?: boolean;
  replacement?: boolean;
  robbing?: boolean;
  lastCopy?: boolean;
  illusion?: { tile: Tile; delta: number };
}
export function scoreHand(input: ScoreInput): Score {
  const minimum = input.rule === 15 ? 12 : 8;
  const base: Score = {
    valid: false,
    shape: false,
    qualifying: 0,
    flowers: input.flowers ?? 0,
    total: 0,
    minimum,
    awards: [],
    excluded: [],
    grouping: [],
    reason: 'Complete a legal fourteen-tile-equivalent hand.',
  };
  if (!Number.isInteger(base.flowers) || base.flowers < 0 || base.flowers > 8)
    return { ...base, reason: 'Choose zero to eight flowers.' };
  if (
    input.tiles.length + input.melds.length * 3 !== 14 ||
    !input.tiles.includes(input.winning) ||
    input.melds.some((m) => meldKind(m.tiles) !== m.kind)
  )
    return base;
  if ((input.robbing && input.selfDraw) || (input.replacement && !input.selfDraw))
    return { ...base, reason: 'This winning circumstance conflicts with the winning method.' };
  const physical = [...input.tiles, ...input.melds.flatMap((m) => m.tiles)];
  if (
    new Set(physical).size !== physical.length ||
    physical.some((t) => !Number.isInteger(t) || t < 0 || t >= 136)
  )
    return base;
  let tiles = [...input.tiles],
    winning = input.winning;
  if (input.illusion) {
    const { tile, delta } = input.illusion,
      f = face(tile),
      i = tiles.indexOf(tile);
    if (
      i < 0 ||
      f >= 27 ||
      Math.abs(delta) !== 1 ||
      Math.floor(f / 9) !== Math.floor((f + delta) / 9)
    )
      return { ...base, reason: 'Illusion requires one adjacent rank in the same numbered suit.' };
    const copy = [0, 1, 2, 3].find((copy) => !physical.includes((f + delta) * 4 + copy));
    if (copy === undefined) return { ...base, reason: 'Illusion cannot create a fifth copy.' };
    const virtual = (f + delta) * 4 + copy;
    tiles[i] = virtual;
    if (winning === tile) winning = virtual;
    base.illusion = { actual: tileName(tile), virtual: faceName(f + delta) };
  }
  if (!winningShape(tiles.map(face), input.melds.length)) return base;
  const hand = new Hand(tiles.filter((t) => t !== winning).map(jp));
  for (const m of input.melds) {
    const first = [...m.tiles].sort((a, b) => face(a) - face(b))[0];
    hand.fix(
      m.kind === 'chow'
        ? Mentsu.createChowMentsu(jp(first), !m.exposed)
        : m.kind === 'pung'
          ? Mentsu.createPungMentsu(jp(first), !m.exposed)
          : Mentsu.createKongMentsu(jp(first), !m.exposed),
    );
  }
  if (!completable(hand, jp(winning))) return base;
  let type: (typeof COMPLETE_TYPE)[keyof typeof COMPLETE_TYPE] = input.selfDraw
    ? COMPLETE_TYPE.DRAW
    : COMPLETE_TYPE.DISCARD;
  if (input.robbing) type = COMPLETE_TYPE.ROBBING_A_KONG;
  else if (input.replacement)
    type = input.lastWall ? COMPLETE_TYPE.FINAL_DRAW_AND_WIN_ON_KONG : COMPLETE_TYPE.WIN_ON_KONG;
  else if (input.lastWall)
    type = input.selfDraw ? COMPLETE_TYPE.FINAL_DRAW : COMPLETE_TYPE.FINAL_DISCARD;
  const info = new CompleteInfo(
    jp(winning),
    input.lastCopy ?? false,
    winds[input.prevailing ?? 0],
    winds[input.seat ?? 0],
    type,
  );
  const patterns = completePatternList(hand, info);
  const options: { raw: McrYaku[]; ys: McrYaku[]; grouping: string[]; chows: number }[] = [];
  for (const pattern of patterns) {
    const raw = [
      ...McrUtil._honorTilesYakuList(pattern, info),
      ...McrUtil._numberTilesYakuList(pattern),
      ...McrUtil._pungsYakuList(pattern),
    ];
    McrUtil._push(raw, McrUtil._allInvolvedYaku(pattern));
    McrUtil._push(raw, McrUtil._waitYaku(pattern, info.janpai, hand.completableList));
    McrUtil._removeWaitYaku(raw, pattern.knittedChowList, info.janpai);
    class GroupScorer extends McrUtil {
      static _mentsuYakuList() {
        return raw;
      }
    }
    options.push({
      raw,
      ys: GroupScorer.complete(hand, info).yakuList,
      grouping: [
        ...pattern.mentsuList.map((m) => m.janpaiList.map((j) => j.id).join(' ')),
        `Pair ${pattern.head.id}`,
      ],
      chows: pattern.chowList.length,
    });
  }
  if (!patterns.length || sevenPairs(janpaiListWith(hand, info.janpai))) {
    class PairScorer extends McrUtil {
      static _mentsuYakuList() {
        return sevenPairs(janpaiListWith(hand, info.janpai))
          ? [McrUtil._sevenPairsYaku(janpaiListWith(hand, info.janpai))]
          : [];
      }
    }
    options.push({
      raw: [],
      ys: PairScorer.complete(hand, info).yakuList,
      grouping: [sevenPairs(janpaiListWith(hand, info.janpai)) ? 'Seven pairs' : 'Special hand'],
      chows: 0,
    });
  }
  const exposure = input.exposure ?? input.melds.some((m) => m.exposed),
    exposed = input.melds.filter((m) => m.exposed).length;
  const scored = options.map((option) => {
    const result: Score = {
      ...base,
      shape: true,
      awards: [],
      excluded: [],
      grouping: option.grouping,
    };
    let ys = option.ys;
    if (exposure && !input.melds.some((m) => m.exposed)) {
      ys = ys.filter(
        (y) =>
          !['Concealed Hand', 'Fully Cncealed Hand', 'Four Concealed Pungs', 'Nine Gates'].includes(
            y.englishName,
          ),
      );
      if (input.selfDraw && !ys.includes(MCR_YAKU.SELF_DRAWN)) ys.push(MCR_YAKU.SELF_DRAWN);
    }
    for (const y of ys) {
      const name = y.englishName.replace('Cncealed', 'Concealed'),
        existing = result.awards.find((a) => a.name === name);
      if (existing) existing.count++;
      else result.awards.push({ name, points: y.point, count: 1 });
    }
    const bonus =
      input.rule === 3
        ? 2 * option.chows
        : input.rule === 8
          ? 2 * exposed
          : input.rule === 13 && !exposure
            ? 4
            : 0;
    if (bonus) result.awards.push({ name: 'Guardian bonus', points: bonus, count: 1 });
    result.qualifying = result.awards.reduce((n, a) => n + a.points * a.count, 0);
    result.total = result.qualifying + result.flowers;
    if (result.flowers)
      result.awards.push({ name: 'Flower Tiles', points: 1, count: result.flowers });
    result.valid = result.qualifying >= minimum;
    result.reason = result.valid
      ? 'Legal Mahjong.'
      : `Requires ${minimum} qualifying points; flowers do not count.`;
    if (input.rule === 11 && !exposed) {
      result.valid = false;
      result.reason = 'Trial by Combat requires an exposed meld.';
    }
    if (input.rule === 12 && exposure && !input.selfDraw) {
      result.valid = false;
      result.reason = 'Patience requires self draw after exposure.';
    }
    result.excluded = [
      ...new Set(
        option.raw
          .filter((y) => !ys.includes(y))
          .map(
            (y) =>
              `${y.englishName}: excluded by a higher compatible pattern or scoring circumstance.`,
          ),
      ),
    ];
    return result;
  });
  return scored.sort((a, b) => Number(b.valid) - Number(a.valid) || b.total - a.total)[0] ?? base;
}
export function scorePlayer(
  s: State,
  index: number,
  tile?: Tile,
  illusion?: { tile: Tile; delta: number },
): Score {
  const p = s.players[index],
    selfDraw = tile === undefined,
    winning = tile ?? s.drawn ?? p.hand[p.hand.length - 1];
  const visible = [
    ...s.discards.filter((d) => !d.claimed).map((d) => d.tile),
    ...s.players.flatMap((p) => p.melds.filter((m) => m.exposed).flatMap((m) => m.tiles)),
    ...s.market,
  ];
  return scoreHand({
    tiles: selfDraw ? p.hand : [...p.hand, tile!],
    melds: p.melds,
    winning,
    selfDraw,
    seat: (index - s.handNumber + 4) % 4,
    prevailing: s.handNumber,
    flowers: p.flowers.length,
    rule: s.handNumber * 4 + s.rules[s.handNumber],
    exposure: p.exposure,
    lastWall: selfDraw
      ? s.wall.length === 0 && ['normal', 'replacement', 'flower'].includes(s.provenance)
      : s.claim?.lastWall,
    replacement: s.provenance === 'replacement' && selfDraw,
    robbing: !selfDraw && s.claim?.robbing,
    lastCopy: visible.filter((t) => face(t) === face(winning) && t !== tile).length === 3,
    illusion,
  });
}
export function payments(winner: number, total: number, discarder?: number) {
  return Array.from({ length: 4 }, (_, i) =>
    i === winner
      ? discarder === undefined
        ? 3 * (total + 8)
        : total + 24
      : discarder === undefined || i === discarder
        ? -(total + 8)
        : -8,
  );
}
