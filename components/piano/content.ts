/*
 * Curriculum for the piano tutor: eleven stages from "where is C?" to real pieces.
 * Notation: see parseMelody in theory.ts ("E4 D4 C4:2 R:1 C4+E4+G4:4"). Middle C = C4.
 * All songs are traditional or classical and in the public domain.
 */
import type { Exercise, PianoUnit } from "./types";
import type { Clef } from "./theory";

/* ---------- small builders to keep the data readable ---------- */

const find = (note: string, prompt: string, anyOctave = false): Exercise =>
  anyOctave ? { kind: "find", note, anyOctave: true, prompt } : { kind: "find", note, prompt };

const read = (note: string, clef: Clef = "treble"): Exercise => ({ kind: "read", note, clef });

const echo = (melody: string, prompt?: string): Exercise =>
  prompt ? { kind: "echo", melody, prompt } : { kind: "echo", melody };

const melody = (title: string, notes: string, hint?: string, clef: Clef = "treble"): Exercise =>
  hint ? { kind: "melody", melody: notes, clef, title, hint } : { kind: "melody", melody: notes, clef, title };

const bass = (title: string, notes: string, hint?: string): Exercise => melody(title, notes, hint, "bass");

const rhythm = (
  title: string,
  notes: string,
  bpm: number,
  beatsPerBar: 2 | 3 | 4,
  hint?: string,
  clef: Clef = "treble",
): Exercise =>
  hint
    ? { kind: "rhythm", melody: notes, clef, bpm, beatsPerBar, title, hint }
    : { kind: "rhythm", melody: notes, clef, bpm, beatsPerBar, title };

const chord = (name: string, notes: string[], hint?: string): Exercise =>
  hint ? { kind: "chord", notes, name, hint } : { kind: "chord", notes, name };

/* ---------- songs, written once and reused ---------- */

// Mary Had a Little Lamb (traditional), C position.
const MARY =
  "E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 " + "E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4";

// Ode to Joy (Beethoven, Symphony No. 9), C position.
const ODE_A = "E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2";
const ODE_B = "E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2";

// Twinkle Twinkle Little Star (traditional), C position plus A4.
const TWINKLE_A = "C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2";
const TWINKLE_B = "G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2";

// Frère Jacques (traditional), in C.
const FRERE =
  "C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 " +
  "G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 " +
  "C4 G3 C4:2 C4 G3 C4:2";

// Minuet in G (attributed to Christian Petzold), right hand, first eight bars.
const MINUET =
  "D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4 " +
  "E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4 " +
  "C5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4 C5:0.5 B4:0.5 A4:0.5 G4:0.5 " +
  "F#4 G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:3";

// Für Elise (Beethoven), opening phrase. Eighth = 1 beat, so each 3/8 bar is 3 beats.
const ELISE =
  "R:2 E5:0.5 D#5:0.5 " +
  "E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 " +
  "A4 R:0.5 C4:0.5 E4:0.5 A4:0.5 " +
  "B4 R:0.5 E4:0.5 G#4:0.5 B4:0.5 " +
  "C5 R:0.5 E4:0.5 E5:0.5 D#5:0.5 " +
  "E5:0.5 D#5:0.5 E5:0.5 B4:0.5 D5:0.5 C5:0.5 " +
  "A4 R:0.5 C4:0.5 E4:0.5 A4:0.5 " +
  "B4 R:0.5 E4:0.5 C5:0.5 B4:0.5 " +
  "A4:3";

// Amazing Grace (traditional, tune "New Britain"), in G, 3/4, pickup on beat 3.
const GRACE =
  "R:2 D4 " +
  "G4:2 B4:0.5 G4:0.5 B4:2 A4 G4:2 E4 D4:2 D4 " +
  "G4:2 B4:0.5 G4:0.5 B4:2 A4 D5:3 D5:2 B4 " +
  "D5:2 B4:0.5 G4:0.5 B4:2 A4 G4:2 E4 D4:2 D4 " +
  "G4:2 B4:0.5 G4:0.5 B4:2 A4 G4:3";

/* ---------- chords used in several places ---------- */

const C_MAJ = "C4+E4+G4";
const F_MAJ_CLOSE = "C4+F4+A4"; // F in 2nd inversion, close to C
const G_MAJ_CLOSE = "B3+D4+G4"; // G in 1st inversion, close to C
const A_MIN_CLOSE = "C4+E4+A4"; // Am in 1st inversion
const F_LOW = "A3+C4+F4"; // F in 1st inversion (for I–V–vi–IV)

