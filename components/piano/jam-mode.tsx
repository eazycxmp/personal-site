"use client";
/*
 * Jam mode: pick a key and a chord progression, and the app loops a backing at your tempo while
 * you play over it. It shows the chord under you, lights the safe notes (chord tones) and the
 * notes in the key, colours every note you play, and scores a challenge.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { audioCtx, click, playNote, type Played } from "./audio";
import { Keyboard, KEYMAP } from "./keyboard";
import * as J from "./jam";
import type { SongInput, MicCtl } from "./song-mode";
import { noteName, pcName, pitchClass } from "./theory";

type Backing = "full" | "bass" | "click";
const BACKINGS: Record<Backing, string> = { full: "Band: chords + bass", bass: "Bass only (you play chords)", click: "Click only" };
const FIT_STYLE: Record<J.Fit, [string, string]> = {
  root: ["#22c55e", "root"],
  chord: ["#86efac", "chord tone"],
  scale: ["#7dd3fc", "in key"],
  outside: ["#fb923c", "outside"],
};
const LO = 36;
const HI = 83;

export function JamMode({ input, mic }: { input: SongInput; mic: MicCtl }) {
  const [keyId, setKeyId] = useState("C");
  const [progId, setProgId] = useState("pop");
  const [bpm, setBpm] = useState(84);
  const [barsPer, setBarsPer] = useState<1 | 2>(1);
  const [backing, setBacking] = useState<Backing>(mic.state === "on" ? "click" : "full");
  const [challenge, setChallenge] = useState<J.Challenge>("free");
  const [running, setRunning] = useState(false);
  const [hud, setHud] = useState({ bar: -1, beat: -1, score: null as number | null, line: "", notes: 0 });
  const [feed, setFeed] = useState<{ midi: number; fit: J.Fit; k: number }[]>([]);
  const [flash, setFlash] = useState<Map<number, "ok" | "bad" | "on">>(new Map());
  const [octave, setOctave] = useState(0);

  const key = J.JAM_KEYS.find((k) => k.id === keyId)!;
  const prog = J.PROGRESSIONS.find((p) => p.id === progId)!;
  const chords = useMemo(() => J.chordsFor(prog, key), [prog, key]);
  const scale = useMemo(() => J.scaleFor(prog, key), [prog, key]);
  const st = useRef({ t0: 0, spb: 60 / bpm, next: -4, score: new J.JamScore(), app: [] as { pc: number; from: number; to: number }[], k: 0 });
  const cfg = useRef({ chords, scale, barsPer, backing, challenge, bpm });
  cfg.current = { chords, scale, barsPer, backing, challenge, bpm };

  useEffect(() => {
    if (mic.state === "on") setBacking((b) => (b === "full" ? "click" : b));
  }, [mic.state]);

  const chordOfBar = useCallback((bar: number) => cfg.current.chords[Math.floor(Math.max(0, bar) / cfg.current.barsPer) % cfg.current.chords.length], []);

  const start = () => {
    const now = audioCtx().currentTime;
    const spb = 60 / bpm;
    st.current = { t0: now + 0.2 + 4 * spb, spb, next: -4, score: new J.JamScore(), app: [], k: 0 };
    setFeed([]);
    setRunning(true);
  };
  const stop = () => setRunning(false);

  // Tempo changes apply live without losing the bar.
  useEffect(() => {
    const s = st.current;
    if (!running) return;
    const now = audioCtx().currentTime;
    const beat = (now - s.t0) / s.spb;
    s.spb = 60 / bpm;
    s.t0 = now - beat * s.spb;
  }, [bpm, running]);

  // The scheduler: clicks, bass and chords a little ahead on the audio clock.
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let lastHud = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const s = st.current;
      const c = cfg.current;
      const now = audioCtx().currentTime;
      while (s.t0 + s.next * s.spb < now + 0.15) {
        const k = s.next;
        const at = s.t0 + k * s.spb;
        if (at >= now - 0.03) {
          const beatInBar = ((k % 4) + 4) % 4;
          click(at, beatInBar === 0);
          if (k >= 0) {
            const bar = Math.floor(k / 4);
            const ch = chordOfBar(bar);
            const play = (m: number, dur: number, gain: number) => {
              playNote(m, at, dur, gain);
              s.app.push({ pc: pitchClass(m), from: at, to: at + dur + 0.3 });
            };
            if (c.backing !== "click" && (beatInBar === 0 || beatInBar === 2)) play(ch.midis[0] - 12 >= 28 ? ch.midis[0] - 12 : ch.midis[0], s.spb * 1.8, 0.2);
            if (c.backing === "full" && beatInBar === 0) ch.midis.forEach((m) => play(m + 12, s.spb * 3.6, 0.07));
          }
        }
        s.next++;
      }
      s.app = s.app.filter((a) => a.to > now - 1);
      if (now - lastHud > 0.08) {
        lastHud = now;
        const beat = (now - s.t0) / s.spb;
        const bar = Math.floor(beat / 4);
        const changes = bar < 0 ? 0 : Math.floor(bar / c.barsPer) + 1;
        const sc = s.score.score(c.challenge, Math.max(0, bar), changes, chordOfBar);
        setHud({ bar, beat: Math.floor(beat) - bar * 4, score: sc.pct, line: sc.line, notes: s.score.notes });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, chordOfBar]);

  const doFlash = useCallback((m: number, kind: "ok" | "bad" | "on") => {
    setFlash((f) => new Map(f).set(m, kind));
    setTimeout(() => setFlash((f) => {
      const n = new Map(f);
      n.delete(m);
      return n;
    }), 350);
  }, []);

  const handler = useCallback(
    (p: Played) => {
      const s = st.current;
      if (p.source === "mic" && s.app.some((a) => a.pc === pitchClass(p.midi) && p.time >= a.from - 0.05 && p.time <= a.to)) return;
      if (!running) return void doFlash(p.midi, "on");
      const beat = (p.time - s.t0) / s.spb;
      if (beat < -0.5) return void doFlash(p.midi, "on");
      // A note up to a quarter beat early counts for the next bar (you're landing on the change).
      let bar = Math.floor(beat / 4);
      let phase = beat - bar * 4;
      if (phase > 3.75) (bar += 1), (phase -= 4);
      const c = cfg.current;
      const f = s.score.add(p.midi, bar, phase, chordOfBar(bar), c.scale);
      doFlash(p.midi, f === "outside" ? "bad" : f === "scale" ? "on" : "ok");
      s.k++;
      setFeed((fd) => [...fd.slice(-15), { midi: p.midi, fit: f, k: s.k }]);
    },
    [running, chordOfBar, doFlash],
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
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.repeat || tag === "INPUT" || tag === "SELECT") return;
      if (e.key === " ") {
        e.preventDefault();
        return running ? stop() : start();
      }
      if (e.key === "[") return setBpm((b) => Math.max(40, b - 4));
      if (e.key === "]") return setBpm((b) => Math.min(180, b + 4));
      if (e.key === "z") return setOctave((o) => Math.max(-2, o - 1));
      if (e.key === "x") return setOctave((o) => Math.min(1, o + 1));
      const m = KEYMAP[e.key.toLowerCase()];
      if (m !== undefined) onTap(m + octave * 12);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  });

  const curIdx = hud.bar >= 0 && running ? Math.floor(hud.bar / barsPer) % chords.length : 0;
  const cur = chords[curIdx];
  const nxt = chords[(curIdx + 1) % chords.length];
  const beatsToChange = running && hud.bar >= 0 ? (barsPer - 1 - (hud.bar % barsPer)) * 4 + (4 - hud.beat) : null;
  const tones = new Set<number>();
  const inKey = new Set<number>();
  for (let m = LO; m <= HI; m++) {
    if (cur.midis.some((c) => pitchClass(c) === pitchClass(m))) tones.add(m);
    else if (scale.includes(pitchClass(m))) inKey.add(m);
  }

  return (
    <div data-testid="jam" data-running={running ? "1" : "0"}>
      <div className="rounded-[24px] bg-white/10 border border-white/15 p-5 text-sm leading-relaxed mb-5 max-w-5xl flex flex-wrap gap-4 items-center">
        <p className="flex-1 min-w-[260px]">
          <strong>Jam.</strong> Pick a key and a progression, press Play, and the band loops it. Play anything over it: the
          <span className="font-semibold text-[#fde68a]"> gold keys</span> are the chord (safe notes), the
          <span className="font-semibold text-[#7dd3fc]"> blue keys</span> are in the key. Every note you play gets coloured so you learn
          what sounds good where.
        </p>
        {mic.state === "on" ? (
          <span className="rounded-full bg-[#22c55e]/25 border border-[#86efac]/50 px-3 py-1.5 text-sm">🎤 Listening {mic.hearing != null ? noteName(mic.hearing) : ""}</span>
        ) : (
          <button type="button" onClick={mic.start} className="rounded-full bg-white text-[#3a0d45] px-4 py-2 text-sm font-bold shadow">
            🎤 Listen to my piano
          </button>
        )}
      </div>

      {/* setup */}
      <div className="rounded-[22px] bg-black/25 border border-white/10 p-3 md:p-4 mb-3 flex flex-wrap gap-x-5 gap-y-3 items-center text-sm">
        <label className="flex items-center gap-1.5">
          Key
          <select value={keyId} onChange={(e) => setKeyId(e.target.value)} className="rounded-md bg-white/90 text-[#3a0d45] px-1.5 py-1" data-testid="jam-key">
            {J.JAM_KEYS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          Progression
          <select value={progId} onChange={(e) => setProgId(e.target.value)} className="rounded-md bg-white/90 text-[#3a0d45] px-1.5 py-1" data-testid="jam-prog">
            {J.PROGRESSIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.numerals.length > 6 ? `${p.numerals.slice(0, 4).join("–")}…` : p.numerals.join("–")})
              </option>
            ))}
          </select>
        </label>
        <span className="flex items-center gap-2">
          Tempo
          <button type="button" aria-label="Slower" onClick={() => setBpm((b) => Math.max(40, b - 4))} className="w-7 h-7 rounded-full bg-white/15 font-bold">
            −
          </button>
          <input type="range" min={40} max={180} step={2} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-24 accent-[#fb7185]" data-testid="jam-bpm" />
          <button type="button" aria-label="Faster" onClick={() => setBpm((b) => Math.min(180, b + 4))} className="w-7 h-7 rounded-full bg-white/15 font-bold">
            +
          </button>
          <span className="tabular-nums font-semibold w-16">{bpm} bpm</span>
        </span>
        <label className="flex items-center gap-1.5">
          Chord lasts
          <select value={barsPer} onChange={(e) => setBarsPer(Number(e.target.value) as 1 | 2)} className="rounded-md bg-white/90 text-[#3a0d45] px-1.5 py-1">
            <option value={1}>1 bar</option>
            <option value={2}>2 bars</option>
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          Backing
          <select value={backing} onChange={(e) => setBacking(e.target.value as Backing)} className="rounded-md bg-white/90 text-[#3a0d45] px-1.5 py-1" data-testid="jam-backing">
            {(Object.keys(BACKINGS) as Backing[]).map((b) => (
              <option key={b} value={b}>
                {BACKINGS[b]}
              </option>
            ))}
          </select>
        </label>
        {mic.state === "on" && backing !== "click" && <span className="text-xs text-[#fde68a]">🎧 With the mic on, use headphones so it hears you, not the band.</span>}
      </div>

      {/* challenge */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5 mb-3">
        {(Object.keys(J.CHALLENGES) as J.Challenge[]).map((c) => (
          <button key={c} type="button" data-challenge={c} onClick={() => setChallenge(c)} className={`rounded-2xl px-3 py-2 text-left border ${challenge === c ? "bg-white text-[#3a0d45] border-white" : "bg-white/10 border-white/10 hover:bg-white/15"}`}>
            <span className="block text-sm font-semibold">{J.CHALLENGES[c].name}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-white/80 mb-3">{J.CHALLENGES[challenge].how}</p>

      {/* the progression */}
      <div className="flex flex-wrap gap-1.5 mb-3" data-testid="jam-strip">
        {chords.map((c, i) => (
          <div key={i} className={`rounded-xl px-3 py-1.5 text-center min-w-[58px] border ${running && i === curIdx ? "bg-[#fde68a] text-[#3a0d45] border-[#fde68a]" : "bg-white/10 border-white/10"}`}>
            <p className="text-lg font-black leading-none">{c.label}</p>
            <p className={`text-[10px] mt-0.5 ${running && i === curIdx ? "text-[#7c2d12]" : "text-white/60"}`}>{prog.numerals[i]}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-white/60 mb-3">Heard in: {prog.heard}. Roman numerals name each chord by its place in the key, so this works in any key.</p>

      {/* HUD */}
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] gap-3 mb-3">
        <div className="rounded-[18px] bg-white/10 border border-white/10 px-4 py-3 flex items-center gap-4" data-testid="jam-chord">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-white/60">Now</p>
            <p className="text-5xl font-black leading-none text-[#fde68a]">{cur.label}</p>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{cur.long}</p>
            <p className="text-sm text-white/80">{cur.names.join(" · ")}</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-[11px] uppercase tracking-widest text-white/60">Next{beatsToChange != null ? ` in ${beatsToChange}` : ""}</p>
            <p className="text-2xl font-bold text-[#7dd3fc]">{nxt.label}</p>
            <p className="text-xs text-white/70">{nxt.names.join(" ")}</p>
          </div>
        </div>
        <div className="rounded-[18px] bg-white/10 border border-white/10 px-4 py-3 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-[11px] uppercase tracking-widest text-white/60">Beat</p>
            {[0, 1, 2, 3].map((b) => (
              <span key={b} className="rounded-full" style={{ width: b === 0 ? 14 : 10, height: b === 0 ? 14 : 10, background: running && hud.beat === b ? (b === 0 ? "#fde047" : "#fb7185") : "rgba(255,255,255,0.18)" }} />
            ))}
            <span className="text-xs text-white/60 ml-1">4/4 · bar {Math.max(0, hud.bar + 1)}</span>
          </div>
          <p className="text-sm mt-2 flex flex-wrap gap-1 min-h-[28px]" data-testid="jam-feed">
            {feed.map((n) => (
              <span key={n.k} className="rounded-md px-1.5 py-0.5 font-bold text-[#1a0b24]" style={{ background: FIT_STYLE[n.fit][0] }} title={FIT_STYLE[n.fit][1]}>
                {pcName(n.midi)}
              </span>
            ))}
            {!feed.length && <span className="text-white/50">Your notes show up here, coloured by how they fit.</span>}
          </p>
        </div>
        <div className="rounded-[18px] bg-white/10 border border-white/10 px-4 py-3 text-right min-w-[150px]" data-testid="jam-score">
          <p className="text-[11px] uppercase tracking-widest text-white/60">{J.CHALLENGES[challenge].name}</p>
          <p className="text-3xl font-black tabular-nums">{hud.score != null ? `${Math.round(hud.score * 100)}%` : "–"}</p>
          <p className="text-xs text-white/70">{hud.line}</p>
        </div>
      </div>

      <div className="rounded-[22px] overflow-hidden border border-white/10 bg-[#120818]">
        <div className="flex items-center justify-center gap-3 py-3">
          {running ? (
            <button type="button" onClick={stop} data-testid="jam-stop" className="px-6 py-2.5 rounded-full bg-white/15 font-bold">
              ■ Stop
            </button>
          ) : (
            <button type="button" onClick={start} data-testid="jam-start" className="px-8 py-3 rounded-full text-white font-bold shadow-lg text-lg" style={{ background: "linear-gradient(135deg,#f43f5e,#f97316)" }}>
              ▶ Play the band
            </button>
          )}
          <span className="text-xs text-white/60">Space to start/stop · [ ] tempo</span>
        </div>
        <Keyboard lo={LO} hi={HI} hints={tones} alt={inKey} flash={flash} onTap={onTap} />
      </div>
      <p className="text-xs text-white/60 mt-2">
        Gold = in the chord, blue = in the key. Computer keys A–; play {noteName(60 + octave * 12)}–{noteName(76 + octave * 12)} (Z/X to shift).
      </p>
    </div>
  );
}
