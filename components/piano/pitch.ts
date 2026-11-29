/*
 * Audio analysis for the piano tutor. Pure functions on Float32Array frames, so the exact code
 * that runs in the browser is tested in Node against synthesized tones of known pitch.
 *
 *  - detectPitch: McLeod Pitch Method (normalized square difference) for a single note.
 *  - NoteTracker: turns a stream of frames into note-on events (pitch + onset time), so a repeated
 *    note counts twice and a held note counts once.
 *  - estimateNotes: several simultaneous notes (chords) by iterative harmonic-sieve estimation on
 *    the spectrum: take the strongest note, remove its overtones, repeat.
 */
import { freqToMidi, midiToFreq, pitchClass } from "./theory";

export function rms(frame: Float32Array): number {
  let s = 0;
  for (let i = 0; i < frame.length; i++) s += frame[i] * frame[i];
  return Math.sqrt(s / frame.length);
}

export type Pitch = { freq: number; clarity: number };

/**
 * McLeod Pitch Method. Returns the fundamental frequency and a clarity score (0–1); null when
 * the frame is too quiet or has no clear period. Searches 50–2100 Hz (G1 to C7).
 */
export function detectPitch(frame: Float32Array, sampleRate: number, minFreq = 50, maxFreq = 2100): Pitch | null {
  const n = frame.length;
  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxLag = Math.min(n - 2, Math.ceil(sampleRate / minFreq));
  if (rms(frame) < 1e-4) return null;
  const nsdf = new Float32Array(maxLag + 2);
  for (let tau = 0; tau <= maxLag + 1; tau++) {
    let acf = 0;
    let m = 0;
    for (let j = 0; j < n - tau; j++) {
      const a = frame[j];
      const b = frame[j + tau];
      acf += a * b;
      m += a * a + b * b;
    }
    nsdf[tau] = m > 0 ? (2 * acf) / m : 0;
  }
  // Key maxima: the highest point of each positive lobe, after the first negative zero crossing.
  const peaks: number[] = [];
  let tau = 1;
  while (tau < maxLag && nsdf[tau] > 0) tau++;
  while (tau < maxLag) {
    while (tau < maxLag && nsdf[tau] <= 0) tau++;
    let best = -1;
    while (tau < maxLag && nsdf[tau] > 0) {
      if (best < 0 || nsdf[tau] > nsdf[best]) best = tau;
      tau++;
    }
    if (best >= minLag) peaks.push(best);
  }
  if (!peaks.length) return null;
  const top = Math.max(...peaks.map((p) => nsdf[p]));
  // The first peak close to the highest one is the period (avoids picking a multiple of it).
  const pick = peaks.find((p) => nsdf[p] >= 0.88 * top)!;
  // Parabolic interpolation around the peak for sub-sample accuracy.
  const y0 = nsdf[pick - 1];
  const y1 = nsdf[pick];
  const y2 = nsdf[pick + 1];
  const den = y0 - 2 * y1 + y2;
  const shift = den !== 0 ? (0.5 * (y0 - y2)) / den : 0;
  const period = pick + shift;
  const clarity = y1 - 0.25 * (y0 - y2) * shift;
  const freq = sampleRate / period;
  if (freq < minFreq || freq > maxFreq) return null;
  return { freq, clarity: Math.min(1, clarity) };
}

/* ---------- note events ---------- */

export type NoteEvent = { midi: number; cents: number; time: number; level: number };

/**
 * Feed it one analysis frame at a time (with its timestamp in seconds). It reports a NoteEvent
 * when a new note starts: either a clear onset (a jump in loudness) followed by a stable pitch,
 * or a stable change of pitch while still sounding (legato).
 */
export class NoteTracker {
  private gate: number;
  private recent: number[] = [];
  private pending: { midi: number; count: number; onset: number; level: number; cents: number } | null = null;
  private current: number | null = null;
  private armed = true;
  private quietFrames = 0;
  /** Consecutive frames a pitch must hold before it counts. */
  stableFrames = 2;

  constructor(gate = 0.008) {
    this.gate = gate;
  }

