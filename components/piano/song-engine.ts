/*
 * Song mode engine: turns a song into a chart of falling notes, judges what you play against it
 * (real time in Play mode, note by note in Learn mode), and writes the coaching report.
 * Pure functions and classes, no DOM: tested in Node.
 */
import { parseMelody, pcName, pitchClass } from "./theory";
import { parseChords, type ChordSpan, type Song } from "./songs";

/** What you play: the melody, the melody plus the chord roots, the melody plus full chords, or chords alone. */
export type Part = "melody" | "bass" | "both" | "chords";
export const PART_LABELS: Record<Part, string> = { melody: "Melody", bass: "Melody + bass", both: "Melody + chords", chords: "Chords only" };
export const partHands = (p: Part) => ({ R: p !== "chords", L: p !== "melody" });

export type ChartNote = {
  id: number;
  midi: number;
  beat: number;
  beats: number;
  hand: "R" | "L";
  /** 1-based bar number in the full song (a pickup bar counts as bar 1). */
  bar: number;
  /** Chord label for left-hand notes. */
  chord?: string;
  /** Written as a flat (B♭ rather than A♯): decides which finger a black key takes. */
  flat?: boolean;
};

export type Chart = {
  notes: ChartNote[];
  /** Notes in the parts you're not playing: the app can play these as backing. */
  backing: ChartNote[];
  chords: ChordSpan[];
  beatsPerBar: number;
  totalBeats: number;
  firstBar: number;
  lastBar: number;
};

export function songBars(song: Song): number {
  const beats = parseMelody(song.melody).reduce((a, e) => a + e.beats, 0);
  return Math.ceil(beats / song.beatsPerBar - 1e-9);
}

/**
 * Build the chart for a part, optionally only bars [from, to] (1-based, inclusive). Beats are
 * rebased so the section starts at beat 0; bar numbers stay as in the full song.
 */
export function buildChart(song: Song, part: Part, section?: [number, number]): Chart {
  const bpb = song.beatsPerBar;
  const all: ChartNote[] = [];
  let beat = 0;
  for (const e of parseMelody(song.melody)) {
    e.midis.forEach((midi, j) =>
      all.push({ id: 0, midi, beat, beats: e.beats, hand: "R", bar: Math.floor(beat / bpb + 1e-9) + 1, flat: /^[A-G](b|♭)/.test(e.spelled[j] ?? "") }),
    );
    beat += e.beats;
  }
  const chords = parseChords(song.chords);
  const lh: ChartNote[] = [];
  for (const c of chords) {
    if (!c.info) continue;
    const bar = Math.floor(c.beat / bpb + 1e-9) + 1;
    const midis = part === "bass" ? [c.info.midis[0]] : c.info.midis;
    // "bass" plays the root an octave below the chord voicing when that stays on the keyboard comfortably.
    midis.forEach((midi, j) =>
      lh.push({ id: 0, midi: part === "bass" && midi >= 48 ? midi - 12 : midi, beat: c.beat, beats: c.beats, hand: "L", bar, chord: c.info!.label, flat: c.info!.names[j].includes("♭") }),
    );
  }
  const hands = partHands(part);
  const [from, to] = section ?? [1, Math.ceil(beat / bpb - 1e-9)];
  const start = (from - 1) * bpb;
  const end = to * bpb;
  const inSection = (n: ChartNote) => n.beat >= start - 1e-9 && n.beat < end - 1e-9;
  const rebase = (n: ChartNote): ChartNote => ({ ...n, beat: n.beat - start, beats: Math.min(n.beats, end - n.beat) });
  const mine = [...(hands.R ? all : []), ...(hands.L ? lh : [])].filter(inSection).map(rebase);
  // Backing is the other hand: full chords when you play the melody, the melody when you play chords.
  const backingSrc = part === "melody" ? lh : part === "chords" ? all : [];
  const backing = backingSrc.filter(inSection).map(rebase);
  const order = (a: ChartNote, b: ChartNote) => a.beat - b.beat || a.midi - b.midi;
  mine.sort(order).forEach((n, i) => (n.id = i));
  backing.sort(order).forEach((n, i) => (n.id = 10000 + i));
  return {
    notes: mine,
    backing,
    chords: chords
      .filter((c) => c.beat + c.beats > start + 1e-9 && c.beat < end - 1e-9)
      .map((c) => ({ ...c, beat: c.beat - start, beats: Math.min(c.beats, end - c.beat) })),
    beatsPerBar: bpb,
    totalBeats: end - start,
    firstBar: from,
    lastBar: to,
  };
}

