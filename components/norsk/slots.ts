/*
 * Word slots: the answer is a row of slots; tiles go in by tap or by drag. `placed` lists tile
 * indexes in slot order. Pure so it can be tested; the UI is word-slots.tsx.
 */

/**
 * Move tile `k` to slot `to` (null = back to the bank). A tile already placed is lifted out first,
 * then put in at `to` (clamped to the end), so the placed words stay one gap-free row.
 */
export function moveTile(placed: number[], k: number, to: number | null): number[] {
  const rest = placed.filter((x) => x !== k);
  if (to === null) return rest;
  const at = Math.max(0, Math.min(to, rest.length));
  return [...rest.slice(0, at), k, ...rest.slice(at)];
}
