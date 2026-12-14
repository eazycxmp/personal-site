/*
 * Español: pure logic. Conjugation, answer checking, quiz building and saved progress.
 * No React and no browser APIs here, so it can be tested on its own.
 */
import { STEPS, VERBS, PERSONS, PERSON_EN, SCENARIOS, type Verb, type Step, type Convo } from "./content";

/* ---------------- conjugation ---------------- */

const REGULAR_ENDINGS: Record<"ar" | "er" | "ir", [string, string, string, string, string]> = {
  ar: ["o", "as", "a", "amos", "an"],
  er: ["o", "es", "e", "emos", "en"],
  ir: ["o", "es", "e", "imos", "en"],
};

/** Present tense for yo, tú, él, nosotros, ellos. Uses the verb's own forms when it's irregular. */
export function conjugate(v: Verb): [string, string, string, string, string] {
  if (v.forms) return v.forms;
  const end = v.inf.slice(-2) as "ar" | "er" | "ir";
  const stem = v.inf.slice(0, -2);
  const e = REGULAR_ENDINGS[end];
  if (!e) throw new Error(`Not a Spanish infinitive: ${v.inf}`);
  return e.map((x) => stem + x) as [string, string, string, string, string];
}

/** The 10 verbs in group g (0-4). */
export const verbGroup = (g: number) => VERBS.slice(g * 10, g * 10 + 10);

/* ---------------- answer checking ---------------- */

