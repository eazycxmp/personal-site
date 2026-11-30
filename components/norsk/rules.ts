/*
 * Grammar rules as decision trees, drills tagged with the rules they test, and mastery tracked
 * per rule with spaced repetition. Pure functions over the JSON in content/norsk, tested in Node.
 *
 * A rule is a small tree: each node asks a yes/no (or which-of-these) question, and each branch
 * leads to another node or to a leaf: the form to use. A drill stores the path to the right
 * answer (tree_path, e.g. ["er_blir:no", "how:yes"]) and, for each wrong option, the path that
 * option implies. Comparing the two shows the exact step where the learner went off.
 */

export type Branch = { label: string; value: string; to: string };
/** `ref` names a reference list shown with the question (e.g. "prep-places" for the på/i list). */
export type RuleNode = { q: string; branches: Branch[]; note?: string; ref?: string };
export type Leaf = { label: string; example: string };
export type Rule = {
  id: string;
  tier: number;
  order: number;
  title: string;
  en: string;
  /** The deciding question(s) in one line. */
  decide: string;
  start: string;
  nodes: Record<string, RuleNode>;
  leaves: Record<string, Leaf>;
};
export type Drill = {
  id: string;
  rule_ids: string[];
  tier: number;
  prompt: string;
  en: string;
  options: string[];
  answer: string;
  tree_path: string[];
  /** The path each wrong option implies. */
  wrong_paths?: Record<string, string[]>;
  /** For wrong options that aren't a different branch (e.g. a missing ending): what's wrong with them. */
  wrong_notes?: Record<string, string>;
  /** Drill-specific facts for a node, e.g. { er_blir: "smaker isn't er or blir" }. */
  notes?: Record<string, string>;
};

export type Step = { node: string; q: string; value: string; label: string; to: string; note?: string };

/** Turn a path like ["er_blir:no", "how:yes"] into the steps it takes through the tree. */
export function walk(rule: Rule, path: string[]): Step[] {
  let at = rule.start;
  return path.map((p) => {
    const [node, value] = p.split(":");
    if (node !== at) throw new Error(`${rule.id}: path goes to ${node} but the tree is at ${at}`);
    const n = rule.nodes[node];
    const b = n.branches.find((x) => x.value === value);
    if (!b) throw new Error(`${rule.id}: ${node} has no branch ${value}`);
    at = b.to;
    return { node, q: n.q, value, label: b.label, to: b.to, note: n.note };
  });
}

/** The leaf a path ends on. */
export function leafOf(rule: Rule, path: string[]): Leaf & { id: string } {
  const steps = walk(rule, path);
  const to = steps[steps.length - 1].to;
  if (!to.startsWith("leaf:")) throw new Error(`${rule.id}: path ${path.join(",")} stops before a leaf`);
  const id = to.slice(5);
  return { id, ...rule.leaves[id] };
}

/** Where a wrong answer went off: the index of the first step that differs, and the branch the learner took there. */
export function divergence(rule: Rule, right: string[], wrong: string[]): { at: number; took: Step } | null {
  const r = walk(rule, right);
  const w = walk(rule, wrong);
  for (let i = 0; i < Math.min(r.length, w.length); i++) if (r[i].value !== w[i].value) return { at: i, took: w[i] };
  return null;
}

export function isRight(d: Drill, given: string): boolean {
  return given.trim() === d.answer;
}

/** Problems with the content; empty when it's all consistent. Run by the tests and usable by any generator. */
export function validate(rules: Rule[], drills: Drill[]): string[] {
  const errs: string[] = [];
  const byId = new Map(rules.map((r) => [r.id, r]));
  for (const r of rules) {
    if (!r.nodes[r.start]) errs.push(`${r.id}: start node ${r.start} missing`);
    for (const [id, n] of Object.entries(r.nodes))
      for (const b of n.branches) {
        if (b.to.startsWith("leaf:") ? !r.leaves[b.to.slice(5)] : !r.nodes[b.to]) errs.push(`${r.id}.${id}: branch ${b.value} points to missing ${b.to}`);
      }
  }
  const ids = new Set<string>();
  for (const d of drills) {
    if (ids.has(d.id)) errs.push(`${d.id}: duplicate id`);
    ids.add(d.id);
    const rule = byId.get(d.rule_ids[0]);
    if (!rule) {
      errs.push(`${d.id}: unknown rule ${d.rule_ids[0]}`);
      continue;
    }
    for (const id of d.rule_ids) if (!byId.has(id)) errs.push(`${d.id}: unknown rule ${id}`);
    if (!d.options.includes(d.answer)) errs.push(`${d.id}: answer not among options`);
    if (new Set(d.options).size !== d.options.length) errs.push(`${d.id}: duplicate options`);
    try {
      leafOf(rule, d.tree_path);
    } catch (e) {
      errs.push(`${d.id}: ${(e as Error).message}`);
    }
    for (const o of d.options) {
      if (o === d.answer) continue;
      const wp = d.wrong_paths?.[o];
      const wn = d.wrong_notes?.[o];
      if (!wp && !wn) errs.push(`${d.id}: wrong option "${o}" has no explanation`);
      if (wp) {
        try {
          leafOf(rule, wp);
          if (!divergence(rule, d.tree_path, wp)) errs.push(`${d.id}: wrong path for "${o}" is the same as the right one`);
        } catch (e) {
          errs.push(`${d.id} "${o}": ${(e as Error).message}`);
        }
      }
    }
    for (const n of Object.keys(d.notes ?? {})) if (!rule.nodes[n]) errs.push(`${d.id}: note for unknown node ${n}`);
  }
  return errs;
}