/** The chord sounding at a beat, and the next different one. */
export function chordAt(chart: Chart, beat: number): { now: ChordSpan | null; next: ChordSpan | null } {
  let i = chart.chords.findIndex((c) => beat >= c.beat - 1e-9 && beat < c.beat + c.beats - 1e-9);
  if (i < 0 && beat < 0) i = -1;
  const now = i >= 0 ? chart.chords[i] : null;
  let next: ChordSpan | null = null;
  for (let k = i + 1; k < chart.chords.length; k++) {
    if (chart.chords[k].info && chart.chords[k].info?.label !== now?.info?.label) {
      next = chart.chords[k];
      break;
    }
  }
  return { now, next };
}

/* ---------- matching ---------- */

export type Source = "mic" | "midi" | "tap";

/**
 * Does a played note count for a chart note? Exact for MIDI and taps. Through a microphone, an
 * octave error is forgiven (pitch detection's commonest mistake, and it can't tell a real one).
 */
export function matches(played: number, target: number, source: Source): boolean {
  if (played === target) return true;
  return source === "mic" && pitchClass(played) === pitchClass(target) && Math.abs(played - target) === 12;
}

/* ---------- Play mode: real-time judging ---------- */

export type Verdict = "perfect" | "good" | "ok" | "miss";
export const WEIGHT: Record<Verdict, number> = { perfect: 1, good: 0.75, ok: 0.5, miss: 0 };
export const POINTS: Record<Verdict, number> = { perfect: 100, good: 70, ok: 40, miss: 0 };
export const PERFECT_S = 0.07;
export const GOOD_S = 0.14;
export const WINDOW_S = 0.25;

export type NoteResult = { verdict: Verdict; deltaMs?: number };
export type Wrong = { bar: number; expected: number | null; played: number };

export type Hit =
  | { kind: "hit"; notes: ChartNote[]; verdict: Verdict; deltaMs: number }
  | { kind: "wrong"; expected: ChartNote }
  | { kind: "stray" };

/**
 * Judges a real-time take. `timeOf(beat)` gives the moment (on the input clock) a beat is due.
 * Each chart note is judged exactly once: hit by the closest matching note within the window,
 * or missed once the window has passed.
 */
export class Judge {
  results = new Map<number, NoteResult>();
  wrongs: Wrong[] = [];
  strays = 0;
  score = 0;
  combo = 0;
  maxCombo = 0;
  constructor(
    readonly chart: Chart,
    readonly timeOf: (beat: number) => number,
  ) {}

  multiplier() {
    return Math.min(4, 1 + Math.floor(this.combo / 10));
  }

  private award(n: ChartNote, verdict: Verdict, deltaMs?: number) {
    this.results.set(n.id, { verdict, deltaMs });
    if (verdict === "miss") {
      this.combo = 0;
      return;
    }
    this.score += POINTS[verdict] * this.multiplier();
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
  }

