"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PIANO_UNITS } from "./piano/content";
import type { Exercise, PianoLesson, PianoUnit } from "./piano/types";
import { audioCtx, click, playNote, useMic, useMidi, type Played } from "./piano/audio";
import * as PE from "./piano/engine";
import { chordMatches } from "./piano/pitch";
import { accidentalOf, isBlack, noteName, parseMelody, parseNote, pcName, pitchClass, staffPos, totalBeats, type Clef, type Ev } from "./piano/theory";

const STORE = "piano:v1";
const AURORA =
  "radial-gradient(900px 500px at 0% -10%, rgba(251,113,133,0.40), transparent 60%), radial-gradient(800px 500px at 100% 0%, rgba(251,191,36,0.30), transparent 60%), radial-gradient(900px 600px at 50% 120%, rgba(56,189,248,0.30), transparent 60%), linear-gradient(160deg, #1f0b33 0%, #3a0d45 45%, #0b2447 100%)";
const STAGE_GRADIENTS = [
  "linear-gradient(135deg,#f43f5e,#f97316)",
  "linear-gradient(135deg,#f97316,#eab308)",
  "linear-gradient(135deg,#eab308,#22c55e)",
  "linear-gradient(135deg,#22c55e,#14b8a6)",
  "linear-gradient(135deg,#14b8a6,#0ea5e9)",
  "linear-gradient(135deg,#0ea5e9,#6366f1)",
  "linear-gradient(135deg,#6366f1,#a855f7)",
  "linear-gradient(135deg,#a855f7,#ec4899)",
  "linear-gradient(135deg,#ec4899,#f43f5e)",
  "linear-gradient(135deg,#fb7185,#fbbf24,#38bdf8)",
  "linear-gradient(135deg,#0f172a,#7c3aed,#f43f5e)",
];
const grad = (u: PianoUnit) => STAGE_GRADIENTS[(Number(u.stage.match(/\d+/)?.[0] ?? 1) - 1) % STAGE_GRADIENTS.length];
const ALL = PIANO_UNITS.flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })));

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-[28px] bg-[#fffaf5] text-[var(--color-ink)] shadow-[0_20px_60px_-20px_rgba(0,0,0,0.5)] p-4 sm:p-6 md:p-8">{children}</div>;
}

/* ================= staff ================= */

const LINE = 10; // px between staff lines

