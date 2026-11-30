/*
 * Jam mode theory: keys, chord progressions in Roman numerals, scales, and how a played note
 * relates to the chord under it. Pure functions, tested in Node.
 */
import { pitchClass } from "./theory";
import { parseChord, type ChordInfo } from "./songs";

export type JamKey = { id: string; label: string; tonic: number; minor: boolean; flats: boolean };

export const JAM_KEYS: JamKey[] = [
  { id: "C", label: "C major", tonic: 0, minor: false, flats: false },
  { id: "G", label: "G major", tonic: 7, minor: false, flats: false },
  { id: "D", label: "D major", tonic: 2, minor: false, flats: false },
  { id: "A", label: "A major", tonic: 9, minor: false, flats: false },
  { id: "F", label: "F major", tonic: 5, minor: false, flats: true },
  { id: "Bb", label: "B♭ major", tonic: 10, minor: false, flats: true },
  { id: "Am", label: "A minor", tonic: 9, minor: true, flats: false },
  { id: "Em", label: "E minor", tonic: 4, minor: true, flats: false },
  { id: "Dm", label: "D minor", tonic: 2, minor: true, flats: true },
];

export type Progression = {
  id: string;
  name: string;
  /** Roman numerals, one per chord. Upper case = major, lower = minor, ° = diminished, 7 / maj7 suffixes. */
  numerals: string[];
  /** Major or minor key. Minor progressions are written from the minor tonic (i). */
  minor: boolean;
  /** Use the blues scale for the "in key" notes. */
  blues?: boolean;
  /** Famous songs that use it (in their own keys), to say why it's worth knowing. */
  heard: string;
};

export const PROGRESSIONS: Progression[] = [
  { id: "pop", name: "Four-chord pop", numerals: ["I", "V", "vi", "IV"], minor: false, heard: "Let It Be, Don't Stop Believin', With or Without You" },
  { id: "doowop", name: "50s doo-wop", numerals: ["I", "vi", "IV", "V"], minor: false, heard: "Stand By Me, Earth Angel, Every Breath You Take" },
  { id: "sadpop", name: "Sad pop", numerals: ["vi", "IV", "I", "V"], minor: false, heard: "Zombie, Grenade, countless ballads" },
  { id: "rock", name: "Three-chord rock", numerals: ["I", "IV", "V", "IV"], minor: false, heard: "La Bamba, Twist and Shout, Louie Louie" },
  { id: "blues", name: "12-bar blues", numerals: ["I7", "I7", "I7", "I7", "IV7", "IV7", "I7", "I7", "V7", "IV7", "I7", "V7"], minor: false, blues: true, heard: "Johnny B. Goode, Hound Dog, Pride and Joy" },
  { id: "canon", name: "Canon", numerals: ["I", "V", "vi", "iii", "IV", "I", "IV", "V"], minor: false, heard: "Pachelbel's Canon, Basket Case, Graduation" },
  { id: "jazz", name: "Jazz ii–V–I", numerals: ["ii7", "V7", "Imaj7", "Imaj7"], minor: false, heard: "Autumn Leaves, Fly Me to the Moon, most jazz standards" },
  { id: "andalusian", name: "Andalusian", numerals: ["i", "VII", "VI", "V"], minor: true, heard: "Hit the Road Jack, Stray Cat Strut, Smooth" },
  { id: "minor-epic", name: "Minor epic", numerals: ["i", "VI", "III", "VII"], minor: true, heard: "Africa's chorus feel, a thousand film scores" },
];

const MAJOR_STEPS: Record<string, number> = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
const MINOR_STEPS: Record<string, number> = { I: 0, II: 2, III: 3, IV: 5, V: 7, VI: 8, VII: 10 };
const SHARP_ROOTS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_ROOTS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

