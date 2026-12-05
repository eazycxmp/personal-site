/*
 * Daily lessons ("I dag · Today"): one real situation per day, with its sentence frames, verbs,
 * nouns, drills that combine them, and a role-play. Pure data types and functions, tested in Node.
 */
import { normalize, foldNordic, parseMap, type Rng } from "./engine";
import type { Card } from "./content";

export type Gender = "en" | "ei" | "et";
/** A line of a scene. `alt`: other ways to say a "Du" line that count as right when you write it. */
export type Line = { who: string; no: string; en: string; alt?: string[] };
export type Frame = { id: string; name: string; pattern: string; map: string; example: { no: string; en: string }; rule_ids: string[] };
export type DayVerb = { inf: string; frames: string[]; example: { no: string; en: string } };
export type Noun = {
  en: string;
  gender: Gender;
  alt_gender?: Gender;
  indef: string;
  def: string;
  def_alt?: string;
  plural: string | null;
  plural_def: string | null;
  good: string | null;
};
export type DayDrill =
  | { id: string; type: "pick"; prompt: string; en: string; options: string[]; answer: string; rule_ids: string[]; wrong_notes: Record<string, string> }
  | { id: string; type: "build"; en: string; tiles: string[]; answer: string; alt?: string[]; rule_ids: string[]; map?: string }
  | { id: string; type: "type"; en: string; answer: string; alt?: string[]; cue?: string; cueEn?: string; rule_ids: string[] };
export type Day = {
  id: string;
  day: number;
  week: number;
  title: string;
  en: string;
  reviewed?: boolean;
  scenario: { setting: string; lines: Line[] };
  frames: Frame[];
  verbs: DayVerb[];
  nouns: Noun[];
  drills: DayDrill[];
  talk: { title: string; role: string; opening: string; goals: string[] };
};

/** The noun-forms rule (gender, definite and plural endings). */
export const NOUN_FORMS = "noun-forms";

/** The steps of a day, in order. */
export const STEPS = ["scenario", "frames", "verbs", "nouns", "build", "talk", "done"] as const;
export type StepName = (typeof STEPS)[number];

/* ---------- checking answers ---------- */

/** Words of a sentence, ignoring case and punctuation. */
const words = (s: string) => normalize(s);

/** A build answer: the tiles the learner placed, joined, must read as the answer or an accepted alternative (punctuation aside). */
export function buildIsRight(placed: string[], answer: string, alt: string[] = []): boolean {
  const got = words(placed.join(" "));
  return [answer, ...alt].some((a) => words(a) === got);
}

export type TypedVerdict = "right" | "nordic" | "wrong";
/** A typed answer: exact (case/punctuation aside), or right apart from æ/ø/å, or wrong. */
export function typedVerdict(given: string, d: { answer: string; alt?: string[] }): TypedVerdict {
  const all = [d.answer, ...(d.alt ?? [])];
  const g = words(given);
  if (all.some((a) => words(a) === g)) return "right";
  if (all.some((a) => foldNordic(words(a)) === foldNordic(g))) return "nordic";
  return "wrong";
}

/* ---------- validation ---------- */

export type DayContext = { ruleIds: Set<string>; verbInfs: Set<string> };

/**
 * How long a day's scene may be. Scenes grow with the course so the later weeks are real,
 * longer back-and-forth conversations: 6–8 lines in weeks 1–3, up to 18 by the Bergen test.
 */
export function sceneLines(week: number): [number, number] {
  return week <= 3 ? [6, 8] : week === 4 ? [8, 10] : week <= 8 ? [10, 14] : week <= 12 ? [12, 16] : [12, 18];
}