function Staff({
  events,
  clef,
  current = -1,
  marks = {},
  beatsPerBar,
  playheadBeat,
  hidden = false,
}: {
  events: Ev[];
  clef: Clef;
  current?: number;
  marks?: Record<number, string>;
  beatsPerBar?: number;
  playheadBeat?: number | null;
  hidden?: boolean;
}) {
  const perLine = 8;
  const lines: { evs: Ev[]; offset: number; beat0: number }[] = [];
  let beat = 0;
  for (let i = 0; i < events.length; i += perLine) {
    const evs = events.slice(i, i + perLine);
    lines.push({ evs, offset: i, beat0: beat });
    beat += totalBeats(evs);
  }
  const W = 560;
  const left = 64;
  const step = (W - left - 16) / perLine;
  const top = 44;
  const H = top + LINE * 4 + 48;
  return (
    <div className="space-y-2" data-testid="staff">
      {lines.map(({ evs, offset, beat0 }, li) => {
        const lineBeats = totalBeats(evs);
        let b = beat0;
        const xs = evs.map((e) => {
          const x = left + 18 + (((b - beat0) / Math.max(lineBeats, 1)) * (step * evs.length - 20) || 0);
          b += e.beats;
          return x;
        });
        const y = (pos: number) => top + LINE * 4 - (pos * LINE) / 2;
        const ph = playheadBeat != null && playheadBeat >= beat0 && playheadBeat < beat0 + lineBeats ? left + 18 + ((playheadBeat - beat0) / lineBeats) * (step * evs.length - 20) : null;
        return (
          <svg key={li} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Sheet music">
            {[0, 1, 2, 3, 4].map((k) => (
              <line key={k} x1={8} x2={W - 8} y1={top + k * LINE} y2={top + k * LINE} stroke="#3b2f4a" strokeWidth={1} />
            ))}
            <text x={12} y={clef === "treble" ? top + LINE * 3.6 : top + LINE * 2.4} fontSize={clef === "treble" ? 52 : 34} fill="#3b2f4a" fontFamily="'Noto Music','Bravura','Segoe UI Symbol','Apple Symbols',serif">
              {clef === "treble" ? "𝄞" : "𝄢"}
            </text>
            {beatsPerBar &&
              (() => {
                const bars: number[] = [];
                for (let bb = Math.ceil(beat0 / beatsPerBar) * beatsPerBar; bb <= beat0 + lineBeats; bb += beatsPerBar) if (bb > beat0) bars.push(bb);
                return bars.map((bb) => {
                  const x = left + 8 + ((bb - beat0) / lineBeats) * (step * evs.length - 20);
                  return <line key={bb} x1={x} x2={x} y1={top} y2={top + LINE * 4} stroke="#3b2f4a" strokeWidth={1.2} />;
                });
              })()}
            {ph != null && <rect x={ph - 2} y={top - 18} width={4} height={LINE * 4 + 36} rx={2} fill="#f43f5e" opacity={0.75} />}
            {evs.map((e, k) => {
              const idx = offset + k;
              const x = xs[k];
              const color = marks[idx] ?? (idx === current ? "#7c3aed" : "#231b2e");
              if (!e.midis.length) {
                return (
                  <g key={k}>
                    <rect x={x - 6} y={y(4) - 3} width={12} height={6} rx={1} fill={color} opacity={0.7} />
                    <text x={x} y={top + LINE * 4 + 30} fontSize={9} textAnchor="middle" fill="#8b7f99">
                      rest
                    </text>
                  </g>
                );
              }
              if (hidden) return <circle key={k} cx={x} cy={y(4)} r={5} fill={marks[idx] ?? "#c9bfd6"} />;
              const hollow = e.beats >= 2;
              const positions = e.spelled.map((s) => staffPos(s, clef));
              const hi = Math.max(...positions);
              const lo = Math.min(...positions);
              const stemUp = (hi + lo) / 2 < 4;
              return (
                <g key={k}>
                  {e.spelled.map((s, j) => {
                    const pos = positions[j];
                    const ledgers: number[] = [];
                    for (let l = -2; l >= pos; l -= 2) ledgers.push(l);
                    for (let l = 10; l <= pos; l += 2) ledgers.push(l);
                    const acc = accidentalOf(s);
                    return (
                      <g key={j}>
                        {ledgers.map((l) => (
                          <line key={l} x1={x - 11} x2={x + 11} y1={y(l)} y2={y(l)} stroke="#3b2f4a" strokeWidth={1} />
                        ))}
                        {acc && (
                          <text x={x - 16} y={y(pos) + 5} fontSize={15} textAnchor="middle" fill={color}>
                            {acc}
                          </text>
                        )}
                        <ellipse cx={x} cy={y(pos)} rx={6.4} ry={4.6} transform={`rotate(-18 ${x} ${y(pos)})`} fill={hollow ? "#fffaf5" : color} stroke={color} strokeWidth={hollow ? 2 : 1} />
                      </g>
                    );
                  })}
                  {e.beats < 4 && <line x1={stemUp ? x + 6 : x - 6} x2={stemUp ? x + 6 : x - 6} y1={stemUp ? y(lo) : y(hi)} y2={stemUp ? y(hi) - 30 : y(lo) + 30} stroke={color} strokeWidth={1.4} />}
                  {e.beats <= 0.75 && <path d={stemUp ? `M${x + 6} ${y(hi) - 30} q 10 8 8 20` : `M${x - 6} ${y(lo) + 30} q 10 -8 8 -20`} stroke={color} strokeWidth={1.6} fill="none" />}
                  {[1.5, 3, 0.75].includes(e.beats) && <circle cx={x + 11} cy={y(lo) - 2} r={1.8} fill={color} />}
                </g>
              );
            })}
          </svg>
        );
      })}
    </div>
  );
}

/* ================= keyboard ================= */

const KEYMAP: Record<string, number> = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74, p: 75, ";": 76 };

function Keyboard({
  lo,
  hi,
  hints,
  flash,
  onTap,
}: {
  lo: number;
  hi: number;
  hints: Set<number>;
  flash: Map<number, "ok" | "bad" | "on">;
  onTap: (midi: number) => void;
}) {
  const whites: number[] = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const wPct = 100 / whites.length;
  return (
    <div className="relative w-full select-none touch-manipulation" style={{ height: "clamp(110px, 22vw, 190px)" }} data-testid="keyboard">
      {whites.map((m, i) => {
        const f = flash.get(m);
        return (
          <button
            key={m}
            type="button"
            data-key={m}
            aria-label={noteName(m)}
            onPointerDown={(e) => {
              e.preventDefault();
              onTap(m);
            }}
            className="absolute top-0 bottom-0 rounded-b-xl border border-[#d9cfe6] flex items-end justify-center pb-2 transition-colors"
            style={{
              left: `${i * wPct}%`,
              width: `${wPct}%`,
              background: f === "ok" ? "#86efac" : f === "bad" ? "#fca5a5" : f === "on" ? "#e9d5ff" : hints.has(m) ? "#fef3c7" : "#fff",
              boxShadow: "inset 0 -6px 0 rgba(0,0,0,0.06)",
            }}
          >
            <span className={`text-[10px] md:text-xs ${pitchClass(m) === 0 ? "font-bold text-[#7c3aed]" : "text-[#a99bb8]"}`}>{pitchClass(m) === 0 ? noteName(m) : hints.has(m) ? pcName(m) : ""}</span>
          </button>
        );
      })}
      {Array.from({ length: hi - lo + 1 }, (_, k) => lo + k)
        .filter(isBlack)
        .map((m) => {
          const whiteIdx = whites.filter((w) => w < m).length;
          const f = flash.get(m);
          return (
            <button
              key={m}
              type="button"
              data-key={m}
              aria-label={noteName(m)}
              onPointerDown={(e) => {
                e.preventDefault();
                onTap(m);
              }}
              className="absolute top-0 rounded-b-lg z-10 flex items-end justify-center pb-1"
              style={{
                left: `calc(${whiteIdx * wPct}% - ${wPct * 0.31}%)`,
                width: `${wPct * 0.62}%`,
                height: "62%",
                background: f === "ok" ? "#22c55e" : f === "bad" ? "#ef4444" : f === "on" ? "#a855f7" : hints.has(m) ? "#d97706" : "linear-gradient(#2b2233,#0f0a14)",
              }}
            >
              {hints.has(m) && <span className="text-[9px] text-white">{pcName(m)}</span>}
            </button>
          );
        })}
    </div>
  );
}