  hit(midi: number, time: number, source: Source): Hit {
    let best: ChartNote | null = null;
    let bestD = Infinity;
    let near: ChartNote | null = null;
    let nearD = Infinity;
    for (const n of this.chart.notes) {
      if (this.results.has(n.id)) continue;
      const d = Math.abs(time - this.timeOf(n.beat));
      if (d > WINDOW_S) continue;
      if (matches(midi, n.midi, source)) {
        if (d < bestD) (best = n), (bestD = d);
      } else if (d < nearD) (near = n), (nearD = d);
    }
    if (best) {
      const delta = time - this.timeOf(best.beat);
      const ad = Math.abs(delta);
      const verdict: Verdict = ad <= PERFECT_S ? "perfect" : ad <= GOOD_S ? "good" : "ok";
      const deltaMs = Math.round(delta * 1000);
      // A microphone hears one pitch at a time, so one note of a left-hand chord stands for the chord.
      const group =
        source === "mic" && best.hand === "L" ? this.chart.notes.filter((n) => n.hand === "L" && Math.abs(n.beat - best!.beat) < 1e-9 && !this.results.has(n.id)) : [best];
      group.forEach((n) => this.award(n, verdict, deltaMs));
      return { kind: "hit", notes: group, verdict, deltaMs };
    }
    if (near) {
      this.wrongs.push({ bar: near.bar, expected: near.midi, played: midi });
      this.combo = 0;
      return { kind: "wrong", expected: near };
    }
    this.strays++;
    return { kind: "stray" };
  }

  /** Mark every note whose window has closed by `time` as missed. Returns the newly missed notes. */
  sweep(time: number): ChartNote[] {
    const out: ChartNote[] = [];
    for (const n of this.chart.notes) {
      if (this.results.has(n.id)) continue;
      if (time - this.timeOf(n.beat) > WINDOW_S) {
        this.award(n, "miss");
        out.push(n);
      }
    }
    return out;
  }

  done(): boolean {
    return this.results.size === this.chart.notes.length;
  }
}

/* ---------- Learn mode: the song waits for you ---------- */

export type Step = { beat: number; notes: ChartNote[] };

export function stepsOf(chart: Chart): Step[] {
  const steps: Step[] = [];
  for (const n of chart.notes) {
    const last = steps[steps.length - 1];
    if (last && Math.abs(last.beat - n.beat) < 1e-9) last.notes.push(n);
    else steps.push({ beat: n.beat, notes: [n] });
  }
  return steps;
}

export type Press = "hit" | "cleared" | "wrong" | "early" | "none";

/**
 * Learn mode: the notes wait at the line until you play them. A step (everything due at one beat)
 * clears when each hand in it is satisfied: every note with MIDI or taps; through a microphone,
 * which hears one pitch at a time, any one note of each hand (`heard` adds the chord estimate).
 */
export class Stepper {
  readonly steps: Step[];
  i = 0;
  hit = new Set<number>();
  wrongs: Wrong[] = [];
  firstTry = new Map<number, boolean>();
  /** Seconds each step waited at the line before it cleared. */
  waited = new Map<number, number>();
  constructor(readonly chart: Chart) {
    this.steps = stepsOf(chart);
  }

  current(): Step | null {
    return this.steps[this.i] ?? null;
  }

  pending(): ChartNote[] {
    return this.current()?.notes.filter((n) => !this.hit.has(n.id)) ?? [];
  }

  /** Has this step been played well enough to move on? */
  private satisfied(step: Step, source: Source): boolean {
    for (const hand of ["R", "L"] as const) {
      const ns = step.notes.filter((n) => n.hand === hand);
      if (!ns.length) continue;
      const ok = source === "mic" ? ns.some((n) => this.hit.has(n.id)) : ns.every((n) => this.hit.has(n.id));
      if (!ok) return false;
    }
    return true;
  }

