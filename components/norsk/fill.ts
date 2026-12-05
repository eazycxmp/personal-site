/*
 * Fill in and charts: the two typing steps after you've heard a lesson's scene.
 *   cloze(day): the scene again with the day's verbs and nouns blanked out where they appear in an
 *     inflected form (spiste, bilen, husene). Each blank shows the dictionary form as a hint (å spise,
 *     en bil), so you work out the form from the context, which is the point.
 *   verbRows / nounAnswers: the day's verbs as a conjugation chart and its nouns as a form chart,
 *     filled in by typing.
 * All grading goes through typedVerdict: case and end punctuation don't matter, and ae/oe/aa for
 * æ/ø/å count as right ("nordic").
 */
import { typedVerdict, type Day, type Noun, type TypedVerdict } from "./days";
import { VERB_GROUPS, formsOf, type Tense, type Verb } from "./verbs";

export const VERB_BY_INF = new Map<string, Verb>(VERB_GROUPS.flatMap((g) => g.verbs.map((v) => [v.inf, v] as const)));

export type Blank = { id: string; answer: string; alt: string[]; hint: string; kind: "verb" | "noun" };
export type ClozePart = string | Blank;
export type ClozeLine = { who: string; no: string; en: string; parts: ClozePart[] };
export const isBlank = (p: ClozePart): p is Blank => typeof p !== "string";

/** Most blanks in one scene: enough to work, few enough to stay a quick step. */
export const MAX_BLANKS = 12;
/** Below this, verbs from the rest of the course fill in. */
export const MIN_BLANKS = 8;

/** Splits a line into words (odd indexes) and everything between (even indexes). */
const WORD = /([A-Za-zÀ-ÖØ-öø-ÿ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿ]+)*)/;

type Target = { hint: string; kind: "verb" | "noun"; alt: string[] };

/** Every inflected form of the day's verbs and nouns, lower-cased, with what to show as the hint. */
export function targets(day: Day): Map<string, Target> {
  const out = new Map<string, Target>();
  addDay(day, out);
  return out;
}

/** Inflected forms of every verb in the course, for scenes where the day's own words are mostly in dictionary form. */
let ALL_VERBS: Map<string, Target> | null = null;
function allVerbTargets(): Map<string, Target> {
  if (ALL_VERBS) return ALL_VERBS;
  const out = new Map<string, Target>();
  for (const v of VERB_BY_INF.values()) addVerb(v, out);
  return (ALL_VERBS = out);
}

/**
 * Verb forms that are just as often another word (når = when, så = so, la = let, laget = the team,
 * sang = song, bad = bath). Blanking them would ask for a verb where the sentence has none.
 */
const AMBIGUOUS = new Set(["når", "så", "la", "laget", "sang", "bad"]);

function put(out: Map<string, Target>, form: string | null | undefined, t: Target, base: string) {
  if (!form || /\s/.test(form)) return;
  const k = form.toLowerCase();
  if (AMBIGUOUS.has(k)) return;
  if (k === base.toLowerCase() || out.has(k)) return; // the dictionary form itself would be a giveaway
  out.set(k, t);
}
function addVerb(v: Verb, out: Map<string, Target>) {
  for (const t of ["pres", "past", "perf"] as Tense[]) for (const f of formsOf(v, t)) put(out, f, { hint: `å ${v.inf}`, kind: "verb", alt: formsOf(v, t) }, v.inf);
}

function addDay(day: Day, out: Map<string, Target>) {
  const add = (form: string | null | undefined, t: Target, base: string) => put(out, form, t, base);
  for (const dv of day.verbs) {
    const v = VERB_BY_INF.get(dv.inf);
    if (v) addVerb(v, out);
  }
  for (const n of day.nouns) {
    const hint = `${n.gender} ${n.indef}`;
    const defs = [n.def, n.def_alt].filter(Boolean) as string[];
    for (const f of defs) add(f, { hint, kind: "noun", alt: defs }, n.indef);
    add(n.plural, { hint, kind: "noun", alt: [n.plural!] }, n.indef);
    add(n.plural_def, { hint, kind: "noun", alt: [n.plural_def!] }, n.indef);
  }
}

/**
 * The scene with blanks. Spread over the lines (one per line first, then a second where there's
 * room), different words before repeats, at most `max`. Deterministic, so a retry shows the same gaps.
 */