/** Keyboard range: whole octaves covering the notes, at least two, defaulting to C4–B5. */
function rangeFor(notes: number[]): [number, number] {
  const lo0 = notes.length ? Math.min(...notes) : 60;
  const hi0 = notes.length ? Math.max(...notes) : 83;
  let lo = Math.floor(lo0 / 12) * 12;
  let hi = Math.floor(hi0 / 12) * 12 + 11;
  if (hi - lo < 23) hi = lo + 23;
  if (hi - lo > 47) lo = hi - 47;
  return [lo, hi];
}

/* ================= exercise runner ================= */

type Result = { firstTry: boolean };
type Input = { subscribe: (fn: ((p: Played) => void) | null) => void; quiet: (until: number) => void; chord: React.MutableRefObject<number[]>; micOn: boolean };

function playSequence(evs: Ev[], bpm: number, quiet: (until: number) => void) {
  const ctx = audioCtx();
  let t = ctx.currentTime + 0.15;
  const spb = 60 / bpm;
  for (const e of evs) {
    e.midis.forEach((m) => playNote(m, t, e.beats * spb * 0.95));
    t += e.beats * spb;
  }
  quiet(t + 0.5);
}

function useFlash() {
  const [flash, setFlash] = useState<Map<number, "ok" | "bad" | "on">>(new Map());
  const set = useCallback((m: number, kind: "ok" | "bad" | "on") => {
    setFlash((f) => new Map(f).set(m, kind));
    setTimeout(() => setFlash((f) => {
      const n = new Map(f);
      n.delete(m);
      return n;
    }), 450);
  }, []);
  return [flash, set] as const;
}