/** "vi" in C → "Am"; "V7" in G → "D7"; "VII" in A minor → "G". Throws on nonsense. */
export function numeralToSymbol(numeral: string, key: JamKey): string {
  const m = /^(b|#)?(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(°|maj7|7)?$/.exec(numeral);
  if (!m) throw new Error(`bad numeral "${numeral}"`);
  const [, acc, roman, suffix = ""] = m;
  const steps = key.minor ? MINOR_STEPS : MAJOR_STEPS;
  const root = (key.tonic + steps[roman.toUpperCase()] + (acc === "b" ? -1 : acc === "#" ? 1 : 0) + 12) % 12;
  const name = (key.flats ? FLAT_ROOTS : SHARP_ROOTS)[root];
  const lower = roman === roman.toLowerCase();
  if (suffix === "°") return name + "dim";
  if (suffix === "maj7") return name + "maj7";
  if (suffix === "7") return name + (lower ? "m7" : "7");
  return name + (lower ? "m" : "");
}

/** A progression's chords in a key. Major progressions in a minor key use its relative major, and vice versa. */
export function chordsFor(prog: Progression, key: JamKey): ChordInfo[] {
  let k = key;
  if (prog.minor !== key.minor) {
    // Relative key: A minor ↔ C major share the same notes.
    const tonic = key.minor ? (key.tonic + 3) % 12 : (key.tonic + 9) % 12;
    k = { ...key, tonic, minor: prog.minor };
  }
  return prog.numerals.map((n) => parseChord(numeralToSymbol(n, k)));
}

/** Pitch classes of the notes that belong: the key's scale, or the blues scale (plus the major 3rd) for the blues. */
export function scaleFor(prog: Progression, key: JamKey): number[] {
  const t = key.minor && !prog.minor ? (key.tonic + 3) % 12 : !key.minor && prog.minor ? (key.tonic + 9) % 12 : key.tonic;
  const steps = prog.blues ? [0, 3, 4, 5, 6, 7, 10] : prog.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  return steps.map((s) => (t + s) % 12);
}

export type Fit = "root" | "chord" | "scale" | "outside";

/** How a note sits over a chord: the root, another chord tone, a note of the scale, or outside it. */
export function fit(midi: number, chord: ChordInfo, scale: number[]): Fit {
  const pc = pitchClass(midi);
  if (pc === chord.root) return "root";
  if (chord.midis.some((m) => pitchClass(m) === pc)) return "chord";
  return scale.includes(pc) ? "scale" : "outside";
}

/* ---------- challenges ---------- */

export type Challenge = "free" | "tones" | "roots" | "chords";
export const CHALLENGES: Record<Challenge, { name: string; how: string }> = {
  free: { name: "Free jam", how: "Play anything. Green notes are in the chord, blue are in the key, orange are outside. Try to end each phrase on green." },
  tones: { name: "Chord tones only", how: "Only play notes from the chord under you (the highlighted keys). Your score is the share of notes that land in the chord." },
  roots: { name: "Root on every change", how: "When the chord changes, play its root (the chord's name note) on beat 1. Your score is the changes you catch." },
  chords: { name: "Play the chords", how: "You play the chords, the app keeps the beat. Each bar, play every note of the chord. Your score is the bars you complete." },
};

/**
 * Scores a jam. `bar` is the bar number since the start (0-based) and `phase` how far into the bar
 * the note came (in beats, can be slightly negative just before a bar line).
 */
export class JamScore {
  notes = 0;
  counts: Record<Fit, number> = { root: 0, chord: 0, scale: 0, outside: 0 };
  /** Bars where the root was played on the change. */
  roots = new Set<number>();
  /** Pitch classes heard in each bar, for "play the chords". */
  heard = new Map<number, Set<number>>();
  bars = 0;

  /** `phase`: beats into the bar. A root counts as "on the change" within the first 0.6 of a beat. */
  add(midi: number, bar: number, phase: number, chord: ChordInfo, scale: number[]): Fit {
    const f = fit(midi, chord, scale);
    this.notes++;
    this.counts[f]++;
    if (f === "root" && phase <= 0.6) this.roots.add(bar);
    const set = this.heard.get(bar) ?? new Set<number>();
    set.add(pitchClass(midi));
    this.heard.set(bar, set);
    return f;
  }

  /** Bars where every chord tone was heard. */
  completeBars(chordOfBar: (bar: number) => ChordInfo): number {
    let n = 0;
    for (const [bar, set] of this.heard) if (chordOfBar(bar).midis.every((m) => set.has(pitchClass(m)))) n++;
    return n;
  }

  /** The live score for a challenge, 0–1, and a line saying what it counts. */
  score(ch: Challenge, barsDone: number, changesDone: number, chordOfBar: (bar: number) => ChordInfo): { pct: number | null; line: string } {
    const inChord = this.counts.root + this.counts.chord;
    if (ch === "tones" || ch === "free") {
      if (!this.notes) return { pct: null, line: "No notes yet" };
      const inKey = inChord + this.counts.scale;
      return ch === "tones"
        ? { pct: inChord / this.notes, line: `${inChord} of ${this.notes} notes in the chord` }
        : { pct: inKey / this.notes, line: `${Math.round((inChord / this.notes) * 100)}% chord tones · ${Math.round((inKey / this.notes) * 100)}% in key` };
    }
    if (ch === "roots") return { pct: changesDone ? Math.min(1, this.roots.size / changesDone) : null, line: `${this.roots.size} of ${changesDone} changes caught` };
    const done = this.completeBars(chordOfBar);
    return { pct: barsDone ? Math.min(1, done / barsDone) : null, line: `${done} of ${barsDone} bars with the full chord` };
  }
}
