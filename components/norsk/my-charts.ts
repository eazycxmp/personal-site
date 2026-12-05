/*
 * My charts: every verb and noun from the lessons you've reached, plus words you add yourself,
 * as conjugation and form charts. You study them, or practise a batch of rows by typing; each
 * row remembers how you did (a streak), and the weakest rows come up first.
 * All of it lives in this browser: norsk:my-words (your own words), norsk:chart-stats (results).
 */
import type { Day, DayProgress, Gender, Noun } from "./days";
import type { ChartVerb } from "./fill";

export type Source = { kind: "course"; week: number; day: number } | { kind: "mine" };
export type VerbRow = { key: string; verb: ChartVerb; src: Source };
export type NounRow = { key: string; noun: Noun; src: Source };

export const verbKey = (inf: string) => `v:${inf}`;
export const nounKey = (indef: string) => `n:${indef}`;

/** Days you've reached: finished, plus the one you're on. */
export function reachedDays(days: Day[], p: DayProgress): Day[] {
  return days.filter((d) => p.completed[d.id] || d.id === p.current).sort((a, b) => a.day - b.day);
}

/** The verbs and nouns of the days you've reached, each once, tagged with where it first came up. */
export function metWords(days: Day[], p: DayProgress, verbOf: (inf: string) => ChartVerb | undefined): { verbs: VerbRow[]; nouns: NounRow[] } {
  const verbs = new Map<string, VerbRow>();
  const nouns = new Map<string, NounRow>();
  for (const d of reachedDays(days, p)) {
    for (const dv of d.verbs) {
      const v = verbOf(dv.inf);
      const key = verbKey(dv.inf);
      if (v && !verbs.has(key)) verbs.set(key, { key, verb: v, src: { kind: "course", week: d.week, day: d.day } });
    }
    for (const n of d.nouns) {
      const key = nounKey(n.indef);
      if (!nouns.has(key)) nouns.set(key, { key, noun: n, src: { kind: "course", week: d.week, day: d.day } });
    }
  }
  return { verbs: [...verbs.values()], nouns: [...nouns.values()] };
}

/* ---------- your own words ---------- */

export const MY_WORDS_STORE = "norsk:my-words";
export type MyWords = { verbs: ChartVerb[]; nouns: Noun[] };
export const EMPTY_WORDS: MyWords = { verbs: [], nouns: [] };

const WORD = /^[a-zæøåéèêóòôüäö]+(-[a-zæøåéèêóòôüäö]+)*$/;
const GENDERS: Gender[] = ["en", "ei", "et"];

export type VerbInput = { inf: string; en: string; pres: string; past: string; perf: string };
export type NounInput = { gender: string; indef: string; en: string; def: string; plural: string; plural_def: string };

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Tidy a typed verb (drops a leading "å" and "har") and check it; errors are in plain English. */
export function cleanVerb(x: VerbInput): { verb?: ChartVerb; errors: string[] } {
  const errors: string[] = [];
  const inf = norm(x.inf).replace(/^å\s+/, "");
  const pres = norm(x.pres);
  const past = norm(x.past);
  const perf = norm(x.perf).replace(/^har\s+/, "");
  const en = x.en.trim().replace(/^to\s+/i, "");
  const fields: [string, string][] = [["infinitive", inf], ["present", pres], ["past", past], ["perfect", perf]];
  for (const [name, f] of fields) {
    if (!f) errors.push(`Fill in the ${name}.`);
    else if (!WORD.test(f)) errors.push(`The ${name} should be one Norwegian word ("${f}").`);
  }
  if (!en) errors.push("Add what it means in English.");
  return errors.length ? { errors } : { verb: { inf, pres, past, perf, en }, errors };
}

/**
 * Tidy a typed noun (drops a leading en/ei/et) and check it. Plurals are optional but go together.
 * An ei-word also accepts the -en form (boka / boken), as in the course.
 */
export function cleanNoun(x: NounInput): { noun?: Noun; errors: string[] } {
  const errors: string[] = [];
  const gender = norm(x.gender) as Gender;
  const indef = norm(x.indef).replace(/^(en|ei|et)\s+/, "");
  const def = norm(x.def);
  const plural = norm(x.plural);
  const plural_def = norm(x.plural_def);
  const en = x.en.trim();
  if (!GENDERS.includes(gender)) errors.push("Choose en, ei or et.");
  for (const [name, f] of [["noun", indef], ["“the …” form", def]] as const) {
    if (!f) errors.push(`Fill in the ${name}.`);
    else if (!WORD.test(f)) errors.push(`The ${name} should be one Norwegian word ("${f}").`);
  }
  if (!!plural !== !!plural_def) errors.push("Fill in both plurals, or neither (for a word with no plural).");
  for (const [name, f] of [["plural", plural], ["“the …s” form", plural_def]] as const) if (f && !WORD.test(f)) errors.push(`The ${name} should be one Norwegian word ("${f}").`);
  if (!en) errors.push("Add what it means in English.");
  if (errors.length) return { errors };
  const noun: Noun = { en, gender, indef, def, plural: plural || null, plural_def: plural_def || null, good: null };
  if (gender === "ei") {
    noun.alt_gender = "en";
    // jente → jenten, but a one-syllable -e word keeps its e: skje → skjeen.
    noun.def_alt = indef.endsWith("e") && /[aeiouyæøå]/.test(indef.slice(0, -1)) ? `${indef}n` : `${indef}en`;
  }
  return { noun, errors };
}