/** Every problem with a day's content; empty when it's consistent. */
export function validateDay(d: Day, ctx: DayContext): string[] {
  const e: string[] = [];
  const at = (s: string) => e.push(`${d.id}: ${s}`);
  // Course days are day-NN; the job-interview lessons (outside the course) are iv-NN.
  const prefix = d.id.startsWith("iv-") ? "iv" : "day";
  if (!/^(day|iv)-\d{2,3}$/.test(d.id) || d.id !== `${prefix}-${String(d.day).padStart(2, "0")}`) at("id must be day-NN (or iv-NN) and match `day`");
  const [lo, hi] = sceneLines(d.week);
  if (d.scenario.lines.length < lo || d.scenario.lines.length > hi) at(`scenario has ${d.scenario.lines.length} lines (${lo}–${hi} in week ${d.week})`);
  if (d.frames.length < 3 || d.frames.length > 5) at(`${d.frames.length} frames (3–5)`);
  if (d.verbs.length < 8 || d.verbs.length > 10) at(`${d.verbs.length} verbs (8–10)`);
  if (d.nouns.length !== 20) at(`${d.nouns.length} nouns (20)`);
  const frameIds = new Set(d.frames.map((f) => f.id));
  for (const f of d.frames) {
    try {
      if (!parseMap(f.map).length) at(`frame ${f.id}: empty map`);
    } catch (x) {
      at(`frame ${f.id}: ${(x as Error).message}`);
    }
    for (const r of f.rule_ids) if (!ctx.ruleIds.has(r) && r !== NOUN_FORMS) at(`frame ${f.id}: unknown rule ${r}`);
  }
  for (const v of d.verbs) {
    if (!ctx.verbInfs.has(v.inf)) at(`verb ${v.inf} is not in verbs.ts`);
    for (const f of v.frames) if (!frameIds.has(f)) at(`verb ${v.inf}: unknown frame ${f}`);
  }
  for (const n of d.nouns) {
    const w = `noun ${n.indef}`;
    if (!["en", "ei", "et"].includes(n.gender)) at(`${w}: gender ${n.gender}`);
    if (n.gender === "ei") {
      if (n.alt_gender !== "en" || !n.def_alt) at(`${w}: ei-words need alt_gender "en" and def_alt`);
    } else if (n.alt_gender || n.def_alt) at(`${w}: alt_gender/def_alt only belong on ei-words`);
    if ((n.plural === null) !== (n.plural_def === null)) at(`${w}: plural and plural_def must both be set or both null`);
  }
  const ids = new Set<string>();
  for (const dr of d.drills) {
    if (ids.has(dr.id)) at(`duplicate drill ${dr.id}`);
    ids.add(dr.id);
    for (const r of dr.rule_ids) if (!ctx.ruleIds.has(r) && r !== NOUN_FORMS) at(`${dr.id}: unknown rule ${r}`);
    if (dr.type === "pick") {
      if (!dr.options.includes(dr.answer)) at(`${dr.id}: answer not in options`);
      if (new Set(dr.options).size !== dr.options.length) at(`${dr.id}: duplicate options`);
      for (const o of dr.options) if (o !== dr.answer && !dr.wrong_notes[o]) at(`${dr.id}: wrong option "${o}" has no wrong_notes`);
    }
    if (dr.type === "build") {
      if (!canBuildFrom(dr.tiles, dr.answer)) at(`${dr.id}: the tiles can't make the answer`);
      for (const a of dr.alt ?? []) if (!canBuildFrom(dr.tiles, a)) at(`${dr.id}: the tiles can't make the alternative "${a}"`);
      if (dr.map) {
        try {
          parseMap(dr.map);
        } catch (x) {
          at(`${dr.id}: ${(x as Error).message}`);
        }
      }
    }
  }
  return e;
}

/** The tiles that make the answer, in order (each used at most once), or null if it can't be made. */
export function buildOrder(tiles: string[], answer: string): number[] | null {
  const target = words(answer).split(" ");
  const pool = tiles.map((t) => words(t).split(" "));
  const order: number[] = [];
  const go = (pos: number): boolean => {
    if (pos === target.length) return true;
    for (let i = 0; i < pool.length; i++) {
      if (order.includes(i)) continue;
      const t = pool[i];
      if (t.every((w, k) => target[pos + k] === w)) {
        order.push(i);
        if (go(pos + t.length)) return true;
        order.pop();
      }
    }
    return false;
  };
  return go(0) ? order : null;
}

/** Can the answer be made from some of the tiles, each used at most once, in some order? */
export function canBuildFrom(tiles: string[], answer: string): boolean {
  return buildOrder(tiles, answer) !== null;
}

