/*
 * Din tur · Your turn. The day's scene again, but you play yourself: the other person speaks,
 * and you answer each of your lines. The answer mode climbs with the weeks:
 *   week 1  pick   choose your line from three
 *   week 2  build  put your line together from its words
 *   week 3+ write  write your line yourself from what you want to say
 * Pure functions; the UI is in simple.tsx.
 */
import { buildIsRight, typedVerdict, type Day, type Line } from "./days";

export type Mode = "pick" | "build" | "write";
export const MODE_LABEL: Record<Mode, string> = { pick: "Choose what you say", build: "Put your answer together", write: "Write your answer" };

export function modeFor(week: number): Mode {
  return week <= 1 ? "pick" : week === 2 ? "build" : "write";
}

export type Turn = {
  /** Index of your line in the scene. */
  at: number;
  /** What was said just before (null when you speak first). */
  before: Line | null;
  /** Your line: what to say (no) and what it means (en). */
  you: Line;
};

/** Your turns in the scene, each with the line it answers. */
export function turns(day: Day): Turn[] {
  const L = day.scenario.lines;
  return L.flatMap((l, i) => (l.who === "Du" ? [{ at: i, before: i > 0 && L[i - 1].who !== "Du" ? L[i - 1] : null, you: l }] : []));
}

type Rng = () => number;
function shuffle<T>(xs: readonly T[], rng: Rng): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const norm = (s: string) => s.toLowerCase().replace(/[.,!?¿¡…"«»:;]/g, " ").replace(/\s+/g, " ").trim();

/**
 * Three options for a pick turn: your line plus two other things you say, from this scene first
 * (right words, wrong moment), then from other days. All different.
 */
export function pickOptions(day: Day, t: Turn, all: Day[], rng: Rng): string[] {
  const mine = new Set([norm(t.you.no)]);
  const pool = [...shuffle(turns(day).filter((x) => x.at !== t.at).map((x) => x.you.no), rng), ...shuffle(all.filter((d) => d.id !== day.id).flatMap((d) => turns(d).map((x) => x.you.no)), rng)];
  const out: string[] = [];
  for (const o of pool) {
    if (out.length === 2) break;
    if (mine.has(norm(o))) continue;
    mine.add(norm(o));
    out.push(o);
  }
  return shuffle([t.you.no, ...out], rng);
}

/** Tiles for a build turn: the line's words, punctuation kept off, in a shuffled order. */
export function buildTiles(t: Turn, rng: Rng): string[] {
  const words = t.you.no.replace(/[.,!?…]/g, "").split(/\s+/).filter(Boolean);
  // Shuffle until the order differs from the answer (when it can).
  for (let i = 0; i < 10; i++) {
    const s = shuffle(words, rng);
    if (s.join(" ") !== words.join(" ") || words.length < 2) return s;
  }
  return words.slice().reverse();
}

export function buildRight(placed: string[], t: Turn): boolean {
  return buildIsRight(placed, t.you.no);
}

/** Word-level edit distance. */
function wordDistance(a: string[], b: string[]): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

export type WriteVerdict = "right" | "nordic" | "close" | "wrong";

/**
 * Grade a written answer against your line. Right (or right but for æ/ø/å) when it matches;
 * close when it is off by about one word in five (shown as "almost", with the exact line; not counted right);
 * otherwise wrong, and the line is shown.
 */
export function writeVerdict(given: string, t: Turn): WriteVerdict {
  if (!norm(given)) return "wrong";
  const v = typedVerdict(given, { answer: t.you.no, alt: t.you.alt });
  if (v !== "wrong") return v;
  const a = norm(given).split(" ");
  // A dropped or added "ikke" flips the meaning: never "close".
  const neg = (w: string[]) => w.some((x) => x === "ikke" || x === "ikkje" || x === "aldri");
  return [t.you.no, ...(t.you.alt ?? [])].some((line) => {
    const b = norm(line).split(" ");
    // About one slip per five words; a line under three words has to be exact (else any one word is "close").
    return b.length >= 3 && neg(a) === neg(b) && wordDistance(a, b) <= Math.max(1, Math.floor(b.length / 5));
  })
    ? "close"
    : "wrong";
}
