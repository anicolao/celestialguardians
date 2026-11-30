/** Cheap structural rejection before the full MCR grouping/exclusion evaluator. */
export function winningShape(faces: number[], melds: number): boolean {
  if (faces.length + 3 * melds !== 14) return false;
  const counts = new Array<number>(34).fill(0);
  for (const f of faces) {
    if (f < 0 || f >= 34 || ++counts[f] > 4) return false;
  }
  if (!melds) {
    if (counts.every((n) => n % 2 === 0)) return true;
    const orphans = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
    if (orphans.every((f) => counts[f] > 0) && faces.every((f) => orphans.includes(f))) return true;
    // Honors and knitted tiles: unique members of a 147/258/369 suit assignment.
    for (const permutation of [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ]) {
      const knitted = Array.from({ length: 9 }, (_, i) => permutation[i % 3] * 9 + i);
      if (new Set(faces).size === 14 && faces.every((f) => f >= 27 || knitted.includes(f)))
        return true;
    }
  }
  function sets(): boolean {
    const f = counts.findIndex((n) => n > 0);
    if (f < 0) return true;
    if (counts[f] >= 3) {
      counts[f] -= 3;
      const ok = sets();
      counts[f] += 3;
      if (ok) return true;
    }
    if (f < 27 && f % 9 < 7 && counts[f + 1] && counts[f + 2]) {
      counts[f]--;
      counts[f + 1]--;
      counts[f + 2]--;
      const ok = sets();
      counts[f]++;
      counts[f + 1]++;
      counts[f + 2]++;
      if (ok) return true;
    }
    return false;
  }
  for (let f = 0; f < 34; f++)
    if (counts[f] >= 2) {
      counts[f] -= 2;
      const ok = sets();
      counts[f] += 2;
      if (ok) return true;
    }
  // Knitted Straight plus one set and a pair, with at most one fixed meld.
  if (melds <= 1)
    for (const perm of [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ]) {
      const knitted = Array.from({ length: 9 }, (_, i) => perm[i % 3] * 9 + i);
      if (knitted.every((f) => counts[f] > 0)) {
        for (const f of knitted) counts[f]--;
        for (let f = 0; f < 34; f++)
          if (counts[f] >= 2) {
            counts[f] -= 2;
            const ok = sets();
            counts[f] += 2;
            if (ok) {
              for (const f of knitted) counts[f]++;
              return true;
            }
          }
        for (const f of knitted) counts[f]++;
      }
    }
  return false;
}
