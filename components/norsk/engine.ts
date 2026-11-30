/*
 * Pure logic for the Norwegian tutor: answer checking, session building and spaced repetition.
 * No React and no browser APIs, so it can be tested in Node.
 */
import type { Card, Lesson, Unit } from "./content";

/* ---------- answer checking ---------- */

/** Lowercase, drop punctuation, collapse whitespace. Keeps æ ø å. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFC")
    .replace(/[.,!?;:"'’‘“”«»()\-–—…]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Fold æ ø å to ASCII, for spotting answers that are right apart from the special letters. */
export function foldNordic(s: string): string {
  return s
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .replace(/aa/g, "a")
    .replace(/oe/g, "o")
    .replace(/ae/g, "a");
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export type Verdict =
  /** exactly right, ignoring case and punctuation */
  | { kind: "correct"; matched: string }
  /** right except for æ/ø/å, which were typed as ASCII */
  | { kind: "letters"; matched: string }
  /** one small typo in an answer long enough that it's clearly not a different word */
  | { kind: "typo"; matched: string }
  | { kind: "wrong"; matched: string };

/** Every Norwegian answer accepted for a card when typing. */
export function accepted(card: Card): string[] {
  return [card.no, ...(card.alt ?? [])];
}

/**
 * Answers accepted when speaking: for dialect cards also the standard Bokmål, because speech
 * recognition writes what it hears in standard spelling ("æ e" comes back as "jeg er").
 */
export function spokenAccepted(card: Card): string[] {
  return card.std ? [...accepted(card), card.std] : accepted(card);
}

export function checkTyped(input: string, card: Card): Verdict {
  const got = normalize(input);
  const answers = accepted(card);
  for (const a of answers) if (normalize(a) === got) return { kind: "correct", matched: a };
  if (!got) return { kind: "wrong", matched: card.no };
  for (const a of answers) if (foldNordic(normalize(a)) === foldNordic(got)) return { kind: "letters", matched: a };
  for (const a of answers) {
    const n = normalize(a);
    if (n.length >= 6 && levenshtein(n, got) === 1) return { kind: "typo", matched: a };
  }
  return { kind: "wrong", matched: card.no };
}

/* ---------- speaking ---------- */

/** Speech recognizers write numbers as digits ("Jeg klatrer 3 ganger"); spell them out to compare. */
const NUMBER_WORDS = [
  "null", "en", "to", "tre", "fire", "fem", "seks", "sju", "åtte", "ni", "ti",
  "elleve", "tolv", "tretten", "fjorten", "femten", "seksten", "sytten", "atten", "nitten", "tjue",
];

function normalizeSpoken(s: string): string {
  return foldNordic(
    normalize(s)
      .replace(/\b(\d+)\b/g, (d) => NUMBER_WORDS[Number(d)] ?? d)
      .replace(/\bsyv\b/g, "sju")
      .replace(/\bett\b/g, "en"),
  );
}

/**
 * How close something heard by speech recognition is to the card, from 0 to 1. Takes every
 * alternative the recognizer offered and keeps the best, since its first guess for a learner's
 * accent is often not its only one.
 */
export function spokenScore(heard: string | string[], card: Card): number {
  const guesses = (Array.isArray(heard) ? heard : [heard]).map(normalizeSpoken);
  let best = 0;
  for (const a of spokenAccepted(card)) {
    const n = normalizeSpoken(a);
    for (const h of guesses) {
      const len = Math.max(n.length, h.length) || 1;
      best = Math.max(best, 1 - levenshtein(n, h) / len);
    }
  }
  return best;
}

/**
 * True when the learner said exactly the right words in the wrong order, the signature mistake of
 * English speakers ("I morgen vi drar" for "I morgen drar vi").
 */
export function wordOrderSlip(heard: string | string[], card: Card): boolean {
  const bag = (s: string) => normalizeSpoken(s).split(" ").sort().join(" ");
  const answers = spokenAccepted(card).map(normalizeSpoken);
  const guesses = (Array.isArray(heard) ? heard : [heard]).map(normalizeSpoken);
  // If any guess is an accepted answer (some cards accept two word orders), nothing is wrong.
  if (guesses.some((h) => answers.includes(h))) return false;
  return guesses.some((h) => answers.some((a) => bag(h) === bag(a)));
}

/** At or above this score a spoken answer counts as right. */
export const SPEAK_PASS = 0.8;
/** Attempts per speaking step before it's marked wrong and the answer is shown. */
export const SPEAK_TRIES = 3;

/* ---------- sentence building ---------- */

/** Tiles for the build-a-sentence exercise: the words without punctuation, first letter kept as written. */
export function tokens(no: string): string[] {
  return no
    .replace(/[.,!?;:]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function canBuild(card: Card): boolean {
  const n = tokens(card.no).length;
  return n >= 3 && n <= 9;
}

export function checkBuilt(words: string[], card: Card): boolean {
  const got = normalize(words.join(" "));
  return accepted(card).some((a) => normalize(a) === got);
}

/* ---------- randomness ---------- */

export type Rng = () => number;

/** Small seeded PRNG, so tests and sessions are reproducible. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(xs: readonly T[], rng: Rng): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- steps ---------- */

export type Step =
  | { kind: "intro"; card: Card }
  /** see English, pick the Norwegian */
  | { kind: "pickNo"; card: Card; options: string[] }
  /** see Norwegian, pick the English */
  | { kind: "pickEn"; card: Card; options: string[] }
  /** hear Norwegian, pick what was said (falls back to pickEn when there is no Norwegian voice) */
  | { kind: "listen"; card: Card; options: string[]; fallback: string[] }
  | { kind: "type"; card: Card }
  /** see English (or, for a dialogue card, hear what someone says), say the Norwegian out loud */
  | { kind: "speak"; card: Card }
  /** dialogue: hear what someone says, pick the right reply */
  | { kind: "respond"; card: Card; options: string[] }
  | { kind: "build"; card: Card; tiles: string[] };

export function isQuestion(s: Step): boolean {
  return s.kind !== "intro";
}

/** Up to n−1 distractors drawn from the pool, never equal (after normalizing) to the answer. */
function optionsFor(answer: string, pool: string[], n: number, rng: Rng): string[] {
  const key = normalize(answer);
  const seen = new Set([key]);
  const others: string[] = [];
  for (const p of shuffle(pool, rng)) {
    const k = normalize(p);
    if (seen.has(k)) continue;
    seen.add(k);
    others.push(p);
    if (others.length === n - 1) break;
  }
  return shuffle([answer, ...others], rng);
}

export type Pools = { no: string[]; en: string[] };

export function poolsFrom(cards: Card[]): Pools {
  return { no: cards.map((c) => c.no), en: cards.map((c) => c.en) };
}

export function makeStep(kind: Step["kind"], card: Card, pools: Pools, rng: Rng): Step {
  switch (kind) {
    case "intro":
      return { kind, card };
    case "pickNo":
    case "respond":
      return { kind, card, options: optionsFor(card.no, pools.no, 4, rng) };
    case "pickEn":
      return { kind, card, options: optionsFor(card.en, pools.en, 4, rng) };
    case "listen":
      return {
        kind,
        card,
        options: optionsFor(card.no, pools.no, 4, rng),
        fallback: optionsFor(card.en, pools.en, 4, rng),
      };
    case "type":
    case "speak":
      return { kind, card };
    case "build": {
      const own = tokens(card.no);
      const ownKeys = new Set(own.map((t) => t.toLowerCase()));
      const extra = shuffle(
        pools.no.flatMap(tokens).filter((t) => !ownKeys.has(t.toLowerCase())),
        rng,
      );
      const distract = [...new Set(extra.map((t) => t.toLowerCase()))].slice(0, own.length > 5 ? 2 : 1);
      return { kind, card, tiles: shuffle([...own, ...distract], rng) };
    }
  }
}

/** The production exercise for a card: build it from tiles if it's a sentence, otherwise type it. */
function produce(card: Card): Step["kind"] {
  return canBuild(card) ? "build" : "type";
}

/**
 * A lesson, Babbel-style: introduce cards in groups of three and check recognition straight away,
 * then a mixed round at the end that asks you to produce every card yourself.
 * With `speak`, every other reading check in that round becomes "say it out loud".
 * Dialogue cards (with a `cue`) are practised as replies to what the other person says.
 * `pools` supplies distractors; pass the whole unit so short lessons still get four options.
 */
/** Most questions a lesson or review session asks (introductions don't count; retries come on top, at most one each). */
export const MAX_QUESTIONS = 25;

export function lessonSteps(lesson: Lesson, pools: Pools, rng: Rng, speak = false): Step[] {
  const cards = lesson.cards;
  // Every card is produced once (type, build, or a spoken/picked reply for dialogue cards).
  // Then, while the budget allows: the reply for dialogue cards, recognition right after the
  // introduction, and a listening / speaking check.
  const budget = Math.max(MAX_QUESTIONS, cards.length);
  let left = budget - cards.length;
  const reply = new Set<number>();
  const recog = new Set<number>();
  cards.forEach((c, i) => {
    if (c.cue && left > 0) (reply.add(i), left--);
  });
  // Spread the optional slots across the lesson rather than front-loading them.
  const order = shuffle(cards.map((_, i) => i), rng);
  const plain = order.filter((i) => !cards[i].cue);
  const extra = new Map<number, Step["kind"]>();
  // Speaking is what conversation needs most, so when it's on, a third of the cards get a spoken check first.
  if (speak) for (const i of plain.slice(0, Math.ceil(plain.length / 3))) if (left > 0) (extra.set(i, "speak"), left--);
  for (const i of order) if (left > 0) (recog.add(i), left--);
  plain.forEach((i, n) => {
    if (left > 0 && !extra.has(i)) (extra.set(i, n % 2 === 0 ? "listen" : speak ? "speak" : "pickEn"), left--);
  });

  const steps: Step[] = [];
  for (let i = 0; i < cards.length; i += 3) {
    const group = cards.slice(i, i + 3).map((c, k) => ({ c, k: i + k }));
    for (const { c } of group) steps.push(makeStep("intro", c, pools, rng));
    for (const { c, k } of shuffle(group, rng)) if (recog.has(k)) steps.push(makeStep("pickNo", c, pools, rng));
  }
  const final: Step[] = [];
  cards.forEach((c, i) => {
    final.push(makeStep(produce(c), c, pools, rng));
    // Dialogue cards are practised as replies: answer out loud, or pick the right answer.
    if (reply.has(i)) final.push(makeStep(speak && i % 2 === 1 ? "speak" : "respond", c, pools, rng));
    else if (extra.has(i)) final.push(makeStep(extra.get(i)!, c, pools, rng));
  });
  // Shuffle the final round, but never put two steps for the same card next to each other.
  let mixed = shuffle(final, rng);
  for (let tries = 0; tries < 20 && hasAdjacentRepeat(mixed); tries++) mixed = shuffle(final, rng);
  return [...steps, ...mixed];
}

function hasAdjacentRepeat(steps: Step[]): boolean {
  for (let i = 1; i < steps.length; i++) if (steps[i].card.no === steps[i - 1].card.no) return true;
  return false;
}

/** A review session: one production exercise per due card, a listening check on every third, and (with `speak`) a speaking check on every third. */
export function reviewSteps(cards: Card[], poolsFor: (c: Card) => Pools, rng: Rng, speak = false): Step[] {
  const steps: Step[] = [];
  shuffle(cards, rng).forEach((c, i) => {
    if (steps.length >= MAX_QUESTIONS) return;
    steps.push(makeStep(produce(c), c, poolsFor(c), rng));
    if (steps.length >= MAX_QUESTIONS) return;
    if (c.cue && i % 2 === 0) steps.push(makeStep("respond", c, poolsFor(c), rng));
    else if (i % 3 === 2) steps.push(makeStep("listen", c, poolsFor(c), rng));
    else if (speak && i % 3 === 1) steps.push(makeStep("speak", c, poolsFor(c), rng));
  });
  return steps;
}

/** A wrong answer comes back later in the session, but each step only up to this many extra times. */
export const MAX_RETRIES = 1;

/* ---------- spaced repetition (Leitner boxes) ---------- */

export const DAY = 24 * 60 * 60 * 1000;
/** Days until the next review, by box. Box 0 means "due now". */
export const INTERVALS = [0, 1, 3, 7, 16, 35, 90];
export const MAX_BOX = INTERVALS.length - 1;

export type CardState = { box: number; due: number; right: number; wrong: number };

export function fresh(now: number): CardState {
  return { box: 0, due: now, right: 0, wrong: 0 };
}

/**
 * Record one answer. A right answer moves the card up a box (a longer wait), a wrong one sends it
 * back to box 0, due now. Seeing a card answered right twice in one session doesn't double-promote
 * it: only an answer made while it's due moves it up.
 */
export function grade(s: CardState | undefined, correct: boolean, now: number): CardState {
  const cur = s ?? fresh(now);
  if (!correct) return { box: 0, due: now, right: cur.right, wrong: cur.wrong + 1 };
  if (cur.due > now) return { ...cur, right: cur.right + 1 };
  const box = Math.min(cur.box + 1, MAX_BOX);
  return { box, due: now + INTERVALS[box] * DAY, right: cur.right + 1, wrong: cur.wrong };
}

export function isDue(s: CardState | undefined, now: number): boolean {
  return !!s && s.due <= now;
}

/* ---------- progress ---------- */

export type Progress = {
  v: 1;
  cards: Record<string, CardState>;
  lessons: Record<string, { best: number; times: number; at: number }>;
  xp: number;
  streak: { day: string; count: number };
};

export function emptyProgress(): Progress {
  return { v: 1, cards: {}, lessons: {}, xp: 0, streak: { day: "", count: 0 } };
}

export function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Practising on consecutive days grows the streak; skipping a day resets it to 1. */
export function bumpStreak(st: Progress["streak"], now: number): Progress["streak"] {
  const today = dayKey(now);
  if (st.day === today) return st;
  const yesterday = dayKey(now - DAY);
  return { day: today, count: st.day === yesterday ? st.count + 1 : 1 };
}

/** Parse saved progress, falling back to empty for anything missing or malformed. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return emptyProgress();
  try {
    const p = JSON.parse(raw);
    if (!p || p.v !== 1 || typeof p.cards !== "object") return emptyProgress();
    return {
      v: 1,
      cards: p.cards ?? {},
      lessons: p.lessons ?? {},
      xp: Number(p.xp) || 0,
      streak: p.streak && typeof p.streak.day === "string" ? p.streak : { day: "", count: 0 },
    };
  } catch {
    return emptyProgress();
  }
}

/* ---------- unlocking ---------- */

/** Whether a unit is open, and how far along its prerequisites are. Units without `requires` are always open. */
export function unitLock(unit: Unit, units: Unit[], lessonsDone: Record<string, unknown>): { open: boolean; done: number; total: number; names: string[] } {
  const reqs = units.filter((u) => unit.requires?.includes(u.id));
  const lessons = reqs.flatMap((u) => u.lessons);
  const done = lessons.filter((l) => lessonsDone[l.id]).length;
  return { open: done === lessons.length, done, total: lessons.length, names: reqs.map((u) => u.en) };
}

/* ---------- sentence maps ---------- */

export type MapRole = "S" | "V" | "N" | "C" | "K" | "X" | "R" | "O" | "M";
export type MapChunk = { text: string; role: MapRole } | { sep: true };

/** Parse "[S:Jeg] [V:vet] | [C:at] …" into chunks. Throws on anything malformed. */
export function parseMap(map: string): MapChunk[] {
  const out: MapChunk[] = [];
  const re = /\s*(\||\[([SVNCKXROM]):([^\]]+)\])/gy;
  let m: RegExpExecArray | null;
  let at = 0;
  while ((m = re.exec(map))) {
    out.push(m[1] === "|" ? { sep: true } : { text: m[3], role: m[2] as MapRole });
    at = re.lastIndex;
  }
  if (map.slice(at).trim()) throw new Error(`bad sentence map near "${map.slice(at)}"`);
  return out;
}

/* ---------- lesson briefing ---------- */

/** Split a lesson tip into separate points, one sentence each, for the "before you start" screen. */
export function tipPoints(tip: string): string[] {
  return tip
    .split(/(?<=[.!?])\s+(?=[A-ZÆØÅ'"(])/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Up to n example cards to show before a lesson: sentences with a structure map first, then the rest in order. */
export function briefExamples(lesson: Lesson, n = 3): Card[] {
  const mapped = lesson.cards.filter((c) => c.map);
  const rest = lesson.cards.filter((c) => !c.map);
  return [...mapped, ...rest].slice(0, n);
}