/** Lowercase, no accents, no punctuation, single spaces. "¿Cómo estás?" → "como estas". Keeps ñ: "año" is not "ano". */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/ñ/g, "\u0001")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u0001/g, "ñ")
    .replace(/[^a-z0-9ñ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type Grade = "right" | "accent" | "wrong";

/**
 * Grade a typed answer. "right": exact, ignoring case and punctuation. "accent": right except a
 * missing or wrong accent (counts, with a nudge). Otherwise "wrong". No typo tolerance: in Spanish
 * one letter is often the whole point (hablo / habla).
 */
export function grade(typed: string, want: string): Grade {
  const flat = (x: string) => x.toLowerCase().replace(/[¿?¡!.,]/g, " ").replace(/\s+/g, " ").trim();
  if (flat(typed) && flat(typed) === flat(want)) return "right";
  const nt = norm(typed);
  if (nt && nt === norm(want)) return "accent";
  return "wrong";
}

export const counts = (g: Grade) => g !== "wrong";

/**
 * How close a spoken take is to the target, 0-1, by words in order. Speech recognition drops
 * accents and punctuation, so compare normalized words.
 */
export function speechScore(heard: string, want: string): number {
  const h = norm(heard).split(" ").filter(Boolean);
  const w = norm(want).split(" ").filter(Boolean);
  if (!w.length) return 0;
  // Longest common subsequence of words, over the target's length.
  const dp: number[][] = Array.from({ length: h.length + 1 }, () => new Array(w.length + 1).fill(0));
  for (let i = 1; i <= h.length; i++)
    for (let j = 1; j <= w.length; j++)
      dp[i][j] = h[i - 1] === w[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[h.length][w.length] / w.length;
}

/* ---------------- random ---------------- */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(xs: readonly T[], rnd: () => number): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** n distinct items from xs that aren't `not` (compared normalized). */
function pickOthers(xs: readonly string[], not: string, n: number, rnd: () => number): string[] {
  const seen = new Set([norm(not)]);
  const out: string[] = [];
  for (const x of shuffle(xs, rnd)) {
    const k = norm(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
    if (out.length === n) break;
  }
  return out;
}

/* ---------------- quizzes ---------------- */

/** A multiple-choice question. `options` already contains `answer`, shuffled. */
export type MCQ = { prompt: string; sub?: string; answer: string; options: string[]; speak?: string };

/** A step's quiz: its grammar questions plus word and phrase questions, ~10 in all. */
export function stepQuiz(step: Step, seed: number): MCQ[] {
  const rnd = mulberry32(seed);
  const qs: MCQ[] = step.quiz.map((q) => ({ prompt: q.q, answer: q.answer, options: shuffle([q.answer, ...q.wrong], rnd) }));
  const words = shuffle(step.words, rnd).slice(0, 4);
  const allEn = step.words.map((w) => w.en);
  const allEs = step.words.map((w) => w.es);
  words.forEach((w, i) => {
    if (i % 2 === 0) {
      qs.push({ prompt: w.es, sub: "What does it mean?", answer: w.en, options: shuffle([w.en, ...pickOthers(allEn, w.en, 2, rnd)], rnd), speak: w.es });
    } else {
      qs.push({ prompt: w.en, sub: "How do you say it?", answer: w.es, options: shuffle([w.es, ...pickOthers(allEs, w.es, 2, rnd)], rnd) });
    }
  });
  const ph = shuffle(step.phrases, rnd).slice(0, 2);
  for (const p of ph) {
    qs.push({ prompt: p.en, sub: "Pick the Spanish", answer: p.es, options: shuffle([p.es, ...pickOthers(step.phrases.map((x) => x.es), p.es, 2, rnd)], rnd) });
  }
  return shuffle(qs, rnd);
}

/** Pass mark for a step quiz. */
export const PASS = 0.8;

/** One verb drill question: type the form for a person. */
export type VerbQ = { verb: Verb; person: number; answer: string };

/**
 * A verb round: `n` questions over the given verbs, weighted to the ones you know least
 * (lower box = more likely). Never the same verb twice in a row.
 */
export function verbRound(verbs: Verb[], boxes: Record<string, number>, n: number, seed: number): VerbQ[] {
  const rnd = mulberry32(seed);
  const out: VerbQ[] = [];
  let last = "";
  for (let i = 0; i < n; i++) {
    const pool = verbs.filter((v) => v.inf !== last || verbs.length === 1);
    const w = pool.map((v) => 1 / (1 + (boxes[v.inf] ?? 0)));
    let r = rnd() * w.reduce((a, b) => a + b, 0);
    let k = 0;
    while (k < pool.length - 1 && (r -= w[k]) > 0) k++;
    const verb = pool[k];
    const person = Math.floor(rnd() * PERSONS.length);
    out.push({ verb, person, answer: conjugate(verb)[person] });
    last = verb.inf;
  }
  return out;
}

/** A verb is "known" once its box reaches this. */
export const KNOWN_BOX = 3;
export const bumpBox = (box: number | undefined, ok: boolean) => (ok ? Math.min(5, (box ?? 0) + 1) : Math.max(0, (box ?? 0) - 1));

/** "Your turn" in a conversation: for each of your lines, pick it from 3 options. */
export function convoTurns(convo: Convo, seed: number): MCQ[] {
  const rnd = mulberry32(seed);
  const scenario = SCENARIOS.find((s) => s.convos.includes(convo))!;
  // Wrong options: your lines from other conversations in the same scenario, closest level first.
  const others = scenario.convos
    .filter((c) => c !== convo)
    .sort((a, b) => Math.abs(a.level - convo.level) - Math.abs(b.level - convo.level))
    .flatMap((c) => c.lines.filter((l) => l.you).map((l) => l.es));
  const near = others.slice(0, 8);
  const qs: MCQ[] = [];
  convo.lines.forEach((l, i) => {
    if (!l.you) return;
    const before = convo.lines[i - 1];
    qs.push({
      prompt: l.en,
      sub: before && !before.you ? `${before.who}: ${before.es}` : "You start.",
      speak: before && !before.you ? before.es : undefined,
      answer: l.es,
      options: shuffle([l.es, ...pickOthers(near.length >= 2 ? near : others, l.es, 2, rnd)], rnd),
    });
  });
  return qs;
}

/* ---------------- progress ---------------- */

export type Progress = {
  /** Steps passed (1-3). */
  steps: number[];
  /** Best quiz score per step, 0-1. */
  stepBest: Record<string, number>;
  /** Verb infinitive → box 0-5. */
  verbs: Record<string, number>;
  /** Conversation id → done. */
  convos: Record<string, boolean>;
  /** Day key (YYYY-MM-DD) → items practised that day, for the streak. */
  days: Record<string, number>;
};

export const EMPTY: Progress = { steps: [], stepBest: {}, verbs: {}, convos: {}, days: {} };

/** Read saved progress, dropping anything malformed rather than crashing on it. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return { ...EMPTY };
  try {
    const o = JSON.parse(raw) as Partial<Progress>;
    const obj = (x: unknown) => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
    const nums = (x: unknown) => Object.fromEntries(Object.entries(obj(x)).filter(([, v]) => typeof v === "number" && isFinite(v))) as Record<string, number>;
    return {
      steps: Array.isArray(o.steps) ? o.steps.filter((n): n is number => n === 1 || n === 2 || n === 3) : [],
      stepBest: nums(o.stepBest),
      verbs: nums(o.verbs),
      convos: Object.fromEntries(Object.entries(obj(o.convos)).filter(([, v]) => v === true)) as Record<string, boolean>,
      days: nums(o.days),
    };
  } catch {
    return { ...EMPTY };
  }
}

/** A step is open when every step before it is passed. */
export const stepOpen = (p: Progress, n: number) => STEPS.filter((s) => s.n < n).every((s) => p.steps.includes(s.n));
/** "Start" is unlocked once all three steps are passed. */
export const started = (p: Progress) => STEPS.every((s) => p.steps.includes(s.n));
/** A conversation is open when the one before it in its scenario is done. */
export function convoOpen(p: Progress, scenarioId: string, idx: number): boolean {
  const s = SCENARIOS.find((x) => x.id === scenarioId);
  if (!s) return false;
  return idx === 0 || !!p.convos[s.convos[idx - 1].id];
}

export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Days in a row with practice, ending today (or yesterday, if today has none yet). */
export function streak(days: Record<string, number>, now: number): number {
  // Step back by calendar day (not 24h), so a daylight-saving change can't skip or repeat a day.
  const d = new Date(now);
  const back = () => d.setDate(d.getDate() - 1);
  if (!days[dayKey(d.getTime())]) back();
  let n = 0;
  while (days[dayKey(d.getTime())]) {
    n++;
    back();
  }
  return n;
}

export const tick = (p: Progress, now: number, by = 1): Progress => ({ ...p, days: { ...p.days, [dayKey(now)]: (p.days[dayKey(now)] ?? 0) + by } });

export { PERSONS, PERSON_EN };
