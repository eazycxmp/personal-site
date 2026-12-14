"use client";
/*
 * Español: a simple Spanish course.
 *   Step 1 → Step 2 → Step 3 (grammar, a few words and phrases, a short quiz each) → Start.
 *   Then: the 50 verbs (five groups of ten, typed drills) and scenarios, each with five
 *   conversations from simplest to hardest, and an AI tutor to role-play them.
 * Progress lives in localStorage.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STEPS, VERBS, VERB_GROUPS, SCENARIOS, LEVEL_NAME, type Step, type Scenario, type Convo } from "./espanol/content";
import * as E from "./espanol/engine";
import { TutorChat } from "./espanol/tutor-chat";

const STORE = "espanol:v1";

/* ---------------- look ---------------- */

const BG =
  "radial-gradient(900px 600px at 0% 0%, rgba(255,214,170,0.85), transparent 60%), radial-gradient(900px 700px at 100% 100%, rgba(255,190,170,0.6), transparent 60%), linear-gradient(135deg,#fff4e4 0%,#fdeee6 55%,#f6f1e7 100%)";
const CARD = "rounded-[24px] bg-white/80 backdrop-blur border border-white shadow-[0_18px_50px_-28px_rgba(120,50,20,0.35)]";
const BTN = "px-6 py-3 rounded-full text-base font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
const PRIMARY = `${BTN} bg-[#2b1a12] text-white hover:bg-[#c2410c]`;
const SECONDARY = `${BTN} bg-white border border-[#2b1a12]/15 hover:border-[#2b1a12]/50`;
const EYEBROW = "font-mono text-[11px] uppercase tracking-wider text-[#9a5b3c]";

/* ---------------- speech ---------------- */

export type Speech = {
  hasVoice: boolean | null;
  speak: (text: string, slow?: boolean) => void;
  /** Speak several lines in a row, with a short pause between them. */
  speakAll: (texts: string[]) => void;
  canListen: boolean;
  /** One take; calls back with what was heard (alternatives) or null if nothing / blocked. */
  listen: (onHeard: (alts: string[] | null, err?: string) => void) => void;
};

function useSpeech(): Speech {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null | undefined>(undefined);
  const [canListen, setCanListen] = useState(false);
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setCanListen(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    if (!("speechSynthesis" in window)) return setVoice(null);
    const pick = () => {
      const vs = window.speechSynthesis.getVoices();
      // Latin American first, then any Spanish.
      const rank = (v: SpeechSynthesisVoice) => (/^es[-_](MX|US|419)/i.test(v.lang) ? 0 : /^es[-_]/i.test(v.lang) ? 1 : /^es$/i.test(v.lang) ? 2 : 9);
      const es = vs.filter((v) => rank(v) < 9).sort((a, b) => rank(a) - rank(b) || Number(b.localService) - Number(a.localService));
      if (es.length) setVoice(es[0]);
      else if (vs.length) setVoice(null);
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    const t = setTimeout(() => setVoice((v) => (v === undefined ? null : v)), 2500);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
      clearTimeout(t);
    };
  }, []);
  const speak = useCallback(
    (text: string, slow = false) => {
      if (!voice) return;
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = slow ? 0.6 : 0.9;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    },
    [voice],
  );
  const speakAll = useCallback(
    (texts: string[]) => {
      if (!voice) return;
      window.speechSynthesis.cancel();
      texts.forEach((t) => {
        const u = new SpeechSynthesisUtterance(t);
        u.voice = voice;
        u.lang = voice.lang;
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
      });
    },
    [voice],
  );
  const listen = useCallback((onHeard: (alts: string[] | null, err?: string) => void) => {
    type Rec = {
      lang: string; interimResults: boolean; maxAlternatives: number; start: () => void;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: ((e: { error?: string }) => void) | null; onend: (() => void) | null;
    };
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return onHeard(null, "Your browser can't listen. Try Chrome.");
    const r = new Ctor();
    r.lang = "es-MX";
    r.interimResults = false;
    r.maxAlternatives = 5;
    let done = false;
    const finish = (a: string[] | null, err?: string) => {
      if (done) return;
      done = true;
      onHeard(a, err);
    };
    r.onresult = (e) => {
      const res = e.results[0];
      const alts: string[] = [];
      for (let k = 0; res && k < res.length; k++) if (res[k]?.transcript?.trim()) alts.push(res[k].transcript);
      finish(alts.length ? alts : null, alts.length ? undefined : "Didn't catch that.");
    };
    r.onerror = (e) => finish(null, e.error === "not-allowed" ? "Microphone blocked. Allow it in the address bar." : "Didn't catch that. Try again.");
    r.onend = () => finish(null, "Didn't catch that. Try again.");
    try {
      r.start();
    } catch {
      finish(null, "Couldn't start the microphone.");
    }
  }, []);
  return useMemo(() => ({ hasVoice: voice === undefined ? null : !!voice, speak, speakAll, canListen, listen }), [voice, speak, speakAll, canListen, listen]);
}

