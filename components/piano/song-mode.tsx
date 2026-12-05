"use client";
/*
 * Song mode: notes fall toward the keyboard and you play them as they land. Watch mode plays the
 * song for you, Learn mode waits at the line until you hit each note, Play mode runs in real time
 * and scores your timing. After each run, a report says what to work on, and can loop the bars
 * that gave you trouble at a slower speed.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioCtx, click, playNote, type Played } from "./audio";
import { Keyboard, KEYMAP, keyGeometry, rangeFor } from "./keyboard";
import { SONGS, type ChordSpan, type Song } from "./songs";
import * as SE from "./song-engine";
import { isBlack, noteName, octaveOf, parseMelody, pcName, pitchClass, type Ev } from "./theory";
import { parseChords } from "./songs";
import { Staff } from "./staff";
import { fingerChart, type Fingered } from "./fingering";

export type SongInput = {
  subscribe: (fn: ((p: Played) => void) | null) => void;
  quiet: (until: number) => void;
  chord: React.MutableRefObject<number[]>;
  micOn: boolean;
};

type Mode = "watch" | "learn" | "play";
type Phase = "ready" | "running" | "paused" | "done";
const STORE = "piano:songs:v1";
const MODES: [Mode, string, string][] = [
  ["watch", "👀 Watch", "Hear it and see it first"],
  ["learn", "🐢 Learn", "The notes wait for you"],
  ["play", "🎯 Play", "Real time, scored"],
];
const PARTS: SE.Part[] = ["melody", "bass", "both", "chords"];
const LOOK_SECONDS = 3; // how far ahead the highway shows
const R_COL = ["#fb7185", "#e11d48"]; // right hand: white-key note, black-key note
const L_COL = ["#38bdf8", "#0284c7"];
const VERDICT_STYLE: Record<SE.Verdict, [string, string]> = {
  perfect: ["Perfect", "#fde047"],
  good: ["Good", "#86efac"],
  ok: ["OK", "#93c5fd"],
  miss: ["Miss", "#fca5a5"],
};

const Stars = ({ n, size = "text-base" }: { n: number; size?: string }) => (
  <span className={`${size} tracking-tight`} aria-label={`${n} of 3 stars`}>
    {[0, 1, 2].map((k) => (
      <span key={k} className={k < n ? "text-[#f59e0b]" : "text-[#d8cfe3]"}>
        ★
      </span>
    ))}
  </span>
);

/* ================= library ================= */

export type MicCtl = { state: string; hearing: number | null; start: () => void };
type Shelf = { key: string; title: string; blurb: string; songs: Song[] };
const SHELVES: Shelf[] = [
  { key: "l1", title: "Level 1 · First songs", blurb: "One hand position, mostly neighbouring keys, three or four chords.", songs: SONGS.filter((s) => s.level === 1 && !s.jam && !s.fast) },
  {
    key: "fast",
    title: "⚡ Fast & cool",
    blurb: "Quick runs and big drama: the Tetris tune, Mozart, Bach and Grieg. Learn them slowly, then crank the tempo past 100%.",
    songs: SONGS.filter((s) => s.fast).sort((a, b) => a.level - b.level),
  },
  {
    key: "jam",
    title: "Chord jams · the progressions behind the hits",
    blurb: "Each one is a famous chord progression with a melody made from the chords' own notes. Learn these and you can play along with thousands of songs, and jam over them.",
    songs: SONGS.filter((s) => s.jam).sort((a, b) => a.level - b.level),
  },
  { key: "l2", title: "Level 2 · Moving around", blurb: "Pickups, minor keys, 3/4 and 6/8 time, broken chords and bigger jumps.", songs: SONGS.filter((s) => s.level === 2 && !s.jam && !s.fast) },
  { key: "l3", title: "Level 3 · Real pieces", blurb: "Sharps, eighth-note runs and chord changes every two beats.", songs: SONGS.filter((s) => s.level === 3 && !s.jam && !s.fast) },
];
/** The distinct chords in a song, in order of appearance: what you'll learn. */
const chordList = (s: Song) => [...new Set(parseChords(s.chords).flatMap((c) => (c.info ? [c.info.label] : [])))];

function MicButton({ mic }: { mic: MicCtl }) {
  if (mic.state === "on")
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-[#22c55e]/25 border border-[#86efac]/50 px-3 py-1.5 text-sm" data-testid="song-mic-on">
        🎤 Listening to your piano <span className="font-bold tabular-nums w-10">{mic.hearing != null ? noteName(mic.hearing) : "…"}</span>
      </span>
    );
  return (
    <button type="button" onClick={mic.start} className="rounded-full bg-white text-[#3a0d45] px-4 py-2 text-sm font-bold shadow" data-testid="song-mic-start">
      {mic.state === "starting" ? "Starting…" : mic.state === "denied" ? "🎤 Mic blocked: allow it in the browser, then tap again" : mic.state === "unsupported" ? "This browser can't use the mic" : "🎤 Listen to my piano"}
    </button>
  );
}

