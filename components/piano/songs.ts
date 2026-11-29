/*
 * Song mode library: melodies (right hand) with chord symbols (left hand) on one timeline.
 * Melody notation is parseMelody's ("E4 D4 C4:2 R:1"). Chords are "SYMBOL:beats", with "-" for
 * no chord. Every song is traditional or classical and in the public domain.
 * Pure data and functions, tested in Node.
 */
import { NOTE_NAMES_FLAT, NOTE_NAMES_SHARP } from "./theory";

export type Song = {
  id: string;
  title: string;
  by: string;
  /** 1 = first week, 2 = a few weeks in, 3 = stretch. */
  level: 1 | 2 | 3;
  key: string;
  bpm: number;
  beatsPerBar: 2 | 3 | 4;
  /** One beat = this note value, for the subtitle ("quarter" unless the piece counts eighths). */
  beatUnit?: "eighth";
  melody: string;
  chords: string;
  /** A sentence of teaching for the song card and the report. */
  tip: string;
};

/* ---------- chords ---------- */

const ROOT_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITIES: Record<string, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  dim: [0, 3, 6],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
};
const QUALITY_WORDS: Record<string, string> = { "": "major", m: "minor", "7": "dominant 7th", maj7: "major 7th", m7: "minor 7th", dim: "diminished", sus2: "sus2", sus4: "sus4" };

export type ChordInfo = {
  symbol: string;
  /** Display form, with real sharp and flat signs: "F♯m". */
  label: string;
  /** "F♯ minor". */
  long: string;
  root: number; // pitch class
  /** Left-hand voicing in root position, root between F2 and E3: C → C3 E3 G3, G → G2 B2 D3. */
  midis: number[];
  /** Note letters spelled for the chord: F♯m → F♯ A C♯, Gm → G B♭ D. */
  names: string[];
};