function ExerciseView({ ex, input, onDone }: { ex: Exercise; input: Input; onDone: (r: Result) => void }) {
  const [flash, setFlash] = useFlash();
  const [mistakes, setMistakes] = useState(0);
  const [done, setDone] = useState(false);
  const [msg, setMsg] = useState<string>("");
  const [idx, setIdx] = useState(0);
  const [marks, setMarks] = useState<Record<number, string>>({});
  const [phase, setPhase] = useState<"idle" | "count" | "play" | "scored">("idle");
  const [countN, setCountN] = useState(0);
  const [playhead, setPlayhead] = useState<number | null>(null);
  const [scored, setScored] = useState<PE.Scored[] | null>(null);
  const taps = useRef<{ midi: number; time: number }[]>([]);

  const evs = useMemo(() => ("melody" in ex ? parseMelody(ex.melody) : []), [ex]);
  const ts = useMemo(() => ("melody" in ex ? PE.targets(ex.melody) : []), [ex]);
  const single = ex.kind === "find" || ex.kind === "read" ? parseNote(ex.note) : null;
  const chordNotes = ex.kind === "chord" ? ex.notes.map(parseNote) : [];
  const allNotes = single != null ? [single] : chordNotes.length ? chordNotes : ts.flatMap((t) => t.midis);
  const [lo, hi] = rangeFor(allNotes);
  const hints = new Set<number>(
    ex.kind === "find" || ex.kind === "echo" || ex.kind === "read" ? [] : ex.kind === "chord" ? chordNotes : done ? [] : ts[idx]?.midis ?? [],
  );

  const succeed = useCallback(
    (text: string) => {
      setDone(true);
      setMsg(text);
    },
    [],
  );

  // --- input handling per exercise kind ---
  const handler = useCallback(
    (p: Played) => {
      if (done && ex.kind !== "rhythm") return;
      if (ex.kind === "find" || ex.kind === "read") {
        const ok = ex.kind === "find" && ex.anyOctave ? pitchClass(p.midi) === pitchClass(single!) : p.midi === single;
        setFlash(p.midi, ok ? "ok" : "bad");
        if (ok) succeed(`✓ That's ${noteName(p.midi)}!`);
        else {
          setMistakes((m) => m + 1);
          setMsg(`That was ${noteName(p.midi)}. Try again.`);
        }
      } else if (ex.kind === "melody" || ex.kind === "echo") {
        const t = ts[idx];
        if (!t) return;
        if (PE.noteMatches(p.midi, t)) {
          setFlash(p.midi, "ok");
          setMarks((mk) => ({ ...mk, [t.index]: "#16a34a" }));
          setMsg("");
          if (idx + 1 >= ts.length) succeed("✓ All the notes, in order!");
          setIdx(idx + 1);
        } else {
          setFlash(p.midi, "bad");
          setMistakes((m) => m + 1);
          setMarks((mk) => ({ ...mk, [t.index]: "#dc2626" }));
          setMsg(`That was ${noteName(p.midi)}.${ex.kind === "melody" ? ` Looking for ${t.midis.map((m) => noteName(m)).join(" + ")}.` : " Listen again if you need to."}`);
        }
      } else if (ex.kind === "rhythm") {
        if (phase === "play") {
          taps.current.push({ midi: p.midi, time: p.time });
          setFlash(p.midi, "on");
        }
      } else if (ex.kind === "chord") {
        setFlash(p.midi, "on");
        if (p.source !== "mic") {
          taps.current.push({ midi: p.midi, time: p.time });
          const now = audioCtx().currentTime;
          const held = PE.chordFromTaps(taps.current, now);
          if (PE.pcsEqual(held, chordNotes)) succeed(`✓ ${ex.name}!`);
          else if (held.length >= chordNotes.length) {
            setMsg(`You have ${[...new Set(held.map((m) => pcName(m)))].join(" ")}. Looking for ${chordNotes.map((m) => pcName(m)).join(" ")}.`);
          }
        }
      }
    },
    [done, ex, single, ts, idx, phase, chordNotes, setFlash, succeed],
  );

  useEffect(() => {
    input.subscribe(handler);
    return () => input.subscribe(null);
  }, [handler, input]);

  // chords through the mic: poll the chord estimate
  useEffect(() => {
    if (ex.kind !== "chord" || done || !input.micOn) return;
    let hits = 0;
    const t = setInterval(() => {
      const heard = input.chord.current;
      if (heard.length && chordMatches(heard, chordNotes).ok) {
        hits++;
        if (hits >= 2) succeed(`✓ ${ex.name}!`);
      } else {
        hits = 0;
        if (heard.length) setMsg(`Hearing ${[...new Set(heard.map((m) => pcName(m)))].join(" ")}`);
      }
    }, 150);
    return () => clearInterval(t);
  }, [ex, done, input, chordNotes, succeed]);

  // --- rhythm: count-in, metronome, playhead, scoring ---
  const runRhythm = () => {
    if (ex.kind !== "rhythm") return;
    const ctx = audioCtx();
    const spb = 60 / ex.bpm;
    const bar = ex.beatsPerBar;
    const total = totalBeats(evs);
    const t0 = ctx.currentTime + 0.3 + bar * spb;
    for (let k = 0; k < bar + total; k++) click(ctx.currentTime + 0.3 + k * spb, k % bar === 0);
    input.quiet(ctx.currentTime + 0.2);
    taps.current = [];
    setScored(null);
    setMarks({});
    setPhase("count");
    setMsg("");
    const end = t0 + total * spb + 0.5;
    let raf = 0;
    const tick = () => {
      const now = ctx.currentTime;
      if (now < t0) {
        setCountN(Math.ceil((t0 - now) / spb));
      } else {
        setPhase((ph) => (ph === "count" ? "play" : ph));
        setPlayhead((now - t0) / spb);
      }
      if (now < end) raf = requestAnimationFrame(tick);
      else {
        setPlayhead(null);
        const maxT = Math.max(...ts.flatMap((t) => t.midis));
        const played = taps.current.filter((p) => p.midi <= maxT + 7);
        const s = PE.scoreRhythm(ts, played, t0, ex.bpm);
        setScored(s);
        const col: Record<number, string> = {};
        s.forEach((x) => (col[x.target.index] = x.verdict === "perfect" ? "#16a34a" : x.verdict === "good" ? "#65a30d" : x.verdict === "off" ? "#d97706" : "#dc2626"));
        setMarks(col);
        setPhase("scored");
        const sum = PE.rhythmSummary(s);
        if (sum.passed) succeed(`✓ ${sum.hits}/${sum.total} in time`);
        else {
          setMistakes((m) => m + 1);
          setMsg(`${sum.hits}/${sum.total} in time. Try again: you need 3 out of 4.`);
        }
      }
    };
    // collect from the count-in onward (early first notes still count)
    setTimeout(() => setPhase("play"), Math.max(0, (t0 - ctx.currentTime - 0.4) * 1000));
    raf = requestAnimationFrame(tick);
  };

  const hear = () => {
    if (single != null) playSequence([{ midis: [single], beats: 1, spelled: [] }], 60, input.quiet);
    else if (chordNotes.length) playSequence([{ midis: chordNotes, beats: 2, spelled: [] }], 60, input.quiet);
    else playSequence(evs, ex.kind === "rhythm" ? ex.bpm : 90, input.quiet);
  };

  const onTap = (m: number) => {
    playNote(m, 0, 0.6, 0.18);
    input.quiet(0); // taps are already exact; don't hold up the mic
    handler({ midi: m, time: audioCtx().currentTime, source: "tap" });
  };

  // computer keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "Enter" && done) return onDone({ firstTry: mistakes === 0 });
      const m = KEYMAP[e.key.toLowerCase()];
      if (m !== undefined) onTap(m);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  });

  const summary = scored ? PE.rhythmSummary(scored) : null;
  const title =
    ex.kind === "find"
      ? ex.prompt
      : ex.kind === "read"
        ? "Play the note on the staff"
        : ex.kind === "echo"
          ? ex.prompt ?? "Listen, then play it back"
          : ex.kind === "chord"
            ? `Play ${ex.name}`
            : ex.title;

  return (
    <div data-testid="exercise" data-kind={ex.kind} data-done={done ? "1" : "0"}>
      <h3 className="text-2xl md:text-3xl font-bold mb-1">{title}</h3>
      {"hint" in ex && ex.hint && <p className="text-sm text-[#7a6b8a] mb-3">💡 {ex.hint}</p>}
      {ex.kind === "chord" && <p className="text-sm text-[#7a6b8a] mb-3">Notes: {chordNotes.map((m) => noteName(m)).join(" + ")}</p>}
      {ex.kind === "rhythm" && (
        <p className="text-sm text-[#7a6b8a] mb-3">
          {ex.bpm} bpm · {ex.beatsPerBar}/4 · one bar of count-in clicks, then play along with the metronome
        </p>
      )}

      <div className="rounded-2xl bg-white border border-[#efe6f5] p-3 md:p-5 my-4 min-h-[120px] flex flex-col justify-center">
        {ex.kind === "read" && <Staff events={[{ midis: [single!], beats: 4, spelled: [ex.note] }]} clef={ex.clef} marks={done ? { 0: "#16a34a" } : {}} />}
        {(ex.kind === "melody" || ex.kind === "rhythm") && (
          <Staff events={evs} clef={ex.clef} current={ex.kind === "melody" && !done ? ts[idx]?.index : -1} marks={marks} beatsPerBar={ex.kind === "rhythm" ? ex.beatsPerBar : undefined} playheadBeat={playhead} />
        )}
        {ex.kind === "echo" && <Staff events={evs} clef="treble" marks={marks} hidden={!done} />}
        {ex.kind === "find" && (
          <p className="text-center text-6xl font-black" style={{ color: done ? "#16a34a" : "#7c3aed" }}>
            {ex.anyOctave ? pcName(single!) : noteName(single!)}
          </p>
        )}
        {ex.kind === "chord" && <p className="text-center text-5xl font-black text-[#7c3aed]">{ex.name}</p>}
        {phase === "count" && <p className="text-center text-5xl font-black text-[#f43f5e] mt-2" data-testid="countin">{countN}</p>}
      </div>

      <Keyboard lo={lo} hi={hi} hints={hints} flash={flash} onTap={onTap} />

      <div className="mt-4 flex flex-wrap items-center gap-3 min-h-[48px]">
        <p className={`flex-1 min-w-[200px] text-sm md:text-base ${done ? "text-[#16a34a] font-semibold" : "text-[#7a6b8a]"}`} data-testid="ex-msg">
          {msg || (ex.kind === "rhythm" && phase === "idle" ? "Press Start when you're ready." : input.micOn ? "🎤 Listening… play on your piano" : "Play on your piano with the mic on, or tap the keys")}
        </p>
        {summary && (
          <span className="text-xs text-[#7a6b8a]" data-testid="rhythm-summary">
            avg {summary.avgMs > 0 ? `${summary.avgMs} ms late` : summary.avgMs < 0 ? `${-summary.avgMs} ms early` : "on time"}
          </span>
        )}
        <button type="button" onClick={hear} className="px-4 py-2.5 rounded-full bg-[#f3e8ff] text-[#5b21b6] text-sm font-semibold hover:scale-105 transition-transform">
          🔊 {ex.kind === "echo" ? "Listen" : "Hear it"}
        </button>
        {ex.kind === "rhythm" && phase !== "count" && phase !== "play" && !done && (
          <button type="button" onClick={runRhythm} data-testid="rhythm-start" className="px-5 py-2.5 rounded-full text-white text-sm font-semibold shadow" style={{ background: "linear-gradient(135deg,#f43f5e,#f97316)" }}>
            {phase === "scored" ? "↻ Try again" : "▶ Start"}
          </button>
        )}
        {!done && (
          <button type="button" onClick={() => onDone({ firstTry: false })} className="px-4 py-2.5 rounded-full text-sm text-[#7a6b8a] hover:text-[#231b2e]">
            Skip
          </button>
        )}
        {done && (
          <button type="button" onClick={() => onDone({ firstTry: mistakes === 0 })} data-testid="ex-next" className="px-6 py-2.5 rounded-full text-white font-semibold shadow-md" style={{ background: "linear-gradient(135deg,#7c3aed,#f43f5e)" }}>
            Next →
          </button>
        )}
      </div>
    </div>
  );
}

