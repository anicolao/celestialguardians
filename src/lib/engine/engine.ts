import {
  deck,
  tileName,
  face,
  isFlower,
  sorted,
  shuffle,
  rng,
  meldKind,
  combinations,
  type Tile,
} from './tiles';
import { GUARDIANS, MYSTICS, PROFILE } from '../variant/catalogue';
import { scorePlayer, payments } from '../scoring';
import type { State, Player, Command, Event, ClaimResponse, Score } from './types';
export const ruleId = (s: State) => s.handNumber * 4 + s.rules[s.handNumber];
export function requireRule(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
const remove = (a: Tile[], tiles: Tile[]) => {
  requireRule(
    new Set(tiles).size === tiles.length && tiles.every((t) => a.includes(t)),
    'Choose distinct available tiles.',
  );
  for (const t of tiles) a.splice(a.indexOf(t), 1);
};
const available = (s: State) => s.discards.filter((d) => !d.claimed).map((d) => d.tile);
const candidateCount = (s: State) => s.wall.filter((t) => !isFlower(t)).length;
function player(id: string, name: string, bot = false): Player {
  requireRule(
    typeof name === 'string' && name.trim().length > 0 && name.trim().length <= 24,
    'Use a name of 1–24 characters.',
  );
  return {
    id,
    name: name.trim(),
    bot,
    hand: [],
    melds: [],
    flowers: [],
    offers: [],
    mystic: null,
    used: false,
    reserve: null,
    reserveTurn: 0,
    exposure: false,
    phoenix: false,
    score: 0,
  };
}
export function initialState(owner: string, name: string): State {
  return {
    version: 1,
    profile: PROFILE,
    revision: 0,
    owner,
    players: [player(owner, name)],
    phase: 'lobby',
    seed: '',
    rules: [],
    handNumber: 0,
    turn: 0,
    turnNumber: 0,
    wall: [],
    market: [],
    discards: [],
    claim: null,
    buffer: null,
    opening: {},
    choices: {},
    ready: [],
    swift: null,
    drawn: null,
    winningTiles: [],
    provenance: 'opening',
    results: [],
    log: [],
    hints: true,
  };
}
function acquisition(s: State, tiles: Tile[], append = false) {
  s.winningTiles = append ? [...s.winningTiles, ...tiles] : tiles;
  s.drawn = s.winningTiles.at(-1) ?? null;
}
function notice(s: State, message: string) {
  s.log.push(message);
  if (s.log.length > 40) s.log.shift();
}
function finish(s: State, winner: number | null, score: Score | null = null, discarder?: number) {
  const deltas = winner === null ? [0, 0, 0, 0] : payments(winner, score!.total, discarder);
  s.players.forEach((p, i) => (p.score += deltas[i]));
  s.results.push({
    hand: s.handNumber,
    guardian: s.handNumber,
    rule: ruleId(s),
    winner,
    method:
      winner === null ? 'Wall exhausted' : discarder === undefined ? 'Self draw' : 'Discard claim',
    score,
    deltas,
    totals: s.players.map((p) => p.score),
    names: s.players.map((p) => p.name),
  });
  s.phase = 'hand-end';
  s.ready = [];
  s.claim = null;
  notice(
    s,
    winner === null
      ? 'The wall is exhausted.'
      : `${s.players[winner].name} declares Mahjong for ${score!.total} points.`,
  );
}
/** Ordinary awards reveal flowers and replace from the draw-order tail. */
function acquire(s: State, p: Player, tail = false): Tile | null {
  while (s.wall.length) {
    const t = tail ? s.wall.pop()! : s.wall.shift()!;
    if (isFlower(t)) {
      p.flowers.push(t);
      tail = true;
    } else {
      p.hand.push(t);
      return t;
    }
  }
  return null;
}
function kongReplacement(s: State, p: Player) {
  const flowers = p.flowers.length;
  s.drawn = acquire(s, p, true);
  acquisition(s, s.drawn === null ? [] : [s.drawn]);
  s.provenance = p.flowers.length > flowers ? 'flower' : 'replacement';
  if (s.drawn === null) finish(s, null);
}
/** Inspect distinct playable candidates; unawarded flowers return to the tail. */
function inspect(s: State, n: number): Tile[] {
  requireRule(candidateCount(s) >= n, 'Not enough playable wall tiles.');
  const chosen: Tile[] = [],
    flowers: Tile[] = [];
  while (chosen.length < n) {
    const t = s.wall.shift()!;
    (isFlower(t) ? flowers : chosen).push(t);
  }
  s.wall.push(...flowers);
  return chosen;
}
function drawNormal(s: State, p: Player) {
  if (!candidateCount(s)) {
    finish(s, null);
    return;
  }
  if (ruleId(s) === 0) {
    s.buffer = { kind: 'spring', tiles: inspect(s, Math.min(2, candidateCount(s))) };
    s.phase = 'draw-choice';
    s.provenance = 'normal';
  } else {
    const flowers = p.flowers.length;
    s.drawn = acquire(s, p);
    acquisition(s, s.drawn === null ? [] : [s.drawn]);
    s.provenance = p.flowers.length > flowers ? 'flower' : 'normal';
    if (s.drawn === null) finish(s, null);
    else s.phase = 'discard';
  }
}
function deal(s: State) {
  const random = rng(`${s.seed}/hand/${s.handNumber}`);
  s.wall = shuffle(deck(), random);
  s.market = [];
  s.discards = [];
  s.claim = null;
  s.buffer = null;
  s.opening = {};
  s.choices = {};
  s.ready = [];
  s.swift = null;
  s.drawn = null;
  s.winningTiles = [];
  s.turn = s.handNumber;
  s.turnNumber = 0;
  s.provenance = 'opening';
  for (const p of s.players) {
    Object.assign(p, {
      hand: [],
      melds: [],
      flowers: [],
      offers: [],
      mystic: null,
      used: false,
      reserve: null,
      reserveTurn: 0,
      exposure: false,
      phoenix: false,
    });
  }
  for (let n = 0; n < 13; n++)
    for (let offset = 0; offset < 4; offset++) acquire(s, s.players[(s.handNumber + offset) % 4]);
  acquisition(s, [acquire(s, s.players[s.turn])!]);
  const offers = shuffle(
    Array.from({ length: 12 }, (_, i) => i),
    random,
  );
  s.players.forEach((p, i) => (p.offers = offers.slice(i * 3, i * 3 + 3)));
  if (ruleId(s) === 1) {
    for (let offset = 0; offset < 4; offset++)
      for (let n = 0; n < 3; n++) {
        const index = (s.handNumber + offset) % 4,
          tile = acquire(s, s.players[index]);
        if (index === s.turn && tile !== null) acquisition(s, [tile], true);
      }
    s.phase = 'opening';
  } else if (ruleId(s) === 5) s.phase = 'opening';
  else {
    s.phase = 'selection';
    if (ruleId(s) === 2) s.market = inspect(s, 3);
  }
  notice(
    s,
    `${GUARDIANS[s.handNumber].name}: ${GUARDIANS[s.handNumber].rules[s.rules[s.handNumber]][0]}.`,
  );
}
function nextTurn(s: State, index: number) {
  if (!candidateCount(s)) {
    finish(s, null);
    return;
  }
  s.turn = index;
  s.turnNumber++;
  s.phase = 'pre-draw';
  s.drawn = null;
  s.winningTiles = [];
  s.provenance = 'normal';
}
function publicDiscard(s: State, tile: Tile, index: number) {
  acquisition(s, []);
  s.discards.push({ tile, actor: index, sequence: s.discards.length + 1, claimed: false });
}
function openClaim(
  s: State,
  tile: Tile,
  index: number,
  robbing = false,
  kongMeld: number | null = null,
) {
  s.claim = {
    id: s.revision + 1,
    tile,
    actor: index,
    responses: {},
    eligible: [0, 1, 2, 3].filter((i) => i !== index),
    robbing,
    kongMeld,
    lastWall: s.wall.length === 0 && ['normal', 'replacement', 'flower'].includes(s.provenance),
  };
  s.phase = 'claim';
}
function takeDiscard(s: State, tiles: Tile[]) {
  requireRule(
    new Set(tiles).size === tiles.length && tiles.every((t) => available(s).includes(t)),
    'Choose available discards.',
  );
  for (const t of tiles) s.discards.find((d) => d.tile === t && !d.claimed)!.claimed = true;
  notice(s, `${tiles.map(tileName).join(', ')} left the shared discard pool.`);
}
function addMeld(s: State, p: Player, tiles: Tile[], recovered = false) {
  const kind = meldKind(tiles);
  requireRule(kind, 'Choose a legal meld.');
  requireRule(!(kind === 'chow' && ruleId(s) === 14), 'Still Waters prohibits this chow.');
  requireRule(!recovered || kind !== 'kong', 'This power permits chows and pungs only.');
  p.melds.push({ kind, tiles, exposed: true });
  p.exposure = true;
}
function use(s: State, p: Player) {
  requireRule(!p.used && p.mystic !== null, 'Your mystic has already been used.');
  p.used = true;
  notice(s, `${p.name} used ${MYSTICS[p.mystic!][0]}.`);
}
function win(s: State, index: number, tile?: Tile, illusion?: { tile: Tile; delta: number }) {
  const p = s.players[index];
  if (illusion) requireRule(p.mystic === 11 && !p.used, 'Illusion is unavailable.');
  if (illusion)
    requireRule(
      p.hand.includes(illusion.tile) || (tile !== undefined && tile === illusion.tile),
      'Illusion cannot change an exposed meld.',
    );
  const score = scorePlayer(s, index, tile, illusion);
  requireRule(score.valid, score.reason);
  if (tile === undefined) s.drawn = score.winningTile ?? s.drawn;
  if (illusion) use(s, p);
  const discarder = tile === undefined ? undefined : s.claim!.actor;
  if (tile !== undefined) {
    if (s.claim?.robbing) remove(s.players[discarder!].hand, [tile]);
    else takeDiscard(s, [tile]);
    p.hand.push(tile);
  }
  finish(s, index, score, discarder);
}
export function claimOptions(s: State, index: number): ClaimResponse[] {
  const c = s.claim,
    p = s.players[index];
  if (!c || !c.eligible.includes(index) || c.responses[p.id]) return [];
  const result: ClaimResponse[] = [{ kind: 'pass', tiles: [] }];
  if (scorePlayer(s, index, c.tile).valid) result.push({ kind: 'win', tiles: [] });
  if (p.mystic === 11 && !p.used)
    for (const tile of [...p.hand, c.tile])
      for (const delta of [-1, 1])
        if (scorePlayer(s, index, c.tile, { tile, delta }).valid)
          result.push({ kind: 'win', tiles: [], illusion: { tile, delta } });
  if (!c.robbing) {
    const seen = new Set<string>();
    for (const n of [2, 3])
      for (const tiles of combinations(p.hand, n)) {
        const kind = meldKind([...tiles, c.tile]);
        if (!kind || (kind === 'chow' && ruleId(s) === 14)) continue;
        const key = `${kind}/${tiles.map(face).join(',')}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (kind === 'kong' && !candidateCount(s)) continue;
        result.push({ kind, tiles });
      }
  }
  return result;
}
function closeClaims(s: State) {
  const c = s.claim!;
  const priority = (r: ClaimResponse) =>
    r.kind === 'win' ? 3 : ruleId(s) === 10 ? 1 : r.kind === 'chow' ? 1 : 2;
  const responses = c.eligible
    .filter((i) => c.responses[s.players[i].id]?.kind !== 'pass' && c.responses[s.players[i].id])
    .sort(
      (a, b) =>
        priority(c.responses[s.players[b].id]) - priority(c.responses[s.players[a].id]) ||
        ((a - c.actor + 4) % 4) - ((b - c.actor + 4) % 4),
    );
  if (responses.length) {
    const i = responses[0],
      p = s.players[i],
      r = c.responses[p.id];
    if (s.swift === c.actor) notice(s, 'Swift Wind was canceled by a claim.');
    s.swift = null;
    if (r.kind === 'win') {
      win(s, i, c.tile, r.illusion);
      return;
    }
    remove(p.hand, r.tiles);
    takeDiscard(s, [c.tile]);
    addMeld(s, p, [...r.tiles, c.tile]);
    s.turn = i;
    s.turnNumber++;
    s.drawn = null;
    s.winningTiles = [];
    s.claim = null;
    s.provenance = 'recovered';
    if (r.kind === 'kong') {
      kongReplacement(s, p);
      if (s.drawn === null) return;
    }
    s.phase = ruleId(s) === 4 && candidateCount(s) > 0 && p.hand.length ? 'rebirth' : 'discard';
    notice(s, `${p.name} claimed a ${r.kind}.`);
  } else if (c.robbing) {
    const p = s.players[c.actor],
      m = p.melds[c.kongMeld!];
    remove(p.hand, [c.tile]);
    m.tiles.push(c.tile);
    m.kind = 'kong';
    s.claim = null;
    kongReplacement(s, p);
    if (s.drawn !== null) s.phase = 'discard';
  } else {
    s.claim = null;
    const index = s.swift === c.actor ? c.actor : (c.actor + 1) % 4;
    if (s.swift === c.actor && candidateCount(s))
      notice(s, 'Swift Wind grants an extra normal turn.');
    s.swift = null;
    nextTurn(s, index);
  }
}
function activate(s: State, p: Player, c: Extract<Command, { type: 'power' }>) {
  const tiles = c.tiles ?? [],
    discards = c.discards ?? [],
    id = p.mystic;
  requireRule(
    s.phase === 'pre-draw' && s.players[s.turn] === p,
    'Use powers before your normal draw.',
  );
  requireRule(id !== null && !p.used, 'Your power is unavailable.');
  switch (id) {
    case 0:
    case 1:
      s.buffer = { kind: id === 0 ? 'prophecy' : 'deep', tiles: inspect(s, id === 0 ? 4 : 8) };
      s.phase = 'draw-choice';
      use(s, p);
      break;
    case 2:
      requireRule(discards.length === 1, 'Choose one discard.');
      takeDiscard(s, discards);
      p.hand.push(discards[0]);
      acquisition(s, [discards[0]]);
      s.provenance = 'recovered';
      s.phase = 'discard';
      use(s, p);
      break;
    case 3:
      requireRule(tiles.length > 0, 'Choose at least one tile.');
      requireRule(candidateCount(s) >= tiles.length, 'Not enough replacements.');
      remove(p.hand, tiles);
      const replacements = inspect(s, tiles.length);
      p.hand.push(...replacements);
      s.wall.push(...tiles);
      use(s, p);
      break;
    case 4:
      requireRule(candidateCount(s) >= 3, 'Not enough wall tiles.');
      const bonus = inspect(s, 3);
      p.hand.push(...bonus);
      acquisition(s, bonus);
      s.buffer = { kind: 'abundance', tiles: [] };
      s.phase = 'draw-choice';
      s.provenance = 'power';
      use(s, p);
      break;
    case 5:
      requireRule(candidateCount(s) >= (ruleId(s) === 0 ? 3 : 2), 'Not enough wall tiles.');
      use(s, p);
      drawNormal(s, p);
      if ((s as State).phase === 'discard') {
        const extra = inspect(s, 1);
        p.hand.push(...extra);
        acquisition(s, extra, true);
        s.buffer = { kind: 'reserve', tiles: [] };
        s.phase = 'draw-choice';
      } else if (s.buffer) s.buffer.kind = 'spring';
      break;
    case 6: {
      requireRule(
        tiles.length === 3 && discards.length === 3,
        'Exchange exactly three tiles for three discards.',
      );
      const meld = c.order ?? [];
      requireRule(
        meld.length === 3 &&
          meld.filter((t) => discards.includes(t)).length >= 2 &&
          meld.every((t) => discards.includes(t) || (p.hand.includes(t) && !tiles.includes(t))),
        'Use at least two recovered tiles in your new meld.',
      );
      remove(p.hand, tiles);
      takeDiscard(s, discards);
      p.hand.push(...discards);
      remove(p.hand, meld);
      addMeld(s, p, meld, true);
      s.wall.push(...tiles);
      use(s, p);
      nextTurn(s, (s.turn + 1) % 4);
      break;
    }
    case 7: {
      const ms = c.melds ?? [];
      requireRule(
        ms.length > 0 &&
          new Set(ms).size === ms.length &&
          ms.every((i) => p.melds[i]?.exposed && p.melds[i]?.kind !== 'kong'),
        'Choose exposed chows or pungs.',
      );
      for (const i of [...ms].sort((a, b) => b - a)) p.hand.push(...p.melds.splice(i, 1)[0].tiles);
      use(s, p);
      break;
    }
    case 8: {
      requireRule(
        discards.length === 2 && discards.every((t) => available(s).slice(-6).includes(t)),
        'Choose two of the last six available discards.',
      );
      requireRule(tiles.length === 3, 'Choose one meld tile followed by two discards.');
      const [meldTile, ...out] = tiles;
      remove(p.hand, [meldTile]);
      takeDiscard(s, discards);
      addMeld(s, p, [meldTile, ...discards], true);
      remove(p.hand, out);
      publicDiscard(s, out[0], s.turn);
      publicDiscard(s, out[1], s.turn);
      use(s, p);
      openClaim(s, out[1], s.turn);
      break;
    }
    case 9: {
      requireRule(
        Number.isInteger(c.target) && c.target! >= 0 && c.target! < 34,
        'Name a standard tile face.',
      );
      requireRule(
        candidateCount(s) >= 9,
        'Treasure Hunt requires nine playable candidates for its failure path.',
      );
      const misses: Tile[] = [];
      let found: Tile | null = null;
      for (let n = 0; n < 8; n++) {
        const [t] = inspect(s, 1);
        if (face(t) === c.target) {
          found = t;
          break;
        }
        misses.push(t);
      }
      s.wall.push(...misses);
      use(s, p);
      if (found !== null) {
        p.hand.push(found);
        acquisition(s, [found]);
        s.phase = 'discard';
        s.provenance = 'power';
      } else drawNormal(s, p);
      break;
    }
    default:
      throw Error('Use Swift Wind when discarding or Illusion when winning.');
  }
}
export function applyCommand(state: State, actor: string, command: Command): State {
  const s = JSON.parse(JSON.stringify(state)) as State,
    index = s.players.findIndex((p) => p.id === actor),
    p = s.players[index];
  const owner = actor === s.owner;
  requireRule(index >= 0 || command.type === 'join', 'You do not occupy a seat.');
  if (command.type === 'join') {
    requireRule(
      s.phase === 'lobby' && s.players.length < 4 && index < 0,
      'This table has filled or started.',
    );
    s.players.push(player(actor, command.name));
  } else if (command.type === 'bot') {
    requireRule(
      owner && s.phase === 'lobby' && s.players.length < 4,
      'Only the owner may fill empty lobby seats.',
    );
    s.players.push(player(`bot-${s.players.length}`, command.name, true));
  } else if (command.type === 'start') {
    requireRule(
      owner && s.phase === 'lobby' && s.players.length === 4,
      'Start with four seated players.',
    );
    requireRule(
      typeof command.seed === 'string' && command.seed.length > 0 && command.seed.length <= 128,
      'A replay seed is required.',
    );
    s.seed = command.seed;
    const random = rng(`${s.seed}/guardians`);
    s.rules = command.rules ?? Array.from({ length: 4 }, () => Math.floor(random() * 4));
    requireRule(
      s.rules.length === 4 && s.rules.every((n) => Number.isInteger(n) && n >= 0 && n < 4),
      'Choose one of four rules per guardian.',
    );
    s.hints = command.hints ?? true;
    deal(s);
  } else if (command.type === 'opening') {
    requireRule(s.phase === 'opening' && !s.opening[actor], 'Opening exchange is unavailable.');
    requireRule(command.tiles.length === 3, 'Select three concealed tiles.');
    requireRule(
      command.tiles.every((t) => p.hand.includes(t)) && new Set(command.tiles).size === 3,
      'Choose three distinct tiles.',
    );
    s.opening[actor] = command.tiles;
    if (s.players.every((p) => s.opening[p.id])) {
      const chosen = s.players.map((p) => s.opening[p.id]);
      for (let i = 0; i < 4; i++) remove(s.players[i].hand, chosen[i]);
      if (ruleId(s) === 5) {
        for (let i = 0; i < 4; i++) {
          const to = (i + 1) % 4;
          s.players[to].hand.push(...chosen[i]);
          if (to === s.turn) acquisition(s, chosen[i], true);
        }
      } else for (const x of chosen) s.wall.push(...x);
      acquisition(
        s,
        s.winningTiles.filter((t) => s.players[s.turn].hand.includes(t)),
      );
      s.opening = {};
      s.phase = 'selection';
    }
  } else if (command.type === 'choose') {
    requireRule(
      s.phase === 'selection' &&
        p.offers.includes(command.mystic) &&
        s.choices[actor] === undefined,
      'Choose one of your mystic offers.',
    );
    s.choices[actor] = command.mystic;
    if (s.players.every((p) => s.choices[p.id] !== undefined)) {
      for (const q of s.players) {
        q.mystic = s.choices[q.id];
        q.offers = [];
      }
      s.choices = {};
      s.phase = 'discard';
    }
  } else if (command.type === 'claim') {
    requireRule(
      s.phase === 'claim' && s.claim?.id === command.window,
      'This claim window has closed.',
    );
    const options = claimOptions(s, index);
    requireRule(
      options.some(
        (r) =>
          r.kind === command.response.kind &&
          r.tiles.length === command.response.tiles.length &&
          r.tiles.every((t, i) => t === command.response.tiles[i]) &&
          r.illusion?.tile === command.response.illusion?.tile &&
          r.illusion?.delta === command.response.illusion?.delta,
      ),
      'Choose an eligible claim or pass.',
    );
    s.claim!.responses[actor] = command.response;
    if (s.claim!.eligible.every((i) => s.claim!.responses[s.players[i].id])) closeClaims(s);
  } else if (command.type === 'close') {
    requireRule(
      s.phase === 'claim' && s.claim?.id === command.window,
      'This claim window has closed.',
    );
    for (const i of s.claim!.eligible)
      if (!s.claim!.responses[s.players[i].id])
        s.claim!.responses[s.players[i].id] = { kind: 'pass', tiles: [] };
    closeClaims(s);
  } else if (command.type === 'ready') {
    requireRule(
      s.phase === 'hand-end' && !s.ready.includes(actor),
      'Already ready, or hand still active.',
    );
    s.ready.push(actor);
    if (s.players.every((p) => s.ready.includes(p.id))) {
      if (s.handNumber === 3) s.phase = 'finished';
      else {
        s.handNumber++;
        deal(s);
      }
    }
  } else {
    requireRule(index === s.turn, 'Wait for your turn.');
    switch (command.type) {
      case 'draw':
        requireRule(s.phase === 'pre-draw', 'Draw only at the start of your turn.');
        drawNormal(s, p);
        break;
      case 'power':
        activate(s, p, command);
        break;
      case 'keep': {
        requireRule(s.phase === 'draw-choice' && s.buffer, 'There is no pending tile choice.');
        const b = s.buffer,
          tiles = command.tiles;
        if (b.kind === 'spring' || b.kind === 'deep') {
          requireRule(tiles.length === 1 && b.tiles.includes(tiles[0]), 'Keep one of these tiles.');
          p.hand.push(tiles[0]);
          s.wall.push(...b.tiles.filter((t) => t !== tiles[0]));
          acquisition(s, [tiles[0]]);
          s.phase = 'discard';
          s.buffer = null;
          if (
            b.kind === 'spring' &&
            p.mystic === 5 &&
            p.used &&
            p.reserve === null &&
            p.reserveTurn === 0
          ) {
            const extra = inspect(s, 1);
            p.hand.push(...extra);
            acquisition(s, extra, true);
            s.buffer = { kind: 'reserve', tiles: [] };
            s.phase = 'draw-choice';
          } else if (b.kind === 'deep') s.provenance = 'power';
        } else if (b.kind === 'prophecy') {
          requireRule(
            tiles.length === 4 &&
              new Set(tiles).size === 4 &&
              tiles.every((t) => b.tiles.includes(t)),
            'Order all four inspected tiles.',
          );
          p.hand.push(tiles[0]);
          s.wall.unshift(...tiles.slice(1));
          acquisition(s, [tiles[0]]);
          s.provenance = 'power';
          s.buffer = null;
          s.phase = 'discard';
        } else {
          requireRule(
            tiles.length === (b.kind === 'abundance' ? 2 : 1),
            'Choose the required number of concealed tiles.',
          );
          remove(p.hand, tiles);
          if (b.kind === 'reserve') {
            p.reserve = tiles[0];
            p.reserveTurn = s.turnNumber + 1;
            s.provenance = 'power';
          } else s.wall.push(...tiles);
          acquisition(
            s,
            s.winningTiles.filter((t) => p.hand.includes(t)),
          );
          s.buffer = null;
          s.phase = 'discard';
        }
        break;
      }
      case 'discard':
        requireRule(s.phase === 'discard', 'Finish the current choice before discarding.');
        remove(p.hand, [command.tile]);
        if (command.swift) {
          requireRule(p.mystic === 10 && !p.used, 'Swift Wind is unavailable.');
          use(s, p);
          s.swift = index;
        }
        publicDiscard(s, command.tile, index);
        openClaim(s, command.tile, index);
        break;
      case 'reserve':
        requireRule(
          s.phase === 'pre-draw' && p.reserve !== null && s.turnNumber >= p.reserveTurn,
          'Redeem your reserve on a later normal turn.',
        );
        remove(p.hand, [command.tile]);
        p.hand.push(p.reserve);
        p.reserve = null;
        s.wall.push(command.tile);
        p.reserveTurn = -1;
        notice(s, `${p.name} redeemed their reserve.`);
        break;
      case 'guardian': {
        requireRule(s.phase === 'pre-draw', 'Use this rule before drawing.');
        const rule = ruleId(s);
        if (rule === 2) {
          requireRule(
            command.discard !== undefined &&
              s.market.includes(command.discard) &&
              candidateCount(s) > 0,
            'Choose a market tile while the wall can still supply a normal draw.',
          );
          const at = s.market.indexOf(command.discard);
          p.hand.push(command.discard);
          s.market.splice(at, 1);
          if (candidateCount(s)) s.market.splice(at, 0, ...inspect(s, 1));
          acquisition(s, [command.discard]);
          s.provenance = 'recovered';
          s.phase = 'discard';
        } else if (rule === 6) {
          const t = available(s).at(-1);
          requireRule(t !== undefined, 'No discard remains.');
          takeDiscard(s, [t]);
          p.hand.push(t);
          acquisition(s, [t]);
          s.provenance = 'recovered';
          s.phase = 'discard';
        } else if (rule === 9) {
          const t = command.discard,
            ts = command.tiles ?? [];
          requireRule(
            t !== undefined && available(s).slice(-3).includes(t),
            'Choose a recent available discard.',
          );
          requireRule(ts.length === 2, 'Select two concealed tiles for the meld.');
          remove(p.hand, ts);
          takeDiscard(s, [t]);
          addMeld(s, p, [...ts, t], true);
          acquisition(s, [t]);
          s.provenance = 'recovered';
          s.phase = 'discard';
        } else if (rule === 7) {
          const i = command.meld,
            m = i === undefined ? undefined : p.melds[i];
          requireRule(
            m && m.exposed && m.kind !== 'kong' && !p.phoenix,
            'Dismantle one exposed chow or pung once per hand.',
          );
          p.hand.push(...p.melds.splice(i!, 1)[0].tiles);
          p.phoenix = true;
        } else throw Error('This guardian has no pre-draw action.');
        break;
      }
      case 'rebirth':
        requireRule(s.phase === 'rebirth', 'Rebirth is unavailable.');
        if (command.tile !== null) {
          requireRule(candidateCount(s) > 0, 'No replacement remains.');
          remove(p.hand, [command.tile]);
          const replacement = inspect(s, 1);
          p.hand.push(...replacement);
          acquisition(s, replacement);
          s.provenance = 'power';
          s.wall.push(command.tile);
        }
        s.phase = 'discard';
        break;
      case 'kong': {
        requireRule(
          s.phase === 'discard' && candidateCount(s) > 0,
          'Declare a kong after drawing with a replacement available.',
        );
        if (command.meld !== undefined) {
          const m = p.melds[command.meld];
          requireRule(
            m?.kind === 'pung' &&
              m.exposed &&
              command.tiles.length === 1 &&
              face(command.tiles[0]) === face(m.tiles[0]) &&
              p.hand.includes(command.tiles[0]),
            'Choose the fourth tile of an exposed pung.',
          );
          openClaim(s, command.tiles[0], index, true, command.meld);
        } else {
          requireRule(meldKind(command.tiles) === 'kong', 'Choose four identical concealed tiles.');
          remove(p.hand, command.tiles);
          p.melds.push({ kind: 'kong', tiles: command.tiles, exposed: false });
          kongReplacement(s, p);
        }
        break;
      }
      case 'win':
        requireRule(s.phase === 'discard', 'Declare Mahjong after a legal acquisition.');
        win(s, index, undefined, command.illusion);
        break;
      default:
        throw Error('This command is unavailable.');
    }
  }
  s.players.forEach((p) => (p.hand = sorted(p.hand)));
  s.revision++;
  assertInvariants(s);
  return s;
}
export function eventFor(s: State | undefined, actor: string, command: Command, id: string): Event {
  return { version: 1, sequence: (s?.revision ?? 0) + 1, id, actor, command };
}
export function applyEvent(state: State | undefined, e: Event): State {
  requireRule(
    e.version === 1 &&
      e.sequence === (state?.revision ?? 0) + 1 &&
      typeof e.id === 'string' &&
      e.id.length > 0,
    'Unsupported version or missing event sequence.',
  );
  if (!state) {
    requireRule(e.command.type === 'create', 'History must begin with creation.');
    const s = initialState(e.actor, e.command.name);
    s.revision = 1;
    return s;
  }
  requireRule(state.profile === PROFILE, 'Unsupported rules profile.');
  return applyCommand(state, e.actor, e.command);
}
export function replay(events: Event[]) {
  let s: State | undefined;
  const ids = new Set<string>();
  for (const e of events) {
    requireRule(!ids.has(e.id), 'Duplicate command ID in transcript.');
    ids.add(e.id);
    s = applyEvent(s, e);
  }
  requireRule(s, 'Missing game history.');
  return s;
}
export function assertInvariants(s: State) {
  requireRule(
    s.players.length <= 4 && new Set(s.players.map((p) => p.id)).size === s.players.length,
    'Duplicate or excess seats.',
  );
  requireRule(s.players.reduce((n, p) => n + p.score, 0) === 0, 'Scores must remain zero sum.');
  if (s.phase === 'lobby') return;
  const all = [
    ...s.wall,
    ...s.market,
    ...s.discards.filter((d) => !d.claimed).map((d) => d.tile),
    ...s.players.flatMap((p) => [
      ...p.hand,
      ...p.flowers,
      ...p.melds.flatMap((m) => m.tiles),
      ...(p.reserve === null ? [] : [p.reserve]),
    ]),
    ...(s.buffer?.tiles ?? []),
  ];
  requireRule(
    all.length === 144 &&
      new Set(all).size === 144 &&
      all.every((t) => Number.isInteger(t) && t >= 0 && t < 144),
    'Physical tile conservation failed.',
  );
  for (const p of s.players) {
    requireRule(
      p.hand.every((t) => !isFlower(t)) && p.flowers.every(isFlower),
      'Flowers must be separate from playable tiles.',
    );
    for (const m of p.melds) requireRule(meldKind(m.tiles) === m.kind, 'Invalid meld.');
  }
  if (['discard', 'pre-draw', 'claim', 'rebirth', 'selection'].includes(s.phase))
    for (let i = 0; i < 4; i++) {
      const p = s.players[i],
        size = p.hand.length + p.melds.length * 3;
      const expected =
        (s.phase === 'discard' || s.phase === 'rebirth' || s.phase === 'selection') && i === s.turn
          ? 14
          : s.phase === 'claim' && s.claim?.robbing && i === s.turn
            ? 14
            : 13;
      requireRule(
        size === expected,
        `Hand size failed for seat ${i}: ${size}, expected ${expected}.`,
      );
    }
}
export function legalActions(s: State, index: number): Command[] {
  const p = s.players[index];
  if (!p) return [];
  if (s.phase === 'lobby')
    return p.id === s.owner && s.players.length === 4 ? [{ type: 'start', seed: 'practice' }] : [];
  if (s.phase === 'selection')
    return s.choices[p.id] === undefined
      ? p.offers.map((mystic) => ({ type: 'choose', mystic }))
      : [];
  if (s.phase === 'hand-end') return s.ready.includes(p.id) ? [] : [{ type: 'ready' }];
  if (s.phase === 'claim')
    return claimOptions(s, index).map((response) => ({
      type: 'claim',
      window: s.claim!.id,
      response,
    }));
  if (index !== s.turn || s.phase === 'finished') return [];
  if (s.phase === 'pre-draw') return [{ type: 'draw' }];
  if (s.phase === 'rebirth') return [{ type: 'rebirth', tile: null }];
  if (s.phase === 'draw-choice') {
    const b = s.buffer!;
    return b.kind === 'prophecy'
      ? [{ type: 'keep', tiles: b.tiles }]
      : b.kind === 'spring' || b.kind === 'deep'
        ? b.tiles.map((t) => ({ type: 'keep', tiles: [t] }))
        : [{ type: 'keep', tiles: p.hand.slice(0, b.kind === 'abundance' ? 2 : 1) }];
  }
  if (s.phase === 'discard') {
    const a: Command[] = p.hand.map((tile) => ({ type: 'discard', tile }));
    for (let f = 0; f < 34; f++) {
      const ts = p.hand.filter((t) => face(t) === f);
      if (ts.length === 4 && candidateCount(s)) a.push({ type: 'kong', tiles: ts });
    }
    p.melds.forEach((m, i) => {
      if (m.kind === 'pung' && m.exposed && candidateCount(s)) {
        const t = p.hand.find((t) => face(t) === face(m.tiles[0]));
        if (t !== undefined) a.push({ type: 'kong', tiles: [t], meld: i });
      }
    });
    if (scorePlayer(s, index).valid) a.unshift({ type: 'win' });
    if (p.mystic === 11 && !p.used)
      for (const tile of p.hand)
        for (const delta of [-1, 1])
          if (scorePlayer(s, index, undefined, { tile, delta }).valid)
            a.unshift({ type: 'win', illusion: { tile, delta } });
    return a;
  }
  return [];
}

export function validateCommand(state: State, actor: string, command: Command): void {
  applyCommand(state, actor, command);
}