export const PIANO_UNITS: PianoUnit[] = [
  /* ================= Stage 1 ================= */
  {
    id: "find-your-way",
    emoji: "🧭",
    title: "Find your way",
    stage: "Stage 1 · Find your way",
    blurb: "Meet the keyboard. Learn to spot any key in a second using the black-key groups as a map.",
    lessons: [
      {
        id: "black-key-groups",
        title: "Twos and threes",
        points: [
          "The black keys come in groups of two and three, repeating all the way up the keyboard.",
          "These groups are your map: every white key is named by where it sits next to them.",
          "Sit centred on the keyboard, feet flat, elbows a little in front of your body, wrists level.",
          "Play with curved fingers, as if holding a small ball, using the fleshy tips.",
        ],
        exercises: [
          find("C#4", "Find a group of two black keys near the middle and play the left one.", true),
          find("D#4", "Now the right black key in that group of two.", true),
          find("F#4", "Find a group of three black keys. Play the left one.", true),
          find("G#4", "Play the middle black key of the three.", true),
          find("A#4", "And the right black key of the three. You've got the map!", true),
          find("C#5", "Move up: find the next group of two and play its left key.", true),
        ],
      },
      {
        id: "find-c-d-e",
        title: "C, D and E",
        points: [
          "C is the white key just to the left of any group of two black keys.",
          "D sits between the two black keys, like a dog in its kennel.",
          "E is just to the right of the group of two.",
          "Say the note name out loud as you play it: it locks it in faster.",
        ],
        exercises: [
          find("C4", "Find any C: left of a group of two black keys.", true),
          find("C4", "Find a different C, higher or lower. Every one counts.", true),
          find("D4", "Find any D: snug between the two black keys.", true),
          find("E4", "Find any E: right of the two black keys.", true),
          find("C4", "Back to C. Getting quicker?", true),
          find("E4", "Find another E.", true),
          find("D4", "And a D, anywhere you like.", true),
        ],
      },
      {
        id: "all-white-keys",
        title: "F, G, A, B: all the white keys",
        points: [
          "The white keys use just seven letters: A B C D E F G, then they start again.",
          "F is just left of a group of three black keys; B is just right of it.",
          "G and A sit inside the group of three: G on the left, A on the right.",
          "Going right the letters go forward (C D E); going left they go backward (C B A).",
        ],
        exercises: [
          find("F4", "Find any F: left of the three black keys.", true),
          find("B4", "Find any B: right of the three black keys.", true),
          find("G4", "Find any G: left gap inside the three.", true),
          find("A4", "Find any A: right gap inside the three.", true),
          find("E4", "Quick check: find an E.", true),
          find("B4", "And a B.", true),
          find("F4", "Now an F. F and E are neighbours with no black key between!", true),
          find("C4", "Finish on a C. You can now name every white key.", true),
        ],
      },
      {
        id: "middle-c",
        title: "Middle C",
        points: [
          "Middle C is the C nearest the centre of the keyboard, usually right in front of the brand name.",
          "We call it C4. The number tells you which octave you're in.",
          "It's home base: most early music sits just above or just below it.",
          "Your right thumb usually plays it to start; keep the other fingers resting on D, E, F, G.",
        ],
        exercises: [
          find("C4", "Find middle C, right in the centre."),
          find("D4", "Step up one white key: D4."),
          find("E4", "One more: E4."),
          find("B3", "Now step down from middle C: B3."),
          find("A3", "And one more down: A3."),
          find("G4", "Up to G4: five white keys above middle C."),
          find("C4", "Back home to middle C."),
        ],
      },
      {
        id: "octaves",
        title: "Octaves: same letter, higher or lower",
        points: [
          "From one C to the next C is an octave: eight white keys counting both ends.",
          "Notes with the same letter sound alike, just higher or lower.",
          "Each octave number starts on C: C3 is below middle C, C5 is above it.",
          "Move your whole arm to jump octaves, not just your fingers stretching.",
        ],
        exercises: [
          find("C4", "Start on middle C (C4)."),
          find("C5", "Jump up an octave to C5."),
          find("C3", "Now down to C3, an octave below middle C."),
          find("G3", "Find G3, the G just below middle C."),
          find("G5", "Find G5, two Gs above that."),
          find("E5", "Find E5."),
          find("A2", "Low and rumbly: find A2."),
          find("C6", "High and bright: find C6."),
        ],
      },
    ],
  },

  /* ================= Stage 2 ================= */
  {
    id: "reading-notes",
    emoji: "📖",
    title: "Reading notes",
    stage: "Stage 2 · Reading notes",
    blurb: "Learn to read the treble clef so the staff becomes a picture of where your fingers go.",
    lessons: [
      {
        id: "treble-c-to-g",
        title: "Middle C to G",
        points: [
          "The staff has five lines. Higher on the staff means higher on the keyboard.",
          "The treble clef (the curly sign) is for the right hand and notes above middle C.",
          "Middle C sits on its own little line below the staff, called a ledger line.",
          "Each step up the staff, line to space to line, is one white key to the right.",
        ],
        exercises: [
          read("C4"),
          read("D4"),
          read("E4"),
          read("F4"),
          read("G4"),
          read("E4"),
          read("C4"),
          read("F4"),
          read("D4"),
          read("G4"),
        ],
      },
      {
        id: "treble-lines",
        title: "The lines: E G B D F",
        points: [
          "From the bottom up, the treble lines are E G B D F.",
          "Remember it with \"Every Good Boy Deserves Fun\".",
          "Line notes have the line running through the middle of the note head.",
          "Each line is two white keys above the one below it: you skip a key each time.",
        ],
        exercises: [read("E4"), read("G4"), read("B4"), read("D5"), read("F5"), read("B4"), read("E4"), read("D5"), read("G4"), read("F5")],
      },
      {
        id: "treble-spaces",
        title: "The spaces: F A C E",
        points: [
          "The four spaces, bottom to top, spell FACE.",
          "Space notes sit between two lines, not crossed by one.",
          "The C in FACE is C5: one octave above middle C.",
        ],
        exercises: [read("F4"), read("A4"), read("C5"), read("E5"), read("A4"), read("F4"), read("E5"), read("C5")],
      },
      {
        id: "treble-landmarks",
        title: "Landmark notes",
        points: [
          "Landmarks are a few notes you know instantly, so you can count from them.",
          "Treble landmarks: middle C (ledger below), G4 (second line, where the clef curls) and C5 (third space).",
          "For any other note, find the nearest landmark and step up or down.",
          "Read in steps (next line or space) and skips (jump a line): it's faster than naming every note.",
        ],
        exercises: [
          read("G4"),
          read("C5"),
          read("A4"),
          read("B4"),
          read("D5"),
          read("F4"),
          read("E5"),
          read("D4"),
          read("G5"),
          read("C4"),
        ],
      },
    ],
  },

  /* ================= Stage 3 ================= */
  {
    id: "rhythm",
    emoji: "🥁",
    title: "Rhythm",
    stage: "Stage 3 · Rhythm",
    blurb: "Feel the beat. Learn how long notes last and play them in time with the metronome.",
    lessons: [
      {
        id: "quarter-notes",
        title: "Quarter notes: one beat each",
        points: [
          "Music has a steady pulse called the beat, like a heartbeat. The metronome clicks it for you.",
          "A quarter note (filled head with a stem) lasts one beat.",
          "In 4/4 time, beats are grouped in fours. Count \"1 2 3 4\" out loud.",
          "Let your finger drop into the key from the knuckle, then release it in time for the next note.",
        ],
        exercises: [
          rhythm("Four on C", "C4 C4 C4 C4", 60, 4, "Count 1 2 3 4 with the clicks."),
          rhythm("Two bars on C", "C4 C4 C4 C4 C4 C4 C4 C4", 60, 4),
          rhythm("C and G", "C4 C4 G4 G4 C4 C4 G4 G4", 60, 4, "Thumb on C, pinky on G."),
          rhythm("Back and forth", "C4 G4 C4 G4 C4 G4 C4 G4", 66, 4),
          rhythm("Little faster", "C4 C4 G4 G4 G4 G4 C4 C4", 72, 4),
        ],
      },
      {
        id: "half-whole-notes",
        title: "Half and whole notes",
        points: [
          "A half note (hollow head with a stem) lasts two beats.",
          "A whole note (hollow head, no stem) lasts four beats: a full bar of 4/4.",
          "Keep the key held down for the whole count. Let go exactly on the next beat, not early.",
          "Keep counting through long notes: \"1 2 3 4\" doesn't stop because your finger isn't moving.",
        ],
        exercises: [
          rhythm("Half notes", "C4:2 C4:2 C4:2 C4:2", 60, 4, "Hold for 1-2, play again on 3."),
          rhythm("Whole notes", "C4:4 G4:4", 60, 4, "Hold all four beats."),
          rhythm("Quarters then a half", "C4 C4 C4:2 G4 G4 G4:2", 66, 4),
          rhythm("Mix of three", "C4:4 G4:2 G4:2 C4 C4 C4 C4 C4:4", 66, 4),
          rhythm("Long and short", "G4:2 C4 C4 G4:2 C4 C4 G4:4 C4:4", 72, 4),
        ],
      },
      {
        id: "rests",
        title: "Rests: counted silence",
        points: [
          "A rest means silence for a set number of beats. It's still part of the music.",
          "A quarter rest is one beat of silence; a half rest is two; a whole rest is a full bar.",
          "Lift your finger off the key on a rest, but keep counting and keep your hand ready.",
        ],
        exercises: [
          rhythm("Play, rest", "C4 R:1 C4 R:1 C4 R:1 C4 R:1", 60, 4, "Lift off on the rests."),
          rhythm("Three and a rest", "C4 C4 C4 R:1 G4 G4 G4 R:1", 66, 4),
          rhythm("Half rest", "C4 C4 R:2 G4 G4 R:2", 66, 4),
          rhythm("Rest first", "R:1 C4 C4 C4 R:1 G4 G4 G4", 66, 4, "Count \"1\" silently, then play on 2."),
          rhythm("Whole-bar rest", "C4 G4 C4 G4 R:4 C4:2 G4:2 C4:4", 72, 4),
        ],
      },
      {
        id: "three-four",
        title: "Counting in 3/4",
        points: [
          "In 3/4 time each bar has three beats. Count \"1 2 3, 1 2 3\".",
          "Beat 1 is the strong one: it gives waltzes their swing.",
          "A dotted half note lasts three beats: a full bar of 3/4.",
        ],
        exercises: [
          rhythm("Waltz on C", "C4 C4 C4 C4 C4 C4", 60, 3, "Lean a little on beat 1."),
          rhythm("Strong and weak", "C4 G4 G4 C4 G4 G4", 66, 3),
          rhythm("Half plus one", "C4:2 G4 C4:2 G4", 66, 3),
          rhythm("Dotted half", "C4:3 G4:3 C4 G4 G4 C4:3", 66, 3, "Hold for all of 1-2-3."),
          rhythm("With a rest", "C4 R:1 G4 C4 R:1 G4 C4:2 R:1 C4:3", 72, 3),
        ],
      },
      {
        id: "rhythm-mix",
        title: "Putting it together",
        points: [
          "Real music mixes all these lengths. Read ahead so you know what's coming.",
          "If you slip, don't stop: jump back in on the next beat 1.",
          "Stay relaxed. Tension makes rhythm stiff and tires your hand.",
        ],
        exercises: [
          rhythm("Mixed bars", "C4 C4 G4:2 C4:2 R:2 G4 G4 G4 G4 C4:4", 66, 4),
          rhythm("Two notes, many shapes", "C4:2 D4:2 C4 D4 C4 R:1 D4:4 C4 R:1 C4:2", 66, 4, "Thumb on C, finger 2 on D."),
          rhythm("Waltz mix", "C4:2 D4 C4:3 D4 D4 D4 C4:2 R:1", 72, 3),
          rhythm("Busy then calm", "C4 D4 C4 D4 C4:2 D4:2 C4:4 R:4", 72, 4),
          rhythm("Final check", "R:1 C4 C4 C4 D4:2 D4:2 C4 R:1 D4 R:1 C4:4", 80, 4),
        ],
      },
    ],
  },

  /* ================= Stage 4 ================= */
  {
    id: "first-melodies",
    emoji: "🎵",
    title: "First melodies",
    stage: "Stage 4 · First melodies",
    blurb: "Put your right hand in C position and play real tunes, first at your own pace, then in time.",
    lessons: [
      {
        id: "c-position",
        title: "C position",
        points: [
          "Place your right thumb (finger 1) on middle C, and fingers 2 3 4 5 on D E F G.",
          "One finger per key means you never have to look for the next note.",
          "Keep the hand still and let the fingers do the work. Thumb plays on its side tip.",
        ],
        exercises: [
          melody("Five-finger walk", "C4 D4 E4 F4 G4", "Fingers 1 2 3 4 5."),
          melody("Walk back down", "G4 F4 E4 D4 C4", "Fingers 5 4 3 2 1."),
          melody("Up and down", "C4 D4 E4 F4 G4 F4 E4 D4 C4"),
          melody("Skips", "C4 E4 G4 E4 C4", "Fingers 1 3 5 3 1."),
          melody("Neighbours", "E4 D4 C4 D4 E4 F4 G4"),
          rhythm("In time", "C4 D4 E4 F4 G4:2 G4:2 G4 F4 E4 D4 C4:4", 72, 4),
        ],
      },
      {
        id: "mary-lamb",
        title: "Mary Had a Little Lamb",
        points: [
          "Uses only C, D, E and G. Fingers 1, 2, 3 and 5.",
          "Learn it in two halves first, then join them up.",
          "Repeated notes: lift the finger slightly between each one so every note sounds.",
        ],
        exercises: [
          melody("First half", "E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2", "Start on finger 3 (E)."),
          melody("Second half", "E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4"),
          melody("Mary Had a Little Lamb", MARY),
          rhythm("Mary, slowly", MARY, 66, 4, "Hold the half notes for two beats."),
          rhythm("Mary, in tempo", MARY, 80, 4),
        ],
      },
      {
        id: "ode-to-joy",
        title: "Ode to Joy",
        points: [
          "Beethoven's famous theme from his Ninth Symphony, entirely in C position.",
          "It moves by step, so each finger hands over to its neighbour.",
          "Near the end of each line: a long-short pair. Hold the first note a bit longer, then quickly play the next.",
        ],
        exercises: [
          melody("Line 1", ODE_A, "Start on finger 3 (E)."),
          melody("Line 2", ODE_B, "Same start, different ending: it lands home on C."),
          melody("Ode to Joy", ODE_A + " " + ODE_B),
          rhythm("Line 1 in time", ODE_A, 66, 4, "Count \"3-and 4\" for the long-short."),
          rhythm("Ode to Joy, slowly", ODE_A + " " + ODE_B, 66, 4),
          rhythm("Ode to Joy, in tempo", ODE_A + " " + ODE_B, 80, 4),
        ],
      },
      {
        id: "twinkle",
        title: "Twinkle Twinkle Little Star",
        points: [
          "This one reaches one note past C position: A4. Stretch your pinky up for it, then come back.",
          "The tune has three lines; the last line is the same as the first.",
          "Make the big leap from C to G with the thumb and pinky, keeping the hand open.",
        ],
        exercises: [
          melody("Line 1", TWINKLE_A, "On A, finger 5 stretches; play the following G with finger 4."),
          melody("Line 2", TWINKLE_B, "Start with finger 5 on G."),
          melody("Twinkle Twinkle", TWINKLE_A + " " + TWINKLE_B + " " + TWINKLE_A),
          rhythm("Line 1 in time", TWINKLE_A, 72, 4),
          rhythm("Twinkle Twinkle in time", TWINKLE_A + " " + TWINKLE_B + " " + TWINKLE_A, 80, 4),
        ],
      },
      {
        id: "frere-jacques",
        title: "Frère Jacques",
        points: [
          "A round: friends can start it at different times and it still fits together.",
          "Line 3 has quick notes, two per beat. Count \"1-and 2-and\" there.",
          "The last line dips below middle C to G3: shift finger 1 down for it, then back.",
        ],
        exercises: [
          melody("Lines 1 and 2", "C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2"),
          melody("Line 3", "G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4", "Quick, light fingers."),
          melody("Line 4", "C4 G3 C4:2 C4 G3 C4:2", "Thumb drops down to G3, then back up."),
          melody("Frère Jacques", FRERE),
          rhythm("Frère Jacques, slowly", FRERE, 60, 4),
          rhythm("Frère Jacques, in tempo", FRERE, 76, 4),
        ],
      },
    ],
  },

  /* ================= Stage 5 ================= */
  {
    id: "left-hand-bass-clef",
    emoji: "🎼",
    title: "Left hand & bass clef",
    stage: "Stage 5 · Left hand & bass clef",
    blurb: "Wake up your left hand and learn the bass clef, where the low notes and bass lines live.",
    lessons: [
      {
        id: "bass-c-to-g",
        title: "Bass clef: C3 to G3",
        points: [
          "The bass clef (the curl with two dots) is for the left hand and notes below middle C.",
          "Its two dots surround the F line: the fourth line up is F3.",
          "C3 sits in the second space from the bottom. G3 is the top space.",
        ],
        exercises: [read("C3", "bass"), read("D3", "bass"), read("E3", "bass"), read("F3", "bass"), read("G3", "bass"), read("E3", "bass"), read("C3", "bass"), read("G3", "bass")],
      },
      {
        id: "bass-lines-spaces",
        title: "Lines and spaces",
        points: [
          "Bass lines, bottom up: G B D F A. \"Good Boys Do Fine Always.\"",
          "Bass spaces, bottom up: A C E G. \"All Cows Eat Grass.\"",
          "Middle C sits on a ledger line just above the bass staff.",
          "Landmarks: F3 (between the dots), C3 (second space) and middle C (ledger above).",
        ],
        exercises: [
          read("G2", "bass"),
          read("B2", "bass"),
          read("D3", "bass"),
          read("F3", "bass"),
          read("A3", "bass"),
          read("A2", "bass"),
          read("C3", "bass"),
          read("E3", "bass"),
          read("G3", "bass"),
          read("C4", "bass"),
        ],
      },
      {
        id: "left-hand-c-position",
        title: "Left-hand C position",
        points: [
          "Left pinky (finger 5) on C3, then fingers 4 3 2 1 on D E F G. Thumb ends on G3.",
          "Finger numbers mirror the right hand: thumbs are always 1.",
          "The left hand is often weaker at first. Go slowly and keep the fingers curved.",
        ],
        exercises: [
          bass("Five-finger walk", "C3 D3 E3 F3 G3", "Fingers 5 4 3 2 1."),
          bass("Walk back down", "G3 F3 E3 D3 C3", "Thumb to pinky."),
          bass("Skips", "C3 E3 G3 E3 C3", "Fingers 5 3 1 3 5."),
          bass("Up and down", "C3 D3 E3 F3 G3 F3 E3 D3 C3"),
          rhythm("In time", "C3 D3 E3 F3 G3:2 E3:2 C3:4", 66, 4, undefined, "bass"),
          rhythm("Waltz walk", "C3 E3 G3 G3 E3 C3 C3 D3 E3 C3:3", 66, 3, undefined, "bass"),
        ],
      },
      {
        id: "first-bass-lines",
        title: "Simple bass lines",
        points: [
          "A bass line is the low foundation under a song. It often just plays the chord's root note.",
          "C and G are the two most important bass notes in C major.",
          "Play bass notes firmly but not harshly: let the arm's weight do it.",
        ],
        exercises: [
          bass("Root and fifth", "C3:2 G3:2 C3:2 G3:2"),
          bass("Mary's bass", "C3:4 G3:4 C3:4 C3:4", "These notes sit under Mary Had a Little Lamb."),
          rhythm("Steady C and G", "C3:2 G3:2 C3:2 G3:2 C3:2 G3:2 C3:4", 66, 4, "Pinky on C, thumb on G.", "bass"),
          rhythm("Walking bass", "C3 D3 E3 G3 F3 E3 D3 G3 C3:4", 70, 4, undefined, "bass"),
          rhythm("Bass with rests", "C3 R:1 G3 R:1 C3 R:1 G3 R:1 F3 R:1 G3 R:1 C3:2 R:2", 72, 4, undefined, "bass"),
          rhythm("Ode to Joy bass", "C3:4 G3:4 C3:4 G3:4 C3:4 G3:4 C3:4 G3:2 C3:2", 72, 4, undefined, "bass"),
        ],
      },
    ],
  },

  /* ================= Stage 6 ================= */
  {
    id: "scales",
    emoji: "🪜",
    title: "Scales",
    stage: "Stage 6 · Scales",
    blurb: "Scales are the alphabet of keys. Learn four of them and the thumb-tuck that lets you play past five notes.",
    lessons: [
      {
        id: "c-major-scale",
        title: "C major",
        points: [
          "A major scale is eight notes, C to C, using only white keys in C major.",
          "Five fingers can't reach eight notes, so the thumb tucks under the hand to keep going.",
          "Right hand up: 1 2 3, tuck thumb to F, then 1 2 3 4 5. Coming down, finger 3 crosses over the thumb.",
          "Keep the wrist level and smooth: no bumps when the thumb passes under.",
        ],
        exercises: [
          melody("Tuck practice", "C4 D4 E4 F4", "Play E with finger 3, then slide thumb under to F."),
          melody("C major up", "C4 D4 E4 F4 G4 A4 B4 C5", "Thumb tucks under after E: 1 2 3 1 2 3 4 5."),
          melody("C major down", "C5 B4 A4 G4 F4 E4 D4 C4", "5 4 3 2 1, then 3 crosses over: 3 2 1."),
          melody("Up and down", "C4 D4 E4 F4 G4 A4 B4 C5 B4 A4 G4 F4 E4 D4 C4"),
          bass(
            "Left hand C major",
            "C3 D3 E3 F3 G3 A3 B3 C4",
            "Left hand: 5 4 3 2 1, then finger 3 crosses over to A: 3 2 1.",
          ),
          rhythm(
            "C major in time",
            "C4 D4 E4 F4 G4 A4 B4 C5 B4 A4 G4 F4 E4 D4 C4:2",
            66,
            4,
            "Thumb tucks under after E: 1 2 3 1 2 3 4 5.",
          ),
        ],
      },
      {
        id: "g-major-scale",
        title: "G major (one sharp)",
        points: [
          "G major has one black key: F♯ (F sharp), the black key just right of F.",
          "A sharp ♯ means \"the very next key up\", usually the black one.",
          "Same right-hand fingering as C: 1 2 3, tuck, 1 2 3 4 5. Finger 4 lands on F♯.",
        ],
        exercises: [
          find("F#4", "Find F♯4, the black key just right of F."),
          read("F#4"),
          read("F#5"),
          melody("G major up", "G4 A4 B4 C5 D5 E5 F#5 G5", "Thumb tucks under after B: 1 2 3 1 2 3 4 5."),
          melody("G major down", "G5 F#5 E5 D5 C5 B4 A4 G4", "5 4 3 2 1, then 3 crosses over to B."),
          melody("Up and down", "G4 A4 B4 C5 D5 E5 F#5 G5 F#5 E5 D5 C5 B4 A4 G4"),
          rhythm("G major in time", "G4 A4 B4 C5 D5 E5 F#5 G5 F#5 E5 D5 C5 B4 A4 G4:2", 66, 4, "Watch for F♯ near the top."),
        ],
      },
      {
        id: "f-major-scale",
        title: "F major (one flat)",
        points: [
          "F major has one black key: B♭ (B flat), the black key just left of B.",
          "A flat ♭ means \"the very next key down\".",
          "Right hand fingering is different here: 1 2 3 4 on F G A B♭, then the thumb tucks to C: 1 2 3 4.",
          "Finger 4 always lands on B♭ in this scale. That's your check.",
        ],
        exercises: [
          find("Bb4", "Find B♭4, the black key just left of B."),
          read("Bb4"),
          melody("First four", "F4 G4 A4 Bb4", "Fingers 1 2 3 4."),
          melody("F major up", "F4 G4 A4 Bb4 C5 D5 E5 F5", "Thumb tucks under after B♭: 1 2 3 4 1 2 3 4."),
          melody("F major down", "F5 E5 D5 C5 Bb4 A4 G4 F4", "4 3 2 1, then finger 4 crosses over to B♭."),
          rhythm("F major in time", "F4 G4 A4 Bb4 C5 D5 E5 F5 E5 D5 C5 Bb4 A4 G4 F4:2", 66, 4),
        ],
      },
      {
        id: "a-minor-scale",
        title: "A natural minor",
        points: [
          "A minor uses the same white keys as C major, but starts and ends on A.",
          "Starting on a different note changes the mood: minor sounds darker, more wistful.",
          "Fingering is like C major: 1 2 3, tuck, 1 2 3 4 5.",
        ],
        exercises: [
          melody("A minor up", "A3 B3 C4 D4 E4 F4 G4 A4", "Thumb tucks under after C: 1 2 3 1 2 3 4 5."),
          melody("A minor down", "A4 G4 F4 E4 D4 C4 B3 A3", "5 4 3 2 1, then 3 crosses over to C."),
          melody("Up and down", "A3 B3 C4 D4 E4 F4 G4 A4 G4 F4 E4 D4 C4 B3 A3"),
          echo("A3 C4 E4 A4", "Hear how minor sounds. Play it back."),
          rhythm("A minor in time", "A3 B3 C4 D4 E4 F4 G4 A4 G4 F4 E4 D4 C4 B3 A3:2", 66, 4),
          rhythm("Minor waltz", "A3 C4 E4 A4:3 G4 F4 E4 A3:3", 72, 3),
        ],
      },
    ],
  },

  /* ================= Stage 7 ================= */
  {
    id: "intervals-chords",
    emoji: "🎹",
    title: "Intervals & chords",
    stage: "Stage 7 · Intervals & chords",
    blurb: "Hear the distance between notes, then stack them into the chords behind almost every song.",
    lessons: [
      {
        id: "seconds-thirds",
        title: "Seconds and thirds",
        points: [
          "An interval is the distance between two notes, counted in letter names including both ends.",
          "C to D is a 2nd (a step). C to E is a 3rd (a skip). On the staff: line to space is a 2nd, line to line is a 3rd.",
          "Steps sound like walking; thirds sound sweet and are the building block of chords.",
        ],
        exercises: [
          melody("Seconds", "C4 D4 D4 E4 E4 F4 F4 G4", "Neighbouring fingers each time."),
          melody("Thirds", "C4 E4 D4 F4 E4 G4", "Skip one finger each time."),
          echo("C4 D4", "A 2nd. Play it back."),
          echo("C4 E4", "A 3rd. Play it back."),
          echo("E4 F4 E4"),
          echo("G4 E4 C4", "Thirds falling down."),
        ],
      },
      {
        id: "fourths-fifths-octaves",
        title: "Fourths, fifths and octaves",
        points: [
          "C to F is a 4th, C to G is a 5th, C to C is an octave.",
          "Fifths sound open and strong: think of a fanfare. Octaves sound like the same note, higher.",
          "Learning intervals by sound lets you work out tunes by ear later.",
        ],
        exercises: [
          melody("Fourths", "C4 F4 D4 G4 E4 A4"),
          melody("Fifths", "C4 G4 D4 A4 E4 B4", "Thumb and pinky, moving up together."),
          melody("Octaves", "C4 C5 G3 G4", "Open the hand wide, or move it."),
          echo("C4 G4", "A 5th. Play it back."),
          echo("C4 F4", "A 4th."),
          echo("C4 C5", "An octave."),
          echo("G4 C4 G4", "Down a 5th and back."),
        ],
      },
      {
        id: "major-triads",
        title: "Major triads: C, F, G",
        points: [
          "A triad is three notes stacked in thirds: root, third and fifth. C major is C E G.",
          "Major chords sound bright and settled.",
          "Use fingers 1 3 5 and press the keys at exactly the same time, with the arm's weight.",
          "C, F and G are the three main chords of C major: with them you can play hundreds of songs.",
        ],
        exercises: [
          chord("C major", ["C4", "E4", "G4"], "Fingers 1 3 5 on C E G."),
          chord("F major", ["F4", "A4", "C5"], "Same shape, moved up to F."),
          chord("G major", ["G4", "B4", "D5"], "Same shape again, on G."),
          melody("Broken C chord", "C4 E4 G4 E4 C4:2", "One note at a time, then together."),
          chord("C major again", ["C4", "E4", "G4"]),
          rhythm("C F G C", C_MAJ + ":4 F4+A4+C5:4 G4+B4+D5:4 " + C_MAJ + ":4", 60, 4, "Keep the 1 3 5 shape and move the whole hand."),
        ],
      },
      {
        id: "minor-triads",
        title: "Minor triads: Am, Dm, Em",
        points: [
          "A minor triad has a lower middle note: the third is one key closer to the root.",
          "A minor is A C E, D minor is D F A, E minor is E G B: all white keys.",
          "Minor chords sound sad or thoughtful. Listen to the change in colour.",
        ],
        exercises: [
          chord("A minor", ["A3", "C4", "E4"], "Fingers 1 3 5 on A C E."),
          chord("D minor", ["D4", "F4", "A4"]),
          chord("E minor", ["E4", "G4", "B4"]),
          chord("C major vs A minor: C", ["C4", "E4", "G4"], "Bright..."),
          chord("C major vs A minor: Am", ["A3", "C4", "E4"], "...and darker."),
          rhythm("Dm Em Am", "D4+F4+A4:4 E4+G4+B4:4 A3+C4+E4:4 R:4", 60, 4),
        ],
      },
      {
        id: "c-inversions",
        title: "Inversions of C",
        points: [
          "An inversion is the same chord with a different note on the bottom.",
          "Root position: C E G. First inversion: E G C. Second inversion: G C E.",
          "Inversions let you move between chords with tiny hand movements instead of big jumps.",
        ],
        exercises: [
          chord("C, root position", ["C4", "E4", "G4"], "Fingers 1 3 5."),
          chord("C, first inversion", ["E4", "G4", "C5"], "Fingers 1 2 5. C moves to the top."),
          chord("C, second inversion", ["G4", "C5", "E5"], "Fingers 1 3 5. E moves to the top."),
          chord("C, back down", ["C4", "E4", "G4"]),
          rhythm("Climb the inversions", "C4+E4+G4:2 E4+G4+C5:2 G4+C5+E5:2 C5+E5+G5:2 C4+E4+G4:4 R:4", 60, 4),
          rhythm("C to F, closely", C_MAJ + ":2 " + F_MAJ_CLOSE + ":2 " + C_MAJ + ":2 " + F_MAJ_CLOSE + ":2", 66, 4, "Only E and G move up to F and A."),
        ],
      },
    ],
  },

  /* ================= Stage 8 ================= */
  {
    id: "hands-together",
    emoji: "🙌",
    title: "Hands together",
    stage: "Stage 8 · Hands together",
    blurb: "The big step: both hands at once. Start by taking turns, then play bass and melody together.",
    lessons: [
      {
        id: "taking-turns",
        title: "Taking turns",
        points: [
          "Left hand in C position (pinky on C3), right hand in C position (thumb on C4).",
          "First we alternate: melody notes, then a bass note, never both at once.",
          "Rest each hand on its keys while the other plays, so it's ready.",
        ],
        exercises: [
          melody("Echo across hands", "C4 E4 G4 C3 E3 G3", "Right hand 1 3 5, then left 5 3 1."),
          melody("Melody then bass", "E4 D4 C4 C3", "Right hand, then left pinky."),
          melody("Mary with a bass answer", "E4 D4 C4 D4 E4 E4 E4 C3 D4 D4 D4 G3", "Left hand plays at the end of each phrase."),
          rhythm("Turns in time", "C4 E4 G4 R:1 C3:4 G4 E4 C4 R:1 G3:4", 66, 4),
          rhythm("Ode, answered", ODE_A.replace("D4:2", "D4 G3") + " " + "C3:4", 66, 4, "Left hand answers on the last beats."),
        ],
      },
      {
        id: "together-on-one",
        title: "Together on beat 1",
        points: [
          "Now the left hand plays one note at the start of each bar, together with the melody.",
          "The two notes must land at exactly the same moment. Think of it as one chord.",
          "Practise very slowly. Speed comes later; coordination comes first.",
          "If it falls apart, play just the left hand once, then just the right, then together again.",
        ],
        exercises: [
          melody("First together", "C3+C4 C3+E4 C3+G4", "Left pinky and a right finger at once."),
          melody("Contrary motion", "C3+C4 D3+B3 E3+A3", "Hands move towards each other."),
          rhythm("Bass on 1", "C3+C4 D4 E4 F4 G3+G4:4 C3+E4 D4 C4 D4 C3+C4:4", 60, 4),
          rhythm(
            "Mary, hands together",
            "C3+E4 D4 C4 D4 C3+E4 E4 E4:2 G3+D4 D4 D4:2 C3+E4 G4 G4:2 " +
              "C3+E4 D4 C4 D4 C3+E4 E4 E4 E4 G3+D4 D4 E4 D4 C3+C4:4",
            60,
            4,
            "Left hand: C, C, G, C, C, C, G, C.",
          ),
          rhythm(
            "Twinkle, hands together",
            "C3+C4 C4 G4 G4 F3+A4 A4 C3+G4:2 F3+F4 F4 C3+E4 E4 G3+D4 D4 C3+C4:2",
            66,
            4,
          ),
        ],
      },
      {
        id: "block-chord-accompaniment",
        title: "Block chords under a melody",
        points: [
          "Now the left hand plays a whole chord at the start of each bar while the right hand sings the tune.",
          "For C use C3 E3 G3; for G7 use D3 F3 G3 (fingers 5 2 1). Both stay in left-hand C position.",
          "Play the chord a little softer than the melody so the tune shines through.",
        ],
        exercises: [
          melody("Chord, then melody", "C3+E3+G3 E4 D4 C4", "Chord first, then right hand alone."),
          melody("C to G7 in the left hand", "C3+E3+G3:2 D3+F3+G3:2 C3+E3+G3:4", "Only the top two fingers move."),
          rhythm("Chord on 1", "C3+E3+G3+C4 D4 E4 F4 D3+F3+G3+G4 F4 E4 D4 C3+E3+G3+C4:4 R:4", 60, 4),
          rhythm(
            "Ode to Joy with chords",
            "C3+E3+G3+E4 E4 F4 G4 D3+F3+G3+G4 F4 E4 D4 C3+E3+G3+C4 C4 D4 E4 D3+F3+G3+E4:1.5 D4:0.5 D4:2 " +
              "C3+E3+G3+E4 E4 F4 G4 D3+F3+G3+G4 F4 E4 D4 C3+E3+G3+C4 C4 D4 E4 D3+F3+G3+D4:1.5 C4:0.5 C3+E3+G3+C4:2",
            60,
            4,
            "Left hand: C, G7, C, G7, C, G7, C, G7 to C.",
          ),
          rhythm(
            "Mary with chords",
            "C3+E3+G3+E4 D4 C4 D4 C3+E3+G3+E4 E4 E4:2 D3+F3+G3+D4 D4 D4:2 C3+E3+G3+E4 G4 G4:2 " +
              "C3+E3+G3+E4 D4 C4 D4 C3+E3+G3+E4 E4 E4 E4 D3+F3+G3+D4 D4 E4 D4 C3+E3+G3+C4:4",
            66,
            4,
          ),
        ],
      },
    ],
  },

  /* ================= Stage 9 ================= */
  {
    id: "progressions-by-ear",
    emoji: "👂",
    title: "Progressions & playing by ear",
    stage: "Stage 9 · Progressions & playing by ear",
    blurb: "Learn the chord patterns behind countless songs, and start picking out tunes by ear.",
    lessons: [
      {
        id: "i-iv-v-i",
        title: "I – IV – V – I",
        points: [
          "Chords in a key are numbered by their root: in C, C is I, F is IV, G is V.",
          "I–IV–V–I is the most common progression in Western music: home, away, tension, home.",
          "Use close inversions so your hand barely moves: C E G, then C F A, then B D G, then C E G.",
        ],
        exercises: [
          chord("I: C", ["C4", "E4", "G4"]),
          chord("IV: F (close)", ["C4", "F4", "A4"], "Thumb stays on C; fingers 1 3 5."),
          chord("V: G (close)", ["B3", "D4", "G4"], "Thumb drops to B, fingers 1 2 5."),
          chord("I: C, home", ["C4", "E4", "G4"]),
          rhythm("I IV V I", C_MAJ + ":4 " + F_MAJ_CLOSE + ":4 " + G_MAJ_CLOSE + ":4 " + C_MAJ + ":4", 60, 4, "Move only the fingers that must."),
          rhythm(
            "With bass notes",
            "C3+C4+E4+G4:4 F3+C4+F4+A4:4 G3+B3+D4+G4:4 C3+C4+E4+G4:4",
            60,
            4,
            "Left hand plays the root: C, F, G, C.",
          ),
          rhythm(
            "Two beats each",
            C_MAJ + ":2 " + F_MAJ_CLOSE + ":2 " + G_MAJ_CLOSE + ":2 " + C_MAJ + ":2 " + C_MAJ + ":2 " + F_MAJ_CLOSE + ":2 " + G_MAJ_CLOSE + ":2 " + C_MAJ + ":2",
            66,
            4,
          ),
        ],
      },
      {
        id: "pop-progression",
        title: "I – V – vi – IV",
        points: [
          "C – G – Am – F: a four-chord loop heard in a huge number of songs.",
          "vi (A minor) is the darker chord that gives it emotion; lower-case numbers mean minor.",
          "Close voicings again: C E G, B D G, A C E, A C F.",
        ],
        exercises: [
          chord("I: C", ["C4", "E4", "G4"]),
          chord("V: G", ["B3", "D4", "G4"]),
          chord("vi: Am", ["A3", "C4", "E4"]),
          chord("IV: F", ["A3", "C4", "F4"]),
          rhythm("I V vi IV", C_MAJ + ":4 " + G_MAJ_CLOSE + ":4 A3+C4+E4:4 " + F_LOW + ":4", 66, 4),
          rhythm(
            "Twice round, with bass",
            "C3+C4+E4+G4:4 G3+B3+D4+G4:4 A3+C4+E4:4 F3+A3+C4+F4:4 C3+C4+E4+G4:4 G3+B3+D4+G4:4 A3+C4+E4:4 F3+A3+C4+F4:4",
            66,
            4,
            "Left hand roots: C, G, A, F.",
          ),
          rhythm(
            "Pulse it",
            "C4+E4+G4 C4+E4+G4 C4+E4+G4 C4+E4+G4 B3+D4+G4 B3+D4+G4 B3+D4+G4 B3+D4+G4 " +
              "A3+C4+E4 A3+C4+E4 A3+C4+E4 A3+C4+E4 A3+C4+F4 A3+C4+F4 A3+C4+F4 R:1",
            72,
            4,
            "Four beats per chord, light and bouncy.",
          ),
        ],
      },
      {
        id: "twelve-bar-blues",
        title: "12-bar blues in C",
        points: [
          "The blues is a 12-bar pattern: four bars of C, two of F, two of C, then G, F, C, G.",
          "It's the backbone of blues, rock and roll and jazz jams.",
          "Count the bars out loud. Knowing where you are is half the battle.",
        ],
        exercises: [
          melody("The three chords", C_MAJ + " " + F_MAJ_CLOSE + " " + G_MAJ_CLOSE, "Close inversions, as before."),
          rhythm("Bars 1–4", C_MAJ + ":4 " + C_MAJ + ":4 " + C_MAJ + ":4 " + C_MAJ + ":4", 72, 4),
          rhythm("Bars 5–8", F_MAJ_CLOSE + ":4 " + F_MAJ_CLOSE + ":4 " + C_MAJ + ":4 " + C_MAJ + ":4", 72, 4),
          rhythm("Bars 9–12", G_MAJ_CLOSE + ":4 " + F_MAJ_CLOSE + ":4 " + C_MAJ + ":4 " + G_MAJ_CLOSE + ":4", 72, 4),
          rhythm(
            "12-bar blues",
            [C_MAJ, C_MAJ, C_MAJ, C_MAJ, F_MAJ_CLOSE, F_MAJ_CLOSE, C_MAJ, C_MAJ, G_MAJ_CLOSE, F_MAJ_CLOSE, C_MAJ, G_MAJ_CLOSE]
              .map((c) => c + ":4")
              .join(" "),
            72,
            4,
            "C C C C, F F C C, G F C G.",
          ),
          rhythm(
            "Blues with a bass",
            [
              "C3+C4+E4+G4",
              "C3+C4+E4+G4",
              "C3+C4+E4+G4",
              "C3+C4+E4+G4",
              "F3+C4+F4+A4",
              "F3+C4+F4+A4",
              "C3+C4+E4+G4",
              "C3+C4+E4+G4",
              "G3+B3+D4+G4",
              "F3+C4+F4+A4",
              "C3+C4+E4+G4",
              "G3+B3+D4+G4",
            ]
              .map((c) => c + ":4")
              .join(" "),
            72,
            4,
            "Left hand plays each chord's root.",
          ),
        ],
      },
      {
        id: "by-ear",
        title: "Playing by ear",
        points: [
          "Playing by ear means hearing a tune and finding it on the keys without sheet music.",
          "Listen for direction first: up, down or the same? Then for size: step or skip?",
          "Hum it back before you play. If you can sing it, you can find it.",
          "Wrong notes are useful: they tell you whether to go higher or lower.",
        ],
        exercises: [
          echo("C4 D4 E4", "Three notes, all steps up. Start on C."),
          echo("E4 D4 C4", "Steps down from E."),
          echo("C4 E4 G4", "Skips up."),
          echo("G4 E4 C4 E4", "Down and back."),
          echo("C4 D4 E4 C4", "Sounds familiar? Start on C."),
          echo("E4 F4 G4 E4 C4"),
          echo("G4 G4 A4 G4 E4", "Starts on G."),
          echo("C4 G4 F4 E4 D4", "A big leap, then steps down."),
        ],
      },
    ],
  },

  /* ================= Stage 10 ================= */
  {
    id: "real-pieces",
    emoji: "🏆",
    title: "Real pieces",
    stage: "Stage 10 · Real pieces",
    blurb: "Famous music you can actually play: a Baroque minuet, Beethoven, a beloved hymn and Pachelbel's chords.",
    lessons: [
      {
        id: "minuet-in-g",
        title: "Minuet in G",
        points: [
          "A dance in 3/4 from the 1720s, long credited to Bach but now attributed to Christian Petzold.",
          "Right hand starts with finger 5 on D5, thumb on G4. The quick notes are two per beat.",
          "Watch for F♯: the key is G major, so every F is sharp.",
          "Light, dancing touch: crisp quarter notes, smooth eighth notes.",
        ],
        exercises: [
          melody("Bars 1–2", "D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4", "Finger 5 on D, thumb on G."),
          melody("Bars 3–4", "E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4", "Shift up: thumb on C5 for the run."),
          melody("Bars 5–6", "C5 D5:0.5 C5:0.5 B4:0.5 A4:0.5 B4 C5:0.5 B4:0.5 A4:0.5 G4:0.5"),
          melody("Bars 7–8", "F#4 G4:0.5 A4:0.5 B4:0.5 G4:0.5 A4:3", "Thumb on F♯ to start."),
          melody("Minuet in G, opening", MINUET),
          rhythm("Bars 1–4 in time", "D5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 D5 G4 G4 E5 C5:0.5 D5:0.5 E5:0.5 F#5:0.5 G5 G4 G4", 60, 3),
          rhythm("Minuet in G, in time", MINUET, 66, 3, "Feel one strong beat per bar."),
        ],
      },
      {
        id: "fur-elise",
        title: "Für Elise",
        points: [
          "Beethoven's most famous piano piece. The opening rocks between E and D♯ (a black key).",
          "Use fingers 5 and 4 on E5 and D♯5 for the rocking, then 5 4 2 1 down to A.",
          "The arpeggios (C E A, E G♯ B) are normally split: left hand plays the low A or E, right hand the rest. Here you play the right-hand part.",
          "Play softly and smoothly. It's meant to sound gentle.",
        ],
        exercises: [
          find("D#5", "Find D♯5, the black key just left of E5."),
          melody("The rocking motif", "E5 D#5 E5 D#5 E5 B4 D5 C5 A4:2", "Fingers 5 4 5 4 5 2 4 3 1."),
          melody("Climb back up", "C4 E4 A4 B4:2", "Thumb on C4."),
          melody("Second climb", "E4 G#4 B4 C5:2", "G♯ is the black key just right of G."),
          melody(
            "Für Elise, opening",
            "E5 D#5 E5 D#5 E5 B4 D5 C5 A4:2 C4 E4 A4 B4:2 E4 G#4 B4 C5:2 E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4:2 C4 E4 A4 B4:2 E4 C5 B4 A4:3",
          ),
          rhythm("Für Elise in time", ELISE, 72, 3, "Each click is an eighth note. Three per bar."),
        ],
      },
      {
        id: "amazing-grace",
        title: "Amazing Grace",
        points: [
          "A traditional hymn melody in 3/4. It starts on beat 3, a pickup note.",
          "Key of G: thumb on D4 to start, then shift to G4 position as needed.",
          "Many notes last two beats. Let them ring and shape the line like singing.",
        ],
        exercises: [
          melody("Line 1", "D4 G4:2 B4:0.5 G4:0.5 B4:2 A4 G4:2 E4 D4:2", "Thumb on D, finger 2 on E, then 3 on G."),
          melody("Line 2", "D4 G4:2 B4:0.5 G4:0.5 B4:2 A4 D5:3", "Reach up for the high D."),
          melody("Line 3", "B4 D5:2 B4:0.5 G4:0.5 B4:2 A4 G4:2 E4 D4:2"),
          melody("Line 4", "D4 G4:2 B4:0.5 G4:0.5 B4:2 A4 G4:3"),
          melody("Amazing Grace", GRACE.replace("R:2 ", "")),
          rhythm("Amazing Grace in time", GRACE, 72, 3, "Count \"1 2\" silently, play the pickup on 3."),
        ],
      },
      {
        id: "pachelbel-canon",
        title: "Pachelbel's Canon",
        points: [
          "This progression of eight chords repeats again and again under the whole piece.",
          "Key of D major: two sharps, F♯ and C♯.",
          "Chords: D, A, Bm, F♯m, G, D, G, A. Close voicings keep your hand in one spot.",
          "Play them gently and connected, letting each chord ring into the next.",
        ],
        exercises: [
          bass("The bass line", "D4:2 A3:2 B3:2 F#3:2 G3:2 D3:2 G3:2 A3:2", "Left hand. This is the famous ground bass."),
          chord("D major", ["D4", "F#4", "A4"]),
          chord("A major", ["C#4", "E4", "A4"], "C♯ is the black key just right of C."),
          chord("B minor", ["B3", "D4", "F#4"]),
          chord("F♯ minor", ["C#4", "F#4", "A4"]),
          chord("G major", ["B3", "D4", "G4"]),
          rhythm(
            "The Canon progression",
            "D4+F#4+A4:2 C#4+E4+A4:2 B3+D4+F#4:2 C#4+F#4+A4:2 B3+D4+G4:2 A3+D4+F#4:2 B3+D4+G4:2 C#4+E4+A4:2",
            60,
            4,
            "D A Bm F♯m G D G A.",
          ),
          rhythm(
            "Canon with bass",
            "D3+D4+F#4+A4:2 A3+C#4+E4+A4:2 B3+D4+F#4:2 F#3+C#4+F#4+A4:2 G3+B3+D4+G4:2 D3+A3+D4+F#4:2 G3+B3+D4+G4:2 A3+C#4+E4+A4:2",
            60,
            4,
            "Left hand plays the bass line under the chords.",
          ),
        ],
      },
    ],
  },

  /* ================= Stage 11 ================= */
  {
    id: "beyond-the-basics",
    emoji: "🚀",
    title: "Beyond the basics",
    stage: "Stage 11 · Beyond the basics",
    blurb: "Faster rhythms, flowing arpeggios, the blues scale and your first taste of improvising.",
    lessons: [
      {
        id: "eighth-notes",
        title: "Eighth notes",
        points: [
          "An eighth note is half a beat: two fit in one click.",
          "Count \"1 and 2 and 3 and 4 and\". Numbers land on the click, \"and\" falls exactly between.",
          "Keep fingers close to the keys for quick notes. Small movements are fast movements.",
        ],
        exercises: [
          rhythm("Pairs on C", "C4:0.5 C4:0.5 C4:0.5 C4:0.5 C4:0.5 C4:0.5 C4:0.5 C4:0.5", 60, 4, "1 and 2 and 3 and 4 and."),
          rhythm("Quarters and eighths", "C4 C4 C4:0.5 C4:0.5 C4 G4 G4 G4:0.5 G4:0.5 G4", 66, 4),
          rhythm("Running up", "C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:2 G4:0.5 F4:0.5 E4:0.5 D4:0.5 C4:2", 66, 4),
          rhythm("Eighths and rests", "C4:0.5 E4:0.5 G4 R:2 G4:0.5 E4:0.5 C4 R:2", 72, 4),
          rhythm("Scale in eighths", "C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:0.5 A4:0.5 B4:0.5 C5:0.5 C5:0.5 B4:0.5 A4:0.5 G4:0.5 F4:0.5 E4:0.5 D4:0.5 C4:0.5", 60, 4, "Thumb tucks after E, as before."),
          rhythm("Frère Jacques, line 3", "G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4", 80, 4),
        ],
      },
      {
        id: "dotted-rhythms",
        title: "Dotted rhythms",
        points: [
          "A dot adds half the note's value. A dotted quarter lasts 1½ beats.",
          "It is usually followed by an eighth note: long, short. Together they fill two beats.",
          "Count \"1 2 and\": play on 1, hold through 2, play the short note on \"and\".",
        ],
        exercises: [
          rhythm("Long, short", "C4:1.5 C4:0.5 C4:2 G4:1.5 G4:0.5 G4:2", 60, 4),
          rhythm("Dotted steps", "C4:1.5 D4:0.5 E4:1.5 F4:0.5 G4:4", 66, 4),
          rhythm("Ode to Joy, line 1", ODE_A, 80, 4, "The long-short at the end is a dotted quarter and an eighth."),
          rhythm("Dotted halves in 3/4", "C4:3 E4:1.5 D4:0.5 C4 G4:3", 66, 3),
          rhythm("Dotted with rests", "E4:1.5 D4:0.5 C4 R:1 G4:1.5 F4:0.5 E4 R:1 D4:1.5 C4:0.5 C4 R:1", 72, 4),
        ],
      },
      {
        id: "arpeggios",
        title: "Arpeggios: C, G, Am",
        points: [
          "An arpeggio is a chord played one note at a time, up and down.",
          "Right hand, one octave: fingers 1 2 3 5 for C E G C.",
          "Let the wrist glide sideways with the notes, rather than stretching the fingers.",
        ],
        exercises: [
          melody("C arpeggio", "C4 E4 G4 C5 G4 E4 C4", "Fingers 1 2 3 5 3 2 1."),
          melody("G arpeggio", "G4 B4 D5 G5 D5 B4 G4", "Fingers 1 2 3 5 3 2 1."),
          melody("A minor arpeggio", "A3 C4 E4 A4 E4 C4 A3", "Fingers 1 2 3 5 3 2 1."),
          rhythm("C arpeggio in time", "C4 E4 G4 C5 G4 E4 C4:2", 72, 4),
          rhythm("C, Am, G in eighths", "C4:0.5 E4:0.5 G4:0.5 C5:0.5 G4:0.5 E4:0.5 C4 A3:0.5 C4:0.5 E4:0.5 A4:0.5 E4:0.5 C4:0.5 A3 G3:0.5 B3:0.5 D4:0.5 G4:0.5 D4:0.5 B3:0.5 G3 C4:4", 60, 4),
          bass("Left hand C arpeggio", "C3 E3 G3 C4 G3 E3 C3", "Left hand fingers 5 3 2 1 2 3 5."),
        ],
      },
      {
        id: "blues-scale",
        title: "The C blues scale",
        points: [
          "The blues scale is C E♭ F F♯ G B♭ C: six notes with a gritty, bluesy sound.",
          "E♭, F♯ and B♭ are the \"blue notes\". F♯ is the crunchy one in the middle.",
          "Fingering, right hand: 1 2 3 4 1 3 4 is comfortable (thumb tucks to G).",
          "Any of these notes sounds good over the 12-bar blues you learned. That's the secret of improvising.",
        ],
        exercises: [
          melody("Blues scale up", "C4 Eb4 F4 F#4 G4 Bb4 C5", "Fingers 1 2 3 4, tuck thumb to G, then 3 4."),
          melody("Blues scale down", "C5 Bb4 G4 F#4 F4 Eb4 C4"),
          melody("Up and down", "C4 Eb4 F4 F#4 G4 Bb4 C5 Bb4 G4 F#4 F4 Eb4 C4"),
          rhythm("Blues scale in time", "C4 Eb4 F4 F#4 G4 Bb4 C5:2 Bb4 G4 F#4 F4 Eb4:2 C4:2", 72, 4),
          melody("A blues lick", "G4 Bb4 C5 Bb4 G4 F#4 F4 C4:2", "Lean on F♯ to F: that's the blues."),
          rhythm("Lick in time", "G4:0.5 Bb4:0.5 C5 Bb4:0.5 G4:0.5 F4 F#4:0.5 G4:0.5 Eb4:0.5 C4:0.5 R:2", 72, 4),
        ],
      },
      {
        id: "improv-echo",
        title: "Improvisation echo game",
        points: [
          "Improvising is making up music on the spot. Copying short phrases is how every improviser starts.",
          "These phrases use only the C blues scale. Listen, then play them back.",
          "Once you can echo them, try changing one note or the rhythm and make it your own.",
        ],
        exercises: [
          echo("C4 Eb4 C4", "A tiny blues call. Answer it."),
          echo("G4 Bb4 G4", "Same idea, up high."),
          echo("C4 Eb4 F4 G4", "Climb the blues scale."),
          echo("G4 F#4 F4 Eb4 C4", "Slide down through the blue notes."),
          echo("C5 Bb4 G4 Bb4 C5", "Up at the top."),
          echo("F4 F#4 G4 Eb4 C4", "The classic blues crunch."),
          echo("C4 C4 Eb4 F4 C4", "Last one. Now make up your own!"),
        ],
      },
    ],
  },
];