/* ================= app ================= */

type View = { kind: "home" } | { kind: "brief"; unit: PianoUnit; lesson: PianoLesson } | { kind: "lesson"; unit: PianoUnit; lesson: PianoLesson; i: number; firstTries: number } | { kind: "results"; unit: PianoUnit; lesson: PianoLesson; firstTries: number };

export function PianoTutor() {
  const [p, setP] = useState<PE.PianoProgress>(PE.emptyPiano);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<View>({ kind: "home" });
  const [tab, setTab] = useState<"course" | "free">("course");
  const [openUnit, setOpenUnit] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const listener = useRef<((p: Played) => void) | null>(null);
  const quietUntil = useRef(0);
  const [freeNotes, setFreeNotes] = useState<string[]>([]);

  useEffect(() => {
    try {
      setP(PE.parsePiano(localStorage.getItem(STORE)));
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);
  const save = (next: PE.PianoProgress) => {
    setP(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const onPlayed = useCallback((pl: Played) => {
    // While the app itself is making sound, the mic would hear it: ignore mic input until it's done.
    if (pl.source === "mic" && pl.time < quietUntil.current) return;
    listener.current?.(pl);
    setFreeNotes((f) => [noteName(pl.midi), ...f].slice(0, 12));
  }, []);
  const mic = useMic(onPlayed);
  const midi = useMidi(onPlayed);
  const input: Input = useMemo(
    () => ({
      subscribe: (fn) => (listener.current = fn),
      quiet: (until) => (quietUntil.current = Math.max(quietUntil.current, until)),
      chord: mic.chord,
      micOn: mic.state === "on",
    }),
    [mic.chord, mic.state],
  );

  const scrollTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const done = ALL.filter(({ lesson }) => p.lessons[lesson.id]).length;
  const next = ALL.find(({ lesson }) => !p.lessons[lesson.id]);
  const shown = PIANO_UNITS.find((u) => u.id === openUnit) ?? null;
  const unitDone = (u: PianoUnit) => u.lessons.filter((l) => p.lessons[l.id]).length;

  const finishLesson = (unit: PianoUnit, lesson: PianoLesson, firstTries: number) => {
    const best = firstTries / lesson.exercises.length;
    const prev = p.lessons[lesson.id];
    const d = new Date();
    const day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    const y = new Date(Date.now() - 864e5);
    const yday = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
    save({
      ...p,
      xp: p.xp + 10 + firstTries,
      lessons: { ...p.lessons, [lesson.id]: { best: Math.max(prev?.best ?? 0, best), times: (prev?.times ?? 0) + 1, at: Date.now() } },
      streak: p.streak.day === day ? p.streak : { day, count: p.streak.day === yday ? p.streak.count + 1 : 1 },
    });
    setView({ kind: "results", unit, lesson, firstTries });
    scrollTop();
  };

  return (
    <div ref={top} className="scroll-mt-20">
      <div className="relative overflow-hidden rounded-[32px] px-3 py-4 sm:px-5 md:p-8 text-white" style={{ background: AURORA }} data-testid="app">
        <div aria-hidden className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-[#fb7185] opacity-30 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute top-40 -right-24 w-80 h-80 rounded-full bg-[#fbbf24] opacity-20 blur-3xl" />
        <div className="relative">
          {/* top bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <button type="button" onClick={() => { setView({ kind: "home" }); setOpenUnit(null); }} className="flex items-center gap-3 text-left">
              <span className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center text-2xl">🎹</span>
              <span>
                <span className="block text-lg font-semibold leading-tight">Piano</span>
                <span className="block text-xs text-white/70">Your private teacher</span>
              </span>
            </button>
            <div className="flex flex-wrap items-center gap-2" data-testid="stats" data-loaded={loaded ? "1" : "0"}>
              {mic.state === "on" ? (
                <button type="button" onClick={mic.stop} className="inline-flex items-center gap-2 rounded-full bg-[#22c55e]/25 border border-[#86efac]/50 px-3 py-1.5 text-sm" data-testid="mic-on">
                  🎤 <span className="w-16 h-2 rounded-full bg-white/20 overflow-hidden"><span className="block h-full bg-[#86efac]" style={{ width: `${Math.min(100, mic.level * 900)}%` }} /></span>
                  <span className="font-semibold tabular-nums w-9" data-testid="hearing">{mic.hearing != null ? noteName(mic.hearing) : "–"}</span>
                </button>
              ) : (
                <button type="button" onClick={mic.start} className="rounded-full bg-white text-[#3a0d45] px-4 py-1.5 text-sm font-semibold shadow" data-testid="mic-start">
                  {mic.state === "starting" ? "Starting…" : mic.state === "denied" ? "🎤 Mic blocked: allow it & retry" : mic.state === "unsupported" ? "No mic support" : "🎤 Turn on the mic"}
                </button>
              )}
              {midi.devices.length > 0 && <span className="rounded-full bg-white/12 border border-white/15 px-3 py-1.5 text-sm">🎛️ {midi.devices[0]}</span>}
              <span className="rounded-full bg-white/12 border border-white/15 px-3 py-1.5 text-sm">🔥 {p.streak.count}</span>
              <span className="rounded-full bg-white/12 border border-white/15 px-3 py-1.5 text-sm">
                ✅ <span data-testid="lessons-done">{done}</span>/{ALL.length}
              </span>
            </div>
          </div>

          {view.kind === "home" && (
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-black/20 mb-6 max-w-md" role="tablist">
              {(
                [
                  ["course", "🧭 Course"],
                  ["free", "🎶 Free play"],
                ] as const
              ).map(([t, label]) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-xl py-2.5 text-sm font-semibold ${tab === t ? "bg-white text-[#3a0d45]" : "text-white/80 hover:bg-white/10"}`}>
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* ---------- free play ---------- */}
          {view.kind === "home" && tab === "free" && (
            <Panel>
              <h2 className="text-2xl font-bold mb-1">Free play</h2>
              <p className="text-sm text-[#7a6b8a] mb-4">Play anything. The tutor names every note it hears, which makes it a handy way to check the mic and to explore.</p>
              <p className="min-h-[2.5rem] text-2xl font-bold tracking-wide" data-testid="free-notes">
                {freeNotes.join("  ") || "…"}
              </p>
              <div className="mt-4">
                <Keyboard lo={48} hi={83} hints={new Set()} flash={new Map()} onTap={(m) => { playNote(m, 0, 0.6, 0.18); onPlayed({ midi: m, time: audioCtx().currentTime, source: "tap" }); }} />
              </div>
              <p className="text-xs text-[#7a6b8a] mt-3">Computer keys: A W S E D F T G Y H U J K = C4 to C5.</p>
            </Panel>
          )}

          {/* ---------- course home ---------- */}
          {view.kind === "home" && tab === "course" && !shown && (
            <div className="space-y-10">
              {mic.state !== "on" && (
                <div className="rounded-[24px] bg-white/10 border border-white/15 p-5 text-sm leading-relaxed">
                  <strong>How it works:</strong> turn on the mic and put your phone or laptop near the piano. The tutor listens to every note and
                  checks it, and in rhythm exercises it checks your timing against the metronome. No piano nearby? Tap the keys on screen, use your
                  computer keys, or plug in a MIDI keyboard.
                </div>
              )}
              {next && (
                <button
                  type="button"
                  onClick={() => { setOpenUnit(next.unit.id); setView({ kind: "brief", unit: next.unit, lesson: next.lesson }); scrollTop(); }}
                  className="w-full text-left rounded-[28px] p-6 md:p-7 shadow-xl hover:-translate-y-0.5 transition-transform"
                  style={{ background: grad(next.unit) }}
                  data-testid="continue-hero"
                >
                  <span className="text-xs font-semibold uppercase tracking-widest text-white/80">Continue</span>
                  <span className="flex items-center gap-4 mt-3">
                    <span className="text-5xl">{next.unit.emoji}</span>
                    <span>
                      <span className="block text-2xl md:text-3xl font-bold leading-tight">{next.lesson.title}</span>
                      <span className="block text-sm text-white/80 mt-1">{next.unit.stage}</span>
                    </span>
                  </span>
                  <span className="mt-5 block h-2 rounded-full bg-white/25 overflow-hidden">
                    <span className="block h-full bg-white" style={{ width: `${(done / ALL.length) * 100}%` }} />
                  </span>
                  <span className="mt-2 flex justify-between text-xs text-white/80">
                    <span>
                      {done} of {ALL.length} lessons
                    </span>
                    <span className="font-semibold">Start →</span>
                  </span>
                </button>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                {PIANO_UNITS.map((u) => {
                  const d = unitDone(u);
                  return (
                    <button key={u.id} type="button" onClick={() => { setOpenUnit(u.id); scrollTop(); }} data-unit={u.id} className="text-left rounded-[26px] bg-white text-[var(--color-ink)] overflow-hidden shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)] hover:-translate-y-1 transition-transform">
                      <span className="block h-24 relative" style={{ background: grad(u) }}>
                        <span className="absolute left-5 bottom-3 text-5xl drop-shadow">{u.emoji}</span>
                        <span className="absolute right-4 top-4 rounded-full bg-black/25 text-white text-xs px-2.5 py-1">{u.stage.split("·")[0].trim()}</span>
                      </span>
                      <span className="block p-5">
                        <span className="block text-xl font-bold leading-tight">{u.title}</span>
                        <span className="block text-sm text-[#7a6b8a]">{u.stage.split("·")[1]?.trim()}</span>
                        <span className="mt-4 block h-2 rounded-full bg-[#f3e8ff] overflow-hidden">
                          <span className="block h-full" style={{ width: `${(d / u.lessons.length) * 100}%`, background: grad(u) }} />
                        </span>
                        <span className="mt-2 block text-xs text-[#7a6b8a]">
                          {d} of {u.lessons.length} lessons
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ---------- unit ---------- */}
          {view.kind === "home" && tab === "course" && shown && (
            <div>
              <button type="button" onClick={() => setOpenUnit(null)} className="mb-4 text-sm text-white/80 hover:text-white" data-testid="unit-back">
                ← All stages
              </button>
              <div className="rounded-[28px] p-6 md:p-8 shadow-xl mb-5" style={{ background: grad(shown) }} data-testid="unit-view">
                <div className="flex items-start gap-4">
                  <span className="text-6xl">{shown.emoji}</span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-white/80">{shown.stage}</p>
                    <h2 className="text-3xl md:text-4xl font-bold leading-tight mt-1">{shown.title}</h2>
                  </div>
                </div>
                <p className="text-white/90 leading-relaxed mt-4 max-w-3xl">{shown.blurb}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {shown.lessons.map((lesson, li) => {
                  const d = p.lessons[lesson.id];
                  return (
                    <div key={lesson.id} className="min-w-0 rounded-[24px] bg-white text-[var(--color-ink)] p-5 md:p-6 flex flex-col shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)]">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="w-10 h-10 rounded-xl text-white font-bold flex items-center justify-center shrink-0" style={{ background: grad(shown) }}>
                          {d ? "✓" : li + 1}
                        </span>
                        <h3 className="text-lg font-bold leading-tight flex-1 min-w-0">{lesson.title}</h3>
                        {d && <span className="rounded-full bg-[#dcfce7] text-[#166534] text-xs font-semibold px-2.5 py-1">{Math.round(d.best * 100)}%</span>}
                      </div>
                      <p className="text-sm text-[#5b4d6b] leading-relaxed mb-4 flex-1 line-clamp-2">{lesson.points[0]}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#7a6b8a]">{lesson.exercises.length} exercises</span>
                        <button type="button" data-lesson={lesson.id} onClick={() => { setView({ kind: "brief", unit: shown, lesson }); scrollTop(); }} className="px-5 py-2.5 rounded-full text-white text-sm font-semibold shadow-md hover:scale-105 transition-transform" style={{ background: grad(shown) }}>
                          {d ? "Play again" : "Start →"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ---------- brief ---------- */}
          {view.kind === "brief" && (
            <Panel>
              <div className="max-w-3xl mx-auto" data-testid="brief">
                <button type="button" onClick={() => setView({ kind: "home" })} className="text-sm text-[#7a6b8a] hover:text-[#231b2e] mb-4">
                  ← Back
                </button>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#7a6b8a]">{view.unit.stage}</p>
                <h2 className="text-3xl md:text-4xl font-bold mt-1 mb-6">{view.lesson.title}</h2>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#7a6b8a] mb-3">What's happening</p>
                <ol className="space-y-3 mb-8">
                  {view.lesson.points.map((pt, k) => (
                    <li key={k} className="flex gap-3 text-[15px] leading-relaxed">
                      <span className="shrink-0 w-7 h-7 rounded-full text-white text-sm font-bold flex items-center justify-center" style={{ background: grad(view.unit) }}>
                        {k + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ol>
                <button type="button" data-testid="start-exercises" onClick={() => setView({ kind: "lesson", unit: view.unit, lesson: view.lesson, i: 0, firstTries: 0 })} className="px-7 py-3 rounded-full text-white font-semibold shadow-lg" style={{ background: grad(view.unit) }}>
                  Start playing →
                </button>
              </div>
            </Panel>
          )}

          {/* ---------- lesson ---------- */}
          {view.kind === "lesson" && (
            <Panel>
              <div className="flex items-center gap-4 mb-6">
                <button type="button" aria-label="Quit" onClick={() => setView({ kind: "home" })} className="text-[#7a6b8a] hover:text-[#231b2e]">
                  ✕
                </button>
                <div className="flex-1 h-3 rounded-full bg-[#f3e8ff] overflow-hidden">
                  <div className="h-full transition-all" style={{ width: `${(view.i / view.lesson.exercises.length) * 100}%`, background: grad(view.unit) }} />
                </div>
                <span className="text-xs text-[#7a6b8a] tabular-nums">
                  {view.i + 1}/{view.lesson.exercises.length}
                </span>
              </div>
              <ExerciseView
                key={`${view.lesson.id}-${view.i}`}
                ex={view.lesson.exercises[view.i]}
                input={input}
                onDone={(r) => {
                  const ft = view.firstTries + (r.firstTry ? 1 : 0);
                  if (view.i + 1 >= view.lesson.exercises.length) finishLesson(view.unit, view.lesson, ft);
                  else setView({ ...view, i: view.i + 1, firstTries: ft });
                }}
              />
            </Panel>
          )}

          {/* ---------- results ---------- */}
          {view.kind === "results" && (
            <Panel>
              <div className="text-center py-6" data-testid="results">
                <p className="text-6xl mb-3">{view.firstTries === view.lesson.exercises.length ? "🏆" : "🎉"}</p>
                <h2 className="text-3xl font-bold">{view.lesson.title}: done!</h2>
                <p className="text-[#7a6b8a] mt-2">
                  {view.firstTries} of {view.lesson.exercises.length} right on the first try
                </p>
                <div className="mt-6 flex justify-center gap-3 flex-wrap">
                  <button type="button" onClick={() => setView({ kind: "lesson", unit: view.unit, lesson: view.lesson, i: 0, firstTries: 0 })} className="px-6 py-3 rounded-full bg-[#f3e8ff] text-[#5b21b6] font-semibold">
                    Play again
                  </button>
                  <button type="button" data-testid="home" onClick={() => setView({ kind: "home" })} className="px-6 py-3 rounded-full text-white font-semibold" style={{ background: grad(view.unit) }}>
                    Back to the course
                  </button>
                </div>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
