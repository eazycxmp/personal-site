/*
 * Sjekk · the check-up. A short multiple-choice quiz across six areas (word order, verbs, I/me,
 * a/the, describing words, place words). It scores each area, names what you're struggling with,
 * and points you at the lessons that practise it. Pure functions; the UI is checkup-view.tsx.
 */
import type { Drill, Rng } from "./rules";
import { VERB_GROUPS, frame, framesFor, type Tense, type Verb } from "./verbs";
import type { Day, DayProgress } from "./days";

export type AreaId = "order" | "verbs" | "people" | "nouns" | "describe" | "places";
export type Area = { id: AreaId; emoji: string; title: string; en: string; rules: string[] };

/** The areas, in the order the quiz asks them. Every rule belongs to exactly one area; verbs have none. */
export const AREAS: Area[] = [
  { id: "order", emoji: "🔀", title: "Word order", en: "Where the words go: the verb second, where ikke goes", rules: ["v2", "ikke"] },
  { id: "verbs", emoji: "🏃", title: "Verbs", en: "The right form: now, yesterday, have done", rules: [] },
  { id: "people", emoji: "🧑", title: "I / me, he / him", en: "jeg or meg, han or ham, vi or oss", rules: ["pron-subj-obj"] },
  { id: "nouns", emoji: "📦", title: "“A” and “the”", en: "en bil, bilen, bilene, den store bilen", rules: ["noun-forms", "double-def"] },
  { id: "describe", emoji: "🎨", title: "Describing words", en: "stor, stort, store; god or godt", rules: ["adj-agree", "adj-vs-adv"] },
  { id: "places", emoji: "📍", title: "Place words", en: "hos, til, hjemme, hjem, på, i", rules: ["prep-place"] },
];
export const AREA_BY_ID = new Map(AREAS.map((a) => [a.id, a]));
/** Questions per area in a check-up. */
export const PER_AREA = 3;
/** An area scoring below this (fewer than 2 of 3) is one to work on. */
export const STRUGGLE = 2 / 3;

export type Question = {
  id: string;
  area: AreaId;
  rule_ids: string[];
  /** The Norwegian prompt, with ___ for a gap, or a question like "Which is right?". */
  prompt: string;
  en: string;
  options: string[];
  answer: string;
  /** Why a wrong option is wrong, when the content has it. */
  notes?: Record<string, string>;
  /** For verb questions: the verb's infinitive, to find lessons that use it. */
  verb?: string;
};

function shuffle<T>(xs: readonly T[], rng: Rng): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const areaOfRule = (rule: string) => AREAS.find((a) => a.rules.includes(rule))?.id;

/** Verbs a check-up asks about: every group but the modals (whose frames are few). */
const QUIZ_VERBS = VERB_GROUPS.filter((g) => g.id !== "modal").flatMap((g) => g.verbs.map((v) => ({ v, group: g.id })));

/** A gap question for one form of a verb, e.g. "I går ___ jeg middag." → spiste. */
export function verbQuestion(v: Verb, t: Tense, rng: Rng): Question {
  const f = frame(v, t);
  return {
    id: `verb:${v.inf}:${t}`,
    area: "verbs",
    rule_ids: [],
    prompt: `${f.before} ___ ${f.after}`,
    en: `Which form of “${v.inf}” (${v.en}) fits?`,
    options: shuffle([...new Set([v.inf, v.pres, v.past, v.perf])], rng),
    answer: v[t],
    verb: v.inf,
  };
}

function drillQuestion(d: Drill, rng: Rng): Question {
  return { id: d.id, area: areaOfRule(d.rule_ids[0])!, rule_ids: d.rule_ids, prompt: d.prompt, en: d.en, options: shuffle(d.options, rng), answer: d.answer, notes: d.wrong_notes };
}

/** `n` questions for one area, spread across its rules (or verb groups), skipping ids in `skip`. */
export function areaQuestions(area: AreaId, drills: Drill[], n: number, rng: Rng, skip: Set<string> = new Set()): Question[] {
  if (area === "verbs") {
    // Different verbs from different groups, different tenses.
    const out: Question[] = [];
    const groups = new Set<string>();
    const tenses: Tense[] = shuffle(["pres", "past", "perf"] as Tense[], rng);
    for (const { v, group } of shuffle(QUIZ_VERBS, rng)) {
      if (out.length >= n) break;
      if (groups.has(group) && groups.size < VERB_GROUPS.length - 1) continue;
      const fr = framesFor(v);
      const t = tenses.find((x) => fr.includes(x) && !out.some((q) => q.id.endsWith(`:${x}`))) ?? fr.find((x) => x !== "inf") ?? fr[0];
      const q = verbQuestion(v, t, rng);
      if (skip.has(q.id) || new Set(q.options).size < 3) continue;
      groups.add(group);
      out.push(q);
    }
    return out;
  }
  const rules = AREA_BY_ID.get(area)!.rules;
  const pools = rules.map((r) => shuffle(drills.filter((d) => d.rule_ids[0] === r && !skip.has(d.id)), rng));
  const out: Question[] = [];
  // Round-robin over the area's rules, starting with a random one.
  for (let k = Math.floor(rng() * rules.length), tries = 0; out.length < n && tries < n * rules.length * 4; k++, tries++) {
    const d = pools[k % rules.length].shift();
    if (d) out.push(drillQuestion(d, rng));
  }
  return out;
}