/* ---------- mastery per rule ---------- */

export const DAY = 86_400_000;
/** Days until a rule comes back, by box. */
export const RULE_INTERVALS = [0, 1, 3, 7, 16, 35];
export const MASTERY = 0.85;
/** Answers kept per rule for the mastery figure. */
export const WINDOW = 30;

export type RuleState = {
  box: number;
  due: number;
  /** Most recent answers, newest last (true = right). */
  recent: boolean[];
  /** Days (YYYY-MM-DD) on which a session for this rule scored at least MASTERY. */
  passDays: string[];
  /** Misses flagged outside the rule drills (Talk corrections, daily lesson drills), since the last session on this rule. */
  tutorMisses: number;
  seen: number;
};
export type RuleProgress = { v: 1; rules: Record<string, RuleState> };
export const RULE_STORE = "norsk:rules";

export function emptyRules(): RuleProgress {
  return { v: 1, rules: {} };
}
export function parseRules(raw: string | null): RuleProgress {
  try {
    const p = raw ? JSON.parse(raw) : null;
    return p && p.v === 1 && typeof p.rules === "object" ? p : emptyRules();
  } catch {
    return emptyRules();
  }
}
function fresh(): RuleState {
  return { box: 0, due: 0, recent: [], passDays: [], tutorMisses: 0, seen: 0 };
}
const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Share of recent answers that were right (0 with no answers). */
export function mastery(s: RuleState | undefined): number {
  if (!s || !s.recent.length) return 0;
  return s.recent.filter(Boolean).length / s.recent.length;
}

/**
 * Mastered: at least MASTERY on recent answers, at least 20 answers, and a passing session on two
 * different days, so it has held up across a spaced review rather than in one sitting.
 */
export function mastered(s: RuleState | undefined): boolean {
  return !!s && s.recent.length >= 20 && mastery(s) >= MASTERY && s.passDays.length >= 2;
}

/** Record a finished session on one rule: its answers, in order. Moves the rule's review box. */
export function recordSession(p: RuleProgress, ruleId: string, answers: boolean[], now: number): RuleProgress {
  const s = { ...(p.rules[ruleId] ?? fresh()) };
  s.recent = [...s.recent, ...answers].slice(-WINDOW);
  s.seen += answers.length;
  const pct = answers.length ? answers.filter(Boolean).length / answers.length : 0;
  const day = dayOf(now);
  if (pct >= MASTERY) {
    // One step up per day at most: the point is to hold up across days, not within one sitting.
    if (!s.passDays.includes(day)) {
      s.passDays = [...s.passDays, day].slice(-10);
      s.box = Math.min(s.box + 1, RULE_INTERVALS.length - 1);
    }
  } else if (pct < 0.7) s.box = Math.max(0, s.box - 1);
  s.due = now + RULE_INTERVALS[s.box] * DAY;
  s.tutorMisses = 0;
  return { ...p, rules: { ...p.rules, [ruleId]: s } };
}

/** The tutor corrected a mistake tagged with this rule: count it as a miss and bring the rule back now. */
export function recordTutorMiss(p: RuleProgress, ruleId: string, now: number): RuleProgress {
  const s = { ...(p.rules[ruleId] ?? fresh()) };
  s.recent = [...s.recent, false].slice(-WINDOW);
  s.tutorMisses += 1;
  s.due = Math.min(s.due || now, now);
  return { ...p, rules: { ...p.rules, [ruleId]: s } };
}

/** Rules in order; each one opens when the one before it is mastered. */
export function isOpen(rules: Rule[], p: RuleProgress, id: string): boolean {
  const sorted = [...rules].sort((a, b) => a.tier - b.tier || a.order - b.order);
  const i = sorted.findIndex((r) => r.id === id);
  return i <= 0 || mastered(p.rules[sorted[i - 1].id]);
}

/** Open rules that are due for review (already practised and due now, or flagged by the tutor). */
export function dueRules(rules: Rule[], p: RuleProgress, now: number): Rule[] {
  return rules.filter((r) => {
    const s = p.rules[r.id];
    // A mistake flagged in Talk or Today brings the rule back even before it's unlocked: you're using it already.
    return s && (s.tutorMisses > 0 || (isOpen(rules, p, r.id) && s.seen > 0 && s.due <= now));
  });
}

/* ---------- sessions ---------- */

export type Rng = () => number;
function shuffle<T>(xs: readonly T[], rng: Rng): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const MAX_SESSION = 25;

/** A drill session for one rule: up to MAX_SESSION of its drills, in random order, options shuffled. */
export function ruleSession(drills: Drill[], ruleId: string, rng: Rng, max = MAX_SESSION): Drill[] {
  return shuffle(
    drills.filter((d) => d.rule_ids.includes(ruleId)),
    rng,
  )
    .slice(0, max)
    .map((d) => ({ ...d, options: shuffle(d.options, rng) }));
}

/** A review across several rules: an even share of each, weakest rule first, up to MAX_SESSION. */
export function reviewSession(drills: Drill[], ruleIds: string[], p: RuleProgress, rng: Rng, max = MAX_SESSION): Drill[] {
  if (!ruleIds.length) return [];
  const order = [...ruleIds].sort((a, b) => (p.rules[b]?.tutorMisses ?? 0) - (p.rules[a]?.tutorMisses ?? 0) || mastery(p.rules[a]) - mastery(p.rules[b]));
  const per = Math.max(4, Math.floor(max / order.length));
  const out: Drill[] = [];
  for (const id of order) out.push(...ruleSession(drills, id, rng, per).filter((d) => !out.some((x) => x.id === d.id)));
  return shuffle(out.slice(0, max), rng);
}
