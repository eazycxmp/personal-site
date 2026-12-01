/*
 * The conversation game: points for every sentence, a combo for clean sentences in a row,
 * missions the tutor marks as done, and stars at the end. Pure functions, tested in Node.
 */
export const MAX_GAME_TURNS = 12;
export const MISSION_POINTS = 50;
export const FINISH_BONUS = 100;

export type GameCorrection = { you_said: string; better: string; why: string; rule_id?: string };
export type GameState = {
  turns: number;
  clean: number;
  combo: number;
  bestCombo: number;
  score: number;
  met: number[];
  corrections: GameCorrection[];
  done: boolean;
  /** Points from the last turn, for the "+12" pop. */
  last: { points: number; missions: number[]; clean: boolean } | null;
};

export function newGame(): GameState {
  return { turns: 0, clean: 0, combo: 0, bestCombo: 0, score: 0, met: [], corrections: [], done: false, last: null };
}

/** Points for one sentence: 10 clean, +5 per clean sentence in a row (up to +20); 3 with one correction; 0 with more. */
export function sentencePoints(corrections: number, combo: number): number {
  if (corrections === 0) return 10 + 5 * Math.min(Math.max(combo - 1, 0), 4);
  return corrections === 1 ? 3 : 0;
}

/** Apply one tutor turn. `missions` is how many the scene has. Turns after the game ends change nothing. */
export function applyTurn(s: GameState, turn: { corrections: GameCorrection[]; goals_met?: number[] }, missions: number): GameState {
  if (s.done) return s;
  const clean = turn.corrections.length === 0;
  const combo = clean ? s.combo + 1 : 0;
  const fresh = [...new Set(turn.goals_met ?? [])].filter((g) => Number.isInteger(g) && g >= 1 && g <= missions && !s.met.includes(g));
  const met = [...s.met, ...fresh].sort((a, b) => a - b);
  let points = sentencePoints(turn.corrections.length, combo) + MISSION_POINTS * fresh.length;
  const turns = s.turns + 1;
  const allMet = missions > 0 && met.length === missions;
  if (allMet) points += FINISH_BONUS;
  return {
    turns,
    clean: s.clean + (clean ? 1 : 0),
    combo,
    bestCombo: Math.max(s.bestCombo, combo),
    score: s.score + points,
    met,
    corrections: [...s.corrections, ...turn.corrections],
    done: allMet || turns >= MAX_GAME_TURNS,
    last: { points, missions: fresh, clean },
  };
}

/** Stars: all missions = 2, plus 1 for at least 70% clean sentences; half the missions or more = 1. */
export function stars(s: GameState, missions: number): number {
  if (!s.turns) return 0;
  const all = missions > 0 && s.met.length === missions;
  const cleanRate = s.clean / s.turns;
  if (all) return cleanRate >= 0.7 ? 3 : 2;
  return s.met.length * 2 >= missions && s.met.length > 0 ? 1 : 0;
}

/** Mistakes grouped by rule (most frequent first); corrections without a rule are grouped as "other". */
export function byRule(s: GameState): { rule: string; count: number }[] {
  const m = new Map<string, number>();
  for (const c of s.corrections) {
    const r = c.rule_id && c.rule_id !== "none" ? c.rule_id : "other";
    m.set(r, (m.get(r) ?? 0) + 1);
  }
  return [...m].map(([rule, count]) => ({ rule, count })).sort((a, b) => b.count - a.count);
}

/* ---------- best scores per scene ---------- */

export type GameRecords = Record<string, { best: number; stars: number; plays: number }>;
export const GAME_STORE = "norsk:game";

export function parseRecords(raw: string | null): GameRecords {
  try {
    const p = raw ? JSON.parse(raw) : {};
    return p && typeof p === "object" && !Array.isArray(p) ? p : {};
  } catch {
    return {};
  }
}

export function record(r: GameRecords, id: string, score: number, st: number): GameRecords {
  const cur = r[id] ?? { best: 0, stars: 0, plays: 0 };
  return { ...r, [id]: { best: Math.max(cur.best, score), stars: Math.max(cur.stars, st), plays: cur.plays + 1 } };
}
