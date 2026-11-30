/*
 * Fingering: which finger plays each note, and where each hand sits. Fingers are numbered the
 * piano way on both hands: 1 = thumb, 2 = index, 3 = middle, 4 = ring, 5 = pinky.
 *
 * The method is the beginner's "five-finger position": a hand covers five neighbouring white keys
 * (a black key between two of them is played by the finger of the white key it replaces). A hand
 * only moves when a note falls outside its five keys, and then it moves to the position that
 * covers the most of the notes coming next, so it stays put as long as it can. Left-hand chords
 * use the standard 5-3-1 (5-3-2-1 for four notes). Pure functions, tested in Node.
 */
import { pitchClass } from "./theory";
import type { ChartNote } from "./song-engine";

const WHITE_OF_PC = [0, 0.5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6];
const PC_OF_WHITE = [0, 2, 4, 5, 7, 9, 11];

/** White-key index counted from C-1 (C4 = 35). A black key sits halfway: C♯4 = 35.5. */
export function whiteIndex(midi: number): number {
  return Math.floor(midi / 12) * 7 + WHITE_OF_PC[pitchClass(midi)];
}
/** The white key at a white-key index. */
export function whiteMidi(w: number): number {
  return Math.floor(w / 7) * 12 + PC_OF_WHITE[((w % 7) + 7) % 7];
}

export type Fingered = {
  finger: number;
  /** White-key index of the position's lowest key (thumb for the right hand, pinky for the left). */
  base: number;
  /** The key under each finger in this position, finger 1 first (for drawing the hand). */
  at: number[];
};

/** The finger playing a black key sits on it instead of the white key it replaces. */
const onKey = (at: number[], finger: number, midi: number) => at.map((m, k) => (k === finger - 1 ? midi : m));

/** Keys under fingers 1–5 in a plain five-finger position. */
function plainAt(base: number, hand: "R" | "L"): number[] {
  const keys = [0, 1, 2, 3, 4].map((k) => whiteMidi(base + k));
  return hand === "R" ? keys : keys.reverse();
}

/**
 * Which finger a key gets in a position, or 0 if it's outside the five keys. A black key takes the
 * finger of the note it's written as: F♯ is a raised F (F's finger), B♭ a lowered B (B's finger).
 */
export function fingerIn(midi: number, base: number, hand: "R" | "L", flat = false): number {
  const rel = whiteIndex(midi) - base;
  const k = Number.isInteger(rel) ? rel : flat ? Math.ceil(rel) : Math.floor(rel);
  if (k < 0 || k > 4) return 0;
  return hand === "R" ? k + 1 : 5 - k;
}

/**
 * Finger every note of one hand. Notes are grouped by start time: a group of two or more is a
 * chord and gets chord fingering; single notes are fingered by five-finger positions.
 */