/* ---------- cards for review ---------- */

const article = (en: string) => (/^[aeiou]/i.test(en) ? "an" : "a");

/** The phrase cards a finished day adds to spaced review: dialogue lines, frame examples and nouns. */
export function dayCards(d: Day): Card[] {
  const out: Card[] = [];
  const seen = new Set<string>();
  const add = (c: Card) => {
    if (seen.has(c.no)) return;
    seen.add(c.no);
    out.push(c);
  };
  for (const l of d.scenario.lines) add({ no: l.no, en: l.en });
  for (const f of d.frames) add({ no: f.example.no, en: f.example.en });
  for (const n of d.nouns) {
    const forms = [n.def, n.def_alt, n.plural, n.plural_def].filter(Boolean).join(", ");
    const countable = n.plural !== null && !n.en.startsWith("the ");
    add({
      no: countable ? `${n.gender} ${n.indef}` : n.indef,
      alt: n.gender === "ei" ? [`en ${n.indef}`] : undefined,
      en: countable ? `${article(n.en)} ${n.en}` : n.en,
      note: `${n.gender}${n.alt_gender ? `/${n.alt_gender}` : ""}-word · ${forms}`,
    });
  }
  return out;
}

/* ---------- progress ---------- */

export type DayProgress = { completed: Record<string, string>; current: string };
export const DAY_STORE = "norsk:days";

export function parseDays(raw: string | null, first: string): DayProgress {
  try {
    const p = raw ? JSON.parse(raw) : null;
    if (p && typeof p.completed === "object" && typeof p.current === "string") return p;
  } catch {
    /* fall through */
  }
  return { completed: {}, current: first };
}

/** Day 1 is always open; Day N+1 opens when Day N is completed. */
export function isDayOpen(days: Day[], p: DayProgress, id: string): boolean {
  const i = days.findIndex((d) => d.id === id);
  return i <= 0 || !!p.completed[days[i - 1].id];
}

export function completeDay(days: Day[], p: DayProgress, id: string, now: number): DayProgress {
  const i = days.findIndex((d) => d.id === id);
  const next = days[i + 1]?.id ?? id;
  const completed = { ...p.completed, [id]: p.completed[id] ?? new Date(now).toISOString() };
  // Replaying an older day doesn't move you back.
  const curIdx = days.findIndex((d) => d.id === p.current);
  return { completed, current: i + 1 > curIdx ? next : p.current };
}

/** Today's drills in a random order, pick options shuffled. Build tiles are shuffled in the UI. */
export function dayDrills(d: Day, rng: Rng): DayDrill[] {
  const sh = <T,>(xs: T[]) => {
    const a = xs.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  return sh(d.drills).map((x) => (x.type === "pick" ? { ...x, options: x.prompt.startsWith("___ ") ? x.options : sh(x.options) } : x));
}

/* ---------- the day's role-play ---------- */

/**
 * The tutor scenario for a day's Talk step. Built on the server from the day file (the browser only
 * sends the day id), so the role-play is limited to that day's words and frames.
 */
export function dayScenario(d: Day): { id: string; emoji: string; title: string; en: string; setup: string; opener: string } {
  const nouns = d.nouns.map((n) => `${n.gender} ${n.indef} (${n.en})`).join(", ");
  const verbs = d.verbs.map((v) => v.inf).join(", ");
  const frames = d.frames.map((f) => `${f.name}: "${f.example.no}"`).join("; ");
  return {
    id: d.id,
    emoji: "📅",
    title: d.talk.title,
    en: `Day ${d.day}: ${d.en}`,
    opener: d.talk.opening,
    setup: `${d.talk.role}

This is the role-play at the end of today's lesson ("${d.en}"). The learner has just studied exactly these, so build the conversation from them and stay inside them as much as you can:
- Verbs: ${verbs}.
- Nouns: ${nouns}.
- Sentence frames: ${frames}.
Steer the conversation so the learner gets to: ${d.talk.goals.join("; ")}. Keep your own sentences short and built from the same frames. If they use a word from outside today's list, that's fine: answer naturally, then bring it back to today's words.`,
  };
}