/** Parse a chord symbol: C, Am, F#m, Bb, G7, Cmaj7, Dm7, Bdim, Dsus4. Throws on nonsense. */
export function parseChord(symbol: string): ChordInfo {
  const m = /^([A-G])([#b♯♭]?)(maj7|m7|m|7|dim|sus2|sus4)?$/.exec(symbol.trim());
  if (!m) throw new Error(`bad chord "${symbol}"`);
  const [, letter, accRaw, q = ""] = m;
  const acc = accRaw === "#" || accRaw === "♯" ? 1 : accRaw === "b" || accRaw === "♭" ? -1 : 0;
  const root = (ROOT_PC[letter] + acc + 12) % 12;
  const minorish = q === "m" || q === "m7" || q === "dim";
  const flats = acc === -1 || (acc === 0 && (letter === "F" || (["C", "G", "D"].includes(letter) && minorish) || (letter === "C" && q === "7")));
  const names = QUALITIES[q].map((iv) => (flats ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP)[(root + iv) % 12]);
  let base = 41; // F2
  while (base % 12 !== root) base++;
  const accSign = acc === 1 ? "♯" : acc === -1 ? "♭" : "";
  return {
    symbol,
    label: letter + accSign + q,
    long: `${letter}${accSign} ${QUALITY_WORDS[q]}`,
    root,
    midis: QUALITIES[q].map((iv) => base + iv),
    names,
  };
}

/** A chord on the timeline. `info` is null for "-" (no chord). */
export type ChordSpan = { beat: number; beats: number; info: ChordInfo | null };

export function parseChords(src: string): ChordSpan[] {
  let beat = 0;
  return src
    .trim()
    .split(/\s+/)
    .map((tok) => {
      const [sym, b] = tok.split(":");
      const beats = b === undefined ? 1 : Number(b);
      if (!(beats > 0)) throw new Error(`bad chord duration "${tok}"`);
      const span = { beat, beats, info: sym === "-" ? null : parseChord(sym) };
      beat += beats;
      return span;
    });
}

/* ---------- the library ---------- */

export const SONGS: Song[] = [
  {
    id: "mary",
    title: "Mary Had a Little Lamb",
    by: "Traditional",
    level: 1,
    key: "C major",
    bpm: 100,
    beatsPerBar: 4,
    melody: "E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4",
    chords: "C:4 C:4 G:4 C:4 C:4 C:4 G:4 C:4",
    tip: "Three fingers do almost everything: thumb on C, 2 on D, 3 on E. Only two chords, C and G.",
  },
  {
    id: "twinkle",
    title: "Twinkle Twinkle Little Star",
    by: "Traditional",
    level: 1,
    key: "C major",
    bpm: 96,
    beatsPerBar: 4,
    melody:
      "C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 " +
      "G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 " +
      "C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2",
    chords: "C:4 F:2 C:2 F:2 C:2 G:2 C:2 C:2 F:2 C:2 G:2 C:2 F:2 C:2 G:2 C:4 F:2 C:2 F:2 C:2 G:2 C:2",
    tip: "The jump from C up to G is a fifth: thumb to finger 5. The chords change every two beats, so look ahead.",
  },
  {
    id: "ode",
    title: "Ode to Joy",
    by: "Beethoven, Symphony No. 9",
    level: 1,
    key: "C major",
    bpm: 100,
    beatsPerBar: 4,
    melody:
      "E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2 " +
      "E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2 " +
      "D4 D4 E4 C4 D4 E4:0.5 F4:0.5 E4 C4 D4 E4:0.5 F4:0.5 E4 D4 C4 D4 G3:2 " +
      "E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2",
    chords: "C:4 G:4 C:4 C:2 G:2 C:4 G:4 C:4 G:2 C:2 G:4 G:2 C:2 G:2 C:2 C:2 G:2 C:4 G:4 C:4 G:2 C:2",
    tip: "Mostly steps between neighbouring keys. Watch the dotted rhythm at the end of each line: long, short, long.",
  },
  {
    id: "saints",
    title: "When the Saints Go Marching In",
    by: "Traditional spiritual",
    level: 2,
    key: "C major",
    bpm: 112,
    beatsPerBar: 4,
    melody:
      "R:1 C4 E4 F4 G4:4 R:1 C4 E4 F4 G4:4 R:1 C4 E4 F4 G4:2 E4:2 C4:2 E4:2 D4:4 " +
      "R:1 E4 E4 D4 C4:3 C4 E4:2 G4:2 G4 F4:3 R:2 E4 F4 G4:2 E4:2 C4:2 D4:2 C4:4",
    chords: "C:4 C:4 C:4 C:4 C:4 C:4 C:4 G:4 C:4 C:4 C7:4 F:4 C:4 C:4 G:4 C:4",
    tip: "Each phrase starts after a rest: count \"1\" silently, then play C E F. C7 adds a B♭ on top of C.",
  },
  {
    id: "jingle",
    title: "Jingle Bells (chorus)",
    by: "James Lord Pierpont, 1857",
    level: 2,
    key: "C major",
    bpm: 116,
    beatsPerBar: 4,
    melody:
      "E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4 D4 E4:4 F4 F4 F4 F4 F4 E4 E4 E4:0.5 E4:0.5 E4 D4 D4 E4 D4:2 G4:2 " +
      "E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4 D4 E4:4 F4 F4 F4 F4 F4 E4 E4 E4:0.5 E4:0.5 G4 G4 F4 D4 C4:4",
    chords: "C:4 C:4 C:4 C:4 F:4 C:4 G:4 G:4 C:4 C:4 C:4 C:4 F:4 C:4 G:4 C:4",
    tip: "Lots of repeated E's: keep the finger close to the key and bounce. The low C in bar 3 is a stretch for the thumb.",
  },
  {
    id: "grace",
    title: "Amazing Grace",
    by: "Traditional hymn (New Britain)",
    level: 2,
    key: "G major",
    bpm: 80,
    beatsPerBar: 3,
    melody:
      "R:2 D4 " +
      "G4:2 B4:0.5 G4:0.5 B4:2 A4 G4:2 E4 D4:2 D4 " +
      "G4:2 B4:0.5 G4:0.5 B4:2 A4 D5:3 D5:2 B4 " +
      "D5:2 B4:0.5 G4:0.5 B4:2 A4 G4:2 E4 D4:2 D4 " +
      "G4:2 B4:0.5 G4:0.5 B4:2 A4 G4:3",
    chords: "-:3 G:3 G:3 C:3 G:3 G:3 G:3 D:3 D:3 G:3 G7:3 C:3 G:3 Em:3 D:3 G:3",
    tip: "It starts on beat 3 (a pickup). In 3/4, feel one strong beat per bar, like a slow waltz.",
  },
  {
    id: "minuet",
    title: "Minuet in G",
    by: "Christian Petzold (once credited to Bach)",
    level: 3,
    key: "G major",
    bpm: 84,
    beatsPerBar: 3,
    melody:
      "D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4 " +
      "E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4 " +
      "C5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4 C5:0.5 B4:0.5 A4:0.5 G4:0.5 " +
      "F#4 G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:3",
    chords: "G:3 G:3 C:3 G:3 Am:3 G:3 D:3 D:3",
    tip: "Key of G: every F is F♯. The eighth notes run in steps, so keep the fingers over their keys.",
  },
  {
    id: "canon",
    title: "Canon in D",
    by: "Johann Pachelbel",
    level: 3,
    key: "D major",
    bpm: 66,
    beatsPerBar: 4,
    melody: "F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E4:2",
    chords: "D:2 A:2 Bm:2 F#m:2 G:2 D:2 G:2 A:2 D:2 A:2 Bm:2 F#m:2 G:2 D:2 G:2 A:2",
    tip: "The same eight chords twice. Key of D: F♯ and C♯. Learn the chords first with Chords only.",
  },
  {
    id: "elise",
    title: "Für Elise (opening)",
    by: "Ludwig van Beethoven",
    level: 3,
    key: "A minor",
    bpm: 120,
    beatsPerBar: 3,
    beatUnit: "eighth",
    melody:
      "R:2 E5:0.5 D#5:0.5 " +
      "E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 " +
      "A4 R:0.5 C4:0.5 E4:0.5 A4:0.5 " +
      "B4 R:0.5 E4:0.5 G#4:0.5 B4:0.5 " +
      "C5 R:0.5 E4:0.5 E5:0.5 D#5:0.5 " +
      "E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 " +
      "A4 R:0.5 C4:0.5 E4:0.5 A4:0.5 " +
      "B4 R:0.5 E4:0.5 C5:0.5 B4:0.5 " +
      "A4:3",
    chords: "-:3 -:3 Am:3 E:3 Am:3 -:3 Am:3 E:3 Am:3",
    tip: "Rock between E and D♯ with fingers 5 and 4. The chords are Am and E: E major's G♯ is the black key.",
  },
];