export function fingerHand(notes: ChartNote[], hand: "R" | "L"): Map<number, Fingered> {
  const out = new Map<number, Fingered>();
  const groups: ChartNote[][] = [];
  for (const n of [...notes].sort((a, b) => a.beat - b.beat || a.midi - b.midi)) {
    const g = groups[groups.length - 1];
    if (g && Math.abs(g[0].beat - n.beat) < 1e-9) g.push(n);
    else groups.push([n]);
  }
  // The current position: a plain five-finger one (base) or a stretched one (finger per pitch).
  let base: number | null = null;
  let stretch: Map<number, number> | null = null;
  let stretchAt: number[] = [];
  // How many groups, starting at i, fit in a plain position (each group must fit entirely).
  const run = (i: number, b: number) => {
    let k = 0;
    while (i + k < groups.length && groups[i + k].every((n) => fingerIn(n.midi, b, hand, n.flat) > 0)) k++;
    return k;
  };
  // A stretched position: up to five different notes within an octave, fingered by order (1 2 3 5 for four).
  const stretchFrom = (i: number) => {
    const set = new Set<number>();
    let k = 0;
    while (i + k < groups.length && groups[i + k].length === 1) {
      const next = new Set(set).add(groups[i + k][0].midi);
      const ws = [...next].map(whiteIndex);
      if (next.size > 5 || Math.max(...ws) - Math.min(...ws) > 7) break;
      set.add(groups[i + k][0].midi);
      k++;
    }
    const keys = [...set].sort((a, b) => a - b);
    const byCount: Record<number, number[]> = { 1: [1], 2: [1, 5], 3: [1, 3, 5], 4: [1, 2, 3, 5], 5: [1, 2, 3, 4, 5] };
    const fs = byCount[keys.length].map((f) => (hand === "R" ? f : 6 - f));
    const map = new Map(keys.map((m, j) => [m, fs[j]]));
    // Where each finger sits: on its key, or spread evenly between the fingers that have keys.
    const at: number[] = [];
    for (let f = 1; f <= 5; f++) {
      const hit = [...map].find(([, ff]) => ff === f);
      if (hit) at[f - 1] = hit[0];
    }
    for (let f = 1; f <= 5; f++)
      if (at[f - 1] === undefined) {
        const lo = [...Array(f - 1).keys()].reverse().find((x) => at[x] !== undefined);
        const hi = [...Array(5).keys()].slice(f).find((x) => at[x] !== undefined);
        const wl = lo !== undefined ? whiteIndex(at[lo]) : whiteIndex(at[hi!]) - (hi! - (f - 1)) * (hand === "R" ? 1 : -1);
        const wh = hi !== undefined ? whiteIndex(at[hi]) : wl + (f - 1 - lo!) * (hand === "R" ? 1 : -1);
        const t = lo !== undefined && hi !== undefined ? (f - 1 - lo) / (hi - lo) : 0;
        at[f - 1] = whiteMidi(Math.round(lo !== undefined && hi !== undefined ? wl + (wh - wl) * t : lo !== undefined ? wh : wl));
      }
    return { run: k, map, at };
  };
  groups.forEach((g, i) => {
    if (g.length >= 2) {
      const lo = Math.floor(whiteIndex(g[0].midi));
      const fingers = hand === "L" ? (g.length === 2 ? [5, 1] : g.length === 3 ? [5, 3, 1] : [5, 3, 2, 1]) : g.length === 2 ? [1, 5] : g.length === 3 ? [1, 3, 5] : [1, 2, 3, 5];
      const at = plainAt(lo, hand);
      g.forEach((n, j) => {
        const f = fingers[Math.min(j, fingers.length - 1)];
        at[f - 1] = n.midi;
      });
      g.forEach((n, j) => out.set(n.id, { finger: fingers[Math.min(j, fingers.length - 1)], base: lo, at: [...at] }));
      base = lo;
      stretch = null;
      return;
    }
    const n = g[0];
    if (stretch?.has(n.midi)) {
      out.set(n.id, { finger: stretch.get(n.midi)!, base: base!, at: stretchAt });
      return;
    }
    if (!stretch && base !== null && fingerIn(n.midi, base, hand, n.flat) > 0) {
      const f = fingerIn(n.midi, base, hand, n.flat);
      out.set(n.id, { finger: f, base, at: onKey(plainAt(base, hand), f, n.midi) });
      return;
    }
    // Move: try every plain position containing this note, keep the one covering the longest run ahead.
    const w = whiteIndex(n.midi);
    let best = Math.floor(w) - 2;
    let bestRun = -1;
    let bestMove = Infinity;
    for (let b = Math.ceil(w - 4); b <= Math.floor(w); b++) {
      const r = run(i, b);
      const move = base === null ? Math.abs(b - (w - 2)) : Math.abs(b - base);
      if (r > bestRun || (r === bestRun && move < bestMove)) (best = b), (bestRun = r), (bestMove = move);
    }
    // A stretch over the octave wins only when it saves real moving around.
    const st = stretchFrom(i);
    if (st.run >= bestRun + 3 && st.map.size >= 3) {
      stretch = st.map;
      stretchAt = st.at;
      base = Math.floor(whiteIndex(Math.min(...st.map.keys())));
      out.set(n.id, { finger: st.map.get(n.midi)!, base, at: stretchAt });
      return;
    }
    stretch = null;
    base = best;
    const f = fingerIn(n.midi, best, hand, n.flat);
    out.set(n.id, { finger: f, base: best, at: onKey(plainAt(best, hand), f, n.midi) });
  });
  return out;
}

/** Fingering for a whole chart, both hands. */
export function fingerChart(notes: ChartNote[]): Map<number, Fingered> {
  const r = fingerHand(notes.filter((n) => n.hand === "R"), "R");
  const l = fingerHand(notes.filter((n) => n.hand === "L"), "L");
  return new Map([...r, ...l]);
}
