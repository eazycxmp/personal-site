/*
 * Scoring for the piano tutor. Pure functions, tested in Node.
 */
import { parseMelody, pitchClass, type Ev } from "./theory";

/** The notes a melody asks for, in order, with their start time in beats. Rests are skipped. */
export type Target = { index: number; midis: number[]; beat: number; beats: number };

export function targets(melody: string): Target[] {
  const out: Target[] = [];
  let beat = 0;
  parseMelody(melody).forEach((e: Ev, index) => {
    if (e.midis.length) out.push({ index, midis: e.midis, beat, beats: e.beats });
    beat += e.beats;
  });
  return out;
}

/**
 * Does a played note satisfy a target? A single note must match exactly. For a chord, any of its
 * notes counts when listening through a microphone (one note at a time is what pitch detection
 * reports); `exactChord` is for MIDI and tapping, where the whole chord is checked separately.
 */
export function noteMatches(played: number, t: Target): boolean {
  return t.midis.includes(played);
}

export type Verdict = "perfect" | "good" | "off" | "wrong" | "missed";
export type Scored = { target: Target; verdict: Verdict; deltaMs?: number; played?: number };

/** Timing windows, in seconds. */
export const PERFECT = 0.12;
export const GOOD = 0.25;
export const WINDOW = 0.4;

/**
 * Score a rhythm take. `start` is the time of beat 0 (after the count-in); `played` are note times
 * on the same clock. Each target takes the closest unused played note within the window, preferring
 * a correct pitch; a target with only wrong notes nearby is "wrong", with nothing nearby "missed".
 */
export function scoreRhythm(ts: Target[], played: { midi: number; time: number }[], start: number, bpm: number): Scored[] {
  const spb = 60 / bpm;
  const used = new Set<number>();
  return ts.map((t) => {
    const at = start + t.beat * spb;
    let best = -1;
    let bestD = Infinity;
    let wrong = -1;
    let wrongD = Infinity;
    played.forEach((p, i) => {
      if (used.has(i)) return;
      const d = Math.abs(p.time - at);
      if (d > WINDOW) return;
      if (noteMatches(p.midi, t)) {
        if (d < bestD) (bestD = d), (best = i);
      } else if (d < wrongD) (wrongD = d), (wrong = i);
    });
    if (best >= 0) {
      used.add(best);
      const delta = played[best].time - at;
      const ad = Math.abs(delta);
      return { target: t, verdict: ad <= PERFECT ? "perfect" : ad <= GOOD ? "good" : "off", deltaMs: Math.round(delta * 1000), played: played[best].midi };
    }
    if (wrong >= 0) {
      used.add(wrong);
      return { target: t, verdict: "wrong", played: played[wrong].midi, deltaMs: Math.round((played[wrong].time - at) * 1000) };
    }
    return { target: t, verdict: "missed" };
  });
}

/** Summary of a rhythm take: share of notes hit in time, and the average early/late tendency. */
export function rhythmSummary(s: Scored[]) {
  const hits = s.filter((x) => x.verdict === "perfect" || x.verdict === "good").length;
  const timed = s.filter((x) => x.deltaMs !== undefined && x.verdict !== "wrong");
  const avg = timed.length ? Math.round(timed.reduce((a, x) => a + x.deltaMs!, 0) / timed.length) : 0;
  return { hits, total: s.length, pct: s.length ? hits / s.length : 0, avgMs: avg, passed: s.length > 0 && hits / s.length >= 0.75 };
}

/** For tapping and MIDI: a chord counts when every pitch class is pressed within a short window, with nothing extra. */
export function chordFromTaps(taps: { midi: number; time: number }[], now: number, windowS = 1.2): number[] {
  return taps.filter((t) => now - t.time <= windowS).map((t) => t.midi);
}
export function pcsEqual(a: number[], b: number[]): boolean {
  const A = new Set(a.map(pitchClass));
  const B = new Set(b.map(pitchClass));
  return A.size === B.size && [...A].every((x) => B.has(x));
}

/* ---------- progress ---------- */

export type PianoProgress = {
  v: 1;
  lessons: Record<string, { best: number; times: number; at: number }>;
  xp: number;
  streak: { day: string; count: number };
};

export function emptyPiano(): PianoProgress {
  return { v: 1, lessons: {}, xp: 0, streak: { day: "", count: 0 } };
}

export function parsePiano(raw: string | null): PianoProgress {
  if (!raw) return emptyPiano();
  try {
    const p = JSON.parse(raw);
    if (!p || p.v !== 1 || typeof p.lessons !== "object") return emptyPiano();
    return { v: 1, lessons: p.lessons, xp: Number(p.xp) || 0, streak: p.streak?.day !== undefined ? p.streak : { day: "", count: 0 } };
  } catch {
    return emptyPiano();
  }
}