function Play({ speech, text, small }: { speech: Speech; text: string; small?: boolean }) {
  if (!speech.hasVoice) return null;
  const sz = small ? "w-8 h-8 text-sm" : "w-10 h-10";
  return (
    <span className="inline-flex gap-1 shrink-0">
      <button type="button" aria-label={`Play: ${text}`} onClick={() => speech.speak(text)} className={`${sz} rounded-full bg-[#fde3cf] hover:bg-[#fbcfae] text-[#7c2d12]`}>
        ▶
      </button>
      {!small && (
        <button type="button" aria-label={`Play slowly: ${text}`} onClick={() => speech.speak(text, true)} className={`${sz} rounded-full bg-[#fde3cf] hover:bg-[#fbcfae] text-[#7c2d12] text-xs`} title="Slow">
          🐢
        </button>
      )}
    </span>
  );
}

/** Mic button: say the phrase, see how close it was. */
function SayIt({ speech, text }: { speech: Speech; text: string }) {
  const [state, setState] = useState<"idle" | "listening" | { score: number; heard: string } | { err: string }>("idle");
  if (!speech.canListen) return null;
  const go = () => {
    setState("listening");
    speech.listen((alts, err) => {
      if (!alts) return setState({ err: err ?? "Didn't catch that." });
      const best = alts.map((a) => ({ a, s: E.speechScore(a, text) })).sort((x, y) => y.s - x.s)[0];
      setState({ score: best.s, heard: best.a });
    });
  };
  return (
    <div className="flex items-center gap-2 text-sm">
      <button type="button" onClick={go} disabled={state === "listening"} className="w-10 h-10 rounded-full bg-[#2b1a12] text-white hover:bg-[#c2410c] disabled:bg-[#c2410c]" aria-label="Say it">
        {state === "listening" ? "…" : "🎤"}
      </button>
      {typeof state === "object" && "err" in state && <span className="text-[#9a3412]">{state.err}</span>}
      {typeof state === "object" && "score" in state && (
        <span className={state.score >= 0.8 ? "text-[#15803d]" : state.score >= 0.5 ? "text-[#a16207]" : "text-[#b91c1c]"}>
          {state.score >= 0.8 ? "¡Muy bien!" : state.score >= 0.5 ? "Close." : "Try again."} Heard: “{state.heard}”
        </span>
      )}
    </div>
  );
}

/* ---------------- progress ---------------- */

