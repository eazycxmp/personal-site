"use client";
/*
 * Browser audio for the piano tutor: a small synth for "hear it" and the metronome, microphone
 * listening (pitch, onsets, chords) via the tested analysis in pitch.ts, and Web MIDI.
 * Every input reports note times on the AudioContext clock, so rhythm scoring compares like with like.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { NoteTracker, estimateNotes, magnitudeSpectrum, rms } from "./pitch";
import { midiToFreq } from "./theory";

let shared: AudioContext | null = null;
export function audioCtx(): AudioContext {
  if (!shared) shared = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (shared.state === "suspended") void shared.resume();
  return shared;
}

/** A soft piano-like tone: a few harmonics with a quick attack and exponential decay. */
export function playNote(midi: number, at = 0, dur = 0.9, gain = 0.22) {
  const ctx = audioCtx();
  const t0 = Math.max(ctx.currentTime, at || ctx.currentTime);
  const f = midiToFreq(midi);
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.4);
  out.connect(ctx.destination);
  [
    [1, 1],
    [2, 0.35],
    [3, 0.12],
    [4, 0.06],
  ].forEach(([h, a]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = h === 1 ? "triangle" : "sine";
    o.frequency.value = f * h;
    g.gain.value = a;
    o.connect(g).connect(out);
    o.start(t0);
    o.stop(t0 + dur + 0.5);
  });
}

/** Metronome click; beat one is higher and louder. */
export function click(at: number, accent: boolean) {
  const ctx = audioCtx();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "square";
  o.frequency.value = accent ? 1600 : 1100;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(accent ? 0.18 : 0.1, at + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
  o.connect(g).connect(ctx.destination);
  o.start(at);
  o.stop(at + 0.06);
}

export type Played = { midi: number; time: number; source: "mic" | "midi" | "tap"; cents?: number };

/**
 * Average delay between a string being struck and the analysis reporting it (frame fill + two
 * stable frames), measured on synthesized piano tones in the pitch tests. Subtracted from mic times.
 */
export const MIC_LATENCY = 0.065;

export type MicState = "off" | "starting" | "on" | "denied" | "unsupported";

/** Listen through the microphone. Calls onNote for each new note; exposes the live level and current chord. */
export function useMic(onNote: (p: Played) => void) {
  const [state, setState] = useState<MicState>("off");
  const [level, setLevel] = useState(0);
  const [hearing, setHearing] = useState<number | null>(null);
  const chordRef = useRef<number[]>([]);
  const cb = useRef(onNote);
  cb.current = onNote;
  const stopRef = useRef<() => void>(() => {});

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setState("unsupported");
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const ctx = audioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 8192;
      src.connect(an);
      const buf = new Float32Array(an.fftSize);
      const tracker = new NoteTracker();
      let raf = 0;
      let lastChordAt = 0;
      let lastFrameAt = 0;
      const loop = () => {
        raf = requestAnimationFrame(loop);
        const now = ctx.currentTime;
        if (now - lastFrameAt < 0.01) return;
        lastFrameAt = now;
        an.getFloatTimeDomainData(buf);
        const frame = buf.subarray(buf.length - 2048);
        const ev = tracker.push(frame, ctx.sampleRate, now);
        const lv = rms(frame);
        setLevel(lv);
        if (ev) {
          setHearing(ev.midi);
          cb.current({ midi: ev.midi, time: ev.time - MIC_LATENCY, source: "mic", cents: ev.cents });
        } else if (lv < 0.006) setHearing(null);
        if (now - lastChordAt > 0.09) {
          lastChordAt = now;
          chordRef.current = lv > 0.008 ? estimateNotes(magnitudeSpectrum(buf), ctx.sampleRate, buf.length, 4) : [];
        }
      };
      loop();
      stopRef.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        src.disconnect();
        setState("off");
        setLevel(0);
        setHearing(null);
      };
      setState("on");
    } catch {
      setState("denied");
    }
  }, []);

  const stop = useCallback(() => stopRef.current(), []);
  useEffect(() => () => stopRef.current(), []);
  return { state, level, hearing, chord: chordRef, start, stop };
}

/** Listen to a MIDI keyboard, if the browser supports Web MIDI and one is plugged in. */
export function useMidi(onNote: (p: Played) => void) {
  const [devices, setDevices] = useState<string[]>([]);
  const held = useRef<Set<number>>(new Set());
  const cb = useRef(onNote);
  cb.current = onNote;
  useEffect(() => {
    const nav = navigator as Navigator & { requestMIDIAccess?: () => Promise<MIDIAccess> };
    if (!nav.requestMIDIAccess) return;
    let access: MIDIAccess | null = null;
    const handler = (e: MIDIMessageEvent) => {
      const [status, note, vel] = e.data ?? [];
      const cmd = status & 0xf0;
      if (cmd === 0x90 && vel > 0) {
        held.current.add(note);
        const ctx = audioCtx();
        const ago = (performance.now() - e.timeStamp) / 1000;
        cb.current({ midi: note, time: ctx.currentTime - Math.max(0, ago), source: "midi" });
      } else if (cmd === 0x80 || (cmd === 0x90 && vel === 0)) held.current.delete(note);
    };
    const wire = () => {
      if (!access) return;
      const names: string[] = [];
      access.inputs.forEach((inp) => {
        inp.onmidimessage = handler;
        names.push(inp.name ?? "MIDI keyboard");
      });
      setDevices(names);
    };
    nav
      .requestMIDIAccess()
      .then((a) => {
        access = a;
        wire();
        a.onstatechange = wire;
      })
      .catch(() => {});
    return () => {
      access?.inputs.forEach((inp) => (inp.onmidimessage = null));
    };
  }, []);
  return { devices, held };
}
