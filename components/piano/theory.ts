/*
 * Music theory for the piano tutor: note names, MIDI numbers, frequencies, staff positions,
 * scales and chords, and a compact melody notation. Pure functions, testable in Node.
 */

export const NOTE_NAMES_SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
export const NOTE_NAMES_FLAT = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];

/** A4 = 440 Hz = MIDI 69. */
export function midiToFreq(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Nearest MIDI note and how far off it is in cents (−50…+50). */
export function freqToMidi(freq: number): { midi: number; cents: number } {
  const exact = 69 + 12 * Math.log2(freq / 440);
  const midi = Math.round(exact);
  return { midi, cents: Math.round((exact - midi) * 100) };
}

export const pitchClass = (midi: number) => ((midi % 12) + 12) % 12;
export const octaveOf = (midi: number) => Math.floor(midi / 12) - 1;
export const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(pitchClass(midi));

/** "C4", "F♯3"… (sharps by default, flats when asked). */
export function noteName(midi: number, flats = false): string {
  return (flats ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP)[pitchClass(midi)] + octaveOf(midi);
}
export function pcName(midi: number, flats = false): string {
  return (flats ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP)[pitchClass(midi)];
}

/**
 * Parse a note like "C4", "F#3", "Bb2", "F♯3", "B♭2" into MIDI. Throws on nonsense, so content
 * mistakes fail loudly in tests.
 */
export function parseNote(s: string): number {
  const m = /^([A-Ga-g])([#♯b♭]?)(-?\d)$/.exec(s.trim());
  if (!m) throw new Error(`bad note "${s}"`);
  const acc = m[2] === "#" || m[2] === "♯" ? 1 : m[2] === "b" || m[2] === "♭" ? -1 : 0;
  return (Number(m[3]) + 1) * 12 + LETTER_PC[m[1].toUpperCase()] + acc;
}

/* ---------- melodies ---------- */

/** One note (or chord, or rest) with a duration in beats. `midis` is empty for a rest. */
export type Ev = { midis: number[]; beats: number; spelled: string[] };

/**
 * Compact melody notation: space-separated events, each "NOTE:beats". A chord joins notes with
 * "+": "C4+E4+G4:2". A rest is "R:1". Beats default to 1. Example: "E4 D4 C4 D4 E4 E4 E4:2".
 */
export function parseMelody(src: string): Ev[] {
  return src
    .trim()
    .split(/\s+/)
    .map((tok) => {
      const [notes, beatsStr] = tok.split(":");
      const beats = beatsStr === undefined ? 1 : Number(beatsStr);
      if (!(beats > 0)) throw new Error(`bad duration in "${tok}"`);
      if (notes === "R") return { midis: [], beats, spelled: [] };
      const spelled = notes.split("+");
      return { midis: spelled.map(parseNote), beats, spelled };
    });
}

export const totalBeats = (evs: Ev[]) => evs.reduce((a, e) => a + e.beats, 0);

/* ---------- staff positions ---------- */

/** Diatonic step number (C0 = 0, D0 = 1 … C4 = 28). Uses the written letter, so F♯ sits on the F line. */
export function diatonic(spelled: string): number {
  const m = /^([A-Ga-g])([#♯b♭]?)(-?\d)$/.exec(spelled.trim());
  if (!m) throw new Error(`bad note "${spelled}"`);
  return Number(m[3]) * 7 + LETTERS.indexOf(m[1].toUpperCase());
}

export type Clef = "treble" | "bass";

/**
 * Staff position, counted in half-spaces from the bottom line (0 = bottom line, 1 = first space,
 * 8 = top line). Treble bottom line is E4; bass bottom line is G2.
 */
export function staffPos(spelled: string, clef: Clef): number {
  return diatonic(spelled) - (clef === "treble" ? diatonic("E4") : diatonic("G2"));
}

export const accidentalOf = (spelled: string): "" | "♯" | "♭" => {
  const m = /^[A-Ga-g]([#♯b♭]?)/.exec(spelled);
  const a = m?.[1] ?? "";
  return a === "#" || a === "♯" ? "♯" : a === "b" || a === "♭" ? "♭" : "";
};

/* ---------- scales, intervals, chords ---------- */

export const MAJOR = [0, 2, 4, 5, 7, 9, 11, 12];
export const NATURAL_MINOR = [0, 2, 3, 5, 7, 8, 10, 12];
export const MAJOR_TRIAD = [0, 4, 7];
export const MINOR_TRIAD = [0, 3, 7];

export const INTERVAL_NAMES: Record<number, string> = {
  0: "unison",
  1: "minor 2nd",
  2: "major 2nd",
  3: "minor 3rd",
  4: "major 3rd",
  5: "perfect 4th",
  6: "tritone",
  7: "perfect 5th",
  8: "minor 6th",
  9: "major 6th",
  10: "minor 7th",
  11: "major 7th",
  12: "octave",
};

export const KEYBOARD_LOW = 21; // A0
export const KEYBOARD_HIGH = 108; // C8
export const MIDDLE_C = 60;