function useProgress() {
  const [p, setP] = useState<E.Progress>(E.EMPTY);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      setP(E.parseProgress(localStorage.getItem(STORE)));
    } catch {
      /* private mode */
    }
    setLoaded(true);
  }, []);
  const update = useCallback((f: (p: E.Progress) => E.Progress) => {
    setP((old) => {
      const next = f(old);
      try {
        localStorage.setItem(STORE, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return { p, update, loaded };
}

/* ---------------- shared bits ---------------- */

function Back({ onClick, label = "Back" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="font-mono text-xs uppercase tracking-wider text-[#9a5b3c] hover:text-[#2b1a12] mb-4">
      ← {label}
    </button>
  );
}

function Dots({ n, at }: { n: number; at: number }) {
  return (
    <div className="flex gap-1.5" aria-label={`Part ${at + 1} of ${n}`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`h-1.5 rounded-full transition-all ${i === at ? "w-8 bg-[#c2410c]" : i < at ? "w-4 bg-[#2b1a12]/60" : "w-4 bg-[#2b1a12]/15"}`} />
      ))}
    </div>
  );
}

/** Multiple-choice quiz. Calls onDone with the number right. */
function Quiz({ qs, speech, onDone }: { qs: E.MCQ[]; speech: Speech; onDone: (right: number) => void }) {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const q = qs[i];
  useEffect(() => {
    if (q?.speak) speech.speak(q.speak);
  }, [q, speech]);
  if (!q) return null;
  const choose = (o: string) => {
    if (pick) return;
    setPick(o);
    if (o === q.answer) {
      setRight((r) => r + 1);
      if (/[a-záéíóúñ]/i.test(q.answer) && !q.speak) speech.speak(q.answer);
    }
  };
  const next = () => {
    if (i + 1 >= qs.length) return onDone(right);
    setI(i + 1);
    setPick(null);
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <span className={EYEBROW}>
          Question {i + 1} of {qs.length}
        </span>
        <span className="text-sm text-[#9a5b3c]">{right} right</span>
      </div>
      {q.sub && <p className="text-sm text-[#7a5a48] mb-1">{q.sub}</p>}
      <div className="flex items-center gap-3 mb-6">
        <h3 className="text-2xl md:text-3xl font-semibold">{q.prompt}</h3>
        {q.speak && <Play speech={speech} text={q.speak} small />}
      </div>
      <div className="grid gap-3">
        {q.options.map((o) => {
          const state = !pick ? "" : o === q.answer ? "border-[#15803d] bg-[#dcfce7]" : o === pick ? "border-[#b91c1c] bg-[#fee2e2]" : "opacity-50";
          return (
            <button key={o} type="button" onClick={() => choose(o)} className={`text-left px-5 py-4 rounded-2xl border-2 border-[#2b1a12]/10 bg-white hover:border-[#2b1a12]/40 text-lg ${state}`}>
              {o}
            </button>
          );
        })}
      </div>
      {pick && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <p className={pick === q.answer ? "text-[#15803d] font-medium" : "text-[#b91c1c]"}>{pick === q.answer ? "¡Correcto!" : `Answer: ${q.answer}`}</p>
          <button type="button" onClick={next} className={PRIMARY} autoFocus>
            {i + 1 >= qs.length ? "See result" : "Next"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- a grammar step ---------------- */

const STEP_PARTS = ["Grammar", "Words", "Phrases", "Quiz"] as const;

function StepView({ step, speech, onPass, onBack, best }: { step: Step; speech: Speech; onPass: (score: number) => void; onBack: () => void; best?: number }) {
  const [part, setPart] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  const [shown, setShown] = useState<Record<number, boolean>>({});
  const qs = useMemo(() => E.stepQuiz(step, seed), [step, seed]);
  const isLast = step.n === STEPS.length;

  return (
    <div>
      <Back onClick={onBack} label="All steps" />
      <div className={`${CARD} p-6 md:p-10`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <p className={EYEBROW}>Step {step.n} of 3 · {STEP_PARTS[part]}</p>
            <h2 className="text-3xl md:text-4xl font-semibold mt-1">{step.title}</h2>
            <p className="text-[#7a5a48]">{step.en}</p>
          </div>
          <Dots n={4} at={part} />
        </div>

        {part === 0 && (
          <div className="grid gap-5">
            <p className="text-lg">🎯 {step.goal}</p>
            {step.rules.map((r) => (
              <div key={r.title} className="rounded-2xl bg-[#fff7ed] border border-[#fed7aa] p-5">
                <h3 className="text-xl font-semibold mb-1">{r.title}</h3>
                <p className="text-[#5b3d2e] mb-3">{r.body}</p>
                <table className="w-full text-left">
                  <tbody>
                    {r.rows.map(([es, en]) => (
                      <tr key={es} className="border-t border-[#fed7aa]/70">
                        <td className="py-2 pr-3 font-medium">
                          <span className="inline-flex items-center gap-2">
                            {es}
                            {!es.includes("→") && <Play speech={speech} text={es} small />}
                          </span>
                        </td>
                        <td className="py-2 text-[#7a5a48]">{en}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}

        {part === 1 && (
          <div>
            <p className="text-[#7a5a48] mb-4">Tap a word to see what it means. Play it and say it out loud.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              {step.words.map((w, i) => (
                <div key={w.es} className="rounded-2xl border border-[#2b1a12]/10 bg-white p-4 flex items-center justify-between gap-3">
                  <button type="button" className="text-left flex-1" onClick={() => { setShown((s) => ({ ...s, [i]: !s[i] })); speech.speak(w.es); }}>
                    <span className="text-xl font-semibold block">{w.es}</span>
                    <span className={`text-[#7a5a48] text-sm ${shown[i] ? "" : "blur-sm select-none"}`}>{w.en}</span>
                    {shown[i] && w.note && <span className="block text-xs text-[#9a5b3c] mt-1">{w.note}</span>}
                  </button>
                  <Play speech={speech} text={w.es} small />
                </div>
              ))}
            </div>
          </div>
        )}

        {part === 2 && (
          <div className="grid gap-3">
            <p className="text-[#7a5a48]">Listen, then say each one. These are the phrases you&apos;ll use first.</p>
            {step.phrases.map((ph) => (
              <div key={ph.es} className="rounded-2xl border border-[#2b1a12]/10 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xl md:text-2xl font-semibold">{ph.es}</p>
                    <p className="text-[#7a5a48]">{ph.en}</p>
                  </div>
                  <Play speech={speech} text={ph.es} />
                </div>
                <div className="mt-3">
                  <SayIt speech={speech} text={ph.es} />
                </div>
              </div>
            ))}
          </div>
        )}

        {part === 3 && result === null && <Quiz key={seed} qs={qs} speech={speech} onDone={(r) => { setResult(r / qs.length); if (r / qs.length >= E.PASS) onPass(r / qs.length); }} />}

        {part === 3 && result !== null && (
          <div className="text-center py-6">
            <p className="text-6xl mb-3">{result >= E.PASS ? "🎉" : "💪"}</p>
            <h3 className="text-3xl font-semibold mb-2">{Math.round(result * 100)}%</h3>
            {result >= E.PASS ? (
              <p className="text-lg text-[#5b3d2e] mb-6">{isLast ? "All three steps done. You're ready to start." : `Step ${step.n} done. On to step ${step.n + 1}.`}</p>
            ) : (
              <p className="text-lg text-[#5b3d2e] mb-6">You need {Math.round(E.PASS * 100)}% to move on. Look over the words and try again.</p>
            )}
            <div className="flex flex-wrap justify-center gap-3">
              {result < E.PASS && (
                <button type="button" className={SECONDARY} onClick={() => setPart(1)}>
                  Review words
                </button>
              )}
              <button type="button" className={result >= E.PASS ? SECONDARY : PRIMARY} onClick={() => { setResult(null); setSeed((s) => s + 1); }}>
                Try the quiz again
              </button>
              {result >= E.PASS && (
                <button type="button" className={PRIMARY} onClick={onBack}>
                  {isLast ? "¡Empezar! Start →" : "Next step →"}
                </button>
              )}
            </div>
          </div>
        )}

        {part < 3 && (
          <div className="mt-8 flex justify-between gap-3">
            <button type="button" className={SECONDARY} onClick={() => (part === 0 ? onBack() : setPart(part - 1))}>
              ← Back
            </button>
            <button type="button" className={PRIMARY} onClick={() => setPart(part + 1)}>
              {part === 2 ? "Take the quiz →" : "Next →"}
            </button>
          </div>
        )}
        {part === 3 && result === null && best !== undefined && <p className="mt-6 text-sm text-[#9a5b3c]">Your best: {Math.round(best * 100)}%</p>}
      </div>
    </div>
  );
}

/* ---------------- verbs ---------------- */

function VerbGroup({ g, speech, p, update, onBack }: { g: number; speech: Speech; p: E.Progress; update: (f: (p: E.Progress) => E.Progress) => void; onBack: () => void }) {
  const verbs = E.verbGroup(g);
  const [drill, setDrill] = useState<E.VerbQ[] | null>(null);
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState<E.Grade | null>(null);
  const [right, setRight] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const start = () => {
    setDrill(E.verbRound(verbs, p.verbs, 10, Date.now() % 1e6));
    setI(0);
    setRight(0);
    setTyped("");
    setChecked(null);
  };
  useEffect(() => {
    if (drill && !checked) input.current?.focus();
  }, [drill, i, checked]);

  if (drill) {
    const q = drill[i];
    if (!q)
      return (
        <div>
          <Back onClick={() => setDrill(null)} label={VERB_GROUPS[g]} />
          <div className={`${CARD} p-8 text-center`}>
            <p className="text-6xl mb-3">{right >= 8 ? "🔥" : "💪"}</p>
            <h3 className="text-3xl font-semibold mb-2">
              {right} / {drill.length}
            </h3>
            <p className="text-[#5b3d2e] mb-6">{right >= 8 ? "Strong. The verbs you miss come back more often." : "The ones you missed will come up more next round."}</p>
            <div className="flex justify-center gap-3">
              <button type="button" className={SECONDARY} onClick={() => setDrill(null)}>
                See the table
              </button>
              <button type="button" className={PRIMARY} onClick={start}>
                Another round
              </button>
            </div>
          </div>
        </div>
      );
    const submit = () => {
      if (checked) {
        setI(i + 1);
        setTyped("");
        setChecked(null);
        return;
      }
      if (!typed.trim()) return;
      const gr = E.grade(typed, q.answer);
      setChecked(gr);
      const ok = E.counts(gr);
      if (ok) setRight((r) => r + 1);
      speech.speak(q.answer);
      update((old) => E.tick({ ...old, verbs: { ...old.verbs, [q.verb.inf]: E.bumpBox(old.verbs[q.verb.inf], ok) } }, Date.now()));
    };
    return (
      <div>
        <Back onClick={() => setDrill(null)} label={VERB_GROUPS[g]} />
        <div className={`${CARD} p-6 md:p-10`}>
          <div className="flex justify-between mb-6">
            <span className={EYEBROW}>
              {i + 1} of {drill.length}
            </span>
            <span className="text-sm text-[#9a5b3c]">{right} right</span>
          </div>
          <p className="text-[#7a5a48]">
            {q.verb.inf} · {q.verb.en}
          </p>
          <h3 className="text-3xl md:text-4xl font-semibold mt-1 mb-1">{E.PERSONS[q.person]} ___</h3>
          <p className="text-[#7a5a48] mb-6">{E.PERSON_EN[q.person]}</p>
          <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex flex-wrap gap-3">
            <input
              ref={input}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              readOnly={!!checked}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Your answer"
              className="flex-1 min-w-[200px] px-5 py-4 rounded-2xl border-2 border-[#2b1a12]/15 text-2xl bg-white focus:outline-none focus:border-[#c2410c]"
              placeholder="type the verb"
            />
            <button type="submit" className={PRIMARY}>
              {checked ? "Next" : "Check"}
            </button>
          </form>
          <div className="flex gap-2 mt-3 flex-wrap">
            {["á", "é", "í", "ó", "ú", "ñ"].map((c) => (
              <button key={c} type="button" disabled={!!checked} onClick={() => { setTyped((t) => t + c); input.current?.focus(); }} className="w-10 h-10 rounded-xl bg-white border border-[#2b1a12]/15 text-lg hover:border-[#c2410c]">
                {c}
              </button>
            ))}
          </div>
          {checked && (
            <div className={`mt-5 rounded-2xl p-4 ${checked === "wrong" ? "bg-[#fee2e2]" : "bg-[#dcfce7]"}`}>
              <p className="text-lg font-medium">
                {checked === "right" ? "¡Correcto!" : checked === "accent" ? `Yes, but mind the accent: ${q.answer}` : `It's ${q.answer}`}
              </p>
              <p className="text-sm text-[#5b3d2e] mt-1">
                {E.conjugate(q.verb).map((f, k) => (
                  <span key={k} className={k === q.person ? "font-semibold underline" : ""}>
                    {f}
                    {k < 4 ? " · " : ""}
                  </span>
                ))}
                {q.verb.note && <span className="text-[#9a5b3c]"> ({q.verb.note})</span>}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <Back onClick={onBack} label="All verbs" />
      <div className={`${CARD} p-6 md:p-10`}>
        <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
          <div>
            <p className={EYEBROW}>Verbs {g * 10 + 1}–{g * 10 + 10}</p>
            <h2 className="text-3xl md:text-4xl font-semibold mt-1">{VERB_GROUPS[g]}</h2>
          </div>
          <button type="button" className={PRIMARY} onClick={start}>
            Drill these 10 →
          </button>
        </div>
        <div className="overflow-x-auto -mx-2">
          <table className="w-full text-left min-w-[640px]">
            <thead>
              <tr className={EYEBROW}>
                <th className="p-2">Verb</th>
                {E.PERSONS.map((x) => (
                  <th key={x} className="p-2 font-normal">
                    {x.split(" / ")[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {verbs.map((v) => {
                const known = (p.verbs[v.inf] ?? 0) >= E.KNOWN_BOX;
                return (
                  <tr key={v.inf} className="border-t border-[#2b1a12]/10 align-top">
                    <td className="p-2">
                      <span className="flex items-center gap-2">
                        <span className="font-semibold text-lg">{v.inf}</span>
                        {known && <span title="Known" className="text-[#15803d]">✓</span>}
                        <Play speech={speech} text={v.inf} small />
                      </span>
                      <span className="block text-sm text-[#7a5a48]">{v.en}</span>
                      {v.note && <span className="inline-block mt-1 text-[11px] px-2 py-0.5 rounded-full bg-[#fde3cf] text-[#7c2d12]">{v.note}</span>}
                      <button type="button" onClick={() => speech.speak(v.ex.es)} className="block text-left text-sm mt-1 hover:underline">
                        “{v.ex.es}” <span className="text-[#7a5a48]">{v.ex.en}</span>
                      </button>
                    </td>
                    {E.conjugate(v).map((f) => (
                      <td key={f} className="p-2 text-lg">
                        {f}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ---------------- conversations ---------------- */

const CONVO_PARTS = ["Listen", "Your turn", "Done"] as const;

function ConvoView({
  scenario, convo, speech, onDone, onBack, onNext, onTutor,
}: {
  scenario: Scenario; convo: Convo; speech: Speech; onDone: () => void; onBack: () => void; onNext: (() => void) | null; onTutor: () => void;
}) {
  const [part, setPart] = useState(0);
  const [showEn, setShowEn] = useState(false);
  const [right, setRight] = useState(0);
  const [seed] = useState(() => Date.now() % 1e6);
  const qs = useMemo(() => E.convoTurns(convo, seed), [convo, seed]);
  const playAll = () => speech.speakAll(convo.lines.map((l) => l.es));

  return (
    <div>
      <Back onClick={onBack} label={scenario.en} />
      <div className={`${CARD} p-6 md:p-10`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <p className={EYEBROW}>
              {scenario.emoji} Conversation {convo.level} of 5 · {LEVEL_NAME[convo.level]}
            </p>
            <h2 className="text-3xl md:text-4xl font-semibold mt-1">{convo.title}</h2>
            <p className="text-[#7a5a48]">{convo.en}</p>
          </div>
          <Dots n={3} at={part} />
        </div>

        {part === 0 && (
          <div>
            <div className="flex flex-wrap gap-2 mb-5">
              {speech.hasVoice && (
                <button type="button" className={SECONDARY} onClick={playAll}>
                  ▶ Play the whole conversation
                </button>
              )}
              <button type="button" className={SECONDARY} onClick={() => setShowEn((s) => !s)}>
                {showEn ? "Hide English" : "Show English"}
              </button>
            </div>
            <div className="grid gap-3">
              {convo.lines.map((l, i) => (
                <div key={i} className={`flex ${l.you ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[88%] rounded-2xl px-4 py-3 ${l.you ? "bg-[#2b1a12] text-white" : "bg-[#fff7ed] border border-[#fed7aa]"}`}>
                    <p className={`text-xs mb-1 ${l.you ? "text-white/70" : "text-[#9a5b3c]"}`}>{l.you ? "You" : l.who}</p>
                    <div className="flex items-start gap-3">
                      <button type="button" onClick={() => speech.speak(l.es)} className="text-left text-lg leading-snug">
                        {l.es}
                      </button>
                    </div>
                    {showEn && <p className={`text-sm mt-1 ${l.you ? "text-white/75" : "text-[#7a5a48]"}`}>{l.en}</p>}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-sm text-[#9a5b3c] mt-4">Tap any line to hear it. Try to understand it before you show the English.</p>
            <div className="mt-6 flex justify-end">
              <button type="button" className={PRIMARY} onClick={() => setPart(1)}>
                Your turn →
              </button>
            </div>
          </div>
        )}

        {part === 1 && (
          <div>
            <p className="text-[#7a5a48] mb-5">Now you&apos;re “You”. Pick what you&apos;d say next.</p>
            <Quiz qs={qs} speech={speech} onDone={(r) => { setRight(r); setPart(2); onDone(); }} />
          </div>
        )}

        {part === 2 && (
          <div>
            <p className="text-center text-5xl mb-2">{right === qs.length ? "🎉" : "👍"}</p>
            <p className="text-center text-xl mb-6">
              {right} of {qs.length} right. {onNext ? "The next conversation is unlocked." : "That's the whole scenario."}
            </p>
            <h3 className={`${EYEBROW} mb-2`}>Words to keep</h3>
            <div className="grid sm:grid-cols-2 gap-2 mb-6">
              {convo.keep.map((w) => (
                <button key={w.es} type="button" onClick={() => speech.speak(w.es)} className="text-left rounded-xl bg-[#fff7ed] border border-[#fed7aa] px-4 py-3">
                  <span className="font-semibold">{w.es}</span> <span className="text-[#7a5a48]">· {w.en}</span>
                </button>
              ))}
            </div>
            <h3 className={`${EYEBROW} mb-2`}>Say your lines</h3>
            <div className="grid gap-3 mb-6">
              {convo.lines.filter((l) => l.you).map((l) => (
                <div key={l.es} className="rounded-xl border border-[#2b1a12]/10 bg-white p-4">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <p className="text-lg font-medium">{l.es}</p>
                      <p className="text-sm text-[#7a5a48]">{l.en}</p>
                    </div>
                    <Play speech={speech} text={l.es} small />
                  </div>
                  <SayIt speech={speech} text={l.es} />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 justify-end">
              <button type="button" className={SECONDARY} onClick={() => setPart(0)}>
                Read it again
              </button>
              <button type="button" className={SECONDARY} onClick={onTutor}>
                💬 Practise it with the AI tutor
              </button>
              {onNext ? (
                <button type="button" className={PRIMARY} onClick={onNext}>
                  Next conversation →
                </button>
              ) : (
                <button type="button" className={PRIMARY} onClick={onBack}>
                  Pick another scenario
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- home ---------------- */

type View =
  | { kind: "home" }
  | { kind: "step"; n: number }
  | { kind: "verbs" }
  | { kind: "verbGroup"; g: number }
  | { kind: "scenario"; id: string }
  | { kind: "convo"; id: string; idx: number; key: number }
  | { kind: "tutor"; id: string; idx: number };

export function EspanolTutor() {
  const speech = useSpeech();
  const { p, update, loaded } = useProgress();
  const [view, setView] = useState<View>({ kind: "home" });
  const top = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
  }, [p]);

  const go = (v: View) => {
    setView(v);
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const isStarted = E.started(p);
  const nextStep = STEPS.find((s) => !p.steps.includes(s.n));
  const knownVerbs = VERBS.filter((v) => (p.verbs[v.inf] ?? 0) >= E.KNOWN_BOX).length;
  const convosDone = Object.keys(p.convos).length;
  const totalConvos = SCENARIOS.reduce((a, s) => a + s.convos.length, 0);
  const days = now ? E.streak(p.days, now) : 0;

  let body: React.ReactNode;
  if (view.kind === "step") {
    const step = STEPS.find((s) => s.n === view.n)!;
    body = (
      <StepView
        key={step.n}
        step={step}
        speech={speech}
        best={p.stepBest[step.n]}
        onBack={() => go({ kind: "home" })}
        onPass={(score) =>
          update((old) =>
            E.tick(
              { ...old, steps: old.steps.includes(step.n) ? old.steps : [...old.steps, step.n].sort(), stepBest: { ...old.stepBest, [step.n]: Math.max(score, old.stepBest[step.n] ?? 0) } },
              Date.now(),
            ),
          )
        }
      />
    );
  } else if (view.kind === "verbGroup") {
    body = <VerbGroup g={view.g} speech={speech} p={p} update={update} onBack={() => go({ kind: "verbs" })} />;
  } else if (view.kind === "verbs") {
    body = (
      <div>
        <Back onClick={() => go({ kind: "home" })} label="Home" />
        <div className={`${CARD} p-6 md:p-10`}>
          <p className={EYEBROW}>The 50 verbs</p>
          <h2 className="text-3xl md:text-4xl font-semibold mt-1 mb-2">Los 50 verbos</h2>
          <p className="text-[#5b3d2e] mb-6 max-w-2xl">
            The 50 verbs you&apos;ll use most, in five groups of ten. Learn a group&apos;s table, then drill it: type the right form for each person. A verb is ✓ known after three right in a row.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {VERB_GROUPS.map((name, g) => {
              const vs = E.verbGroup(g);
              const k = vs.filter((v) => (p.verbs[v.inf] ?? 0) >= E.KNOWN_BOX).length;
              return (
                <button key={name} type="button" onClick={() => go({ kind: "verbGroup", g })} className="text-left rounded-2xl bg-white border border-[#2b1a12]/10 p-5 hover:border-[#2b1a12]/50 transition-colors">
                  <p className={EYEBROW}>Group {g + 1}</p>
                  <p className="text-xl font-semibold mt-1">{name}</p>
                  <p className="text-sm text-[#7a5a48] mt-1">{vs.map((v) => v.inf).join(", ")}</p>
                  <div className="mt-3 h-2 rounded-full bg-[#2b1a12]/10 overflow-hidden">
                    <div className="h-full bg-[#15803d]" style={{ width: `${k * 10}%` }} />
                  </div>
                  <p className="text-xs text-[#7a5a48] mt-1">{k} / 10 known</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  } else if (view.kind === "scenario") {
    const s = SCENARIOS.find((x) => x.id === view.id)!;
    body = (
      <div>
        <Back onClick={() => go({ kind: "home" })} label="Home" />
        <div className={`${CARD} p-6 md:p-10`}>
          <p className="text-5xl mb-2">{s.emoji}</p>
          <h2 className="text-3xl md:text-4xl font-semibold">{s.title}</h2>
          <p className="text-[#7a5a48] mb-6">{s.en} · the 5 conversations you&apos;ll have most, simplest first</p>
          <ol className="grid gap-3">
            {s.convos.map((c, idx) => {
              const open = E.convoOpen(p, s.id, idx);
              const done = !!p.convos[c.id];
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    disabled={!open}
                    onClick={() => go({ kind: "convo", id: s.id, idx, key: Date.now() })}
                    className={`w-full text-left flex items-center gap-4 rounded-2xl border p-4 transition-colors ${open ? "bg-white border-[#2b1a12]/10 hover:border-[#2b1a12]/50" : "bg-white/40 border-transparent cursor-not-allowed"}`}
                  >
                    <span className={`w-10 h-10 shrink-0 rounded-full grid place-items-center font-semibold ${done ? "bg-[#15803d] text-white" : open ? "bg-[#c2410c] text-white" : "bg-[#2b1a12]/10 text-[#2b1a12]/40"}`}>
                      {done ? "✓" : open ? c.level : "🔒"}
                    </span>
                    <span className="flex-1">
                      <span className="block text-lg font-semibold">{c.title}</span>
                      <span className="block text-sm text-[#7a5a48]">
                        {c.en} · {LEVEL_NAME[c.level]}
                      </span>
                    </span>
                    {open && <span className="text-[#9a5b3c]">→</span>}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    );
  } else if (view.kind === "convo") {
    const s = SCENARIOS.find((x) => x.id === view.id)!;
    const c = s.convos[view.idx];
    const hasNext = view.idx + 1 < s.convos.length;
    body = (
      <ConvoView
        key={view.key}
        scenario={s}
        convo={c}
        speech={speech}
        onBack={() => go({ kind: "scenario", id: s.id })}
        onDone={() => update((old) => E.tick({ ...old, convos: { ...old.convos, [c.id]: true } }, Date.now()))}
        onNext={hasNext ? () => go({ kind: "convo", id: s.id, idx: view.idx + 1, key: Date.now() }) : null}
        onTutor={() => go({ kind: "tutor", id: s.id, idx: view.idx })}
      />
    );
  } else if (view.kind === "tutor") {
    const s = SCENARIOS.find((x) => x.id === view.id)!;
    const c = s.convos[view.idx];
    body = (
      <div>
        <Back onClick={() => go({ kind: "convo", id: s.id, idx: view.idx, key: Date.now() })} label={c.title} />
        <TutorChat convo={c} scenario={s} speech={speech} />
      </div>
    );
  } else {
    body = (
      <div className="grid gap-6">
        {/* stats */}
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="px-3 py-1.5 rounded-full bg-white/80 border border-white">🔥 {days} day{days === 1 ? "" : "s"} in a row</span>
          <span className="px-3 py-1.5 rounded-full bg-white/80 border border-white">📘 Steps {p.steps.length}/3</span>
          <span className="px-3 py-1.5 rounded-full bg-white/80 border border-white">🔤 {knownVerbs}/50 verbs</span>
          <span className="px-3 py-1.5 rounded-full bg-white/80 border border-white">
            💬 {convosDone}/{totalConvos} conversations
          </span>
        </div>

        {/* the three steps */}
        <section className={`${CARD} p-6 md:p-8`}>
          <p className={EYEBROW}>{isStarted ? "The basics · done" : "Start here"}</p>
          <h2 className="text-3xl md:text-4xl font-semibold mt-1 mb-1">{isStarted ? "¡Ya empezaste!" : "Three short steps, then you start"}</h2>
          <p className="text-[#5b3d2e] mb-6 max-w-2xl">
            Each step is one grammar idea, a handful of words and a few phrases, then a quick quiz. Pass it ({Math.round(E.PASS * 100)}%) to open the next one.
          </p>
          <div className="grid md:grid-cols-3 gap-3">
            {STEPS.map((s) => {
              const done = p.steps.includes(s.n);
              const open = E.stepOpen(p, s.n);
              const isNext = nextStep?.n === s.n;
              return (
                <button
                  key={s.n}
                  type="button"
                  disabled={!open}
                  onClick={() => go({ kind: "step", n: s.n })}
                  className={`text-left rounded-2xl p-5 border-2 transition-colors ${isNext ? "border-[#c2410c] bg-white" : open ? "border-transparent bg-white hover:border-[#2b1a12]/30" : "border-transparent bg-white/40 cursor-not-allowed"}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`w-9 h-9 rounded-full grid place-items-center font-semibold ${done ? "bg-[#15803d] text-white" : open ? "bg-[#c2410c] text-white" : "bg-[#2b1a12]/10 text-[#2b1a12]/40"}`}>{done ? "✓" : open ? s.n : "🔒"}</span>
                    {isNext && <span className="text-xs font-medium text-[#c2410c]">Up next</span>}
                  </div>
                  <p className="text-xl font-semibold">{s.title}</p>
                  <p className="text-sm text-[#7a5a48]">{s.en}</p>
                  <p className="text-sm text-[#5b3d2e] mt-2">
                    {s.words.length} words · {s.phrases.length} phrases
                  </p>
                </button>
              );
            })}
          </div>
          {!isStarted && nextStep && loaded && (
            <button type="button" className={`${PRIMARY} mt-6 text-lg px-8 py-4`} onClick={() => go({ kind: "step", n: nextStep.n })}>
              {nextStep.n === 1 && !p.steps.length ? "Start step 1 →" : `Continue: step ${nextStep.n} →`}
            </button>
          )}
        </section>

        {/* after start */}
        <section className={`grid gap-6 ${isStarted ? "" : "opacity-60"}`} aria-disabled={!isStarted}>
          {!isStarted && <p className="text-center text-[#7a5a48]">🔒 Finish the three steps to open the verbs and the scenarios.</p>}
          <button
            type="button"
            disabled={!isStarted}
            onClick={() => go({ kind: "verbs" })}
            className={`${CARD} p-6 md:p-8 text-left flex flex-wrap items-center gap-6 justify-between ${isStarted ? "hover:-translate-y-0.5 transition-transform" : "cursor-not-allowed"}`}
          >
            <div>
              <p className={EYEBROW}>Verbs</p>
              <h2 className="text-3xl font-semibold mt-1">Los 50 verbos más comunes</h2>
              <p className="text-[#5b3d2e]">The 50 verbs you&apos;ll use most. Tables, then typed drills.</p>
            </div>
            <div className="text-right">
              <p className="text-4xl font-semibold">{knownVerbs}<span className="text-xl text-[#7a5a48]">/50</span></p>
              <p className="text-sm text-[#7a5a48]">known</p>
            </div>
          </button>

          <div className={`${CARD} p-6 md:p-8`}>
            <p className={EYEBROW}>Scenarios</p>
            <h2 className="text-3xl font-semibold mt-1">Pick a scenario</h2>
            <p className="text-[#5b3d2e] mb-5">Each one has the 5 conversations you&apos;ll have most there, from a two-line exchange up to handling a problem.</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SCENARIOS.map((s) => {
                const d = s.convos.filter((c) => p.convos[c.id]).length;
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!isStarted}
                    onClick={() => go({ kind: "scenario", id: s.id })}
                    className={`text-left rounded-2xl bg-white border border-[#2b1a12]/10 p-5 transition-colors ${isStarted ? "hover:border-[#2b1a12]/50" : "cursor-not-allowed"}`}
                  >
                    <p className="text-3xl">{s.emoji}</p>
                    <p className="text-lg font-semibold mt-2 leading-tight">{s.title}</p>
                    <p className="text-sm text-[#7a5a48]">{s.en}</p>
                    <div className="flex gap-1 mt-3">
                      {s.convos.map((c) => (
                        <span key={c.id} className={`h-1.5 flex-1 rounded-full ${p.convos[c.id] ? "bg-[#15803d]" : "bg-[#2b1a12]/10"}`} />
                      ))}
                    </div>
                    <p className="text-xs text-[#7a5a48] mt-1">{d} / 5 done</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {speech.hasVoice === false && (
          <p className="text-sm text-[#7a5a48] text-center">No Spanish voice found in this browser, so audio is off. Chrome and Safari usually have one.</p>
        )}
      </div>
    );
  }

  return (
    <div ref={top} className="rounded-[32px] p-3 sm:p-5 md:p-8 scroll-mt-6 text-[#2b1a12]" style={{ background: BG }}>
      <div className="max-w-5xl mx-auto">{body}</div>
    </div>
  );
}