  /**
   * `nowBeat` is where the song clock is: a step can be played up to one beat before it reaches
   * the line, so you're never punished for being ready. Earlier than that is ignored.
   */
  press(midi: number, source: Source, nowBeat: number, heard: number[] = []): Press {
    const step = this.current();
    if (!step) return "none";
    if (step.beat - nowBeat > 1 + 1e-9) return "early";
    const match = step.notes.find((n) => !this.hit.has(n.id) && matches(midi, n.midi, source));
    if (!match) {
      if (step.notes.some((n) => this.hit.has(n.id) && matches(midi, n.midi, source))) return "none"; // a repeat of a note already counted
      this.wrongs.push({ bar: step.notes[0].bar, expected: step.notes[0].midi, played: midi });
      this.firstTry.set(this.i, false);
      return "wrong";
    }
    this.hit.add(match.id);
    if (source === "mic") for (const h of heard) step.notes.forEach((n) => !this.hit.has(n.id) && matches(h, n.midi, source) && this.hit.add(n.id));
    if (this.satisfied(step, source)) {
      step.notes.forEach((n) => this.hit.add(n.id));
      if (!this.firstTry.has(this.i)) this.firstTry.set(this.i, true);
      this.i++;
      return "cleared";
    }
    return "hit";
  }

  done(): boolean {
    return this.i >= this.steps.length;
  }
}

/* ---------- the report ---------- */

export type BarStat = { bar: number; total: number; score: number; pct: number };
export type Report = {
  mode: "play" | "learn";
  acc: number;
  stars: 0 | 1 | 2 | 3;
  counts: Record<Verdict, number>;
  wrongNotes: number;
  maxCombo: number;
  score: number;
  timing: { avgMs: number; sdMs: number; n: number } | null;
  hands: { R: number | null; L: number | null };
  keys: { white: number | null; black: number | null };
  bars: BarStat[];
  trouble: [number, number] | null;
  confusions: { expected: number; played: number; count: number }[];
  tips: string[];
};