  push(frame: Float32Array, sampleRate: number, time: number): NoteEvent | null {
    const level = rms(frame);
    const floor = this.recent.length ? Math.min(...this.recent) : 0;
    this.recent.push(level);
    if (this.recent.length > 6) this.recent.shift();

    if (level < this.gate) {
      this.quietFrames++;
      if (this.quietFrames >= 2) {
        this.current = null;
        this.armed = true;
        this.pending = null;
      }
      return null;
    }
    this.quietFrames = 0;
    // A strike: loudness jumps well above what was there a moment ago.
    const onset = level > this.gate * 1.5 && level > floor * 1.8;
    if (onset) {
      this.armed = true;
      this.pending = null;
    }

    const p = detectPitch(frame, sampleRate);
    if (!p || p.clarity < 0.8) return null;
    const { midi, cents } = freqToMidi(p.freq);

    if (this.pending && this.pending.midi === midi) this.pending.count++;
    else this.pending = { midi, count: 1, onset: time, level, cents };

    if (this.pending.count >= this.stableFrames) {
      const isNew = this.armed || midi !== this.current;
      if (isNew) {
        this.current = midi;
        this.armed = false;
        const ev = { midi, cents: this.pending.cents, time: this.pending.onset, level: this.pending.level };
        return ev;
      }
    }
    return null;
  }
}

/* ---------- spectrum & chords ---------- */

/** In-place radix-2 FFT. `re` and `im` must have the same power-of-two length. */
export function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const ai = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k + len / 2] = re[i + k] - ar;
        im[i + k + len / 2] = im[i + k] - ai;
        re[i + k] += ar;
        im[i + k] += ai;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}

/** Magnitude spectrum of a Hann-windowed frame (length must be a power of two). */
export function magnitudeSpectrum(frame: Float32Array): Float64Array {
  const n = frame.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = frame[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
  fft(re, im);
  const mag = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) mag[i] = Math.hypot(re[i], im[i]);
  return mag;
}

/**
 * Estimate which notes are sounding together. Scores every candidate note by summing the
 * spectrum at its first harmonics, takes the best, removes its harmonics, and repeats.
 * Returns MIDI notes, strongest first. Range C2–C7.
 */
export function estimateNotes(mag: Float64Array, sampleRate: number, fftSize: number, maxNotes = 4, lo = 36, hi = 96): number[] {
  const spec = Float64Array.from(mag);
  const binHz = sampleRate / fftSize;
  const peakAt = (f: number) => {
    const b = Math.round(f / binHz);
    let best = 0;
    for (let k = b - 2; k <= b + 2; k++) if (k > 0 && k < spec.length) best = Math.max(best, spec[k]);
    return best;
  };
  const harmonics = 6;
  // A real note has energy at its own fundamental. Without this, the octave below a note always
  // looks plausible, because its even harmonics line up with the real note's.
  let loud = 0;
  for (let k = Math.floor(midiToFreq(lo) / binHz); k < Math.min(spec.length, Math.ceil(midiToFreq(hi) / binHz)); k++) loud = Math.max(loud, spec[k]);
  const salience = (m: number) => {
    const f0 = midiToFreq(m);
    if (peakAt(f0) < loud * (m < 45 ? 0.06 : 0.12)) return 0;
    let s = 0;
    for (let h = 1; h <= harmonics; h++) {
      const f = f0 * h;
      if (f > sampleRate / 2 - binHz * 3) break;
      s += peakAt(f) / h ** 0.6;
    }
    return s;
  };
  const out: number[] = [];
  let first = 0;
  for (let round = 0; round < maxNotes; round++) {
    let best = -1;
    let bestS = 0;
    for (let m = lo; m <= hi; m++) {
      const s = salience(m);
      if (s > bestS) {
        bestS = s;
        best = m;
      }
    }
    if (best < 0) break;
    if (round === 0) first = bestS;
    else if (bestS < first * 0.32) break;
    out.push(best);
    // Remove this note's harmonics from the spectrum.
    const f0 = midiToFreq(best);
    for (let h = 1; h <= harmonics * 2; h++) {
      const b = Math.round((f0 * h) / binHz);
      for (let k = b - 3; k <= b + 3; k++) if (k > 0 && k < spec.length) spec[k] *= 0.1;
    }
  }
  return out;
}

/** Whether a set of sounding notes matches a target chord, by pitch class (octave-independent). */
export function chordMatches(sounding: number[], target: number[]): { ok: boolean; missing: number[]; extra: number[] } {
  const have = new Set(sounding.map(pitchClass));
  const want = new Set(target.map(pitchClass));
  const missing = [...want].filter((pc) => !have.has(pc));
  const extra = [...have].filter((pc) => !want.has(pc));
  return { ok: missing.length === 0 && extra.length === 0, missing, extra };
}
