export type Tile = number;
export const WINDS = ['East', 'South', 'West', 'North'] as const;
export const HONORS = [
  'East',
  'South',
  'West',
  'North',
  'Red dragon',
  'Green dragon',
  'White dragon',
];
export const BONUS = [
  'Plum',
  'Orchid',
  'Bamboo flower',
  'Chrysanthemum',
  'Spring',
  'Summer',
  'Autumn',
  'Winter',
];
export const face = (tile: Tile) => (tile < 136 ? Math.floor(tile / 4) : tile - 102);
export const isFlower = (tile: Tile) => tile >= 136;
export const tileName = (tile: Tile) => faceName(face(tile));
export function faceName(f: number) {
  if (f < 27) return `${(f % 9) + 1} ${['characters', 'circles', 'bamboo'][Math.floor(f / 9)]}`;
  return f < 34 ? HONORS[f - 27] : BONUS[f - 34];
}
export const deck = (): Tile[] => Array.from({ length: 144 }, (_, i) => i);
export const sorted = (tiles: readonly Tile[]) =>
  [...tiles].sort((a, b) => face(a) - face(b) || a - b);
export function rng(seed: string) {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n += 0x6d2b79f5;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(values: readonly T[], random: () => number): T[] {
  const a = [...values];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function meldKind(tiles: readonly Tile[]): 'chow' | 'pung' | 'kong' | null {
  const f = tiles.map(face).sort((a, b) => a - b);
  if (f.length === 4 && f.every((x) => x === f[0])) return 'kong';
  if (f.length !== 3) return null;
  if (f.every((x) => x === f[0])) return 'pung';
  return f[0] < 27 &&
    Math.floor(f[0] / 9) === Math.floor(f[2] / 9) &&
    f[1] === f[0] + 1 &&
    f[2] === f[0] + 2
    ? 'chow'
    : null;
}
export function combinations<T>(values: readonly T[], n: number): T[][] {
  if (!n) return [[]];
  return values.flatMap((x, i) =>
    combinations(values.slice(i + 1), n - 1).map((rest) => [x, ...rest]),
  );
}