export function starsFor(acc: number): 0 | 1 | 2 | 3 {
  return acc >= 0.9 ? 3 : acc >= 0.75 ? 2 : acc >= 0.5 ? 1 : 0;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const fmtBars = ([a, b]: [number, number]) => (a === b ? `Bar ${a}` : `Bars ${a}–${b}`);

/**
 * Score per chart note (0–1) for both modes: Play uses the timing verdict; Learn gives 1 for a
 * step cleared with no wrong notes, 0.5 when it took more than one try.
 */
export function noteScores(chart: Chart, play: Judge | null, learn: Stepper | null): Map<number, number> {
  const out = new Map<number, number>();
  if (play) chart.notes.forEach((n) => out.set(n.id, WEIGHT[play.results.get(n.id)?.verdict ?? "miss"]));
  if (learn)
    learn.steps.forEach((s, i) =>
      s.notes.forEach((n) => out.set(n.id, i >= learn.i ? 0 : learn.firstTry.get(i) === false ? 0.5 : 1)),
    );
  return out;
}

export function makeReport(
  song: Song,
  chart: Chart,
  run: { play: Judge | null; learn: Stepper | null; speed: number; part: Part },
): Report {
  const { play, learn, speed, part } = run;
  const scores = noteScores(chart, play, learn);
  const total = chart.notes.length;
  const avgOf = (ns: ChartNote[]) => (ns.length ? ns.reduce((a, n) => a + (scores.get(n.id) ?? 0), 0) / ns.length : null);
  const acc = avgOf(chart.notes) ?? 0;

  const counts: Record<Verdict, number> = { perfect: 0, good: 0, ok: 0, miss: 0 };
  if (play) chart.notes.forEach((n) => counts[play.results.get(n.id)?.verdict ?? "miss"]++);

  const deltas = play ? [...play.results.values()].filter((r) => r.verdict !== "miss" && r.deltaMs !== undefined).map((r) => r.deltaMs!) : [];
  const timing = deltas.length
    ? (() => {
        const avg = deltas.reduce((a, d) => a + d, 0) / deltas.length;
        const sd = Math.sqrt(deltas.reduce((a, d) => a + (d - avg) ** 2, 0) / deltas.length);
        return { avgMs: Math.round(avg), sdMs: Math.round(sd), n: deltas.length };
      })()
    : null;

  const R = chart.notes.filter((n) => n.hand === "R");
  const L = chart.notes.filter((n) => n.hand === "L");
  const isBlackKey = (m: number) => [1, 3, 6, 8, 10].includes(pitchClass(m));
  const blacks = chart.notes.filter((n) => isBlackKey(n.midi));
  const whites = chart.notes.filter((n) => !isBlackKey(n.midi));

  const bars: BarStat[] = [];
  for (let b = chart.firstBar; b <= chart.lastBar; b++) {
    const ns = chart.notes.filter((n) => n.bar === b);
    if (!ns.length) continue;
    const sc = ns.reduce((a, n) => a + (scores.get(n.id) ?? 0), 0);
    bars.push({ bar: b, total: ns.length, score: sc, pct: sc / ns.length });
  }
  // The weakest pair of neighbouring bars (or single bar), when it's clearly below par.
  let trouble: [number, number] | null = null;
  let worst = Infinity;
  for (let k = 0; k < bars.length; k++) {
    const pair = bars.slice(k, k + 2);
    const p = pair.reduce((a, s) => a + s.score, 0) / pair.reduce((a, s) => a + s.total, 0);
    if (p < worst - 1e-9) (worst = p), (trouble = [pair[0].bar, pair[pair.length - 1].bar]);
  }
  if (worst >= 0.85) trouble = null;

  const wrongs = play?.wrongs ?? learn?.wrongs ?? [];
  const conf = new Map<string, { expected: number; played: number; count: number }>();
  for (const w of wrongs) {
    if (w.expected == null) continue;
    // Group by note name, not key: F for F♯ is the same mistake in any octave.
    const k = w.played - w.expected === 12 || w.expected - w.played === 12 ? `${w.expected % 12}>oct` : `${w.expected % 12}>${w.played % 12}`;
    const c = conf.get(k) ?? { expected: w.expected, played: w.played, count: 0 };
    c.count++;
    conf.set(k, c);
  }
  const confusions = [...conf.values()].sort((a, b) => b.count - a.count).slice(0, 3);

  /* ----- tips, most useful first ----- */
  const tips: string[] = [];
  const handR = avgOf(R);
  const handL = avgOf(L);
  if (trouble && acc < 0.97) {
    const notesIn = chart.notes.filter((n) => n.bar >= trouble![0] && n.bar <= trouble![1]);
    const lost = notesIn.filter((n) => (scores.get(n.id) ?? 0) < 0.75).length;
    if (lost >= 2)
      tips.push(`${fmtBars(trouble)} cost you the most (${lost} of ${notesIn.length} notes slipped). Loop just ${trouble[0] === trouble[1] ? "that bar" : "those bars"} at ${Math.max(50, Math.round(speed * 100) - 20)}% until it's clean, then speed back up.`);
  }
  const c0 = confusions[0];
  if (c0 && c0.count >= 2) {
    const exp = pcName(c0.expected);
    const got = pcName(c0.played);
    const semis = Math.abs(c0.expected - c0.played) % 12 === 0 ? 12 : Math.min(Math.abs(c0.expected - c0.played) % 12, 12 - (Math.abs(c0.expected - c0.played) % 12));
    const keyHint = semis === 1 && isBlackKey(c0.expected) ? ` This song is in ${song.key}: that ${exp} is the black key.` : semis === 1 && isBlackKey(c0.played) ? ` In ${song.key} that note is a white key: ${exp}.` : semis === 12 ? " Right note, wrong octave: check which C you're anchored on." : "";
    tips.push(`You played ${got} where ${exp} belongs ${c0.count} times.${keyHint}`);
  }
  if (handR != null && handL != null && Math.abs(handR - handL) >= 0.2) {
    tips.push(
      handL < handR
        ? `Your left hand is the weak link (${pct(handL)} vs ${pct(handR)} for the melody). Practise Chords only for a few runs, then put the hands back together.`
        : `Your melody is trailing the chords (${pct(handR)} vs ${pct(handL)}). Try Melody on its own until it's automatic.`,
    );
  }
  if (timing && timing.n >= 6) {
    if (timing.avgMs > 45) tips.push(`You're landing late, ${timing.avgMs} ms behind the beat on average. Look at the next note while you play this one, so your finger is already on its way.`);
    else if (timing.avgMs < -45) tips.push(`You're rushing, ${-timing.avgMs} ms ahead of the beat on average. Let each note sit its full length; feel the metronome rather than chase it.`);
    if (timing.sdMs > 75) tips.push(`Your timing wobbles (±${timing.sdMs} ms). Count out loud with the metronome: "1 2 3${chart.beatsPerBar === 4 ? " 4" : ""}". Steadiness matters more than speed.`);
  }
  const bk = avgOf(blacks);
  const wk = avgOf(whites);
  if (bk != null && wk != null && blacks.length >= 2 && wk - bk >= 0.2 && !tips.some((t) => t.includes("black key"))) tips.push(`Black keys are costing you (${pct(bk)} vs ${pct(wk)} on white keys). Before you start, find every sharp or flat in the song and set a finger near it.`);
  if (learn && learn.waited.size) {
    const [si, secs] = [...learn.waited.entries()].sort((a, b) => b[1] - a[1])[0];
    const st = learn.steps[si];
    if (st && secs > 2.5) {
      const name = st.notes.map((n) => pcName(n.midi)).join(" + ");
      tips.push(`You waited longest (${secs.toFixed(1)} s) before ${name} in bar ${st.notes[0].bar}. Find it on the keyboard now, so next time it's already under your hand.`);
    }
  }
  // What to do next.
  const speedPct = Math.round(speed * 100);
  if (acc >= 0.9) {
    if (speed < 0.999) tips.push(`Clean at ${speedPct}%. Push the speed to ${Math.min(100, speedPct + 10)}%.`);
    else if (learn) tips.push("You know the notes. Switch to Play mode: same song, in real time, scored on timing.");
    else if (part === "melody") tips.push("Melody nailed. Next level: Melody + bass, adding each chord's root in the left hand.");
    else if (part === "bass") tips.push("Bass notes are solid. Next level: Melody + chords, the full left-hand chords.");
    else if (part === "chords") tips.push("Chords are under your fingers. Now try Melody + chords and put it all together.");
    else tips.push("Both hands, full speed, 90%+. That's the song. Pick a harder one.");
  } else if (acc < 0.5 && !learn) {
    tips.push(`This is a lot at once. Try Learn mode (the notes wait for you) or drop the speed to ${Math.max(50, speedPct - 25)}%.`);
  }

  return {
    mode: play ? "play" : "learn",
    acc,
    stars: starsFor(acc),
    counts,
    wrongNotes: wrongs.length,
    maxCombo: play?.maxCombo ?? 0,
    score: play?.score ?? 0,
    timing,
    hands: { R: handR, L: handL },
    keys: { white: wk, black: bk },
    bars,
    trouble,
    confusions,
    tips: tips.slice(0, 5),
  };
}

/* ---------- saved bests ---------- */

export type SongBest = { stars: number; acc: number; score: number; speed: number; part: Part; at: number };
/** `steps`: the highest step of the learning path passed, per song. */
export type SongProgress = { v: 1; best: Record<string, SongBest>; steps: Record<string, number> };

/* ---------- the learning path: five levels per song ---------- */

/**
 * How much the screen helps. "full": falling notes with names. "names": no letter names, so you read
 * position. "fade": notes vanish before they land, so you have to know where they're going.
 * "blind": nothing falls at all: you play it from memory, the app just listens and keeps score.
 */
export type Memory = "full" | "names" | "fade" | "blind";
export const MEMORY_LABELS: Record<Memory, string> = { full: "Full view", names: "No names", fade: "Fade out", blind: "From memory" };

export type PathStep = { n: number; title: string; mode: "watch" | "learn" | "play"; part: Part; memory?: Memory; goal: string };
export const PASS = 0.8;
export const PATH: PathStep[] = [
  { n: 1, title: "Watch it", mode: "watch", part: "both", goal: "Watch and listen to the whole song once. Follow the falling notes and the chords." },
  { n: 2, title: "Learn the melody", mode: "learn", part: "melody", goal: "Right hand. The notes wait for you. Get 80% right first time." },
  { n: 3, title: "Play the melody", mode: "play", part: "melody", goal: "Right hand, in real time with the metronome. Score 80%." },
  { n: 4, title: "Add the bass", mode: "play", part: "bass", goal: "Melody plus each chord's root in the left hand. Score 80%." },
  { n: 5, title: "Both hands", mode: "play", part: "both", goal: "Melody plus full left-hand chords. Score 80%." },
  {
    n: 6,
    title: "From memory",
    mode: "play",
    part: "melody",
    memory: "blind",
    goal: "Nothing falls: play the melody from memory while the app listens. Score 80% and you own it. Struggling? Step down to Fade out, then No names.",
  },
];

/** Which step (if any) a run passed: the highest one it qualifies for. Only whole-song runs count; Watch passes by reaching the end. */
export function passedStep(mode: "watch" | "learn" | "play", part: Part, acc: number, wholeSong: boolean, memory: Memory = "full"): number {
  if (!wholeSong) return 0;
  let best = 0;
  for (const s of PATH) {
    if (s.mode !== mode || s.part !== part) continue;
    if (s.memory && s.memory !== memory) continue;
    if (mode === "watch" || acc >= PASS - 1e-9) best = Math.max(best, s.n);
  }
  return best;
}

export function recordStep(p: SongProgress, songId: string, n: number): SongProgress {
  return n > (p.steps[songId] ?? 0) ? { ...p, steps: { ...p.steps, [songId]: n } } : p;
}

export function parseSongProgress(raw: string | null): SongProgress {
  try {
    const p = raw ? JSON.parse(raw) : null;
    if (p && p.v === 1 && p.best && typeof p.best === "object") return { v: 1, best: p.best, steps: p.steps && typeof p.steps === "object" ? p.steps : {} };
  } catch {
    /* fall through */
  }
  return { v: 1, best: {}, steps: {} };
}

/** Keep the better run for a song: more stars, then higher accuracy, then score. */
export function recordBest(p: SongProgress, songId: string, run: SongBest): SongProgress {
  const prev = p.best[songId];
  const better = !prev || run.stars > prev.stars || (run.stars === prev.stars && (run.acc > prev.acc + 1e-9 || (Math.abs(run.acc - prev.acc) < 1e-9 && run.score > prev.score)));
  return better ? { ...p, best: { ...p.best, [songId]: run } } : p;
}

/* ---------- your tempo, from how you actually play ---------- */

/**
 * Seconds per beat you're playing at, from when you landed notes (`beat` = where the note sits in
 * the song, `time` = when you played it). Each pair of neighbouring notes gives seconds ÷ beats;
 * long hesitations (hunting for a key) and rushed grace-note slips are dropped as outliers, then
 * the median is taken. Needs at least four gaps, otherwise null.
 */
export function estimateTempo(clears: { beat: number; time: number }[]): number | null {
  const ratios: number[] = [];
  for (let i = 1; i < clears.length; i++) {
    const db = clears[i].beat - clears[i - 1].beat;
    const dt = clears[i].time - clears[i - 1].time;
    if (db > 1e-6 && dt > 0.04) ratios.push(dt / db);
  }
  if (ratios.length < 4) return null;
  const median = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const med = median(ratios);
  const kept = ratios.filter((x) => x < med * 1.8 && x > med / 1.8);
  return kept.length >= 3 ? median(kept) : med;
}