export function parseMyWords(raw: string | null): MyWords {
  try {
    const v = JSON.parse(raw ?? "null");
    if (!v || typeof v !== "object") return EMPTY_WORDS;
    const verbs = (Array.isArray(v.verbs) ? v.verbs : [])
      .map((x: any) => (x && typeof x === "object" ? cleanVerb({ inf: String(x.inf ?? ""), en: String(x.en ?? ""), pres: String(x.pres ?? ""), past: String(x.past ?? ""), perf: String(x.perf ?? "") }).verb : undefined))
      .filter(Boolean) as ChartVerb[];
    const nouns = (Array.isArray(v.nouns) ? v.nouns : [])
      .map((x: any) =>
        x && typeof x === "object"
          ? cleanNoun({ gender: String(x.gender ?? ""), indef: String(x.indef ?? ""), en: String(x.en ?? ""), def: String(x.def ?? ""), plural: String(x.plural ?? ""), plural_def: String(x.plural_def ?? "") }).noun
          : undefined,
      )
      .filter(Boolean) as Noun[];
    return { verbs, nouns };
  } catch {
    return EMPTY_WORDS;
  }
}

/** Add or replace (same infinitive / same noun). */
export function addVerb(w: MyWords, v: ChartVerb): MyWords {
  return { ...w, verbs: [...w.verbs.filter((x) => x.inf !== v.inf), v] };
}
export function addNoun(w: MyWords, n: Noun): MyWords {
  return { ...w, nouns: [...w.nouns.filter((x) => x.indef !== n.indef), n] };
}
export function removeWord(w: MyWords, key: string): MyWords {
  return { verbs: w.verbs.filter((v) => verbKey(v.inf) !== key), nouns: w.nouns.filter((n) => nounKey(n.indef) !== key) };
}

/** Course words and your own, one row per word; your own version wins if you added one the course has. */
export function allRows(met: { verbs: VerbRow[]; nouns: NounRow[] }, mine: MyWords): { verbs: VerbRow[]; nouns: NounRow[] } {
  const myVerbs: VerbRow[] = mine.verbs.map((v) => ({ key: verbKey(v.inf), verb: v, src: { kind: "mine" } }));
  const myNouns: NounRow[] = mine.nouns.map((n) => ({ key: nounKey(n.indef), noun: n, src: { kind: "mine" } }));
  const mv = new Set(myVerbs.map((r) => r.key));
  const mn = new Set(myNouns.map((r) => r.key));
  return { verbs: [...met.verbs.filter((r) => !mv.has(r.key)), ...myVerbs], nouns: [...met.nouns.filter((r) => !mn.has(r.key)), ...myNouns] };
}

/* ---------- results ---------- */

export const CHART_STATS = "norsk:chart-stats";
/** streak: rows filled in all right in a row (0 after a miss). */
export type RowStat = { right: number; wrong: number; streak: number; last: number };
export type ChartStats = Record<string, RowStat>;

export function parseStats(raw: string | null): ChartStats {
  try {
    const v = JSON.parse(raw ?? "{}");
    if (!v || typeof v !== "object") return {};
    const out: ChartStats = {};
    for (const [k, s] of Object.entries(v as Record<string, any>)) {
      if (/^[vn]:/.test(k) && s && [s.right, s.wrong, s.streak, s.last].every((n) => Number.isFinite(n) && n >= 0)) out[k] = { right: s.right, wrong: s.wrong, streak: s.streak, last: s.last };
    }
    return out;
  } catch {
    return {};
  }
}

/** One practice of a row: all its cells right on the first try, or not. */
export function record(stats: ChartStats, key: string, allRight: boolean, at: number): ChartStats {
  const s = stats[key] ?? { right: 0, wrong: 0, streak: 0, last: 0 };
  return { ...stats, [key]: allRight ? { right: s.right + 1, wrong: s.wrong, streak: s.streak + 1, last: at } : { right: s.right, wrong: s.wrong + 1, streak: 0, last: at } };
}

export type Strength = "new" | "weak" | "learning" | "known";
/** Known after 3 clean fills in a row; a miss makes it weak until you get it right again. */
export function strength(s: RowStat | undefined): Strength {
  if (!s) return "new";
  if (s.streak === 0) return "weak";
  return s.streak >= 3 ? "known" : "learning";
}
const RANK: Record<Strength, number> = { weak: 0, new: 1, learning: 2, known: 3 };

/** The next rows to practise: weak first, then new, then learning, then known; longest ago first within each. */
export function batch<R extends { key: string }>(rows: R[], stats: ChartStats, n = 8): R[] {
  return rows
    .map((r, i) => ({ r, i, s: stats[r.key] }))
    .sort((a, b) => RANK[strength(a.s)] - RANK[strength(b.s)] || (a.s?.last ?? 0) - (b.s?.last ?? 0) || a.i - b.i)
    .slice(0, n)
    .map((x) => x.r);
}
