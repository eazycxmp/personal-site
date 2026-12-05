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
  beatsPerBar: 2 | 3 | 4 | 6;
  /** One beat = this note value, for the subtitle ("quarter" unless the piece counts eighths). */
  beatUnit?: "eighth";
  /**
   * Chord jams: the progression in Roman numerals ("I–V–vi–IV"). These pair a famous progression
   * with an original melody built from the chord tones, so playing it teaches the chords.
   */
  jam?: string;
  /** Goes on the "Fast & cool" shelf. */
  fast?: boolean;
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
    id: "birthday",
    title: "Happy Birthday",
    by: "Mildred & Patty Hill (public domain)",
    level: 1,
    key: "C major",
    bpm: 100,
    beatsPerBar: 3,
    melody:
      "R:2 G4:0.75 G4:0.25 A4 G4 C5 B4:2 G4:0.75 G4:0.25 A4 G4 D5 C5:2 G4:0.75 G4:0.25 " +
      "G5 E5 C5 B4 A4 F5:0.75 F5:0.25 E5 C5 D5 C5:3",
    chords: "-:3 C:3 G:3 G:3 C:3 C7:3 F:3 C:2 G:1 C:3",
    tip: "The one everyone asks for. Starts on a pickup, and the big jump up to high G is the fun part. C7 is C with a B♭ on top.",
  },
  {
    id: "auld",
    title: "Auld Lang Syne",
    by: "Traditional Scottish",
    level: 1,
    key: "C major",
    bpm: 84,
    beatsPerBar: 4,
    melody:
      "R:3 G4 C5:1.5 C5:0.5 C5 E5 D5:1.5 C5:0.5 D5 E5 C5:1.5 C5:0.5 E5 G5 A5:3 A5 " +
      "G5:1.5 E5:0.5 E5 C5 D5:1.5 C5:0.5 D5 E5 C5:1.5 A4:0.5 A4 G4 C5:4",
    chords: "-:4 C:4 G:4 C:4 F:4 C:4 G:4 Am:2 F:2 C:4",
    tip: "Long-short dotted rhythm all the way through. Four chords: C, G, F and Am, the same four as most pop songs.",
  },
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
  {
    id: "greensleeves",
    title: "Greensleeves",
    by: "Traditional English, 16th century",
    level: 2,
    key: "A minor",
    bpm: 96,
    beatsPerBar: 3,
    melody:
      "R:2 A4 C5:2 D5 E5:1.5 F5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4 C5:2 A4 A4:1.5 G#4:0.5 A4 B4:2 G#4 E4:2 A4 " +
      "C5:2 D5 E5:1.5 F5:0.5 E5 D5:2 B4 G4:1.5 A4:0.5 B4 C5:1.5 B4:0.5 A4 G#4:1.5 F#4:0.5 G#4 A4:3 A4:3",
    chords: "-:3 Am:3 C:3 G:3 Em:3 F:3 E:3 E:3 E:3 Am:3 C:3 G:3 Em:3 F:3 E:3 Am:3 Am:3",
    tip: "A minor-key classic in 3/4. Five chords: Am, C, G, Em, F, plus E major, whose G♯ gives it that haunting pull back home.",
  },
  {
    id: "rising-sun",
    title: "House of the Rising Sun (broken chords)",
    by: "Traditional American folk song",
    level: 2,
    key: "A minor",
    bpm: 150,
    beatsPerBar: 6,
    beatUnit: "eighth",
    melody: (() => {
      const arp: Record<string, string> = {
        Am: "C4 E4 A4 C5 A4 E4",
        C: "C4 E4 G4 C5 G4 E4",
        D: "D4 F#4 A4 D5 A4 F#4",
        F: "C4 F4 A4 C5 A4 F4",
        E: "E4 G#4 B4 E5 B4 G#4",
      };
      return ["Am", "C", "D", "F", "Am", "C", "E", "E", "Am", "C", "D", "F", "Am", "E", "Am", "E"].map((c) => arp[c]).join(" ");
    })(),
    chords: "Am:6 C:6 D:6 F:6 Am:6 C:6 E:6 E:6 Am:6 C:6 D:6 F:6 Am:6 E:6 Am:6 E:6",
    tip: "The great chord-learning song: the right hand rolls each chord up and down (1 2 3 5 3 2), the left holds the root. Am C D F, Am C E E.",
  },

  {
    id: "susanna",
    title: "Oh! Susanna",
    by: "Stephen Foster, 1848",
    level: 1,
    key: "C major",
    bpm: 108,
    beatsPerBar: 4,
    melody:
      "R:3 C4:0.5 D4:0.5 E4 G4 G4:1.5 A4:0.5 G4 E4 C4:1.5 D4:0.5 E4 E4 D4 C4 D4:3 C4:0.5 D4:0.5 " +
      "E4 G4 G4:1.5 A4:0.5 G4 E4 C4:1.5 D4:0.5 E4 E4 D4 D4 C4:4 " +
      "F4 F4 A4:2 G4 G4 E4 C4 D4:3 C4:0.5 D4:0.5 E4 G4 G4:1.5 A4:0.5 G4 E4 C4:1.5 D4:0.5 E4 E4 D4 D4 C4:4",
    chords: "-:4 C:4 C:4 C:4 G:4 C:4 C:4 G:4 C:4 F:4 C:4 G:4 C:4 C:4 G:4 C:4",
    tip: "A banjo song that sits in one hand position: thumb on C. The chorus jumps up to F and A, so reach with fingers 4 and 5.",
  },
  {
    id: "yankee",
    title: "Yankee Doodle",
    by: "Traditional American",
    level: 1,
    key: "C major",
    bpm: 112,
    beatsPerBar: 4,
    melody: "C5 C5 D5 E5 C5 E5 D5 G4 C5 C5 D5 E5 C5:2 B4:2 C5 C5 D5 E5 F5 E5 D5 C5 B4 G4 A4 B4 C5:2 C5:2",
    chords: "C:4 C:2 G:2 C:4 C:2 G:2 C:4 F:2 G:2 G:4 C:4",
    tip: "Quick and bouncy, nearly all steps. Three chords: C, F and G, the I, IV and V of C major.",
  },
  {
    id: "sailor",
    title: "Drunken Sailor",
    by: "Traditional sea shanty",
    level: 1,
    key: "D minor",
    bpm: 112,
    beatsPerBar: 4,
    melody:
      "A4 A4:0.5 A4:0.5 A4 A4:0.5 A4:0.5 A4 D4 F4 A4 G4 G4:0.5 G4:0.5 G4 G4:0.5 G4:0.5 G4 C4 E4 G4 " +
      "A4 A4:0.5 A4:0.5 A4 A4:0.5 A4:0.5 A4 B4 C5 D5 C5 A4 G4 E4 D4:2 D4:2",
    chords: "Dm:4 Dm:4 C:4 C:4 Dm:4 Dm:4 C:4 Dm:4",
    tip: "Only two chords, Dm and C: the perfect first jam song. Stomp the beat; it's meant to be sung by a crowd.",
  },
  {
    id: "camptown",
    title: "Camptown Races",
    by: "Stephen Foster, 1850",
    level: 2,
    key: "C major",
    bpm: 116,
    beatsPerBar: 4,
    melody: "G4 G4 E4 G4 A4 G4 E4:2 E4:2 D4:2 E4:2 D4:2 G4 G4 E4 G4 A4 G4 E4:2 D4:2 E4 D4 C4:4",
    chords: "C:4 C:4 C:2 G:2 C:2 G:2 C:4 C:4 G:4 C:4",
    tip: "\"Doo-dah, doo-dah\": E to D and back. Keep the quarter notes even and bouncy.",
  },
  {
    id: "silent-night",
    title: "Silent Night",
    by: "Franz Gruber, 1818",
    level: 2,
    key: "C major",
    bpm: 132,
    beatsPerBar: 6,
    beatUnit: "eighth",
    melody:
      "G4:1.5 A4:0.5 G4 E4:3 G4:1.5 A4:0.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 " +
      "A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 A4:2 A4 C5:1.5 B4:0.5 A4 G4:1.5 A4:0.5 G4 E4:3 " +
      "D5:2 D5 F5:1.5 D5:0.5 B4 C5:3 E5:3 C5:1.5 G4:0.5 E4 G4:1.5 F4:0.5 D4 C4:6",
    chords: "C:6 C:6 G7:6 C:6 F:6 C:6 F:6 C:6 G7:6 C:6 C:3 G7:3 C:6",
    tip: "A gentle 6/8: feel two slow beats per bar, each split in three. Three chords: C, F and G7.",
  },
  {
    id: "lullaby",
    title: "Lullaby (Wiegenlied)",
    by: "Johannes Brahms, 1868",
    level: 2,
    key: "C major",
    bpm: 84,
    beatsPerBar: 3,
    melody: "R:2 E4:0.5 E4:0.5 G4:2 E4:0.5 E4:0.5 G4:2 E4:0.5 G4:0.5 C5 B4:1.5 A4:0.5 A4 G4 D4:0.5 E4:0.5 F4 D4 D4:0.5 E4:0.5 F4:2 D4:0.5 F4:0.5 B4:0.5 A4:0.5 G4 B4 C5:3",
    chords: "-:3 C:3 C:3 F:3 C:2 G7:1 G7:3 G7:3 G7:3 C:3",
    tip: "Soft and swaying in 3/4. The little two-note pickups (\"lul-la\") lead into each long note: let those ring.",
  },
  {
    id: "mountain-king",
    fast: true,
    title: "In the Hall of the Mountain King",
    by: "Edvard Grieg, 1875",
    level: 3,
    key: "A minor",
    bpm: 112,
    beatsPerBar: 4,
    melody:
      "A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5 D#5:0.5 B4:0.5 D#5 D5:0.5 Bb4:0.5 D5 " +
      "A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5:0.5 A5:0.5 G5:0.5 E5:0.5 C5:0.5 E5:0.5 G5:2 " +
      "A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5 D#5:0.5 B4:0.5 D#5 D5:0.5 Bb4:0.5 D5 " +
      "A4:0.5 B4:0.5 C5:0.5 D5:0.5 E5:0.5 C5:0.5 E5:0.5 A5:0.5 G5:0.5 E5:0.5 C5:0.5 E5:0.5 G5:2",
    chords: "Am:4 B:2 Bb:2 Am:4 C:4 Am:4 B:2 Bb:2 Am:4 C:4",
    tip: "Sneaky staccato eighth notes, climbing up the A minor scale. Then two surprise chords, B and B♭, slide down by a half step. Start slow and let the speed build, like Grieg does.",
  },
  {
    id: "prelude-c",
    title: "Prelude in C (opening)",
    by: "J. S. Bach, Well-Tempered Clavier",
    level: 3,
    key: "C major",
    bpm: 60,
    beatsPerBar: 4,
    melody: (() => {
      // Each bar is one chord, broken: the left hand holds the low notes, the right hand rolls the top three, twice per half bar.
      const tops = ["G4 C5 E5", "A4 D5 F5", "G4 D5 F5", "G4 C5 E5", "A4 E5 A5", "F#4 A4 D5", "G4 D5 G5", "E4 G4 C5"];
      return tops
        .map((t) => {
          const [a, b, c] = t.split(" ");
          const half = `R:0.5 ${a}:0.25 ${b}:0.25 ${c}:0.25 ${a}:0.25 ${b}:0.25 ${c}:0.25`;
          return `${half} ${half}`;
        })
        .join(" ");
    })(),
    chords: "C:4 Dm7:4 G7:4 C:4 Am:4 D7:4 G:4 Cmaj7:4",
    tip: "Every bar is just one chord, broken into a rolling pattern: the best chord study ever written. Hold the chord in your left hand, roll the top three notes with the right.",
  },

  /* ---------- fast & cool ---------- */
  {
    id: "korobeiniki",
    title: "Korobeiniki (the Tetris tune)",
    by: "Russian folk song, 1861",
    fast: true,
    level: 2,
    key: "A minor",
    bpm: 144,
    beatsPerBar: 4,
    melody:
      "E5 B4:0.5 C5:0.5 D5 C5:0.5 B4:0.5 A4 A4:0.5 C5:0.5 E5 D5:0.5 C5:0.5 B4:1.5 C5:0.5 D5 E5 C5 A4 A4:2 " +
      "D5:1.5 F5:0.5 A5 G5:0.5 F5:0.5 E5:1.5 C5:0.5 E5 D5:0.5 C5:0.5 B4 B4:0.5 C5:0.5 D5 E5 C5 A4 A4:2",
    chords: "Am:4 Am:4 E:4 Am:4 Dm:4 C:4 E:4 Am:4",
    tip: "Yes, the Tetris song: a 160-year-old Russian folk tune. It's all in one hand's reach around A4–A5. Start at 70% and let it build.",
  },
  {
    id: "turkish-march",
    title: "Turkish March (opening)",
    by: "W. A. Mozart, Rondo alla Turca",
    fast: true,
    level: 3,
    key: "E minor",
    bpm: 112,
    beatsPerBar: 2,
    melody:
      "R:1 F#4:0.25 E4:0.25 D#4:0.25 E4:0.25 G4 A4:0.25 G4:0.25 F#4:0.25 G4:0.25 B4 C5:0.25 B4:0.25 A#4:0.25 B4:0.25 " +
      "F#5:0.25 E5:0.25 D#5:0.25 E5:0.25 F#5:0.25 E5:0.25 D#5:0.25 E5:0.25 G5:2 " +
      "E5:0.5 G5:0.5 F#5:0.5 E5:0.5 D#5:0.5 E5:0.5 F#5:0.5 E5:0.5 D#5:0.5 E5:0.5 F#5:0.5 E5:0.5 D#5:0.5 C#5:0.5 B4 E5:2",
    chords: "-:2 Em:2 Em:2 B7:2 Em:2 Em:2 B7:2 B7:2 B7:2 Em:2",
    tip: "Mozart's famous one, moved to E minor so it fits the keyboard. Each little turn is four quick notes around one key (F♯ E D♯ E): fingers 3 2 1 2. Slow it right down first.",
  },
  {
    id: "nachtmusik",
    title: "Eine kleine Nachtmusik (opening)",
    by: "W. A. Mozart",
    fast: true,
    level: 2,
    key: "G major",
    bpm: 132,
    beatsPerBar: 4,
    melody:
      "G4 R:0.5 D4:0.5 G4 R:0.5 D4:0.5 G4:0.5 D4:0.5 G4:0.5 B4:0.5 D5:2 C5 R:0.5 A4:0.5 C5 R:0.5 A4:0.5 C5:0.5 A4:0.5 F#4:0.5 A4:0.5 D4:2 " +
      "G4 R:0.5 D4:0.5 G4 R:0.5 D4:0.5 G4:0.5 D4:0.5 G4:0.5 B4:0.5 D5:2 C5 R:0.5 A4:0.5 C5 R:0.5 A4:0.5 C5:0.5 A4:0.5 F#4:0.5 A4:0.5 D4:2 G4:4",
    chords: "G:4 G:4 D:4 D:4 G:4 G:4 D:4 D:4 G:4",
    tip: "Short, punchy notes with little silences between: lift your finger off quickly. It's just a G chord, then a D chord, climbing up and down.",
  },
  {
    id: "toccata",
    title: "Toccata in D minor (opening)",
    by: "J. S. Bach",
    fast: true,
    level: 3,
    key: "D minor",
    bpm: 60,
    beatsPerBar: 4,
    melody:
      "A5:0.25 G5:0.25 A5:1.5 G5:0.25 F5:0.25 E5:0.25 D5:0.25 C#5 D5:2 R:2 " +
      "A4:0.25 G4:0.25 A4:1.5 E4:0.5 F4:0.5 C#4 D4:2 R:2 D4+F4+A4:4",
    chords: "Dm:2 A7:2 Dm:4 Dm:2 A7:2 Dm:4 Dm:4",
    tip: "The most dramatic opening ever written. A quick flick (A G A), a pause, then a rush down to D. Play it big: hold every long note and let it ring.",
  },

  {
    id: "cucaracha",
    title: "La Cucaracha",
    by: "Traditional Mexican folk song",
    fast: true,
    level: 1,
    key: "F major",
    bpm: 168,
    beatsPerBar: 3,
    melody:
      "R:1.5 C4:0.5 C4:0.5 C4:0.5 F4:1.5 A4:1.5 R:1.5 C4:0.5 C4:0.5 C4:0.5 F4:1.5 A4:1.5 " +
      "R:1 F4:0.5 F4:0.5 E4:0.5 E4:0.5 D4:0.5 D4:0.5 C4:2 " +
      "R:1.5 C4:0.5 C4:0.5 C4:0.5 E4:1.5 G4:1.5 R:1.5 C4:0.5 C4:0.5 C4:0.5 E4:1.5 G4:1.5 " +
      "C5:0.5 D5:0.5 C5:0.5 Bb4:0.5 A4:0.5 G4:0.5 F4:3",
    chords: "-:3 F:3 F:3 F:3 F:3 C7:3 C7:3 C7:3 C7:3 C7:3 C7:3 F:3",
    tip: "The easiest fast song here: three quick C's, then a jump. Only two chords, F and C7. Count it \"1 2 3\", fast.",
  },
  {
    id: "entertainer",
    title: "The Entertainer (main theme)",
    by: "Scott Joplin, 1902",
    fast: true,
    level: 3,
    key: "C major",
    bpm: 96,
    beatsPerBar: 4,
    melody:
      "R:3 D4:0.5 D#4:0.5 E4:0.5 C5 E4:0.5 C5 E4:0.5 C5:0.5 C5:2 C5:0.5 D5:0.5 D#5:0.5 E5:0.5 " +
      "C5:0.5 D5:0.5 E5 B4:0.5 D5 C5:0.5 C5:3 D4:0.5 D#4:0.5 E4:0.5 C5 E4:0.5 C5 E4:0.5 C5:0.5 C5:4",
    chords: "-:4 C:4 C:4 C:2 G7:2 C:4 C:4 C:4",
    tip: "Ragtime: the right hand plays off the beat while you count steady underneath. Swing the little E-to-high-C jumps; the left hand just holds C.",
  },
  {
    id: "bumblebee",
    title: "Flight of the Bumblebee (opening run)",
    by: "Nikolai Rimsky-Korsakov, 1900",
    fast: true,
    level: 3,
    key: "A minor (chromatic)",
    bpm: 84,
    beatsPerBar: 2,
    melody: (() => {
      const a = "E5 D#5 D5 C#5 D5 C#5 C5 B4";
      const b = "C5 C#5 D5 C#5 C5 B4 A#4 A4";
      const q = (x: string) => x.split(" ").map((n) => `${n}:0.25`).join(" ");
      return `${q(a)} ${q(b)} ${q(a)} ${q(b)} A4:2`;
    })(),
    chords: "E7:2 Am:2 E7:2 Am:2 Am:2",
    tip: "The boss level: every white and black key in a row (chromatic). The left hand just rocks E7 to Am underneath. Learn it at 50%, then crank it.",
  },

  /* ---------- chord jams: famous progressions, original melodies made of chord tones ---------- */
  {
    id: "jam-four-chords",
    title: "Four-Chord Pop",
    by: "Chord jam · original melody",
    jam: "I–V–vi–IV",
    level: 1,
    key: "C major",
    bpm: 92,
    beatsPerBar: 4,
    melody: "E4 G4 C5:2 D5 B4 G4:2 C5 A4 E5:2 C5 A4 F4:2 E4 G4 C5 E5 D5:2 B4:2 C5 E5 A4:2 F4 A4 C5:2",
    chords: "C:4 G:4 Am:4 F:4 C:4 G:4 Am:4 F:4",
    tip: "C, G, Am, F: the progression behind \"Let It Be\", \"Don't Stop Believin'\" and \"With or Without You\" (in other keys). Every melody note is in the chord under it.",
  },
  {
    id: "jam-doo-wop",
    title: "50s Doo-Wop",
    by: "Chord jam · original melody",
    jam: "I–vi–IV–V",
    level: 1,
    key: "C major",
    bpm: 76,
    beatsPerBar: 4,
    melody: "G4:2 E4:2 A4:2 C5:2 A4 F4 C5:2 B4 D5 G4:2 E5:2 C5:2 E5 C5 A4:2 F4 A4 C5 A4 B4 D5 C5:2",
    chords: "C:4 Am:4 F:4 G:4 C:4 Am:4 F:4 G:2 C:2",
    tip: "C, Am, F, G: the \"Stand By Me\" and \"Earth Angel\" sound. Am shares two notes with C, so your hand barely moves.",
  },
  {
    id: "jam-sad-pop",
    title: "Sad Pop",
    by: "Chord jam · original melody",
    jam: "vi–IV–I–V",
    level: 1,
    key: "A minor / C major",
    bpm: 84,
    beatsPerBar: 4,
    melody: "E5 C5 A4:2 C5 A4 F4:2 G4 C5 E5:2 D5 B4 G4:2 A4 C5 E5 C5 F5:2 C5:2 E5 G5 C5:2 B4:2 D5:2",
    chords: "Am:4 F:4 C:4 G:4 Am:4 F:4 C:4 G:4",
    tip: "The same four chords as Four-Chord Pop, started on Am: suddenly it sounds moody. That's \"Zombie\" (in E minor) and a thousand ballads.",
  },
  {
    id: "jam-blues",
    title: "12-Bar Blues in C",
    by: "Chord jam · original melody",
    jam: "I7–IV7–V7",
    level: 2,
    key: "C (blues)",
    bpm: 96,
    beatsPerBar: 4,
    melody:
      "C4 E4 G4 Bb4 A4 G4 E4:2 C4 E4 G4 Bb4 C5 Bb4 G4:2 " +
      "F4 A4 C5 Eb5 D5 C5 A4:2 C4 E4 G4 Bb4 A4 G4 E4:2 " +
      "G4 B4 D5 F5 Eb5 C5 A4 F4 E4 G4 C5:2 B4 D5 G4:2",
    chords: "C7:4 C7:4 C7:4 C7:4 F7:4 F7:4 C7:4 C7:4 G7:4 F7:4 C7:4 G7:4",
    tip: "The form behind rock 'n' roll, blues and jams everywhere: 12 bars, three chords. The melody climbs each chord, 7th included: that flat 7th is the bluesy sound.",
  },
  {
    id: "jam-andalusian",
    title: "Andalusian Steps",
    by: "Chord jam · original melody",
    jam: "i–VII–VI–V",
    level: 2,
    key: "A minor",
    bpm: 100,
    beatsPerBar: 4,
    melody: "E5 C5 A4:2 D5 B4 G4:2 C5 A4 F4:2 B4 G#4 E4:2 A4 C5 E5:2 G4 B4 D5:2 F4 A4 C5:2 E4 G#4 B4:2",
    chords: "Am:4 G:4 F:4 E:4 Am:4 G:4 F:4 E:4",
    tip: "Am, G, F, E: four chords stepping down, the sound of \"Hit the Road Jack\" and flamenco. Same shape each time, slide it down a key.",
  },
  {
    id: "jam-two-five-one",
    title: "Jazz ii–V–I",
    by: "Chord jam · original melody",
    jam: "ii7–V7–Imaj7",
    level: 3,
    key: "C major",
    bpm: 84,
    beatsPerBar: 4,
    melody: "D4 F4 A4 C5 B4 G4 F4 D4 E4 G4 B4 C5 B4:4 A4 C5 F5 A4 G4 B4 D5 F5 E5 C5 G4 E4 C5:4",
    chords: "Dm7:4 G7:4 Cmaj7:4 Cmaj7:4 Dm7:4 G7:4 Cmaj7:4 Cmaj7:4",
    tip: "Four-note chords, the jazz way: Dm7, G7, Cmaj7. Each just adds a 7th on top of a triad you already know. That held B over Cmaj7 is the jazzy colour.",
  },
];