/** A whole check-up: PER_AREA questions from every area, mixed so no area comes twice in a row when avoidable. */
export function buildCheckup(drills: Drill[], rng: Rng, perArea = PER_AREA): Question[] {
  const byArea = AREAS.map((a) => areaQuestions(a.id, drills, perArea, rng));
  const out: Question[] = [];
  for (let round = 0; round < perArea; round++) {
    // Each round asks every area once; a round never starts with the area the last one ended on.
    const order = shuffle(AREAS.map((_, i) => i), rng);
    if (out.length && AREAS[order[0]].id === out[out.length - 1].area) [order[0], order[1]] = [order[1], order[0]];
    for (const i of order) if (byArea[i][round]) out.push(byArea[i][round]);
  }
  return out;
}

export type Answer = { id: string; area: AreaId; rule_ids: string[]; right: boolean; verb?: string };
export type AreaScore = { area: AreaId; right: number; total: number; pct: number };
export type Result = { at: number; right: number; total: number; areas: AreaScore[] };

/** Score a check-up: overall and per area, weakest area first (ties in quiz order). */
export function score(answers: Answer[], at: number): Result {
  const areas = AREAS.map((a) => {
    const xs = answers.filter((x) => x.area === a.id);
    const right = xs.filter((x) => x.right).length;
    return { area: a.id, right, total: xs.length, pct: xs.length ? right / xs.length : 1 };
  })
    .filter((s) => s.total > 0)
    .sort((a, b) => a.pct - b.pct || AREAS.findIndex((x) => x.id === a.area) - AREAS.findIndex((x) => x.id === b.area));
  const right = answers.filter((x) => x.right).length;
  return { at, right, total: answers.length, areas };
}

/** The areas to work on, weakest first. */
export function struggles(r: Result): AreaScore[] {
  return r.areas.filter((s) => s.right < s.total * STRUGGLE - 1e-9);
}

/** How much a day practises an area: its drills tagged with the area's rules, or (verbs) the missed verbs it uses. */
export function dayWeight(day: Day, area: AreaId, missedVerbs: string[] = []): number {
  if (area === "verbs") {
    const used = new Set(day.verbs.map((v) => v.inf.replace(/^å /, "")));
    return missedVerbs.filter((v) => used.has(v.replace(/^å /, ""))).length * 10 + day.verbs.length / 100;
  }
  const rules = AREA_BY_ID.get(area)!.rules;
  return day.drills.filter((d) => d.rule_ids.some((r) => rules.includes(r))).length;
}

export type LessonPick = { day: Day; open: boolean };

/**
 * Lessons to do for an area: the open lessons (done or current) that practise it most, then the next
 * locked one that does, so there's always somewhere to go. At most `n`.
 */
export function lessonsFor(area: AreaId, days: Day[], p: DayProgress, missedVerbs: string[] = [], n = 2): LessonPick[] {
  const isOpen = (d: Day) => !!p.completed[d.id] || d.id === p.current;
  const weighted = days.map((d) => ({ d, w: dayWeight(d, area, missedVerbs) })).filter((x) => x.w >= (area === "verbs" && missedVerbs.length ? 10 : 1));
  const open = weighted.filter((x) => isOpen(x.d)).sort((a, b) => b.w - a.w || a.d.day - b.d.day);
  const picks: LessonPick[] = open.slice(0, n).map((x) => ({ day: x.d, open: true }));
  if (picks.length < n) {
    const next = weighted.filter((x) => !isOpen(x.d)).sort((a, b) => a.d.day - b.d.day)[0];
    if (next) picks.push({ day: next.d, open: false });
  }
  return picks;
}

/* ---------- history ---------- */

export const CHECKUP_STORE = "norsk:checkup";
export type History = Result[];

export function parseHistory(raw: string | null): History {
  try {
    const v = JSON.parse(raw ?? "[]");
    return Array.isArray(v) ? v.filter((r) => r && typeof r.right === "number" && typeof r.total === "number" && Array.isArray(r.areas)) : [];
  } catch {
    return [];
  }
}

/** Keep the last 20 results. */
export function addResult(h: History, r: Result): History {
  return [...h, r].slice(-20);
}
