import type { Tile } from './tiles';
export interface Meld {
  tiles: Tile[];
  kind: 'chow' | 'pung' | 'kong';
  exposed: boolean;
}
export interface Player {
  id: string;
  name: string;
  bot: boolean;
  hand: Tile[];
  melds: Meld[];
  flowers: Tile[];
  offers: number[];
  mystic: number | null;
  used: boolean;
  reserve: Tile | null;
  reserveTurn: number;
  exposure: boolean;
  phoenix: boolean;
  score: number;
}
export type Phase =
  | 'lobby'
  | 'opening'
  | 'selection'
  | 'pre-draw'
  | 'draw-choice'
  | 'discard'
  | 'claim'
  | 'rebirth'
  | 'hand-end'
  | 'finished';
export interface Discard {
  tile: Tile;
  actor: number;
  sequence: number;
  claimed: boolean;
}
export interface ClaimResponse {
  kind: 'pass' | 'win' | 'chow' | 'pung' | 'kong';
  tiles: Tile[];
  illusion?: { tile: Tile; delta: number };
}
export interface Claim {
  id: number;
  tile: Tile;
  actor: number;
  responses: Record<string, ClaimResponse>;
  eligible: number[];
  robbing: boolean;
  kongMeld: number | null;
  lastWall: boolean;
}
export interface Buffer {
  kind: 'spring' | 'prophecy' | 'deep' | 'abundance' | 'reserve';
  tiles: Tile[];
}
export interface Award {
  name: string;
  points: number;
  count: number;
}
export interface Score {
  winningTile?: Tile;
  valid: boolean;
  shape: boolean;
  qualifying: number;
  flowers: number;
  total: number;
  minimum: number;
  awards: Award[];
  excluded: string[];
  grouping: string[];
  reason: string;
  illusion?: { actual: string; virtual: string };
}
export interface Result {
  hand: number;
  guardian: number;
  rule: number;
  winner: number | null;
  method: string;
  score: Score | null;
  deltas: number[];
  totals: number[];
  names: string[];
}
export interface State {
  version: 1;
  profile: 'prototype-v1';
  revision: number;
  owner: string;
  players: Player[];
  phase: Phase;
  seed: string;
  rules: number[];
  handNumber: number;
  turn: number;
  turnNumber: number;
  wall: Tile[];
  market: Tile[];
  discards: Discard[];
  claim: Claim | null;
  buffer: Buffer | null;
  opening: Record<string, Tile[]>;
  choices: Record<string, number>;
  ready: string[];
  swift: number | null;
  drawn: Tile | null;
  winningTiles: Tile[];
  provenance: 'normal' | 'replacement' | 'flower' | 'recovered' | 'power' | 'opening';
  results: Result[];
  log: string[];
  hints: boolean;
}
export type Command =
  | { type: 'create'; name: string }
  | { type: 'join'; name: string }
  | { type: 'bot'; name: string }
  | { type: 'start'; seed: string; rules?: number[]; hints?: boolean }
  | { type: 'opening'; tiles: Tile[] }
  | { type: 'choose'; mystic: number }
  | { type: 'draw' }
  | { type: 'keep'; tiles: Tile[] }
  | { type: 'discard'; tile: Tile; swift?: boolean }
  | { type: 'claim'; window: number; response: ClaimResponse }
  | { type: 'close'; window: number }
  | {
      type: 'power';
      tiles?: Tile[];
      discards?: Tile[];
      melds?: number[];
      order?: Tile[];
      target?: number;
    }
  | { type: 'reserve'; tile: Tile }
  | { type: 'guardian'; tiles?: Tile[]; discard?: Tile; meld?: number }
  | { type: 'rebirth'; tile: Tile | null }
  | { type: 'kong'; tiles: Tile[]; meld?: number }
  | { type: 'win'; illusion?: { tile: Tile; delta: number } }
  | { type: 'ready' };
export interface Event {
  version: 1;
  sequence: number;
  id: string;
  actor: string;
  command: Command;
  createdAt?: unknown;
}
