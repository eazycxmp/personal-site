/*
 * The 16-week plan (content/norsk/plan.json): which week and phase you're in, the hour of practice
 * for today, and a log of the hours done. Pure functions, tested in Node.
 */
export type Block = { id: string; tab: string; minutes: number; title: string; en: string };
export type Phase = { id: string; weeks: [number, number]; title: string; en: string; goal: string; hour: Block[] };
export type Week = { week: number; status: "ready" | "outline"; title: string; en: string; rules: string[]; newRules?: string[]; days: string[] };
export type Plan = { version: 1; title: string; minutesPerDay: number; phases: Phase[]; weeks: Week[] };

export function phaseOf(plan: Plan, week: number): Phase {
  return plan.phases.find((p) => week >= p.weeks[0] && week <= p.weeks[1]) ?? plan.phases[plan.phases.length - 1];
}

/** Problems with the plan; empty when consistent. */
export function validatePlan(plan: Plan, ruleIds: Set<string>, readyWeeks: Set<number>): string[] {
  const e: string[] = [];
  if (plan.weeks.map((w) => w.week).join() !== Array.from({ length: plan.weeks.length }, (_, i) => i + 1).join()) e.push("weeks must be 1..N in order");
  for (const w of plan.weeks) {
    if (w.days.length !== 7) e.push(`week ${w.week}: ${w.days.length} days (7)`);
    for (const r of w.rules) if (!ruleIds.has(r)) e.push(`week ${w.week}: unknown rule ${r}`);
    if ((w.status === "ready") !== readyWeeks.has(w.week)) e.push(`week ${w.week}: status ${w.status} doesn't match the day files`);
  }
  for (let wk = 1; wk <= plan.weeks.length; wk++) if (plan.phases.filter((p) => wk >= p.weeks[0] && wk <= p.weeks[1]).length !== 1) e.push(`week ${wk} is in ${plan.phases.filter((p) => wk >= p.weeks[0] && wk <= p.weeks[1]).length} phases`);
  for (const p of plan.phases) {
    const m = p.hour.reduce((a, b) => a + b.minutes, 0);
    if (m !== plan.minutesPerDay) e.push(`phase ${p.id}: the hour adds up to ${m} minutes`);
  }
  return e;
}

/* ---------- the hour log ---------- */

export type HourLog = { days: Record<string, string[]> };
export const HOUR_STORE = "norsk:hour";

export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function parseHour(raw: string | null): HourLog {
  try {
    const p = raw ? JSON.parse(raw) : null;
    if (p && typeof p.days === "object") return p;
  } catch {
    /* fall through */
  }
  return { days: {} };
}

export function toggleBlock(log: HourLog, day: string, block: string, done: boolean): HourLog {
  const cur = new Set(log.days[day] ?? []);
  if (done) cur.add(block);
  else cur.delete(block);
  return { days: { ...log.days, [day]: [...cur] } };
}

/** Minutes done on a day, by the plan's block lengths for that phase. */
export function minutesOn(log: HourLog, day: string, hour: Block[]): number {
  const done = new Set(log.days[day] ?? []);
  return hour.filter((b) => done.has(b.id)).reduce((a, b) => a + b.minutes, 0);
}

/** Days in a row, ending today (or yesterday, if today isn't started yet), with at least one block done. */
export function streak(log: HourLog, now: number): number {
  const has = (t: number) => (log.days[dayKey(t)] ?? []).length > 0;
  let t = now;
  if (!has(t)) t -= 86_400_000;
  let n = 0;
  while (has(t)) {
    n++;
    t -= 86_400_000;
  }
  return n;
}

/** Total hours logged (blocks × their minutes), using one phase's lengths as an estimate. */
export function totalMinutes(log: HourLog, hour: Block[]): number {
  return Object.keys(log.days).reduce((a, d) => a + minutesOn(log, d, hour), 0);
}
