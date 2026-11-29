/*
 * Content types for the piano tutor. Notes are strings like "C4", "F#3", "Bb2" (middle C = C4).
 * Melodies use the notation parsed by parseMelody in theory.ts: "E4 D4 C4:2 R:1 C4+E4+G4:4".
 */
import type { Clef } from "./theory";

export type Exercise =
  /** Play one specific key. `anyOctave` accepts the same letter in any octave ("find any C"). */
  | { kind: "find"; note: string; anyOctave?: boolean; prompt: string }
  /** A note is shown on the staff; play it. */
  | { kind: "read"; note: string; clef: Clef }
  /** The app plays a short phrase; play it back by ear. */
  | { kind: "echo"; melody: string; prompt?: string }
  /** Play the notes in order, at your own pace. Shown on the staff and highlighted on the keyboard. */
  | { kind: "melody"; melody: string; clef: Clef; title: string; hint?: string }
  /** Play in time with a metronome after a count-in. Scored on notes and timing. */
  | { kind: "rhythm"; melody: string; clef: Clef; bpm: number; beatsPerBar: 2 | 3 | 4; title: string; hint?: string }
  /** Play the notes together. */
  | { kind: "chord"; notes: string[]; name: string; hint?: string };

export type PianoLesson = {
  id: string;
  title: string;
  /** "What's happening": 2–4 short points, shown before the exercises. */
  points: string[];
  /** Exercises in order. 5–10 per lesson. */
  exercises: Exercise[];
};

export type PianoUnit = {
  id: string;
  emoji: string;
  title: string;
  /** e.g. "Stage 1 · Find your way" */
  stage: string;
  blurb: string;
  lessons: PianoLesson[];
};