export function cloze(day: Day, max = MAX_BLANKS): ClozeLine[] {
  const own = targets(day);
  const all = allVerbTargets();
  const tg = (w: string) => own.get(w) ?? all.get(w);
  const lines = day.scenario.lines.map((l) => ({ l, tokens: l.no.split(WORD) }));
  const candsFrom = (m: Map<string, Target>) => lines.map(({ tokens }) => tokens.map((t, i) => (i % 2 && m.has(t.toLowerCase()) ? i : -1)).filter((i) => i >= 0));
  const chosen = lines.map(() => new Set<number>());
  const usedWords = new Set<string>();
  let n = 0;
  let cands = candsFrom(own);
  const pass = (perLine: number, distinct: boolean) => {
    for (let li = 0; li < lines.length && n < max; li++) {
      if (chosen[li].size >= perLine) continue;
      const i = cands[li].find((i) => !chosen[li].has(i) && (!distinct || !usedWords.has(lines[li].tokens[i].toLowerCase())));
      if (i === undefined) continue;
      chosen[li].add(i);
      usedWords.add(lines[li].tokens[i].toLowerCase());
      n++;
    }
  };
  pass(1, true);
  pass(2, true);
  // Too few of the day's own words in inflected form: top up with any verb the course knows.
  if (n < MIN_BLANKS) {
    const stop = max;
    max = Math.min(stop, MIN_BLANKS);
    cands = candsFrom(new Map([...all, ...own]));
    pass(1, true);
    pass(2, true);
    max = stop;
  }
  return lines.map(({ l, tokens }, li) => ({
    who: l.who,
    no: l.no,
    en: l.en,
    parts: tokens
      .map((t, i): ClozePart => {
        if (!chosen[li].has(i)) return t;
        const g = tg(t.toLowerCase())!;
        return { id: `${li}-${i}`, answer: t, alt: g.alt, hint: g.hint, kind: g.kind };
      })
      .filter((p) => p !== ""),
  }));
}

export type CellVerdict = TypedVerdict;
/** right and nordic both count; nordic means you typed ae/oe/aa and are shown the real spelling. */
export const counts = (v: CellVerdict) => v !== "wrong";

export function gradeBlank(b: Blank, given: string): CellVerdict {
  return typedVerdict(given, { answer: b.answer, alt: b.alt });
}

/* ---------- charts ---------- */

export const CHART_TENSES = ["pres", "past", "perf"] as const;
export type ChartTense = (typeof CHART_TENSES)[number];

export function verbRows(day: Day): Verb[] {
  return day.verbs.map((dv) => VERB_BY_INF.get(dv.inf)).filter((v): v is Verb => !!v);
}

/** What a chart row needs from a verb: the course's verbs and the learner's own both fit. */
export type ChartVerb = Pick<Verb, "inf" | "pres" | "past" | "perf" | "en" | "alt">;
export const chartForms = (v: ChartVerb, t: Tense): string[] => [v[t], ...(v.alt?.[t] ?? [])];

/** A perfect typed with its har (har spist) counts too. */
export function gradeVerb(v: ChartVerb, t: ChartTense, given: string): CellVerdict {
  const g = t === "perf" ? given.trim().replace(/^har\s+/i, "") : given;
  return typedVerdict(g, { answer: v[t], alt: chartForms(v, t) });
}

export const NOUN_COLS = ["gender", "def", "plural", "plural_def"] as const;
export type NounCol = (typeof NOUN_COLS)[number];

/** The accepted answers for a noun chart cell, or null when the noun has no such form (no plural). */
export function nounAnswers(n: Noun, c: NounCol): string[] | null {
  if (c === "gender") return [n.gender, ...(n.alt_gender ? [n.alt_gender] : [])];
  if (c === "def") return [n.def, ...(n.def_alt ? [n.def_alt] : [])];
  const f = c === "plural" ? n.plural : n.plural_def;
  return f ? [f] : null;
}

export function gradeNoun(n: Noun, c: NounCol, given: string): CellVerdict {
  const a = nounAnswers(n, c);
  if (!a) return "right";
  return typedVerdict(given, { answer: a[0], alt: a.slice(1) });
}