export function SongMode({ input, mic }: { input: SongInput; mic: MicCtl }) {
  const [song, setSong] = useState<Song | null>(null);
  const [prog, setProg] = useState<SE.SongProgress>({ v: 1, best: {}, steps: {} });
  useEffect(() => {
    try {
      setProg(SE.parseSongProgress(localStorage.getItem(STORE)));
    } catch {
      /* private mode */
    }
  }, []);
  const update = useCallback((fn: (p: SE.SongProgress) => SE.SongProgress) => {
    setProg((p) => {
      const next = fn(p);
      try {
        localStorage.setItem(STORE, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  if (song)
    return (
      <SongPlayer
        key={song.id}
        song={song}
        input={input}
        mic={mic}
        best={prog.best[song.id]}
        stepDone={prog.steps[song.id] ?? 0}
        onBack={() => setSong(null)}
        onRecord={(b) => update((p) => SE.recordBest(p, song.id, b))}
        onStep={(n) => update((p) => SE.recordStep(p, song.id, n))}
      />
    );

  return (
    <div data-testid="song-library">
      <div className="rounded-[24px] bg-white/10 border border-white/15 p-5 text-sm leading-relaxed mb-8 max-w-5xl flex flex-wrap gap-4 items-center">
        <p className="flex-1 min-w-[260px]">
          <strong>Guitar Hero for your piano.</strong> Notes fall toward the keyboard with their names on them, the sheet music scrolls above, and the
          chord for each bar shows with its notes. No cable needed: put your phone or laptop by the piano, turn on the mic, and just play. It hears
          every note, and in Learn mode the metronome follows your pace. Each song has six levels, from watching it to playing it from memory.
        </p>
        <MicButton mic={mic} />
      </div>
      {SHELVES.map(({ key: lvl, title, blurb, songs }) => (
        <section key={lvl} className="mb-10" data-shelf={lvl}>
          <h3 className="text-xl md:text-2xl font-bold">{title}</h3>
          <p className="text-sm text-white/75 mb-4">{blurb}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
            {songs.map((s) => {
              const b = prog.best[s.id];
              const st = prog.steps[s.id] ?? 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  data-song={s.id}
                  onClick={() => setSong(s)}
                  className="text-left rounded-[26px] bg-white text-[var(--color-ink)] overflow-hidden shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)] hover:-translate-y-1 transition-transform"
                >
                  <SongArt song={s} />
                  <span className="block p-5">
                    <span className="flex items-start justify-between gap-3">
                      <span className="block text-lg font-bold leading-tight">{s.title}</span>
                      <Stars n={b?.stars ?? 0} />
                    </span>
                    <span className="block text-sm text-[#7a6b8a] mt-0.5">{s.by}</span>
                    <span className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      {s.jam && <span className="rounded-full bg-[#ede9fe] text-[#5b21b6] px-2 py-0.5">{s.jam}</span>}
                      <span className="rounded-full bg-[#fef3c7] text-[#92400e] px-2 py-0.5">{s.key}</span>
                      <span className="rounded-full bg-[#e0f2fe] text-[#075985] px-2 py-0.5">
                        {s.beatsPerBar}/{s.beatUnit === "eighth" ? 8 : 4} · {s.bpm} bpm
                      </span>
                    </span>
                    <span className="mt-2 block text-xs text-[#0369a1] font-semibold">Chords: {chordList(s).join(" · ")}</span>
                    <span className="mt-3 flex gap-1" aria-label={`${st} of ${SE.PATH.length} levels done`}>
                      {SE.PATH.map((p) => (
                        <span key={p.n} className="h-1.5 flex-1 rounded-full" style={{ background: p.n <= st ? "linear-gradient(90deg,#f43f5e,#f97316)" : "#efe6f5" }} />
                      ))}
                    </span>
                    <span className="mt-1.5 block text-xs text-[#7a6b8a]">{st >= SE.PATH.length ? "All six levels done 🎉" : `Next: ${SE.PATH[st].title}`}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** A little falling-notes picture of the song's first bars for its card. */
function SongArt({ song }: { song: Song }) {
  const chart = useMemo(() => SE.buildChart(song, "both"), [song]);
  const notes = chart.notes.filter((n) => n.beat < song.beatsPerBar * 4);
  const lo = Math.min(...notes.map((n) => n.midi));
  const hi = Math.max(...notes.map((n) => n.midi));
  const span = song.beatsPerBar * 4;
  return (
    <span className="block h-24 relative overflow-hidden" style={{ background: "linear-gradient(180deg,#1f0b33,#3a0d45)" }}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden>
        {notes.map((n) => {
          const x = 4 + ((n.midi - lo) / Math.max(1, hi - lo)) * 90;
          const y = 40 - ((n.beat + n.beats) / span) * 40;
          const h = (n.beats / span) * 40 - 0.6;
          return <rect key={n.id} x={x} y={y} width={2.6} height={Math.max(0.8, h)} rx={0.6} fill={n.hand === "R" ? R_COL[0] : L_COL[0]} opacity={0.9} />;
        })}
      </svg>
      <span className="absolute right-3 bottom-2 rounded-full bg-black/30 text-white text-[11px] px-2 py-0.5">{"●".repeat(song.level)}</span>
    </span>
  );
}

/* ================= player ================= */

type Popup = { x: number; text: string; color: string; t: number };
type Run = {
  chart: SE.Chart;
  geom: Map<number, { x: number; w: number; black: boolean }>;
  mode: Mode;
  part: SE.Part;
  spb: number;
  t0: number;
  beat: number;
  last: number;
  judge: SE.Judge | null;
  stepper: SE.Stepper | null;
  scheduled: Set<number>;
  nextClick: number;
  arrivedStep: number;
  arrivedAt: number;
  popups: Popup[];
  fx: Map<number, number>;
  /** Which finger plays each note (both your notes and the backing). */
  fing: Map<number, Fingered>;
  missed: Set<number>;
  appNotes: { pc: number; from: number; to: number }[];
  pausedBeat: number;
  learnCombo: number;
  learnMax: number;
  /** When you landed each Learn-mode step: for working out your tempo. */
  clears: { beat: number; time: number }[];
};

type Hud = {
  beat: number;
  bar: number;
  score: number;
  combo: number;
  mult: number;
  acc: number | null;
  now: ChordSpan | null;
  next: ChordSpan | null;
  upcoming: string[];
  pending: string;
  hintsR: number[];
  hintsL: number[];
  /** Beat in the whole song (not the section). */
  abs: number;
  /** "R:beat" / "L:beat" → hit or missed, for colouring the sheet music. */
  marks: Record<string, "hit" | "miss">;
  /** Where each hand sits now and which fingers are playing. */
  hands: HandPose[];
};

function SongPlayer({
  song,
  input,
  mic,
  best,
  stepDone,
  onBack,
  onRecord,
  onStep,
}: {
  song: Song;
  input: SongInput;
  mic: MicCtl;
  best?: SE.SongBest;
  stepDone: number;
  onBack: () => void;
  onRecord: (b: SE.SongBest) => void;
  onStep: (n: number) => void;
}) {
  const firstStep = SE.PATH[Math.min(stepDone, SE.PATH.length - 1)];
  const bars = SE.songBars(song);
  const [mode, setMode] = useState<Mode>(firstStep.mode);
  const [part, setPart] = useState<SE.Part>(firstStep.part);
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [memory, setMemory] = useState<SE.Memory>(firstStep.memory ?? "full");
  const [view3d, setView3d] = useState(true);
  const [showHands, setShowHands] = useState(true);
  const [follow, setFollow] = useState(true);
  const [yourBpm, setYourBpm] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  const [speed, setSpeed] = useState(song.level === 3 ? 0.7 : 0.85);
  const [metronome, setMetronome] = useState(true);
  const [backing, setBacking] = useState(!input.micOn);
  // With the mic listening, the app's backing would be heard as wrong notes: switch it off (you can turn it back on with headphones).
  useEffect(() => {
    if (mic.state === "on") setBacking(false);
  }, [mic.state]);
  const [section, setSection] = useState<[number, number]>([1, bars]);
  const [loop, setLoop] = useState(false);
  const [autoTempo, setAutoTempo] = useState(true);
  const [phase, setPhase] = useState<Phase>("ready");
  const [report, setReport] = useState<SE.Report | null>(null);
  const [loopLog, setLoopLog] = useState<{ acc: number; speed: number }[]>([]);
  const [octave, setOctave] = useState(0);
  const [flash, setFlash] = useState<Map<number, "ok" | "bad" | "on">>(new Map());
  const [hud, setHud] = useState<Hud | null>(null);

  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const run = useRef<Run | null>(null);
  const phaseRef = useRef<Phase>("ready");
  phaseRef.current = phase;
  const stepDoneRef = useRef(stepDone);
  stepDoneRef.current = stepDone;
  const opts = useRef({ metronome, backing, loop, autoTempo, speed, section, memory, view3d, follow, showHands });
  opts.current = { metronome, backing, loop, autoTempo, speed, section, memory, view3d, follow, showHands };
  const fullSong = section[0] === 1 && section[1] === bars;

  const doFlash = useCallback((m: number, kind: "ok" | "bad" | "on") => {
    setFlash((f) => new Map(f).set(m, kind));
    setTimeout(
      () =>
        setFlash((f) => {
          const n = new Map(f);
          n.delete(m);
          return n;
        }),
      380,
    );
  }, []);

  /* ----- build a fresh run for the current settings ----- */
  const prepare = useCallback(
    (keep?: Partial<Run>) => {
      const chart = SE.buildChart(song, part, section);
      const shown = mode === "watch" ? [...chart.notes, ...chart.backing] : chart.notes;
      const [lo, hi] = rangeFor(shown.map((n) => n.midi));
      run.current = {
        chart,
        geom: keyGeometry(lo, hi),
        mode,
        part,
        spb: 60 / (song.bpm * speed),
        t0: 0,
        beat: -song.beatsPerBar,
        last: 0,
        judge: null,
        stepper: null,
        scheduled: new Set(),
        nextClick: 0,
        arrivedStep: -1,
        arrivedAt: 0,
        popups: [],
        fx: new Map(),
        fing: fingerChart([...chart.notes, ...chart.backing]),
        missed: new Set(),
        appNotes: [],
        pausedBeat: 0,
        learnCombo: 0,
        learnMax: 0,
        clears: [],
        ...keep,
      };
    },
    [song, part, section, mode, speed],
  );
  useEffect(() => {
    if (phaseRef.current === "ready" || phaseRef.current === "done") prepare();
  }, [prepare]);

  // Tempo changes apply live: keep the current beat where it is and re-time everything after it.
  useEffect(() => {
    const r = run.current;
    if (!r) return;
    const spb = 60 / (song.bpm * speed);
    if (Math.abs(spb - r.spb) < 1e-9) return;
    if (phaseRef.current === "running" && r.mode !== "learn") {
      const now = audioCtx().currentTime;
      const beat = (now - r.t0) / r.spb;
      r.t0 = now - beat * spb;
    }
    r.spb = spb;
  }, [speed, song.bpm]);

  const range = useMemo(() => {
    const chart = SE.buildChart(song, part, section);
    return rangeFor((mode === "watch" ? [...chart.notes, ...chart.backing] : chart.notes).map((n) => n.midi));
  }, [song, part, section, mode]);

  /* ----- start, pause, stop ----- */
  const start = useCallback(() => {
    const r = run.current;
    if (!r) return;
    const ctx = audioCtx();
    const now = ctx.currentTime;
    const bpb = song.beatsPerBar;
    r.judge = null;
    r.stepper = null;
    r.scheduled = new Set();
    r.fx = new Map();
    r.missed = new Set();
    r.popups = [];
    r.learnCombo = 0;
    r.learnMax = 0;
    r.clears = [];
    r.arrivedStep = -1;
    r.beat = -bpb;
    if (r.mode === "learn") {
      r.stepper = new SE.Stepper(r.chart);
      r.last = now;
      r.nextClick = -bpb;
    } else {
      // One bar of count-in clicks, then beat 0.
      r.t0 = now + 0.25 + bpb * r.spb;
      for (let k = 0; k < bpb; k++) click(now + 0.25 + k * r.spb, k === 0);
      r.nextClick = 0;
      if (r.mode === "play") r.judge = new SE.Judge(r.chart, (b) => r.t0 + b * r.spb);
    }
    setReport(null);
    setLevelUp(null);
    setPhase("running");
  }, [song.beatsPerBar]);

  const pause = useCallback(() => {
    const r = run.current;
    if (!r || phaseRef.current !== "running") return;
    r.pausedBeat = r.beat;
    setPhase("paused");
  }, []);

  const resume = useCallback(() => {
    const r = run.current;
    if (!r || phaseRef.current !== "paused") return;
    const now = audioCtx().currentTime;
    if (r.mode === "learn") r.last = now;
    else {
      // Replay the bar before the pause as a count-in, so you can find your place.
      const bpb = song.beatsPerBar;
      r.t0 = now - (r.pausedBeat - bpb) * r.spb;
      for (let k = 0; k < bpb; k++) click(now + k * r.spb, k === 0);
      r.nextClick = Math.max(0, Math.ceil(r.pausedBeat));
    }
    setPhase("running");
  }, [song.beatsPerBar]);

  const stop = useCallback(() => {
    setPhase("ready");
    phaseRef.current = "ready";
    prepare();
  }, [prepare]);

  /* ----- a pass is over ----- */
  const finish = useCallback(() => {
    const r = run.current;
    if (!r) return;
    const whole = opts.current.section[0] === 1 && opts.current.section[1] === bars;
    if (r.mode === "watch") {
      if (whole && r.part === "both" && stepDoneRef.current < 1) {
        onStep(1);
        setLevelUp(1);
      }
      setPhase("ready");
      phaseRef.current = "ready";
      prepare();
      return;
    }
    const o = opts.current;
    const rep = SE.makeReport(song, r.chart, { play: r.judge, learn: r.stepper, speed: o.speed, part: r.part });
    if (r.mode === "learn") rep.maxCombo = r.learnMax;
    const est = r.mode === "learn" ? SE.estimateTempo(r.clears) : null;
    setYourBpm(est ? Math.round(60 / est) : null);
    if (o.loop) {
      // Loop practice: go again straight away, nudging the tempo if asked.
      let sp = o.speed;
      if (o.autoTempo) sp = rep.acc >= 0.9 ? Math.min(1, sp + 0.05) : rep.acc < 0.6 ? Math.max(0.4, sp - 0.05) : sp;
      sp = Math.round(sp * 100) / 100;
      setLoopLog((l) => [...l.slice(-11), { acc: rep.acc, speed: o.speed }]);
      setReport(rep);
      if (sp !== o.speed) {
        setSpeed(sp);
        r.spb = 60 / (song.bpm * sp);
      }
      start();
      return;
    }
    setReport(rep);
    setPhase("done");
    phaseRef.current = "done";
    const passed = SE.passedStep(r.mode, r.part, rep.acc, whole, o.memory);
    if (passed > stepDoneRef.current) {
      onStep(passed);
      setLevelUp(passed);
    }
    if (r.mode === "play" && whole) onRecord({ stars: rep.stars, acc: rep.acc, score: rep.score, speed: o.speed, part: r.part, at: Date.now() });
  }, [song, bars, start, prepare, onRecord, onStep]);

  /* ----- what you play ----- */
  const handler = useCallback(
    (p: Played) => {
      const r = run.current;
      if (!r) return;
      const ctx = audioCtx();
      // Through the mic, ignore the app's own backing notes while they sound.
      if (p.source === "mic" && r.appNotes.some((a) => a.pc === pitchClass(p.midi) && p.time >= a.from - 0.05 && p.time <= a.to)) return;
      const xOf = (m: number) => {
        const g = r.geom.get(m);
        return g ? g.x + g.w / 2 : null;
      };
      if (phaseRef.current !== "running") return void doFlash(p.midi, "on");
      if (r.mode === "learn" && r.stepper) {
        const idx = r.stepper.i;
        const stepBeat = r.stepper.current()?.beat ?? 0;
        const res = r.stepper.press(p.midi, p.source, r.beat, p.source === "mic" ? input.chord.current : []);
        if (res === "hit" || res === "cleared") {
          doFlash(p.midi, "ok");
          r.chart.notes.forEach((n) => r.stepper!.hit.has(n.id) && !r.fx.has(n.id) && r.fx.set(n.id, ctx.currentTime));
          if (res === "cleared") {
            r.clears.push({ beat: stepBeat, time: p.time });
            // Follow me: the song (and its metronome) eases toward the pace you're actually playing at.
            if (opts.current.follow) {
              const est = SE.estimateTempo(r.clears.slice(-9));
              if (est) {
                const target = Math.max(0.4, Math.min(1.5, 60 / (est * song.bpm)));
                const cur = opts.current.speed;
                setSpeed(Math.round((cur + (target - cur) * 0.5) * 100) / 100);
              }
            }
            if (r.arrivedStep === idx) r.stepper.waited.set(idx, ctx.currentTime - r.arrivedAt);
            if (r.stepper.firstTry.get(idx)) {
              r.learnCombo++;
              r.learnMax = Math.max(r.learnMax, r.learnCombo);
            } else r.learnCombo = 0;
          }
        } else if (res === "wrong") {
          doFlash(p.midi, "bad");
          r.learnCombo = 0;
          const x = xOf(p.midi);
          if (x != null) r.popups.push({ x, text: `✗ ${pcName(p.midi)}`, color: "#fca5a5", t: ctx.currentTime });
        } else doFlash(p.midi, "on");
      } else if (r.mode === "play" && r.judge) {
        const h = r.judge.hit(p.midi, p.time, p.source);
        if (h.kind === "hit") {
          doFlash(p.midi, "ok");
          h.notes.forEach((n) => r.fx.set(n.id, ctx.currentTime));
          const x = xOf(h.notes[0].midi);
          const [text, color] = VERDICT_STYLE[h.verdict];
          if (x != null) r.popups.push({ x, text: r.judge.combo >= 10 && r.judge.combo % 10 === 0 ? `${text} ×${r.judge.multiplier()}` : text, color, t: ctx.currentTime });
        } else if (h.kind === "wrong") {
          doFlash(p.midi, "bad");
          const x = xOf(p.midi);
          if (x != null) r.popups.push({ x, text: `✗ ${pcName(p.midi)}`, color: "#fca5a5", t: ctx.currentTime });
        } else doFlash(p.midi, "on");
      } else doFlash(p.midi, "on");
    },
    [doFlash, input.chord, song.bpm],
  );
  useEffect(() => {
    input.subscribe(handler);
    return () => input.subscribe(null);
  }, [handler, input]);

  const onTap = useCallback(
    (m: number) => {
      playNote(m, 0, 0.6, 0.18);
      handler({ midi: m, time: audioCtx().currentTime, source: "tap" });
    },
    [handler],
  );

  /* ----- computer keys: the piano keys, Z/X for octaves, space to start or pause ----- */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.repeat || tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === " ") {
        e.preventDefault();
        if (phaseRef.current === "running") pause();
        else if (phaseRef.current === "paused") resume();
        else start();
        return;
      }
      if (e.key === "Escape") return stop();
      if (e.key === "[") return setSpeed((v) => Math.max(0.4, Math.round((v - 0.05) * 100) / 100));
      if (e.key === "]") return setSpeed((v) => Math.min(1.5, Math.round((v + 0.05) * 100) / 100));
      if (e.key === "z") return setOctave((o) => Math.max(-3, o - 1));
      if (e.key === "x") return setOctave((o) => Math.min(2, o + 1));
      const m = KEYMAP[e.key.toLowerCase()];
      if (m !== undefined) onTap(m + octave * 12);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [onTap, octave, pause, resume, start, stop]);

  /* ----- the frame loop: clock, metronome, backing, misses, drawing ----- */
  useEffect(() => {
    let raf = 0;
    let lastHud = 0;
    let w = 0;
    let h = 0;
    const cv = canvas.current!;
    const g = cv.getContext("2d")!;
    const resize = () => {
      const rect = cv.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = rect.width;
      h = rect.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cv);

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const r = run.current;
      if (!r) return;
      const ctx = audioCtx();
      const now = ctx.currentTime;
      const ph = phaseRef.current;
      const o = opts.current;
      const total = r.chart.totalBeats;

      if (ph === "running") {
        if (r.mode === "learn") {
          const dt = Math.min(0.1, now - r.last);
          r.last = now;
          const cur = r.stepper?.current();
          r.beat = Math.min(r.beat + dt / r.spb, cur ? cur.beat : Infinity);
          // Metronome in Learn mode: a click each time the song reaches a beat (it pauses while it waits for you).
          while (r.nextClick <= r.beat + 1e-6) {
            if (o.metronome) click(now, ((r.nextClick % song.beatsPerBar) + song.beatsPerBar) % song.beatsPerBar === 0);
            r.nextClick++;
          }
          if (cur && r.beat >= cur.beat - 1e-6 && r.arrivedStep !== r.stepper!.i) {
            r.arrivedStep = r.stepper!.i;
            r.arrivedAt = now;
          }
          if (o.backing)
            for (const n of r.chart.backing)
              if (!r.scheduled.has(n.id) && n.beat <= r.beat + 1e-6 && n.beat > r.beat - 0.5) {
                r.scheduled.add(n.id);
                playNote(n.midi, now, Math.min(2.5, n.beats * r.spb * 0.95), n.hand === "L" ? 0.09 : 0.15);
                r.appNotes.push({ pc: pitchClass(n.midi), from: now, to: now + n.beats * r.spb + 0.3 });
              }
        } else {
          r.beat = (now - r.t0) / r.spb;
          if (o.metronome)
            while (r.nextClick < total && r.t0 + r.nextClick * r.spb < now + 0.12) {
              const at = r.t0 + r.nextClick * r.spb;
              if (at >= now - 0.02) click(at, r.nextClick % song.beatsPerBar === 0);
              r.nextClick++;
            }
          const auto = r.mode === "watch" ? [...r.chart.notes, ...r.chart.backing] : o.backing ? r.chart.backing : [];
          for (const n of auto) {
            if (r.scheduled.has(n.id)) continue;
            const at = r.t0 + n.beat * r.spb;
            if (at < now + 0.12) {
              r.scheduled.add(n.id);
              if (at >= now - 0.05) {
                playNote(n.midi, at, Math.min(2.5, n.beats * r.spb * 0.95), n.hand === "L" ? 0.09 : 0.16);
                r.appNotes.push({ pc: pitchClass(n.midi), from: at, to: at + n.beats * r.spb + 0.3 });
                if (r.mode === "watch") r.fx.set(n.id, at);
              }
            }
          }
          if (r.mode === "watch") input.quiet(now + 0.6);
          if (r.judge)
            for (const n of r.judge.sweep(now)) {
              r.missed.add(n.id);
              const gm = r.geom.get(n.midi);
              if (gm) r.popups.push({ x: gm.x + gm.w / 2, text: "Miss", color: "#fca5a5", t: now });
            }
        }
        r.appNotes = r.appNotes.filter((a) => a.to > now - 1);
        const last = r.chart.notes.reduce((a, n) => Math.max(a, n.beat + Math.min(n.beats, 1)), 0);
        const over = r.mode === "learn" ? r.stepper!.done() && r.beat >= last : r.mode === "play" ? r.judge!.done() && r.beat > last : r.beat > total + 0.25;
        if (over) finish();
      } else if (ph === "paused" && r.mode !== "learn") {
        r.beat = r.pausedBeat;
      }

      draw(g, w, h, r, now, ph, { memory: r.mode === "watch" ? "full" : o.memory, three: o.view3d, fingers: o.showHands });

      if (now - lastHud > 0.1) {
        lastHud = now;
        const { now: cNow, next } = SE.chordAt(r.chart, Math.max(0, r.beat));
        const pend = r.stepper?.pending() ?? [];
        const ahead = r.chart.notes.filter((n) => n.hand === "R" && n.beat >= r.beat - 0.05 && !r.fx.has(n.id)).slice(0, 6);
        const sounding = r.mode === "learn" ? (r.stepper?.current() && r.stepper.current()!.beat - r.beat <= 1 ? pend : []) : r.chart.notes.filter((n) => r.beat >= n.beat - 0.08 && r.beat < n.beat + n.beats - 0.05);
        const judged = r.judge ? [...r.judge.results.values()] : [];
        setHud({
          beat: r.beat,
          bar: Math.max(1, Math.floor(r.beat / song.beatsPerBar) + r.chart.firstBar),
          score: r.judge?.score ?? 0,
          combo: r.judge?.combo ?? r.learnCombo,
          mult: r.judge?.multiplier() ?? 1,
          acc: judged.length ? judged.reduce((a, x) => a + SE.WEIGHT[x.verdict], 0) / judged.length : null,
          now: cNow,
          next,
          upcoming: ahead.map((n) => pcName(n.midi)),
          pending: pend.length ? describe(pend) : "",
          hintsR: sounding.filter((n) => n.hand === "R").map((n) => n.midi),
          hintsL: sounding.filter((n) => n.hand === "L").map((n) => n.midi),
          abs: r.beat + (r.chart.firstBar - 1) * song.beatsPerBar,
          hands: (() => {
            const shown = r.mode === "watch" ? [...r.chart.notes, ...r.chart.backing] : r.chart.notes;
            const out: HandPose[] = [];
            const fingersOf = (xs: SE.ChartNote[]) => xs.map((n) => r.fing.get(n.id)?.finger ?? 0).filter(Boolean);
            const step = r.mode === "learn" ? r.stepper?.current() : null;
            for (const hand of ["L", "R"] as const) {
              const ns = shown.filter((n) => n.hand === hand);
              if (!ns.length) continue;
              // "Upcoming": not played yet. In Learn mode that's everything from the waiting step on that isn't hit.
              const upcoming = (n: SE.ChartNote) =>
                r.mode === "learn" ? (step ? n.beat >= step.beat - 1e-9 && !r.stepper!.hit.has(n.id) : false) : n.beat > r.beat + 0.02;
              const nextIdx = ns.findIndex(upcoming);
              const next = nextIdx >= 0 ? ns[nextIdx] : null;
              const prev = [...ns].reverse().find((n) => !upcoming(n) && n.beat <= r.beat + 0.02) ?? null;
              const ref = prev ?? next ?? ns[0];
              const f = r.fing.get(ref.id);
              if (!f) continue;
              const nextGroup = next ? ns.filter((n) => Math.abs(n.beat - next.beat) < 1e-9) : [];
              // The next time this hand has to change position (maybe several notes away): shown early as an outline.
              const curKeys = (r.fing.get((prev ?? next ?? ns[0]).id)?.at ?? []).join();
              const change = nextIdx >= 0 ? ns.slice(nextIdx).find((n) => (r.fing.get(n.id)?.at ?? []).join() !== curKeys && n.beat - r.beat <= 12) : undefined;
              const playing = r.mode === "learn" ? [] : ns.filter((n) => r.beat >= n.beat - 0.05 && r.beat < n.beat + n.beats - 0.05);
              out.push({
                hand,
                at: f.at,
                nextAt: next ? r.fing.get(next.id)?.at ?? null : null,
                tNext: next ? Math.max(0, (next.beat - r.beat) * r.spb) : Infinity,
                gap: next ? Math.max(0.05, (next.beat - (prev?.beat ?? next.beat - 2)) * r.spb) : Infinity,
                active: fingersOf(playing),
                nextFingers: fingersOf(nextGroup),
                changeAt: change ? r.fing.get(change.id)?.at ?? null : null,
                tChange: change ? Math.max(0, (change.beat - r.beat) * r.spb) : Infinity,
                changeFingers: change ? fingersOf(ns.filter((n) => Math.abs(n.beat - change.beat) < 1e-9)) : [],
              });
            }
            return out;
          })(),
          marks: (() => {
            const m: Record<string, "hit" | "miss"> = {};
            const off = (r.chart.firstBar - 1) * song.beatsPerBar;
            for (const n of r.chart.notes) {
              const k = `${n.hand}:${n.beat + off}`;
              if (r.fx.has(n.id) && r.mode !== "watch") m[k] = m[k] === "miss" ? "miss" : "hit";
              if (r.missed.has(n.id)) m[k] = "miss";
            }
            return m;
          })(),
        });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [finish, input, song.beatsPerBar]);

  // Test hook (development only): lets an automated browser test play the chart on the audio clock.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as { __song?: unknown }).__song = { run, play: handler, projector };
  }, [handler]);

  const running = phase === "running" || phase === "paused";
  const [lo, hi] = range;
  const chordNow = hud?.now?.info ?? null;
  const chordNext = hud?.next?.info ?? null;

  return (
    <div ref={root} className="scroll-mt-4" data-testid="song-player" data-phase={phase}>
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <button type="button" onClick={onBack} className="text-sm text-white/80 hover:text-white" data-testid="song-back">
            ← All songs
          </button>
          <h2 className="text-2xl md:text-3xl font-bold leading-tight mt-1">{song.title}</h2>
          <p className="text-sm text-white/75">
            {song.by} · {song.key} · {song.beatsPerBar}/{song.beatUnit === "eighth" ? 8 : 4} · {song.bpm} bpm
            {best && (
              <>
                {" "}
                · best <Stars n={best.stars} size="text-sm" /> {Math.round(best.acc * 100)}%
              </>
            )}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2 max-w-md">
          <MicButton mic={mic} />
          <p className="text-sm text-white/80 text-right">💡 {song.tip}</p>
        </div>
      </div>

      {/* the six levels */}
      <div className="mb-3" data-testid="path">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {SE.PATH.map((st) => {
            const active = st.mode === mode && st.part === part && (st.memory ?? "full") === (st.memory ? memory : "full") && (st.memory ? true : memory !== "blind" || st.n !== 3);
            const done = st.n <= stepDone;
            return (
              <button
                key={st.n}
                type="button"
                disabled={running}
                data-step={st.n}
                onClick={() => {
                  setMode(st.mode);
                  setPart(st.part);
                  setMemory(st.memory ?? "full");
                  setSection([1, bars]);
                  setLoop(false);
                  setLevelUp(null);
                  setPhase("ready");
                  setReport(null);
                }}
                className={`rounded-2xl px-2 py-2 text-left disabled:opacity-60 border ${active ? "bg-white text-[#3a0d45] border-white" : "bg-white/10 border-white/10 hover:bg-white/15"}`}
              >
                <span className={`block text-[10px] font-bold uppercase tracking-wider ${active ? "text-[#be123c]" : "text-white/60"}`}>
                  Level {st.n} {done ? "✓" : ""}
                </span>
                <span className="block text-xs sm:text-sm font-semibold leading-tight">{st.title}</span>
              </button>
            );
          })}
        </div>
        {(() => {
          const st = [...SE.PATH].reverse().find((x) => x.mode === mode && x.part === part && (!x.memory || x.memory === memory));
          return (
            <p className="text-sm text-white/80 mt-2">
              {levelUp ? (
                <span className="font-semibold text-[#86efac]" data-testid="level-up">
                  🎉 Level {levelUp} passed!{" "}
                  {levelUp < SE.PATH.length && (
                    <button
                      type="button"
                      className="underline"
                      data-testid="next-level"
                      onClick={() => {
                        const nx = SE.PATH[levelUp];
                        setMode(nx.mode);
                        setPart(nx.part);
                        setMemory(nx.memory ?? "full");
                        setLevelUp(null);
                        setPhase("ready");
                        setReport(null);
                      }}
                    >
                      On to Level {levelUp + 1}: {SE.PATH[levelUp].title} →
                    </button>
                  )}
                </span>
              ) : st ? (
                <>
                  <strong>Level {st.n}:</strong> {st.goal}
                  {!fullSong && " (Practising a section: play the whole song to pass the level.)"}
                </>
              ) : (
                "Free practice: not one of the six levels."
              )}
            </p>
          );
        })()}
      </div>

      {/* controls */}
      <div className="rounded-[22px] bg-black/25 border border-white/10 p-3 md:p-4 mb-3 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/25" role="tablist" aria-label="Mode">
            {MODES.map(([m, label, sub]) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} title={sub} disabled={running} data-mode={m} onClick={() => setMode(m)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-60 ${mode === m ? "bg-white text-[#3a0d45]" : "text-white/85 hover:bg-white/10"}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-black/25" aria-label="What you play">
            {PARTS.map((pt) => (
              <button key={pt} type="button" aria-pressed={part === pt} disabled={running} data-part={pt} onClick={() => setPart(pt)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-60 ${part === pt ? "bg-white text-[#3a0d45]" : "text-white/85 hover:bg-white/10"}`}>
                {SE.PART_LABELS[pt]}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 items-center text-sm">
          <span className="flex items-center gap-2" title="Change it any time, even mid-song. Shortcuts: [ slower, ] faster">
            Tempo
            <button type="button" aria-label="Slower" onClick={() => setSpeed((v) => Math.max(0.4, Math.round((v - 0.05) * 100) / 100))} className="w-7 h-7 rounded-full bg-white/15 font-bold" data-testid="slower">
              −
            </button>
            <input type="range" min={40} max={150} step={5} value={Math.round(speed * 100)} onChange={(e) => setSpeed(Number(e.target.value) / 100)} className="w-24 accent-[#fb7185]" data-testid="speed" />
            <button type="button" aria-label="Faster" onClick={() => setSpeed((v) => Math.min(1.5, Math.round((v + 0.05) * 100) / 100))} className="w-7 h-7 rounded-full bg-white/15 font-bold" data-testid="faster">
              +
            </button>
            <span className="tabular-nums font-semibold" data-testid="tempo">
              {Math.round(song.bpm * speed)} bpm
            </span>
            <span className="tabular-nums text-white/60 text-xs">({Math.round(speed * 100)}%)</span>
          </span>
          <span className="flex items-center gap-1.5" title="Take the visual help away, step by step, until you know it by heart">
            Memory
            <select value={memory} disabled={running} onChange={(e) => setMemory(e.target.value as SE.Memory)} className="rounded-md bg-white/90 text-[#3a0d45] px-1.5 py-0.5" data-testid="memory">
              {(Object.keys(SE.MEMORY_LABELS) as SE.Memory[]).map((m) => (
                <option key={m} value={m}>
                  {SE.MEMORY_LABELS[m]}
                </option>
              ))}
            </select>
          </span>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={view3d} onChange={(e) => setView3d(e.target.checked)} className="accent-[#fb7185]" data-testid="view3d" /> 3D
          </label>
          <label className="flex items-center gap-1.5" title="See-through hands over the keys: where each hand sits and which finger plays">
            <input type="checkbox" checked={showHands} onChange={(e) => setShowHands(e.target.checked)} className="accent-[#fb7185]" data-testid="hands" /> Hands
          </label>
          {mode === "learn" && (
            <label className="flex items-center gap-1.5" title="It listens to when you land each note and sets the tempo (and the metronome) to your pace">
              <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} className="accent-[#fb7185]" data-testid="follow" /> Metronome follows me
            </label>
          )}
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={metronome} onChange={(e) => setMetronome(e.target.checked)} className="accent-[#fb7185]" /> Metronome
          </label>
          <label className="flex items-center gap-1.5" title="The app plays the hand you're not playing">
            <input type="checkbox" checked={backing} onChange={(e) => setBacking(e.target.checked)} className="accent-[#fb7185]" disabled={part === "both" || part === "bass"} /> Play the other hand
          </label>
          <span className="flex items-center gap-1.5">
            Bars
            <select value={section[0]} disabled={running} onChange={(e) => setSection(([, b]) => [Number(e.target.value), Math.max(Number(e.target.value), b)])} className="rounded-md bg-white/90 text-[#3a0d45] px-1.5 py-0.5" data-testid="bar-from">
              {Array.from({ length: bars }, (_, k) => (
                <option key={k} value={k + 1}>
                  {k + 1}
                </option>
              ))}
            </select>
            to
            <select value={section[1]} disabled={running} onChange={(e) => setSection(([a]) => [Math.min(a, Number(e.target.value)), Number(e.target.value)])} className="rounded-md bg-white/90 text-[#3a0d45] px-1.5 py-0.5" data-testid="bar-to">
              {Array.from({ length: bars }, (_, k) => (
                <option key={k} value={k + 1}>
                  {k + 1}
                </option>
              ))}
            </select>
            {!fullSong && (
              <button type="button" disabled={running} onClick={() => setSection([1, bars])} className="text-white/70 underline text-xs">
                whole song
              </button>
            )}
          </span>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} className="accent-[#fb7185]" data-testid="loop" /> Loop
          </label>
          {loop && (
            <label className="flex items-center gap-1.5" title="+5% after a pass at 90% or better, −5% below 60%">
              <input type="checkbox" checked={autoTempo} onChange={(e) => setAutoTempo(e.target.checked)} className="accent-[#fb7185]" /> Speed up as I improve
            </label>
          )}
        </div>
        {input.micOn && backing && (part === "melody" || part === "chords") && <p className="text-xs text-[#fde68a]">🎧 With the mic on, use headphones so it doesn't mistake the backing for you. Notes the app is playing are ignored either way.</p>}
      </div>

      {/* HUD */}
      <div className="grid grid-cols-[1fr_auto] md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] gap-3 items-stretch mb-3">
        <div className="rounded-[18px] bg-white/10 border border-white/10 px-4 py-3 flex items-center gap-4 min-w-0" data-testid="chord-now">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-widest text-white/60">Chord</p>
            <p className="text-3xl md:text-4xl font-black leading-none mt-1" style={{ color: L_COL[0] }}>
              {chordNow?.label ?? "–"}
            </p>
          </div>
          {chordNow && (
            <div className="min-w-0">
              <p className="text-sm font-semibold">{chordNow.long}</p>
              {memory === "blind" && mode !== "watch" ? (
                <p className="text-sm text-white/60">notes hidden</p>
              ) : (
                <>
                  <p className="text-sm text-white/80">{chordNow.names.join(" · ")}</p>
                  <MiniChord notes={chordNow.midis} />
                </>
              )}
            </div>
          )}
          {chordNext && (
            <div className="ml-auto text-right shrink-0 hidden sm:block">
              <p className="text-[11px] uppercase tracking-widest text-white/60">Next</p>
              <p className="text-xl font-bold" style={{ color: L_COL[0] }}>
                {chordNext.label}
              </p>
              <p className="text-xs text-white/70">{chordNext.names.join(" ")}</p>
            </div>
          )}
        </div>
        <div className="rounded-[18px] bg-white/10 border border-white/10 px-4 py-3 min-w-0 hidden md:block" data-testid="upcoming">
          <p className="text-[11px] uppercase tracking-widest text-white/60">{mode === "learn" && hud?.pending ? "Play now" : "Coming up"}</p>
          {(memory === "fade" || memory === "blind") && mode !== "watch" ? (
            <p className="text-xl font-bold mt-1 text-white/60">🧠 from memory</p>
          ) : mode === "learn" && hud?.pending ? (
            <p className="text-xl font-bold mt-1" style={{ color: "#fde68a" }} data-testid="pending">
              {hud.pending}
            </p>
          ) : (
            <p className="text-xl font-bold mt-1 tracking-wide truncate">
              {hud?.upcoming.length ? (
                hud.upcoming.map((n, k) => (
                  <span key={k} className={k === 0 ? "" : "text-white/55"} style={k === 0 ? { color: R_COL[0] } : undefined}>
                    {n}{" "}
                  </span>
                ))
              ) : (
                <span className="text-white/50">–</span>
              )}
            </p>
          )}
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-white/60">Bar {hud?.bar ?? section[0]} of {bars}</span>
            <BeatDots bpb={song.beatsPerBar} unit={song.beatUnit === "eighth" ? 8 : 4} beat={phase === "running" || phase === "paused" ? hud?.beat ?? null : null} />
          </div>
        </div>
        <div className="rounded-[18px] bg-white/10 border border-white/10 px-4 py-3 text-right min-w-[120px]" data-testid="scoreboard">
          {mode === "play" ? (
            <>
              <p className="text-2xl font-black tabular-nums" data-testid="score">
                {(hud?.score ?? 0).toLocaleString()}
              </p>
              <p className="text-xs text-white/75 tabular-nums">
                combo {hud?.combo ?? 0}
                {(hud?.mult ?? 1) > 1 && <span className="ml-1 rounded bg-[#fde047] text-[#3a0d45] font-bold px-1">×{hud!.mult}</span>}
              </p>
              <p className="text-xs text-white/75 tabular-nums">{hud?.acc != null ? `${Math.round(hud.acc * 100)}% accuracy` : " "}</p>
            </>
          ) : (
            <>
              <p className="text-[11px] uppercase tracking-widest text-white/60">{mode === "learn" ? "Streak" : "Watching"}</p>
              <p className="text-2xl font-black tabular-nums">{mode === "learn" ? hud?.combo ?? 0 : "👀"}</p>
              <p className="text-xs text-white/60">{mode === "learn" ? "notes right first time" : "keys light up as it plays"}</p>
            </>
          )}
        </div>
      </div>

      {memory === "blind" && mode !== "watch" ? (
        <div className="rounded-[18px] bg-white/10 border border-dashed border-white/25 px-4 py-4 mb-3 text-sm text-white/85" data-testid="sheet-hidden">
          🧠 <strong>From memory.</strong> No sheet music, no falling notes: just the chord names and the beat. Hum it first, picture your hand on the
          keys, then play. Every note you get right turns green on the keys.
        </div>
      ) : (
        <SheetStrip song={song} part={part} abs={hud?.abs ?? (section[0] - 1) * song.beatsPerBar} marks={hud?.marks ?? {}} />
      )}

      {/* highway + keyboard, sharing one width so the lanes line up with the keys */}
      <div ref={wrap} className="relative rounded-[22px] overflow-hidden bg-[#120818] border border-white/10">
        <canvas ref={canvas} className="block w-full" style={{ height: "clamp(220px, 38vh, 440px)" }} data-testid="highway" />
        {phase !== "running" && (
          <div className="absolute inset-x-0 top-0 flex items-center justify-center" style={{ height: "clamp(220px, 38vh, 440px)" }}>
            {phase === "done" && report ? null : (
              <div className="text-center px-4">
                {phase === "paused" ? (
                  <button type="button" onClick={resume} className="px-7 py-3 rounded-full text-white font-bold shadow-lg text-lg" style={{ background: "linear-gradient(135deg,#f43f5e,#f97316)" }}>
                    ▶ Resume
                  </button>
                ) : (
                  <>
                    {run.current && run.current.chart.notes.length === 0 ? (
                      <p className="text-white/80 mb-3">No notes for {SE.PART_LABELS[part]} in these bars. Pick other bars or another part.</p>
                    ) : null}
                    <button type="button" onClick={start} disabled={!!run.current && run.current.chart.notes.length === 0} data-testid="song-start" className="px-8 py-3.5 rounded-full text-white font-bold shadow-lg text-lg hover:scale-105 transition-transform" style={{ background: "linear-gradient(135deg,#f43f5e,#f97316)" }}>
                      ▶ {mode === "watch" ? "Watch it" : mode === "learn" ? "Start learning" : "Play"}
                    </button>
                    <p className="text-xs text-white/70 mt-3">
                      {mode === "watch" ? "The app plays it; follow the lights." : mode === "learn" ? "Each note waits at the line until you play it." : "One bar of count-in clicks, then go."} Space to start or pause.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        )}
        <div className="relative">
          <Keyboard lo={lo} hi={hi} hints={new Set(memory === "full" || memory === "names" || mode === "watch" ? hud?.hintsR ?? [] : [])} alt={new Set(memory === "full" || memory === "names" || mode === "watch" ? hud?.hintsL ?? [] : [])} flash={flash} onTap={onTap} />
          {showHands && (memory === "full" || memory === "names" || mode === "watch") && hud && (
            <>
              {/* room for the palms: the hands rest here, fingers reaching up onto the keys */}
              <div style={{ height: PALM_PAD }} className="bg-[#120818]" />
              <HandsOverlay lo={lo} hi={hi} poses={hud.hands} />
            </>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        {running && (
          <>
            <button type="button" onClick={phase === "paused" ? resume : pause} className="px-4 py-2 rounded-full bg-white/15 font-semibold">
              {phase === "paused" ? "▶ Resume" : "⏸ Pause"}
            </button>
            <button type="button" onClick={stop} data-testid="song-stop" className="px-4 py-2 rounded-full bg-white/15 font-semibold">
              ■ Stop
            </button>
          </>
        )}
        <span className="text-white/70">
          <span className="inline-block w-3 h-3 rounded-sm align-middle mr-1" style={{ background: R_COL[0] }} /> right hand{" "}
          <span className="inline-block w-3 h-3 rounded-sm align-middle ml-3 mr-1" style={{ background: L_COL[0] }} /> left hand
        </span>
        <span className="text-white/60 text-xs ml-auto">
          {input.micOn ? "🎤 Listening to your piano" : "Mic off: tap the keys or use computer keys"} · keys A–; = {noteName(60 + octave * 12)}–{noteName(76 + octave * 12)} (Z/X shift)
        </span>
      </div>

      {loop && loopLog.length > 0 && (
        <div className="mt-3 rounded-[18px] bg-white/10 border border-white/10 px-4 py-3 text-sm" data-testid="loop-log">
          <span className="text-white/70 mr-2">Loop passes:</span>
          {loopLog.map((l, k) => (
            <span key={k} className="inline-block mr-2 tabular-nums">
              <span style={{ color: l.acc >= 0.9 ? "#86efac" : l.acc >= 0.6 ? "#fde68a" : "#fca5a5" }}>{Math.round(l.acc * 100)}%</span>
              <span className="text-white/50 text-xs"> @{Math.round(l.speed * 100)}</span>
            </span>
          ))}
        </div>
      )}

      {phase === "done" && report && (
        <ReportCard
          report={report}
          yourBpm={yourBpm}
          song={song}
          speed={speed}
          part={part}
          onAgain={() => start()}
          onLoop={(from, to) => {
            setSection([from, to]);
            setSpeed(Math.max(0.5, Math.round((speed - 0.2) * 20) / 20));
            setLoop(true);
            setAutoTempo(true);
            setLoopLog([]);
            setPhase("ready");
            setReport(null);
          }}
          onMode={(m, p, sp) => {
            setMode(m);
            if (p) setPart(p);
            if (sp) setSpeed(sp);
            setPhase("ready");
            setReport(null);
          }}
        />
      )}
    </div>
  );
}

/* ================= see-through hands ================= */

/**
 * Where a hand is and where it's going. `at` is the key under each finger now (finger 1 first),
 * `nextAt` the keys for the next note, `tNext` the seconds until it.
 */
export type HandPose = {
  hand: "R" | "L";
  at: number[];
  nextAt: number[] | null;
  tNext: number;
  gap: number;
  active: number[];
  nextFingers: number[];
  /** The next position change, which may be a few notes away, and the seconds until it. */
  changeAt: number[] | null;
  tChange: number;
  changeFingers: number[];
};

type Tip = { x: number; y: number };
/** Height (px) of the strip under the keyboard where the palms rest. */
const PALM_PAD = 64;
const sameKeys = (a: number[] | null, b: number[] | null) => !!a && !!b && a.every((m, i) => m === b[i]);

/**
 * The hand moves ahead of the music, like a teacher's: as soon as the next note needs a new
 * position, the hand glides there and arrives just before it's due (never later than the gap
 * allows). Further ahead, a dashed outline shows where it's going next.
 */
export function handPlan(p: HandPose): { target: number[]; moving: boolean; ghost: boolean; ms: number } {
  // Move as soon as the next note needs a new position and there's no note left to play here,
  // starting early enough (up to 0.9 s ahead) to land 0.1 s before the note is due.
  const change = !!p.nextAt && !sameKeys(p.at, p.nextAt);
  const lead = Math.min(0.9, Math.max(0.15, p.gap * 0.9));
  const moving = change && p.tNext <= lead;
  return {
    target: moving ? p.nextAt! : p.at,
    moving,
    ghost: !moving && !!p.changeAt && !sameKeys(p.at, p.changeAt) && p.tChange <= 3,
    ms: moving ? Math.max(80, Math.min(700, (p.tNext - 0.1) * 1000)) : 220,
  };
}

/** Fingertip positions over the keys, in px. Tips reach further up onto black keys; the thumb sits lower. */
function tipsFor(at: number[], geom: Map<number, { x: number; w: number; black: boolean }>, W: number, H: number): Tip[] | null {
  const out: Tip[] = [];
  for (let k = 0; k < 5; k++) {
    const g = geom.get(at[k]);
    if (!g) return null;
    const y = g.black ? (k === 0 ? 0.42 : 0.3) : k === 0 ? 0.66 : k === 2 ? 0.5 : k === 4 ? 0.6 : 0.54;
    out.push({ x: (g.x + g.w / 2) * W, y: y * H });
  }
  return out;
}

const FINGER_W = [1.12, 0.98, 1.0, 0.94, 0.82]; // thumb … pinky, relative widths

/** A hand seen from above, fingertips on the keys, palm toward you. */
function HandShape({ tips, hand, fw, H, span, ghost, active, soon }: { tips: Tip[]; hand: "R" | "L"; fw: number; H: number; span: number; ghost: boolean; active: number[]; soon: number[] }) {
  const col = hand === "R" ? "251,113,133" : "56,189,248";
  // Knuckles sit along the front edge of the keys, about a key apart, so the fingers lie nearly
  // parallel along the keys (pulled a little toward each fingertip when the hand stretches).
  const four = [1, 2, 3, 4].map((k) => tips[k].x);
  const center = four.reduce((a, x) => a + x, 0) / 4;
  const dir = hand === "R" ? 1 : -1; // finger 2 → 5 runs left to right on the right hand
  const gap = Math.max(fw * 1.05, span * 0.95);
  const palmTop = H * 0.97;
  const bases = [1, 2, 3, 4].map((k, j) => {
    const even = center + dir * (j - 1.5) * gap;
    return { x: even + (tips[k].x - even) * 0.35, y: palmTop - (k === 2 ? 4 : k === 4 ? -3 : 0) };
  });
  const xs = bases.map((b) => b.x);
  const palmL = Math.min(...xs) - fw * 0.8;
  const palmR = Math.max(...xs) + fw * 0.8;
  // The thumb comes off the side of the palm, low down, and reaches up and in.
  const thumbBase = { x: hand === "R" ? palmL + fw * 0.15 : palmR - fw * 0.15, y: palmTop + PALM_PAD * 0.55 };
  const allBases = [thumbBase, ...bases];
  const skin = ghost ? "none" : `url(#skin-${hand})`;
  const stroke = ghost ? "rgba(255,255,255,0.75)" : `rgba(${col},0.9)`;
  return (
    <g opacity={ghost ? 0.6 : 0.82} data-hand-shape={hand} data-ghost={ghost ? "1" : "0"}>
      <path
        d={`M ${palmL} ${palmTop + fw * 0.2} Q ${palmL} ${palmTop - fw * 0.6} ${palmL + fw} ${palmTop - fw * 0.6} L ${palmR - fw} ${palmTop - fw * 0.6} Q ${palmR} ${palmTop - fw * 0.6} ${palmR} ${palmTop + fw * 0.2} L ${palmR - fw * 0.2} ${palmTop + PALM_PAD + 20} L ${palmL + fw * 0.2} ${palmTop + PALM_PAD + 20} Z`}
        fill={skin}
        stroke={stroke}
        strokeWidth={1.5}
        strokeDasharray={ghost ? "5 4" : undefined}
      />
      {tips.map((tip, k) => {
        const base = allBases[k];
        const w = fw * FINGER_W[k];
        const len = Math.hypot(tip.x - base.x, tip.y - base.y) + w * 0.45;
        const ang = (Math.atan2(tip.y - base.y, tip.x - base.x) * 180) / Math.PI + 90;
        const finger = k + 1;
        const on = active.includes(finger);
        const next = soon.includes(finger);
        return (
          <g key={k} transform={`translate(${base.x} ${base.y}) rotate(${ang})`} data-finger={finger} data-on={on ? "1" : "0"} data-tipx={tip.x.toFixed(1)}>
            <rect
              x={-w / 2}
              y={-len}
              width={w}
              height={len + w * 0.6}
              rx={w / 2}
              fill={on ? `rgba(${col},0.85)` : next && !ghost ? `rgba(${col},0.5)` : skin}
              stroke={on || next ? "#fff" : stroke}
              strokeWidth={on || next ? 2 : 1.4}
              strokeDasharray={ghost ? "5 4" : undefined}
              style={on ? { filter: `drop-shadow(0 0 8px rgba(${col},1))` } : undefined}
            />
            {!ghost && (
              <>
                {/* knuckle creases and the nail */}
                <line x1={-w * 0.32} x2={w * 0.32} y1={-len * 0.38} y2={-len * 0.38} stroke="rgba(120,70,50,0.35)" strokeWidth={1} />
                <line x1={-w * 0.3} x2={w * 0.3} y1={-len * 0.66} y2={-len * 0.66} stroke="rgba(120,70,50,0.35)" strokeWidth={1} />
                <rect x={-w * 0.3} y={-len + w * 0.12} width={w * 0.6} height={w * 0.62} rx={w * 0.26} fill="rgba(255,255,255,0.45)" />
              </>
            )}
            <g transform={`translate(0 ${-len + w * 0.5}) rotate(${-ang})`}>
              <circle r={8.5} fill={on ? "#fff" : ghost ? "rgba(26,11,36,0.55)" : "rgba(26,11,36,0.8)"} stroke={next ? "#fff" : "none"} strokeWidth={1.5} />
              <text y={3.8} textAnchor="middle" fontSize={11} fontWeight={900} fill={on ? "#1a0b24" : "#fff"}>
                {finger}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/**
 * Translucent hands over the keyboard. Each hand sits where it plays now and glides to its next
 * position ahead of time; a dashed outline shows the next position before the move starts.
 */
function HandsOverlay({ lo, hi, poses }: { lo: number; hi: number; poses: HandPose[] }) {
  const geom = useMemo(() => keyGeometry(lo, hi), [lo, hi]);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ W: 0, H: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ W: el.clientWidth, H: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { W, H: Htotal } = size;
  const H = Math.max(1, Htotal - PALM_PAD); // the keyboard's own height; the palm strip sits below it
  const whitePx = W / Math.max(1, [...geom.values()].filter((k) => !k.black).length);
  const fw = Math.max(9, Math.min(26, whitePx * 0.62));

  // Glide: each hand tweens from where it's drawn to its target over the planned time.
  const shown = useRef<Record<string, Tip[]>>({});
  const tween = useRef<Record<string, { from: Tip[]; to: Tip[]; t0: number; ms: number }>>({});
  const [, setFrame] = useState(0);
  const plans = poses.map((p) => ({ p, plan: handPlan(p) }));
  const key = plans.map(({ p, plan }) => `${p.hand}:${plan.target.join(",")}:${Math.round(plan.ms / 50)}`).join("|") + `|${W}x${Htotal}`;
  useEffect(() => {
    if (!W || !H) return;
    let raf = 0;
    const now = performance.now();
    for (const { p, plan } of plans) {
      const to = tipsFor(plan.target, geom, W, H);
      if (!to) continue; // a key off this keyboard
      const cur = shown.current[p.hand];
      const tw = tween.current[p.hand];
      if (!cur) shown.current[p.hand] = to;
      else if (!tw || tw.to.some((t, i) => Math.abs(t.x - to[i].x) > 0.5 || Math.abs(t.y - to[i].y) > 0.5)) tween.current[p.hand] = { from: cur.map((t) => ({ ...t })), to, t0: now, ms: plan.ms };
    }
    const tick = () => {
      const t = performance.now();
      let busy = false;
      for (const [h, tw] of Object.entries(tween.current)) {
        const k = Math.min(1, (t - tw.t0) / tw.ms);
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; // ease in-out
        shown.current[h] = tw.from.map((f, i) => ({ x: f.x + (tw.to[i].x - f.x) * e, y: f.y + (tw.to[i].y - f.y) * e }));
        if (k < 1) busy = true;
      }
      setFrame((f) => f + 1);
      if (busy) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div ref={box} className="pointer-events-none absolute inset-0 overflow-hidden" data-testid="hands-overlay" aria-hidden>
      {W > 0 && (
        <svg width={W} height={Htotal} className="absolute inset-0">
          <defs>
            {(["R", "L"] as const).map((h) => (
              <linearGradient key={h} id={`skin-${h}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="rgba(255,228,206,0.62)" />
                <stop offset="0.55" stopColor="rgba(238,190,160,0.5)" />
                <stop offset="1" stopColor={h === "R" ? "rgba(251,113,133,0.35)" : "rgba(56,189,248,0.35)"} />
              </linearGradient>
            ))}
          </defs>
          {plans.map(({ p, plan }) => {
            const ghostTips = plan.ghost && p.changeAt ? tipsFor(p.changeAt, geom, W, H) : null;
            const tips = shown.current[p.hand];
            return (
              <g key={p.hand} data-hand={p.hand} data-fingers={plan.target.join(",")} data-moving={plan.moving ? "1" : "0"}>
                {ghostTips && <HandShape tips={ghostTips} hand={p.hand} fw={fw} H={H} span={whitePx} ghost active={[]} soon={p.changeFingers} />}
                {tips && <HandShape tips={tips} hand={p.hand} fw={fw} H={H} span={whitePx} ghost={false} active={p.active} soon={plan.moving || !p.active.length ? p.nextFingers : []} />}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

/* ================= sheet music ================= */

/** Spell a chord tone for the staff: its letter from the chord, its octave from the key. */
function spell(name: string, midi: number): string {
  let oct = octaveOf(midi);
  if (name.startsWith("C") && name.includes("♭")) oct += 1;
  if (name.startsWith("B") && name.includes("♯")) oct -= 1;
  return name.replace("♯", "#").replace("♭", "b") + oct;
}

/**
 * The real notation for the bars you're in: melody on the treble staff, the left hand on the bass
 * staff, with a playhead, and notes turning green when you hit them and red when you miss.
 * Shows two bars of 4/4 (four of 3/4) at a time and turns the page as you go.
 */
function SheetStrip({ song, part, abs, marks }: { song: Song; part: SE.Part; abs: number; marks: Record<string, "hit" | "miss"> }) {
  const bpb = song.beatsPerBar;
  const span = bpb === 4 ? 8 : 12;
  const page = Math.max(0, Math.floor(Math.max(0, abs) / span));
  const w0 = page * span;
  const hands = SE.partHands(part);
  const mel = useMemo(() => {
    let b = 0;
    return parseMelody(song.melody).map((e) => {
      const o = { e, beat: b };
      b += e.beats;
      return o;
    });
  }, [song]);
  const chords = useMemo(() => parseChords(song.chords), [song]);
  const windowOf = (items: { beat: number; e: Ev }[]) => {
    const evs: Ev[] = [];
    const beats: number[] = [];
    let at = w0;
    for (const it of items) {
      if (it.beat < w0 - 1e-9 || it.beat >= w0 + span - 1e-9) continue;
      if (it.beat > at + 1e-9) {
        evs.push({ midis: [], beats: it.beat - at, spelled: [] });
        beats.push(-1);
      }
      evs.push({ ...it.e, beats: Math.min(it.e.beats, w0 + span - it.beat) });
      beats.push(it.beat);
      at = it.beat + Math.min(it.e.beats, w0 + span - it.beat);
    }
    if (at < w0 + span - 1e-9) {
      evs.push({ midis: [], beats: w0 + span - at, spelled: [] });
      beats.push(-1);
    }
    return { evs, beats };
  };
  const top = windowOf(mel);
  const bottom = windowOf(
    chords.map((c) => ({
      beat: c.beat,
      e: c.info
        ? {
            midis: part === "bass" ? [c.info.midis[0] >= 48 ? c.info.midis[0] - 12 : c.info.midis[0]] : c.info.midis,
            beats: c.beats,
            spelled: part === "bass" ? [spell(c.info.names[0], c.info.midis[0] >= 48 ? c.info.midis[0] - 12 : c.info.midis[0])] : c.info.midis.map((m, k) => spell(c.info!.names[k], m)),
          }
        : { midis: [], beats: c.beats, spelled: [] },
    })),
  );
  const colour = (hand: "R" | "L", beats: number[]) => {
    const m: Record<number, string> = {};
    beats.forEach((b, i) => {
      const k = marks[`${hand}:${b}`];
      if (k) m[i] = k === "hit" ? "#16a34a" : "#dc2626";
    });
    return m;
  };
  const ph = abs >= 0 ? abs - w0 : null;
  // Size the staff's viewBox to the strip so each staff renders about 90px tall at any width.
  const box = useRef<HTMLDivElement>(null);
  const [vw, setVw] = useState(1100);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setVw(Math.round(Math.max(560, Math.min(2400, el.clientWidth * 1.45)))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const firstBar = page * (span / bpb) + 1;
  return (
    <div ref={box} className="rounded-[18px] bg-[#fffaf5] px-2 py-1 mb-3 relative" data-testid="sheet">
      <span className="absolute left-3 top-1 text-[10px] font-semibold text-[#7a6b8a]">
        Bars {firstBar}–{firstBar + span / bpb - 1}
      </span>
      <div className={hands.R ? "" : "opacity-35"}>
        <Staff events={top.evs} clef="treble" marks={colour("R", top.beats)} beatsPerBar={bpb} playheadBeat={ph} perLine={999} spanBeats={span} width={vw} />
      </div>
      <div className={hands.L ? "-mt-3" : "-mt-3 opacity-35"}>
        <Staff events={bottom.evs} clef="bass" marks={colour("L", bottom.beats)} beatsPerBar={bpb} playheadBeat={ph} perLine={999} spanBeats={span} width={vw} />
      </div>
    </div>
  );
}

/** The time signature and a light for each beat of the bar; beat 1 is the big one, as the metronome accents it. */
function BeatDots({ bpb, unit, beat }: { bpb: number; unit: number; beat: number | null }) {
  const cur = beat == null ? -1 : ((Math.floor(beat + 1e-6) % bpb) + bpb) % bpb;
  return (
    <span className="inline-flex items-center gap-1.5" data-testid="beat-dots" data-beat={cur}>
      <span className="text-xs font-bold text-white/80 leading-none text-center">
        {bpb}
        <br />
        {unit}
      </span>
      {Array.from({ length: bpb }, (_, k) => (
        <span
          key={k}
          className="rounded-full transition-colors"
          style={{ width: k === 0 ? 14 : 10, height: k === 0 ? 14 : 10, background: k === cur ? (k === 0 ? "#fde047" : "#fb7185") : "rgba(255,255,255,0.18)" }}
        />
      ))}
    </span>
  );
}

/** "E4 + C E G" for what Learn mode is waiting on. */
function describe(ns: SE.ChartNote[]): string {
  const r = ns.filter((n) => n.hand === "R").map((n) => noteName(n.midi));
  const l = ns.filter((n) => n.hand === "L");
  const parts = [...r];
  if (l.length) parts.push(l.length > 1 && l[0].chord ? `${l[0].chord} (${l.map((n) => pcName(n.midi)).join(" ")})` : l.map((n) => noteName(n.midi)).join(" "));
  return parts.join("  +  ");
}

/** One-octave diagram with the chord's keys lit. */
function MiniChord({ notes }: { notes: number[] }) {
  const pcs = new Set(notes.map(pitchClass));
  const whites = [0, 2, 4, 5, 7, 9, 11];
  const blacks: [number, number][] = [
    [1, 1],
    [3, 2],
    [6, 4],
    [8, 5],
    [10, 6],
  ];
  return (
    <svg viewBox="0 0 70 26" className="w-[84px] h-[31px] mt-1" aria-hidden>
      {whites.map((pc, i) => (
        <rect key={pc} x={i * 10} y={0} width={9.4} height={26} rx={1.5} fill={pcs.has(pc) ? L_COL[0] : "#f8f5fb"} />
      ))}
      {blacks.map(([pc, i]) => (
        <rect key={pc} x={i * 10 - 3} y={0} width={6} height={16} rx={1} fill={pcs.has(pc) ? L_COL[1] : "#1a1022"} />
      ))}
    </svg>
  );
}

/* ================= the highway ================= */

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

/**
 * Perspective for the highway. A point at lane position f (0–1 across the keyboard) and depth d
 * (0 = at the keys, 1 = as far ahead as we show) projects with scale 1/(1 + K·d): at d = 0 the
 * scale is exactly 1, so every lane meets its real key below. Flat view is the same with K = 0.
 */
export function projector(w: number, h: number, three: boolean) {
  const K = three ? 1.8 : 0;
  const far = 1 / (1 + K);
  // Horizon chosen so the far end of the highway sits 4% from the top of the canvas.
  const hy = three ? ((0.04 - far) / (1 - far)) * h : 0;
  const look = three ? 3.6 : LOOK_SECONDS;
  return {
    look,
    at(f: number, d: number) {
      const s = 1 / (1 + K * d);
      return { x: w / 2 + (f - 0.5) * w * s, y: three ? hy + (h - hy) * s : h - d * h, s };
    },
  };
}

function quad(g: CanvasRenderingContext2D, pts: { x: number; y: number }[]) {
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.closePath();
}

const ZONE_HUES = [265, 200, 160, 45, 330, 220, 120]; // a hue per octave, so you can tell where you are on the keyboard

function draw(g: CanvasRenderingContext2D, w: number, h: number, r: Run, now: number, phase: Phase, o: { memory: SE.Memory; three: boolean; fingers: boolean }) {
  if (!w || !h) return;
  const P = projector(w, h, o.three);
  const dOf = (beat: number) => ((beat - r.beat) * r.spb) / P.look;
  const pt = (f: number, beat: number) => P.at(f, Math.max(0, dOf(beat)));
  g.clearRect(0, 0, w, h);

  // stage: dark with a soft glow behind the highway
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#05030a");
  bg.addColorStop(1, "#1a0b24");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const glow = g.createRadialGradient(w / 2, h * 0.15, 0, w / 2, h * 0.15, w * 0.6);
  glow.addColorStop(0, "rgba(124,58,237,0.25)");
  glow.addColorStop(1, "rgba(124,58,237,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, w, h);

  // the highway surface
  const near0 = P.at(0, 0), near1 = P.at(1, 0), far0 = P.at(0, 1), far1 = P.at(1, 1);
  quad(g, [near0, near1, far1, far0]);
  const surf = g.createLinearGradient(0, far0.y, 0, h);
  surf.addColorStop(0, "rgba(20,12,30,0.6)");
  surf.addColorStop(1, "rgba(28,16,40,0.95)");
  g.fillStyle = surf;
  g.fill();

  // lanes: each octave tinted its own colour, black-key lanes darker, a line at every C
  for (const [m, k] of r.geom) {
    const c = [P.at(k.x, 0), P.at(k.x + k.w, 0), P.at(k.x + k.w, 1), P.at(k.x, 1)];
    if (k.black) {
      quad(g, c);
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fill();
    } else {
      const hue = ZONE_HUES[Math.max(0, Math.floor(m / 12) - 1) % ZONE_HUES.length];
      quad(g, c);
      g.fillStyle = `hsla(${hue},70%,55%,${Math.floor(m / 12) % 2 ? 0.07 : 0.035})`;
      g.fill();
    }
    if (pitchClass(m) === 0) {
      g.strokeStyle = "rgba(255,255,255,0.12)";
      g.beginPath();
      g.moveTo(c[0].x, c[0].y);
      g.lineTo(c[3].x, c[3].y);
      g.stroke();
    }
  }

  // beat and bar lines across the highway
  const bpb = r.chart.beatsPerBar;
  for (let b = Math.ceil(r.beat); b <= r.chart.totalBeats; b++) {
    const d = dOf(b);
    if (d < 0) continue;
    if (d > 1) break;
    const L = P.at(0, d), R = P.at(1, d);
    const bar = b % bpb === 0;
    g.strokeStyle = bar ? `rgba(255,255,255,${0.28 * (1 - d * 0.6)})` : `rgba(255,255,255,${0.07 * (1 - d * 0.6)})`;
    g.lineWidth = bar ? 1.5 : 1;
    g.beginPath();
    g.moveTo(L.x, L.y);
    g.lineTo(R.x, R.y);
    g.stroke();
    if (bar) {
      g.font = `600 ${Math.max(8, 11 * L.s)}px ui-sans-serif, system-ui, sans-serif`;
      g.textAlign = "right";
      g.fillStyle = "rgba(255,255,255,0.4)";
      g.fillText(String(r.chart.firstBar + b / bpb), R.x - 4, R.y - 3);
    }
  }
  g.lineWidth = 1;

  // chord changes: a dashed line and a label with the chord's notes (just the name when playing from memory)
  let prev = "";
  for (const c of r.chart.chords) {
    const label = c.info?.label ?? "";
    if (!c.info || label === prev) {
      prev = label;
      continue;
    }
    prev = label;
    const d = dOf(c.beat);
    if (d < -0.02 || d > 1) continue;
    const L = P.at(0, Math.max(0, d)), R = P.at(1, Math.max(0, d));
    g.strokeStyle = "rgba(56,189,248,0.5)";
    g.setLineDash([5, 5]);
    g.beginPath();
    g.moveTo(L.x, L.y);
    g.lineTo(R.x, R.y);
    g.stroke();
    g.setLineDash([]);
    const sc = Math.max(0.55, L.s);
    const big = `800 ${15 * sc}px ui-sans-serif, system-ui, sans-serif`;
    const small = `600 ${10 * sc}px ui-sans-serif, system-ui, sans-serif`;
    const names = o.memory === "blind" ? "" : c.info.names.join(" ");
    g.font = big;
    const tw = g.measureText(label).width;
    g.font = small;
    const nw = names ? g.measureText(names).width + 6 * sc : 0;
    g.textAlign = "left";
    roundRect(g, L.x + 6, L.y - 24 * sc, tw + nw + 16 * sc, 20 * sc, 10 * sc);
    g.fillStyle = "rgba(12,74,110,0.92)";
    g.fill();
    g.fillStyle = "#e0f2fe";
    g.font = big;
    g.fillText(label, L.x + 6 + 8 * sc, L.y - 9 * sc);
    if (names) {
      g.font = small;
      g.fillStyle = "rgba(224,242,254,0.8)";
      g.fillText(names, L.x + 6 + 8 * sc + tw + 6 * sc, L.y - 10 * sc);
    }
  }

  // notes: glowing bars that fly in from the distance
  const waitingIds = new Set(r.mode === "learn" && phase === "running" ? (r.stepper?.pending() ?? []).map((n) => n.id) : []);
  const pulse = 0.5 + 0.5 * Math.sin(now * 8);
  const drawNote = (n: SE.ChartNote, ghost: boolean) => {
    const k = r.geom.get(n.midi);
    if (!k) return;
    const d0 = dOf(n.beat);
    const d1 = dOf(n.beat + n.beats) - 0.004;
    if (d1 < 0 || d0 > 1) return;
    const a0 = Math.max(0, d0);
    const a1 = Math.min(1, d1);
    // Memory: fade notes out as they approach, so the last stretch comes from your head.
    let alpha = 1 - 0.45 * a0;
    const hitAt = r.fx.get(n.id);
    const missed = r.missed.has(n.id);
    if (o.memory === "blind" && hitAt === undefined && !missed) return;
    if (o.memory === "fade" && hitAt === undefined && !missed) alpha *= Math.max(0, Math.min(1, (d0 - 0.12) / 0.33));
    if (alpha <= 0.01) return;
    const inset = k.w * 0.08;
    const x0 = k.x + inset, x1 = k.x + k.w - inset;
    const c = [P.at(x0, a0), P.at(x1, a0), P.at(x1, a1), P.at(x0, a1)];
    if (ghost) {
      quad(g, c);
      g.strokeStyle = `rgba(255,255,255,${0.16 * alpha})`;
      g.stroke();
      return;
    }
    const cols = n.hand === "R" ? R_COL : L_COL;
    const base = missed ? "rgba(120,110,135,0.6)" : cols[k.black ? 1 : 0];
    g.save();
    g.globalAlpha = alpha;
    g.shadowColor = missed ? "transparent" : cols[0];
    g.shadowBlur = hitAt !== undefined ? 26 : 12;
    quad(g, c);
    const grad = g.createLinearGradient(0, c[2].y, 0, c[0].y);
    grad.addColorStop(0, base);
    grad.addColorStop(1, n.hand === "R" ? "#fecdd3" : "#bae6fd");
    g.fillStyle = hitAt !== undefined ? "#ffffff" : missed ? base : grad;
    g.fill();
    g.shadowBlur = 0;
    // a bright core down the middle, neon-tube style
    if (!missed) {
      const mid = (x0 + x1) / 2;
      const cw = (x1 - x0) * 0.22;
      quad(g, [P.at(mid - cw, a0), P.at(mid + cw, a0), P.at(mid + cw, a1), P.at(mid - cw, a1)]);
      g.fillStyle = "rgba(255,255,255,0.35)";
      g.fill();
    }
    if (waitingIds.has(n.id)) {
      quad(g, c);
      g.strokeStyle = `rgba(253,230,138,${0.5 + 0.5 * pulse})`;
      g.lineWidth = 3;
      g.stroke();
      g.lineWidth = 1;
    }
    // the note's letter, at the end that lands first
    const nearW = c[1].x - c[0].x;
    const len = c[0].y - c[3].y;
    if (o.memory === "full" && nearW >= 9 && len >= 12) {
      const fs = Math.max(8, Math.min(13, nearW * 0.55));
      g.font = `800 ${fs}px ui-sans-serif, system-ui, sans-serif`;
      g.textAlign = "center";
      g.fillStyle = missed ? "rgba(255,255,255,0.6)" : "#1a0b24";
      const name = pcName(n.midi);
      g.fillText(isBlack(n.midi) && nearW < 16 ? name.replace("♯", "#") : name, (c[0].x + c[1].x) / 2, c[0].y - 4);
      // which finger: a small numbered dot above the letter
      const fg = o.fingers ? r.fing.get(n.id) : undefined;
      if (fg && len >= 30) {
        const cx = (c[0].x + c[1].x) / 2;
        const cy = c[0].y - 4 - fs - 7;
        const rad = Math.max(6, fs * 0.62);
        g.beginPath();
        g.arc(cx, cy, rad, 0, Math.PI * 2);
        g.fillStyle = "rgba(26,11,36,0.85)";
        g.fill();
        g.fillStyle = "#fff";
        g.font = `800 ${Math.max(8, fs * 0.85)}px ui-sans-serif, system-ui, sans-serif`;
        g.fillText(String(fg.finger), cx, cy + fs * 0.3);
      }
    }
    g.restore();
  };
  if (r.mode !== "watch" && o.memory !== "blind") for (const n of r.chart.backing) drawNote(n, true);
  const all = r.mode === "watch" ? [...r.chart.notes, ...r.chart.backing] : r.chart.notes;
  // far notes first so near ones paint over them
  for (const n of [...all].sort((a, b) => b.beat - a.beat)) drawNote(n, false);

  // the strike line where notes meet the keys
  const waiting = waitingIds.size > 0 && r.stepper?.current() && r.beat >= r.stepper.current()!.beat - 1e-6;
  g.save();
  g.shadowColor = waiting ? "#fde68a" : "#fb7185";
  g.shadowBlur = 14;
  g.fillStyle = waiting ? `rgba(253,230,138,${0.6 + 0.4 * pulse})` : "rgba(251,113,133,0.95)";
  g.fillRect(0, h - 4, w, 4);
  g.restore();
  // highway rails
  g.strokeStyle = "rgba(255,255,255,0.35)";
  g.lineWidth = 2;
  for (const f of [0, 1]) {
    const a = P.at(f, 0), b = P.at(f, 1);
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  g.lineWidth = 1;

  // hit bursts and popups at the keys
  for (const [id, t] of r.fx) {
    const age = now - t;
    if (age < 0 || age > 0.35) continue;
    const n = r.chart.notes.find((x) => x.id === id) ?? r.chart.backing.find((x) => x.id === id);
    const k = n && r.geom.get(n.midi);
    if (!k) continue;
    const a = 1 - age / 0.35;
    const cx = (k.x + k.w / 2) * w;
    const grd = g.createRadialGradient(cx, h, 0, cx, h, 50);
    grd.addColorStop(0, `rgba(255,255,255,${0.8 * a})`);
    grd.addColorStop(0.4, n!.hand === "R" ? `rgba(251,113,133,${0.5 * a})` : `rgba(56,189,248,${0.5 * a})`);
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(cx - 50, h - 60, 100, 60);
  }
  r.popups = r.popups.filter((p) => now - p.t < 0.7);
  g.font = "900 14px ui-sans-serif, system-ui, sans-serif";
  g.textAlign = "center";
  for (const p of r.popups) {
    const age = now - p.t;
    g.globalAlpha = Math.max(0, 1 - age / 0.7);
    g.fillStyle = p.color;
    g.fillText(p.text, Math.min(w - 30, Math.max(30, p.x * w)), h - 16 - age * 50);
  }
  g.globalAlpha = 1;

  // count-in
  if (phase === "running" && r.beat < 0 && r.mode !== "learn") {
    g.font = "900 64px ui-sans-serif, system-ui, sans-serif";
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.fillText(String(Math.ceil(-r.beat)), w / 2, h / 2);
  }
}

/* ================= the report ================= */

function ReportCard({
  report,
  yourBpm,
  song,
  speed,
  part,
  onAgain,
  onLoop,
  onMode,
}: {
  report: SE.Report;
  yourBpm: number | null;
  song: Song;
  speed: number;
  part: SE.Part;
  onAgain: () => void;
  onLoop: (from: number, to: number) => void;
  onMode: (m: Mode, p?: SE.Part, speed?: number) => void;
}) {
  const r = report;
  const nextPart: SE.Part | null = part === "melody" ? "bass" : part === "bass" ? "both" : part === "chords" ? "both" : null;
  const t = r.timing;
  const pctTxt = (x: number | null) => (x == null ? "–" : `${Math.round(x * 100)}%`);
  return (
    <div className="mt-5 rounded-[28px] bg-[#fffaf5] text-[var(--color-ink)] shadow-[0_20px_60px_-20px_rgba(0,0,0,0.5)] p-5 sm:p-7" data-testid="song-report">
      <div className="flex flex-wrap items-center gap-5">
        <div className="text-center">
          <Stars n={r.stars} size="text-4xl" />
          <p className="text-5xl font-black mt-1" data-testid="report-acc">
            {Math.round(r.acc * 100)}%
          </p>
          <p className="text-xs text-[#7a6b8a]">{r.mode === "play" ? "accuracy" : "right first time"}</p>
        </div>
        <div className="flex-1 min-w-[220px] grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          {r.mode === "play" ? (
            <>
              {(["perfect", "good", "ok", "miss"] as SE.Verdict[]).map((v) => (
                <div key={v} className="rounded-2xl bg-white border border-[#efe6f5] py-2">
                  <p className="text-2xl font-bold tabular-nums">{r.counts[v]}</p>
                  <p className="text-xs text-[#7a6b8a]">{VERDICT_STYLE[v][0]}</p>
                </div>
              ))}
              <div className="rounded-2xl bg-white border border-[#efe6f5] py-2">
                <p className="text-2xl font-bold tabular-nums">{r.score.toLocaleString()}</p>
                <p className="text-xs text-[#7a6b8a]">score</p>
              </div>
            </>
          ) : null}
          <div className="rounded-2xl bg-white border border-[#efe6f5] py-2">
            <p className="text-2xl font-bold tabular-nums">{r.maxCombo}</p>
            <p className="text-xs text-[#7a6b8a]">best streak</p>
          </div>
          <div className="rounded-2xl bg-white border border-[#efe6f5] py-2">
            <p className="text-2xl font-bold tabular-nums">{r.wrongNotes}</p>
            <p className="text-xs text-[#7a6b8a]">wrong notes</p>
          </div>
          {r.hands.R != null && r.hands.L != null && (
            <div className="rounded-2xl bg-white border border-[#efe6f5] py-2">
              <p className="text-lg font-bold tabular-nums">
                <span style={{ color: "#e11d48" }}>{pctTxt(r.hands.R)}</span> / <span style={{ color: "#0284c7" }}>{pctTxt(r.hands.L)}</span>
              </p>
              <p className="text-xs text-[#7a6b8a]">right / left hand</p>
            </div>
          )}
        </div>
      </div>

      {yourBpm && (
        <div className="mt-5 rounded-2xl bg-[#f3e8ff] px-4 py-3 flex flex-wrap items-center gap-3" data-testid="your-tempo">
          <p className="flex-1 min-w-[200px] text-[15px]">
            🎵 You played at about <strong>{yourBpm} bpm</strong> (the song is written at {song.bpm}). That&apos;s your tempo for now: play it in time
            there, then nudge it up.
          </p>
          <button
            type="button"
            onClick={() => onMode("play", undefined, Math.max(0.4, Math.min(1.5, Math.round((yourBpm / song.bpm) * 20) / 20)))}
            className="px-5 py-2.5 rounded-full text-white font-semibold shadow"
            style={{ background: "linear-gradient(135deg,#7c3aed,#f43f5e)" }}
            data-testid="play-at-my-tempo"
          >
            🎯 Play it at my tempo
          </button>
        </div>
      )}

      {t && t.n >= 3 && (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7a6b8a] mb-2">Timing</p>
          <div className="relative h-8 rounded-full bg-gradient-to-r from-[#fde68a] via-[#dcfce7] to-[#fde68a]" data-testid="timing-meter">
            <span className="absolute left-1/2 top-0 bottom-0 w-px bg-[#16a34a]" />
            <span className="absolute top-1 bottom-1 rounded-full bg-[#7c3aed]/20" style={{ left: `${50 + Math.max(-50, Math.min(50, ((t.avgMs - t.sdMs) / 250) * 50))}%`, right: `${50 - Math.max(-50, Math.min(50, ((t.avgMs + t.sdMs) / 250) * 50))}%` }} />
            <span className="absolute top-0 bottom-0 w-1.5 rounded bg-[#7c3aed]" style={{ left: `calc(${50 + Math.max(-50, Math.min(50, (t.avgMs / 250) * 50))}% - 3px)` }} />
            <span className="absolute left-3 top-1.5 text-xs text-[#92400e]">early</span>
            <span className="absolute right-3 top-1.5 text-xs text-[#92400e]">late</span>
          </div>
          <p className="text-sm text-[#5b4d6b] mt-1.5">
            On average {Math.abs(t.avgMs) < 15 ? "right on the beat" : `${Math.abs(t.avgMs)} ms ${t.avgMs > 0 ? "late" : "early"}`}, give or take {t.sdMs} ms.
          </p>
        </div>
      )}

      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#7a6b8a] mb-2">Bar by bar · tap a bar to practise it</p>
        <div className="flex flex-wrap gap-1.5" data-testid="bar-map">
          {r.bars.map((b) => (
            <button
              key={b.bar}
              type="button"
              title={`Bar ${b.bar}: ${Math.round(b.pct * 100)}%`}
              onClick={() => onLoop(b.bar, b.bar)}
              className="w-10 h-10 rounded-xl text-xs font-bold text-white hover:scale-110 transition-transform"
              style={{ background: b.pct >= 0.9 ? "#16a34a" : b.pct >= 0.7 ? "#65a30d" : b.pct >= 0.5 ? "#d97706" : "#dc2626" }}
            >
              {b.bar}
            </button>
          ))}
        </div>
      </div>

      {r.tips.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#7a6b8a] mb-2">What to work on</p>
          <ol className="space-y-2" data-testid="tips">
            {r.tips.map((tip, k) => (
              <li key={k} className="flex gap-3 text-[15px] leading-relaxed">
                <span className="shrink-0 w-6 h-6 rounded-full text-white text-xs font-bold flex items-center justify-center" style={{ background: "linear-gradient(135deg,#7c3aed,#f43f5e)" }}>
                  {k + 1}
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        {r.trouble && (
          <button type="button" onClick={() => onLoop(r.trouble![0], r.trouble![1])} data-testid="practise-trouble" className="px-5 py-2.5 rounded-full text-white font-semibold shadow" style={{ background: "linear-gradient(135deg,#f43f5e,#f97316)" }}>
            🔁 Loop {r.trouble[0] === r.trouble[1] ? `bar ${r.trouble[0]}` : `bars ${r.trouble[0]}–${r.trouble[1]}`} slowly
          </button>
        )}
        <button type="button" onClick={onAgain} data-testid="report-again" className="px-5 py-2.5 rounded-full bg-[#f3e8ff] text-[#5b21b6] font-semibold">
          ↻ Again
        </button>
        {r.acc >= 0.9 && speed < 0.999 && (
          <button type="button" onClick={() => onMode(r.mode, undefined, Math.min(1, Math.round((speed + 0.1) * 20) / 20))} className="px-5 py-2.5 rounded-full bg-[#f3e8ff] text-[#5b21b6] font-semibold">
            ⏩ Faster ({Math.min(100, Math.round(speed * 100) + 10)}%)
          </button>
        )}
        {r.acc >= 0.9 && r.mode === "learn" && (
          <button type="button" onClick={() => onMode("play")} className="px-5 py-2.5 rounded-full bg-[#f3e8ff] text-[#5b21b6] font-semibold">
            🎯 Try Play mode
          </button>
        )}
        {r.acc >= 0.9 && nextPart && (
          <button type="button" onClick={() => onMode(r.mode, nextPart)} className="px-5 py-2.5 rounded-full bg-[#f3e8ff] text-[#5b21b6] font-semibold">
            ➕ {SE.PART_LABELS[nextPart]}
          </button>
        )}
        {r.acc < 0.5 && r.mode === "play" && (
          <button type="button" onClick={() => onMode("learn")} className="px-5 py-2.5 rounded-full bg-[#f3e8ff] text-[#5b21b6] font-semibold">
            🐢 Learn mode
          </button>
        )}
      </div>
      <p className="text-xs text-[#7a6b8a] mt-4">
        {song.title} · {SE.PART_LABELS[part]} · {Math.round(speed * 100)}% speed · {r.mode === "play" ? "Play" : "Learn"} mode
      </p>
    </div>
  );
}
