"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UNITS, ALL_LESSONS, CARD_BY_NO, LEVEL_LABEL, wordCard, type Card, type Lesson, type Unit, type Level } from "./norsk/content";
import * as E from "./norsk/engine";
import * as P from "./norsk/picture";
import { VerbGym } from "./norsk/verb-gym";
import { RuleGym } from "./norsk/rule-gym";
import { noteTutorMiss } from "./norsk/rule-data";
import { Today } from "./norsk/today";
import { TalkHub } from "./norsk/talk-game";
import { DAYS } from "./norsk/day-data";
import { dayCards, type Day } from "./norsk/days";
import { SimpleHome, SimpleLesson, SOFT_BG } from "./norsk/simple";
import { Checkup } from "./norsk/checkup-view";
import { Interview } from "./norsk/interview-view";
import { MyCharts } from "./norsk/my-charts-view";
import { MOCK } from "./norsk/interview";

const STORE_KEY = "norsk:v1";
const PREF_SPEAK = "norsk:speak";
/** "simple" (the default: one lesson button) or "full" (every tab). `?ui=full` in the URL overrides it. */
const PREF_UI = "norsk:ui";
type Ui = "simple" | "full";

/* ---------------- speech ---------------- */

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type Speech = {
  /** null while the browser is still loading its voice list */
  hasVoice: boolean | null;
  speak: (text: string, slow?: boolean) => void;
  canListen: boolean;
  listen: (onHeard: (r: Heard) => void) => void;
  /** Finish listening now and grade what was heard so far. */
  stopListening: () => void;
};

/** How long a pause after speaking ends the take, how long to wait for a first word, and the longest take. */
export const PAUSE_MS = 2500;
const FIRST_WORD_MS = 12_000;
const MAX_TAKE_MS = 30_000;

/** What the recognizer heard: every alternative it offered, or why it heard nothing. */
type Heard = { alts: string[] } | { error: "denied" | "silence" | "failed" };

const HEARD_ERROR: Record<"denied" | "silence" | "failed", string> = {
  denied: "Microphone blocked. Allow it in the browser's address bar, then try again.",
  silence: "Didn't catch anything. Tap the mic and speak right away.",
  failed: "Speech recognition failed. Check your connection and try again.",
};

function useSpeech(): Speech {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null | undefined>(undefined);
  const [canListen, setCanListen] = useState(false);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setCanListen(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    if (!("speechSynthesis" in window)) {
      setVoice(null);
      return;
    }
    const pick = () => {
      const vs = window.speechSynthesis.getVoices();
      const no = vs.filter((v) => /^(nb|no|nn)([-_]|$)/i.test(v.lang));
      // Prefer Bokmål, then a non-"compact" voice.
      no.sort((a, b) => Number(/^nb/i.test(b.lang)) - Number(/^nb/i.test(a.lang)) || Number(b.localService) - Number(a.localService));
      if (no.length) setVoice(no[0]);
      else if (vs.length) setVoice(null);
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    // Some browsers never fire voiceschanged when they have no voices at all.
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
      u.rate = slow ? 0.6 : 0.92;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    },
    [voice],
  );

  const stopRef = useRef<() => void>(() => {});
  /**
   * Listen to one take. It keeps listening through pauses mid-sentence: the take ends after
   * PAUSE_MS of quiet once something was said, when stopListening() is called, or at MAX_TAKE_MS.
   */
  const listen = useCallback((onHeard: (r: Heard) => void) => {
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return onHeard({ error: "failed" });
    const r = new Ctor();
    r.lang = "nb-NO";
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 5;
    let done = false;
    // One entry per recognized segment, each with the recognizer's alternatives.
    const segs: string[][] = [];
    const heard = (): Heard => {
      const parts = segs.filter((a) => a.length);
      if (!parts.length) return { error: "silence" };
      const n = Math.max(...parts.map((a) => a.length));
      const alts: string[] = [];
      for (let k = 0; k < n; k++) {
        const t = parts.map((a) => (a[k] ?? a[0]).trim()).join(" ").trim();
        if (t && !alts.includes(t)) alts.push(t);
      }
      return { alts };
    };
    let pause: ReturnType<typeof setTimeout> | undefined;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const finish = (h: Heard) => {
      if (done) return;
      done = true;
      clearTimeout(pause);
      timers.forEach(clearTimeout);
      stopRef.current = () => {};
      try {
        r.abort();
      } catch {
        /* ignore */
      }
      onHeard(h);
    };
    // Ask the recognizer to wrap up (it sends its last result, then ends); don't wait on it forever.
    const wrapUp = () => {
      if (done) return;
      try {
        r.stop();
      } catch {
        /* ignore */
      }
      timers.push(setTimeout(() => finish(heard()), 1500));
    };
    stopRef.current = wrapUp;
    timers.push(setTimeout(() => !segs.some((a) => a.length) && finish({ error: "silence" }), FIRST_WORD_MS));
    timers.push(setTimeout(wrapUp, MAX_TAKE_MS));
    r.onresult = (e) => {
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        const alts: string[] = [];
        for (let k = 0; res && k < res.length; k++) if (res[k]?.transcript?.trim()) alts.push(res[k].transcript);
        segs[i] = alts;
      }
      clearTimeout(pause);
      if (segs.some((a) => a.length)) pause = setTimeout(wrapUp, PAUSE_MS);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") return finish({ error: "denied" });
      if (e.error === "no-speech" || e.error === "aborted") return finish(heard());
      finish(segs.some((a) => a.length) ? heard() : { error: "failed" });
    };
    r.onend = () => finish(heard());
    try {
      r.start();
    } catch {
      finish({ error: "failed" });
    }
  }, []);
  const stopListening = useCallback(() => stopRef.current(), []);

  const hasVoice = voice === undefined ? null : !!voice;
  return useMemo(() => ({ hasVoice, speak, canListen, listen, stopListening }), [hasVoice, speak, canListen, listen, stopListening]);
}

/* ---------------- progress ---------------- */

function useProgress() {
  const [p, setP] = useState<E.Progress>(E.emptyProgress);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      setP(E.parseProgress(localStorage.getItem(STORE_KEY)));
    } catch {
      /* private mode: progress lives only in memory */
    }
    setLoaded(true);
  }, []);
  const update = useCallback((fn: (p: E.Progress) => E.Progress) => {
    setP((cur) => {
      const next = fn(cur);
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return { p, update, loaded };
}

const unitOf = new Map<string, Unit>(ALL_LESSONS.flatMap(({ unit, lesson }) => lesson.cards.map((c) => [c.no, unit] as const)));
const unitPools = new Map<string, E.Pools>(UNITS.map((u) => [u.id, E.poolsFrom(u.lessons.flatMap((l) => l.cards))]));
/** Cards from the daily lessons, so finished days show up in review like course phrases. */
const DAY_CARD_POOLS = new Map<string, E.Pools>();
const DAY_CARD_BY_NO = new Map<string, Card>();
for (const d of DAYS) {
  const cs = dayCards(d);
  const pools = E.poolsFrom(cs);
  for (const c of cs) if (!CARD_BY_NO.has(c.no) && !DAY_CARD_BY_NO.has(c.no)) (DAY_CARD_BY_NO.set(c.no, c), DAY_CARD_POOLS.set(c.no, pools));
}
const REVIEW_CARD = new Map<string, Card>([...CARD_BY_NO, ...DAY_CARD_BY_NO]);
const poolsForCard = (c: Card) => DAY_CARD_POOLS.get(c.no) ?? unitPools.get(unitOf.get(c.no)!.id)!;

/* ---------------- small UI bits ---------------- */

function PlayButton({ speech, text, size = "md" }: { speech: Speech; text: string; size?: "md" | "lg" }) {
  if (!speech.hasVoice) return null;
  const big = size === "lg";
  return (
    <span className="inline-flex gap-1.5 align-middle">
      <button
        type="button"
        onClick={() => speech.speak(text)}
        aria-label={`Play: ${text}`}
        className={`${big ? "w-12 h-12 text-xl" : "w-8 h-8 text-sm"} rounded-full bg-[var(--color-ink)] text-white hover:bg-[var(--color-accent)] transition-colors inline-flex items-center justify-center`}
      >
        ▶
      </button>
      <button
        type="button"
        onClick={() => speech.speak(text, true)}
        aria-label={`Play slowly: ${text}`}
        title="Slow"
        className={`${big ? "w-12 h-12 text-base" : "w-8 h-8 text-xs"} rounded-full border border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)] transition-colors inline-flex items-center justify-center`}
      >
        🐢
      </button>
    </span>
  );
}

const LEVEL_STYLE: Record<Level, string> = {
  safe: "bg-[#e3f4ec] text-[#11694d]",
  mild: "bg-[#fbf1d9] text-[#8a6410]",
  strong: "bg-[#fbe4dc] text-[#9a2f12]",
};

function LevelBadge({ level }: { level?: Level }) {
  if (!level) return null;
  return (
    <span className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${LEVEL_STYLE[level]}`}>
      {LEVEL_LABEL[level]}
    </span>
  );
}

const ROLE: Record<E.MapRole, { label: string; cls: string }> = {
  X: { label: "slot 1", cls: "bg-[#ddf3e8] text-[#11694d] border-[#9bd8bb]" },
  S: { label: "subject", cls: "bg-[#dfe8ff] text-[#1d3f99] border-[#a9bff5]" },
  V: { label: "verb", cls: "bg-[#ece6ff] text-[#4628B8] border-[#c4b5f5]" },
  N: { label: "ikke", cls: "bg-[#fde2dc] text-[#9a2f12] border-[#f1b3a3]" },
  C: { label: "linking word", cls: "bg-[#fbf1d9] text-[#7a5a10] border-[#e8cf8f]" },
  K: { label: "joins · no slot", cls: "bg-white text-[#7a5a10] border-[#e8cf8f] border-dashed" },
  R: { label: "rest", cls: "bg-[#f1efeb] text-[#555] border-[#ddd8cf]" },
  O: { label: "object", cls: "bg-[#fff1d6] text-[#8a5200] border-[#f4c97a]" },
  M: { label: "modal", cls: "bg-[#f3e8ff] text-[#6b21a8] border-[#d8b4fe]" },
};

const KIND_STYLE: Record<P.Kind, string> = {
  who: "bg-[#dfe8ff] border-[#a9bff5] text-[#1d3f99]",
  doing: "bg-[#ece6ff] border-[#c4b5f5] text-[#4628B8]",
  what: "bg-[#fbf1d9] border-[#e8cf8f] text-[#7a5a10]",
  where: "bg-[#ddf3e8] border-[#9bd8bb] text-[#11694d]",
  when: "bg-[#dff4f7] border-[#9fd6df] text-[#16606d]",
  describe: "bg-[#fde7f1] border-[#f2b4cf] text-[#9b1f5a]",
  not: "bg-[#fde2dc] border-[#f1b3a3] text-[#9a2f12]",
  ask: "bg-[#fff1d6] border-[#f4c97a] text-[#8a5200]",
  link: "bg-white border-[#ddd8cf] text-[#555]",
};

/**
 * A sentence as a row of picture tiles: each word with an icon, its English meaning, and its job
 * (who, doing, what…), so you can see who is in the sentence, what they're doing, and to what.
 */
export function PictureStrip({ text, size = "lg" }: { text: string; size?: "md" | "lg" }) {
  const words = P.strip(text);
  if (!words.some((w) => w.gloss)) return null;
  const big = size === "lg";
  return (
    <div className="flex flex-wrap items-stretch justify-center gap-2 md:gap-3" data-testid="picture-strip" aria-label="Picture breakdown">
      {words.map((w, k) => (
        <span
          key={k}
          data-kind={w.gloss?.kind ?? "unknown"}
          className={`flex flex-col items-center justify-start rounded-xl border px-2.5 py-2 ${big ? "min-w-[64px] md:min-w-[92px] xl:min-w-[110px] md:px-3.5 md:py-3" : "min-w-[56px] md:min-w-[76px]"} ${
            w.gloss ? KIND_STYLE[w.gloss.kind] : "bg-white/60 border-dashed border-[#ddd8cf] text-[#777]"
          }`}
        >
          <span aria-hidden className={big ? "text-[26px] md:text-[40px] xl:text-[48px] leading-none" : "text-[22px] md:text-[30px] leading-none"}>
            {w.gloss?.icon ?? "·"}
          </span>
          <span lang="nb" className={`font-medium mt-1.5 ${big ? "text-[15px] md:text-xl xl:text-2xl" : "text-[14px] md:text-lg"}`}>
            {w.text.replace(/[.,!?]+$/, "")}
          </span>
          {w.gloss && (
            <>
              <span className={`text-[var(--color-ink-soft)] leading-tight text-center ${big ? "text-[11px] md:text-sm" : "text-[11px] md:text-[13px]"}`}>{w.gloss.en}</span>
              <span className="font-mono text-[9px] md:text-[10px] uppercase tracking-wider mt-1 opacity-80">{P.KIND_LABEL[w.gloss.kind]}</span>
            </>
          )}
        </span>
      ))}
    </div>
  );
}

/**
 * A sentence broken into coloured, labelled chunks, so word order is something you can see.
 * Main clauses get slot numbers (the first element is 1, the verb is 2); a sub-clause that opens
 * the sentence is boxed as slot 1, since the whole clause fills it.
 */
export function SentenceMap({ map }: { map: string }) {
  let chunks: E.MapChunk[];
  try {
    chunks = E.parseMap(map);
  } catch {
    return null;
  }
  // Split into clauses at the "|" separators.
  const clauses: { text: string; role: E.MapRole }[][] = [[]];
  for (const c of chunks) {
    if ("sep" in c) clauses.push([]);
    else clauses[clauses.length - 1].push(c);
  }
  const isSub = (cl: { role: E.MapRole }[]) => cl[0]?.role === "C";
  const chip = (c: { text: string; role: E.MapRole }, label: string, k: number) => (
    <span key={k} className="flex flex-col items-center gap-0.5">
      <span className={`px-2 py-1 md:px-3 md:py-1.5 rounded-md border text-[15px] md:text-xl xl:text-2xl leading-tight ${ROLE[c.role].cls}`} lang="nb">
        {c.text}
      </span>
      <span className="font-mono text-[9px] md:text-[11px] uppercase tracking-wider text-[var(--color-muted)] whitespace-nowrap">{label}</span>
    </span>
  );
  return (
    <div className="flex flex-wrap items-start gap-1.5 md:gap-2.5 justify-center" data-testid="sentence-map" aria-label="Sentence structure">
      {clauses.map((cl, ci) => {
        const fronted = isSub(cl) && ci === 0 && clauses.length > 1 && !isSub(clauses[1]);
        // In a main clause the first element is slot 1, and the finite verb is slot 2.
        // After a fronted sub-clause, that sub-clause is slot 1, so the main clause opens on its verb.
        const main = !isSub(cl);
        const afterFronted = main && ci === 1 && isSub(clauses[0]);
        // og/men/så at the start of a main clause sit outside the slots, so count from after them.
        const lead = cl.findIndex((c) => c.role !== "K");
        const labelled = cl.map((c, k) => {
          let label = ROLE[c.role].label;
          const pos = k - lead;
          if (main && pos >= 0) {
            if (afterFronted && pos === 0 && (c.role === "V" || c.role === "M")) label = `${ROLE[c.role].label} · 2`;
            else if (!afterFronted && pos === 0) label = `${label} · 1`;
            else if (!afterFronted && pos === 1 && (c.role === "V" || c.role === "M")) label = `${ROLE[c.role].label} · 2`;
          }
          return chip(c, label, k);
        });
        return (
          <span key={ci} className="contents">
            {ci > 0 && <span className="self-stretch w-px bg-[var(--color-line-strong)] mx-1.5" title="new clause" aria-label="new clause" />}
            {fronted ? (
              <span className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-[#9bd8bb] px-1.5 pt-1.5 pb-1" data-testid="fronted">
                <span className="flex flex-wrap gap-1.5 justify-center">{labelled}</span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-[#11694d]">whole clause = slot 1</span>
              </span>
            ) : (
              labelled
            )}
          </span>
        );
      })}
    </div>
  );
}

/** A dialogue card's prompt: what the other person says to you, with audio. */
function CueLine({ speech, card }: { speech: Speech; card: Card }) {
  if (!card.cue) return null;
  return (
    <div className="inline-flex flex-col items-center gap-2" data-testid="cue">
      <div className="flex items-center gap-3 rounded-2xl rounded-bl-sm bg-[var(--color-cream)] px-5 py-3">
        <span className="text-lg" aria-hidden>
          💬
        </span>
        <span className="serif-display text-[24px] md:text-[28px] leading-tight text-left" lang="nb">
          {card.cue}
        </span>
        <PlayButton speech={speech} text={card.cue} />
      </div>
      {card.cueEn && <span className="text-sm text-[var(--color-muted)]">{card.cueEn}</span>}
    </div>
  );
}

/** The recognizer alternative closest to the card, to show the learner what was heard. */
function bestAlt(alts: string[], card: Card): string {
  return alts.reduce((b, a) => (E.spokenScore(a, card) > E.spokenScore(b, card) ? a : b), alts[0] ?? "");
}

/** What to remember when the right words came out in the wrong order. */
function orderHint(card: Card): string {
  return /\bikke\b/i.test(card.no) ? "Check where 'ikke' goes." : "Remember: the verb comes second.";
}

function SayIt({ speech, card }: { speech: Speech; card: Card }) {
  const [state, setState] = useState<"idle" | "listening" | { heard: string; score: number } | { error: string }>("idle");
  useEffect(() => setState("idle"), [card]);
  if (!speech.canListen) return null;
  const go = () => {
    setState("listening");
    speech.listen((h) => {
      if ("error" in h) return setState({ error: HEARD_ERROR[h.error] });
      const score = E.spokenScore(h.alts, card);
      setState({ heard: bestAlt(h.alts, card), score });
    });
  };
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3 justify-center">
      <button
        type="button"
        onClick={state === "listening" ? speech.stopListening : go}
        className="px-4 py-2 rounded-full border border-[var(--color-line-strong)] bg-white text-sm hover:border-[var(--color-ink)]"
      >
        {state === "listening" ? "✋ Done" : "🎙️ Say it"}
      </button>
      {typeof state === "object" && "heard" in state && (
        <span className="text-sm">
          {state.score >= E.SPEAK_PASS ? "✅ Bra!" : state.score >= 0.6 ? "🟡 Close." : "🔁 Try again."}{" "}
          <span className="text-[var(--color-muted)]">Heard: “{state.heard || "…"}”</span>
        </span>
      )}
      {typeof state === "object" && "error" in state && <span className="text-sm text-[var(--color-muted)]">{state.error}</span>}
    </div>
  );
}

/* ---------------- session (a lesson or a review) ---------------- */

type Item = { step: E.Step; retry: number };
type Feedback = { right: boolean; verdict?: E.Verdict["kind"]; picked?: string; heard?: string; order?: boolean };
/** A speaking step in progress: attempts used, and what the last attempt heard. */
type Spk = { tries: number; listening: boolean; heard?: string; score?: number; error?: string; order?: boolean };

type Summary = { title: string; questions: number; firstTry: number; missed: Card[]; lessonId?: string };

function Session({
  title,
  steps,
  speech,
  onAnswer,
  onDone,
  onQuit,
  lessonId,
}: {
  title: string;
  steps: E.Step[];
  speech: Speech;
  onAnswer: (card: Card, right: boolean) => void;
  onDone: (s: Summary) => void;
  onQuit: () => void;
  lessonId?: string;
}) {
  const [queue, setQueue] = useState<Item[]>(() => steps.map((step) => ({ step, retry: 0 })));
  const [i, setI] = useState(0);
  const [fb, setFb] = useState<Feedback | null>(null);
  const [typed, setTyped] = useState("");
  const [built, setBuilt] = useState<number[]>([]);
  const [spk, setSpk] = useState<Spk>({ tries: 0, listening: false });
  const stepId = useRef(0);
  const stats = useRef({ questions: 0, firstTry: 0, missed: new Map<string, Card>() });
  const inputRef = useRef<HTMLInputElement>(null);
  const speechRef = useRef(speech);
  speechRef.current = speech;

  const item = queue[i];
  const step = item?.step;
  const listenMode = step?.kind === "listen" && speech.hasVoice;
  const total = queue.length;

  // Reset per-step input; autoplay intros and listening steps.
  useEffect(() => {
    setTyped("");
    setBuilt([]);
    setFb(null);
    setSpk({ tries: 0, listening: false });
    stepId.current++;
    if (!step) return;
    const sp = speechRef.current;
    if (step.card.cue && (step.kind === "respond" || step.kind === "speak")) {
      const cue = step.card.cue;
      const t = setTimeout(() => sp.speak(cue), 250);
      return () => clearTimeout(t);
    }
    if (step.kind === "intro" || step.kind === "pickEn" || (step.kind === "listen" && sp.hasVoice)) {
      const t = setTimeout(() => sp.speak(step.card.no), 250);
      return () => clearTimeout(t);
    }
    if (step.kind === "type") setTimeout(() => inputRef.current?.focus(), 50);
  }, [i, step]);

  const answer = useCallback(
    (right: boolean, extra: Omit<Feedback, "right"> = {}) => {
      if (!step || fb) return;
      setFb({ right, ...extra });
      if (item.retry === 0) {
        stats.current.questions++;
        if (right) stats.current.firstTry++;
      }
      if (!right) {
        stats.current.missed.set(step.card.no, step.card);
        if (item.retry < E.MAX_RETRIES) setQueue((q) => [...q, { step: item.step, retry: item.retry + 1 }]);
      }
      onAnswer(step.card, right);
      // A first-try miss on a card tagged with grammar rules counts against those rules, like a tutor correction.
      if (!right && item.retry === 0) for (const r of step.card.rule_ids ?? []) noteTutorMiss(r);
      if (right) speech.speak(step.card.no);
    },
    [step, fb, item, onAnswer, speech],
  );

  /** Listen once. A good match is right straight away; after the last try a miss is marked wrong. */
  const speakNow = useCallback(() => {
    if (!step || step.kind !== "speak" || fb || spk.listening) return;
    const id = stepId.current;
    setSpk((s) => ({ ...s, listening: true, error: undefined }));
    speech.listen((h) => {
      if (id !== stepId.current) return; // the learner moved on while we were listening
      if ("error" in h) return setSpk((s) => ({ ...s, listening: false, error: HEARD_ERROR[h.error] }));
      const score = E.spokenScore(h.alts, step.card);
      const heard = bestAlt(h.alts, step.card);
      const tries = spk.tries + 1;
      const order = E.wordOrderSlip(h.alts, step.card);
      setSpk({ tries, listening: false, heard, score, order });
      if (score >= E.SPEAK_PASS && !order) answer(true, { heard });
      else if (tries >= E.SPEAK_TRIES) answer(false, { heard, order });
    });
  }, [step, fb, spk, speech, answer]);

  /** No mic right now: this and every later speaking step in the session become typing steps, ungraded until answered. */
  const cantSpeak = useCallback(() => {
    setQueue((q) => q.map((it, k) => (k >= i && it.step.kind === "speak" ? { ...it, step: { kind: "type", card: it.step.card } } : it)));
  }, [i]);

  const next = useCallback(() => {
    if (i + 1 >= queue.length) {
      const s = stats.current;
      onDone({ title, questions: s.questions, firstTry: s.firstTry, missed: [...s.missed.values()], lessonId });
    } else setI(i + 1);
  }, [i, queue.length, onDone, title, lessonId]);

  const options: string[] = !step
    ? []
    : step.kind === "pickNo" || step.kind === "respond"
      ? step.options
      : step.kind === "pickEn"
        ? step.options
        : step.kind === "listen"
          ? listenMode
            ? step.options
            : step.fallback
          : [];
  const optionAnswer = !step ? "" : step.kind === "pickEn" || (step.kind === "listen" && !listenMode) ? step.card.en : step.card.no;

  const pick = useCallback((o: string) => answer(E.normalize(o) === E.normalize(optionAnswer), { picked: o }), [answer, optionAnswer]);

  const checkTyped = useCallback(() => {
    if (!step || !typed.trim()) return;
    const v = E.checkTyped(typed, step.card);
    answer(v.kind === "correct" || v.kind === "letters", { verdict: v.kind });
  }, [step, typed, answer]);

  const checkBuilt = useCallback(() => {
    if (!step || step.kind !== "build" || !built.length) return;
    answer(E.checkBuilt(built.map((k) => step.tiles[k]), step.card));
  }, [step, built, answer]);

  // Keyboard: Enter to check / continue, 1–4 to pick an option.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!step) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (fb || step.kind === "intro") return next();
        if (step.kind === "type") return checkTyped();
        if (step.kind === "build") return checkBuilt();
        if (step.kind === "speak") return spk.listening ? speech.stopListening() : speakNow();
      }
      if (!fb && options.length && /^[1-4]$/.test(e.key) && document.activeElement?.tagName !== "INPUT") {
        const o = options[Number(e.key) - 1];
        if (o) pick(o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, fb, next, checkTyped, checkBuilt, speakNow, options, pick, spk.listening, speech]);

  if (!step) return null;
  const card = step.card;

  const prompt = (() => {
    switch (step.kind) {
      case "intro":
        return "New";
      case "pickNo":
        return "How do you say it in Norwegian?";
      case "pickEn":
        return "What does this mean?";
      case "listen":
        return listenMode ? "What did you hear?" : "What does this mean?";
      case "type":
        return "Type it in Norwegian";
      case "build":
        return "Build the sentence";
      case "speak":
        return card.cue ? "Reply out loud in Norwegian" : "Say it out loud in Norwegian";
      case "respond":
        return "How do you reply?";
    }
  })();

  return (
    <div className="max-w-2xl lg:max-w-4xl xl:max-w-5xl mx-auto" data-testid="session" data-step={step.kind} data-card={card.no}>
      <div className="flex items-center gap-4 mb-6">
        <button type="button" onClick={onQuit} className="text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)]" aria-label="Quit">
          ✕
        </button>
        <div className="flex-1 h-2 rounded-full bg-[var(--color-line-strong)] overflow-hidden">
          <div className="h-full bg-[var(--color-accent)] transition-all duration-300" style={{ width: `${(i / total) * 100}%` }} />
        </div>
        <span className="font-mono text-xs text-[var(--color-muted)] tabular-nums">
          {i + 1}/{total}
        </span>
      </div>

      <div className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-6 md:p-10 min-h-[360px] flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)]">
            {item.retry > 0 ? "Again · " : ""}
            {prompt}
          </p>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-mute-2)]">{title}</span>
        </div>

        {step.kind === "intro" && (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            {card.cue && (
              <div className="mb-5">
                <CueLine speech={speech} card={card} />
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-muted)] mt-4">You reply</p>
              </div>
            )}
            <div className="flex items-center gap-3 mb-3 flex-wrap justify-center">
              <h2 className="serif-display text-[34px] md:text-[44px] xl:text-[56px] leading-tight" lang="nb">
                {card.no}
              </h2>
            </div>
            <PlayButton speech={speech} text={card.no} />
            <p className="text-lg md:text-xl mt-4">{card.en}</p>
            <div className="mt-5 w-full">
              <PictureStrip text={card.no} />
            </div>
            {card.map && (
              <div className="mt-5">
                <p className="font-mono text-[10px] md:text-xs uppercase tracking-wider text-[var(--color-muted)] mb-2">Word order</p>
                <SentenceMap map={card.map} />
              </div>
            )}
            {card.std && (
              <p className="text-sm mt-1 text-[var(--color-muted)]">
                Bokmål: <span lang="nb">{card.std}</span>
              </p>
            )}
            {card.level && (
              <div className="mt-3">
                <LevelBadge level={card.level} />
              </div>
            )}
            {card.note && <p className="mt-5 text-sm md:text-base text-[var(--color-ink-soft)] max-w-md md:max-w-xl leading-relaxed bg-[var(--color-cream)] rounded-lg px-4 py-3">💡 {card.note}</p>}
            <SayIt speech={speech} card={card} />
          </div>
        )}

        {(step.kind === "pickNo" || step.kind === "pickEn" || step.kind === "listen" || step.kind === "respond") && (
          <div className="flex-1 flex flex-col">
            <div className="text-center mb-8">
              {step.kind === "respond" && <CueLine speech={speech} card={card} />}
              {step.kind === "pickNo" && <h2 className="serif-display text-[28px] md:text-[34px] leading-tight">{card.en}</h2>}
              {(step.kind === "pickEn" || (step.kind === "listen" && !listenMode)) && (
                <div className="flex flex-col items-center gap-3">
                  <h2 className="serif-display text-[28px] md:text-[34px] leading-tight" lang="nb">
                    {card.no}
                  </h2>
                  <PlayButton speech={speech} text={card.no} />
                </div>
              )}
              {listenMode && (
                <div className="flex justify-center">
                  <PlayButton speech={speech} text={card.no} size="lg" />
                </div>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {options.map((o, k) => {
                const isAns = E.normalize(o) === E.normalize(optionAnswer);
                const state = fb ? (isAns ? "ans" : fb.picked === o ? "bad" : "dim") : "idle";
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={!!fb}
                    onClick={() => pick(o)}
                    data-option={o}
                    lang={step.kind === "pickEn" || (step.kind === "listen" && !listenMode) ? "en" : "nb"}
                    className={`text-left px-4 py-3.5 rounded-xl border-2 transition-colors flex gap-3 items-baseline ${
                      state === "ans"
                        ? "border-[var(--color-good)] bg-[#e3f4ec]"
                        : state === "bad"
                          ? "border-[var(--color-bad)] bg-[#fbe4dc]"
                          : state === "dim"
                            ? "border-[var(--color-line)] opacity-50"
                            : "border-[var(--color-line-strong)] hover:border-[var(--color-ink)]"
                    }`}
                  >
                    <span className="font-mono text-[11px] text-[var(--color-mute-2)]">{k + 1}</span>
                    <span>{o}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step.kind === "type" && (
          <div className="flex-1 flex flex-col">
            <h2 className="serif-display text-[28px] md:text-[34px] leading-tight text-center mb-8">{card.en}</h2>
            <input
              ref={inputRef}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={!!fb}
              lang="nb"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="Skriv på norsk…"
              aria-label="Your answer in Norwegian"
              className="w-full text-xl px-4 py-3.5 rounded-xl border-2 border-[var(--color-line-strong)] focus:border-[var(--color-ink)] outline-none bg-white"
            />
            <div className="flex gap-2 mt-3">
              {["æ", "ø", "å"].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  disabled={!!fb}
                  onClick={() => {
                    setTyped((t) => t + ch);
                    inputRef.current?.focus();
                  }}
                  className="w-11 h-11 rounded-lg border border-[var(--color-line-strong)] bg-white text-lg hover:border-[var(--color-ink)]"
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>
        )}

        {step.kind === "speak" && (
          <div className="flex-1 flex flex-col items-center text-center" data-testid="speak">
            {card.cue ? (
              <div className="mb-8">
                <CueLine speech={speech} card={card} />
                <p className="text-sm text-[var(--color-muted)] mt-3">Hint: {card.en}</p>
              </div>
            ) : (
              <h2 className="serif-display text-[28px] md:text-[34px] leading-tight mb-8">{card.en}</h2>
            )}
            <button
              type="button"
              onClick={spk.listening ? speech.stopListening : speakNow}
              disabled={!!fb}
              aria-label={spk.listening ? "Done speaking" : "Tap and speak"}
              data-testid="mic"
              className={`w-20 h-20 rounded-full text-3xl inline-flex items-center justify-center transition-colors ${
                spk.listening ? "bg-[var(--color-bad)] text-white animate-pulse" : "bg-[var(--color-ink)] text-white hover:bg-[var(--color-accent)]"
              } disabled:cursor-default`}
            >
              {spk.listening ? "✋" : "🎙️"}
            </button>
            <p className="text-sm text-[var(--color-muted)] mt-3 min-h-[1.25rem]">
              {spk.listening ? "Listening. Take your time; pauses are fine. Tap ✋ when you're done." : fb ? "" : spk.tries ? `Try ${spk.tries + 1} of ${E.SPEAK_TRIES}` : "Tap the mic (or press Enter) and say it"}
            </p>
            {!fb && spk.heard !== undefined && spk.score !== undefined && (
              <p className="text-sm mt-2" data-testid="heard">
                {spk.score >= 0.6 ? "🟡 Close" : "🔁 Not quite"}. Heard: <span lang="nb">“{spk.heard}”</span>
              </p>
            )}
            {!fb && spk.order && (
              <p className="text-sm mt-2 max-w-sm text-[var(--color-ink-soft)]" data-testid="order-hint">
                ↔️ Right words, wrong order. {orderHint(card)}
              </p>
            )}
            {!fb && spk.error && <p className="text-sm mt-2 text-[var(--color-bad)]">{spk.error}</p>}
            {!fb && (
              <button type="button" onClick={cantSpeak} className="mt-auto pt-6 text-xs underline text-[var(--color-muted)] hover:text-[var(--color-ink)]" data-testid="cant-speak">
                Can&apos;t speak now
              </button>
            )}
          </div>
        )}

        {step.kind === "build" && (
          <div className="flex-1 flex flex-col">
            <h2 className="serif-display text-[26px] md:text-[32px] leading-tight text-center mb-6">{card.en}</h2>
            <div className="min-h-[60px] border-b-2 border-[var(--color-line-strong)] pb-3 mb-5 flex flex-wrap gap-2" data-testid="built">
              {built.map((k, pos) => (
                <button
                  key={`${k}-${pos}`}
                  type="button"
                  disabled={!!fb}
                  onClick={() => setBuilt((b) => b.filter((_, j) => j !== pos))}
                  className="px-3 py-2 rounded-lg bg-[var(--color-ink)] text-white"
                  lang="nb"
                >
                  {step.tiles[k]}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2" data-testid="tiles">
              {step.tiles.map((t, k) => (
                <button
                  key={k}
                  type="button"
                  disabled={!!fb || built.includes(k)}
                  onClick={() => setBuilt((b) => [...b, k])}
                  data-tile={t}
                  className={`px-3 py-2 rounded-lg border border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)] ${built.includes(k) ? "opacity-25" : ""}`}
                  lang="nb"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* footer: check / feedback */}
      <div
        className={`mt-4 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-4 ${
          !fb ? "" : fb.right ? "bg-[#e3f4ec]" : "bg-[#fbe4dc]"
        }`}
        data-testid="feedback"
        data-right={fb ? String(fb.right) : ""}
      >
        <div className="flex-1 min-h-[1.5rem]">
          {fb && fb.right && (
            <>
              <p className="font-semibold text-[var(--color-good)]">{["Riktig!", "Bra!", "Supert!", "Helt rett!"][i % 4]}</p>
              {fb.verdict === "letters" && (
                <p className="text-sm mt-1">
                  Watch the letters: <span lang="nb" className="font-semibold">{card.no}</span>
                </p>
              )}
              <p className="text-sm mt-1 text-[var(--color-ink-soft)]">
                <span lang="nb">{card.no}</span> = {card.en}
              </p>
              {fb.heard && <p className="text-xs mt-1 text-[var(--color-muted)]">Heard: “{fb.heard}”</p>}
            </>
          )}
          {fb && !fb.right && (
            <>
              <p className="font-semibold text-[var(--color-bad)]">{fb.verdict === "typo" ? "So close, one letter off." : "Not quite."}</p>
              {fb.heard !== undefined && (
                <p className="text-xs mt-1 text-[var(--color-muted)]">
                  Heard: “{fb.heard || "…"}”. {fb.order ? `Right words, wrong order. ${orderHint(card)}` : "Listen and try copying the rhythm."}
                </p>
              )}
              <p className="text-sm mt-1">
                <span lang="nb" className="font-semibold">
                  {card.no}
                </span>{" "}
                = {card.en}
              </p>
              {card.std && (
                <p className="text-sm mt-1 text-[var(--color-ink-soft)]">
                  Bokmål: <span lang="nb">{card.std}</span>
                </p>
              )}
              {card.map && (
                <div className="mt-2 flex">
                  <SentenceMap map={card.map} />
                </div>
              )}
              {card.note && <p className="text-sm mt-1 text-[var(--color-ink-soft)]">💡 {card.note}</p>}
              {item.retry < E.MAX_RETRIES && <p className="text-xs mt-2 text-[var(--color-muted)]">This one will come back before the end.</p>}
            </>
          )}
        </div>
        {step.kind === "intro" || fb ? (
          <button
            type="button"
            onClick={next}
            className="px-7 py-3 rounded-full bg-[var(--color-ink)] text-white font-medium hover:bg-[var(--color-accent)] transition-colors"
            data-testid="continue"
          >
            Continue
          </button>
        ) : step.kind === "type" || step.kind === "build" ? (
          <button
            type="button"
            onClick={step.kind === "type" ? checkTyped : checkBuilt}
            disabled={step.kind === "type" ? !typed.trim() : !built.length}
            className="px-7 py-3 rounded-full bg-[var(--color-ink)] text-white font-medium hover:bg-[var(--color-accent)] transition-colors disabled:opacity-40"
            data-testid="check"
          >
            Check
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- results ---------------- */

function Results({ s, speech, onHome, onAgain }: { s: Summary; speech: Speech; onHome: () => void; onAgain: () => void }) {
  const pct = s.questions ? Math.round((s.firstTry / s.questions) * 100) : 100;
  return (
    <div className="max-w-2xl mx-auto rounded-2xl border border-[var(--color-line-strong)] bg-white p-8 md:p-10 text-center" data-testid="results">
      <p className="text-5xl mb-4">{pct >= 90 ? "🏆" : pct >= 70 ? "🎉" : "💪"}</p>
      <h2 className="serif-display text-[36px] leading-tight mb-2">{pct >= 90 ? "Strålende!" : pct >= 70 ? "Godt jobbet!" : "Øvelse gjør mester."}</h2>
      <p className="text-sm text-[var(--color-muted)] mb-6">
        {s.title} · <span data-testid="score">{pct}%</span> right first time ({s.firstTry}/{s.questions})
      </p>
      {s.missed.length > 0 && (
        <div className="text-left bg-[var(--color-cream)] rounded-xl p-5 mb-6">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-3">Worth another look. These are first in your review queue.</p>
          <ul className="space-y-2">
            {s.missed.map((c) => (
              <li key={c.no} className="flex items-center gap-3">
                <PlayButton speech={speech} text={c.no} />
                <span lang="nb" className="font-medium">
                  {c.no}
                </span>
                <span className="text-sm text-[var(--color-muted)]">{c.en}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex gap-3 justify-center flex-wrap">
        <button type="button" onClick={onAgain} className="px-6 py-3 rounded-full border border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)]">
          Practice again
        </button>
        <button type="button" onClick={onHome} className="px-6 py-3 rounded-full bg-[var(--color-ink)] text-white hover:bg-[var(--color-accent)]" data-testid="home">
          Back to the course
        </button>
      </div>
    </div>
  );
}

/* ---------------- before a lesson: what's happening, examples, then exercises ---------------- */

function Brief({ unit, lesson, speech, onStart, onBack }: { unit: Unit; lesson: Lesson; speech: Speech; onStart: () => void; onBack: () => void }) {
  const points = E.tipPoints(lesson.tip);
  const examples = E.briefExamples(lesson);
  return (
    <div className="max-w-2xl lg:max-w-5xl mx-auto" data-testid="brief">
      <button type="button" onClick={onBack} className="text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)] mb-5">
        ← Back to the course
      </button>
      <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)]">
        {unit.stage} · {unit.en}
      </p>
      <h2 className="serif-display text-[32px] md:text-[40px] xl:text-[52px] leading-tight mt-2">{lesson.en}</h2>
      <p className="text-sm text-[var(--color-muted)] italic" lang="nb">
        {lesson.title}
      </p>

      <div className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-6 md:p-8 mt-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-4">What's happening</p>
        <ol className="space-y-3" data-testid="brief-points">
          {points.map((pt, k) => (
            <li key={k} className="flex gap-3 md:gap-4 text-[15px] md:text-lg xl:text-xl leading-relaxed">
              <span className="shrink-0 w-6 h-6 md:w-8 md:h-8 rounded-full bg-[var(--color-cream)] text-xs md:text-sm font-mono flex items-center justify-center mt-0.5">{k + 1}</span>
              <span>{pt}</span>
            </li>
          ))}
        </ol>

        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mt-8 mb-4">Examples</p>
        <ul className="space-y-3" data-testid="brief-examples">
          {examples.map((c) => (
            <li key={c.no} className="rounded-xl bg-[var(--color-cream)] px-4 py-3 md:px-6 md:py-5">
              {c.cue && (
                <p className="text-sm md:text-base text-[var(--color-muted)] mb-1">
                  They say: <span lang="nb">“{c.cue}”</span>
                </p>
              )}
              <div className="flex items-center gap-3 flex-wrap">
                <PlayButton speech={speech} text={c.no} />
                <span lang="nb" className="font-medium md:text-2xl">
                  {c.no}
                </span>
                <span className="text-sm md:text-lg text-[var(--color-muted)]">{c.en}</span>
              </div>
              <div className="mt-4">
                <PictureStrip text={c.no} />
              </div>
              {c.map && (
                <div className="mt-4 flex justify-center">
                  <SentenceMap map={c.map} />
                </div>
              )}
              {c.note && <p className="text-xs md:text-base text-[var(--color-ink-soft)] mt-3">💡 {c.note}</p>}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onStart}
          data-testid="start-exercises"
          className="px-7 py-3 rounded-full bg-[var(--color-ink)] text-white font-medium hover:bg-[var(--color-accent)]"
        >
          Start the exercises →
        </button>
      </div>
    </div>
  );
}

/* ---------------- primer: read this first ---------------- */

function PrimerPanel({ unit, speech, onPractice }: { unit: Unit; speech: Speech; onPractice: () => void }) {
  const pr = unit.primer!;
  return (
    <div className="rounded-xl border border-[var(--color-line-strong)] bg-white p-5 md:p-7 mb-5" data-testid="primer">
      <p className="text-sm text-[var(--color-ink-soft)] leading-relaxed">{pr.intro}</p>
      <div className="mt-6 space-y-6">
        {pr.grammar.map((g) => (
          <section key={g.title}>
            <h4 className="font-medium mb-1.5 md:text-xl">{g.title}</h4>
            <p className="text-sm md:text-base xl:text-lg text-[var(--color-ink-soft)] leading-relaxed">{g.body}</p>
            {g.examples.length > 0 && (
              <ul className="mt-3 space-y-3">
                {g.examples.map((ex) => (
                  <li key={ex.no} className="rounded-lg bg-[var(--color-cream)] px-4 py-3">
                    <div className="flex items-center gap-3 flex-wrap">
                      <PlayButton speech={speech} text={ex.no} />
                      <span lang="nb" className="font-medium md:text-xl">
                        {ex.no}
                      </span>
                      <span className="text-sm md:text-base text-[var(--color-muted)]">{ex.en}</span>
                    </div>
                    <div className="mt-3">
                      <PictureStrip text={ex.no} size="md" />
                    </div>
                    {ex.map && (
                      <div className="mt-3 flex">
                        <SentenceMap map={ex.map} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      <h4 className="font-medium mt-8 mb-2">Words for this unit</h4>
      <ul className="divide-y divide-[var(--color-line)] border-y border-[var(--color-line)]" data-testid="primer-words">
        {pr.words.map((w) => (
          <li key={w.no} className="py-2.5 flex items-start gap-3">
            <div className="pt-0.5">
              <PlayButton speech={speech} text={w.no} />
            </div>
            <div className="flex-1 min-w-0 grid sm:grid-cols-2 gap-x-4">
              <span>
                <span lang="nb" className="font-medium">
                  {w.no}
                </span>
                {w.forms && (
                  <span className="block text-xs text-[var(--color-muted)]" lang="nb">
                    {w.forms}
                  </span>
                )}
              </span>
              <span className="text-sm text-[var(--color-ink-soft)]">
                {w.en}
                {w.note && <span className="block text-xs text-[var(--color-muted)]">{w.note}</span>}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onPractice}
        data-testid="practice-words"
        className="mt-5 px-5 py-2.5 rounded-full text-sm font-medium bg-[var(--color-ink)] text-white hover:bg-[var(--color-accent)]"
      >
        Practice these {pr.words.length} words
      </button>
    </div>
  );
}

/* ---------------- phrasebook ---------------- */

function Phrasebook({ speech }: { speech: Speech }) {
  const [q, setQ] = useState("");
  const [slangOnly, setSlangOnly] = useState(false);
  const n = E.normalize(q);
  const fn = E.foldNordic(n);
  const match = (c: Card) =>
    (!slangOnly || !!c.level) &&
    (!n || E.foldNordic(E.normalize(c.no)).includes(fn) || E.normalize(c.en).includes(n) || (c.alt ?? []).some((a) => E.foldNordic(E.normalize(a)).includes(fn)));
  const groups = ALL_LESSONS.map(({ unit, lesson }) => ({ unit, lesson, cards: lesson.cards.filter(match) })).filter((g) => g.cards.length);
  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search Norwegian or English…"
          aria-label="Search the phrasebook"
          className="flex-1 px-4 py-3 rounded-xl border border-[var(--color-line-strong)] bg-white outline-none focus:border-[var(--color-ink)]"
        />
        <button
          type="button"
          onClick={() => setSlangOnly((s) => !s)}
          className={`px-4 py-3 rounded-xl border text-sm ${slangOnly ? "bg-[var(--color-ink)] text-white border-[var(--color-ink)]" : "bg-white border-[var(--color-line-strong)]"}`}
        >
          Slang only
        </button>
      </div>
      {!groups.length && <p className="text-[var(--color-muted)]">Nothing matches “{q}”.</p>}
      <div className="space-y-10">
        {groups.map(({ unit, lesson, cards }) => (
          <section key={lesson.id}>
            <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-3">
              {unit.emoji} {unit.en} · {lesson.en}
            </p>
            <ul className="divide-y divide-[var(--color-line)] rounded-xl border border-[var(--color-line-strong)] bg-white">
              {cards.map((c) => (
                <li key={c.no} className="px-4 py-3 flex items-start gap-3">
                  <div className="pt-0.5">
                    <PlayButton speech={speech} text={c.no} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span lang="nb" className="font-medium">
                        {c.no}
                      </span>
                      <LevelBadge level={c.level} />
                    </div>
                    <p className="text-sm text-[var(--color-muted)]">{c.en}</p>
                    {c.std && (
                      <p className="text-xs text-[var(--color-muted)] mt-1">
                        Bokmål: <span lang="nb">{c.std}</span>
                      </p>
                    )}
                    {c.cue && (
                      <p className="text-xs text-[var(--color-muted)] mt-1">
                        Reply to: <span lang="nb">“{c.cue}”</span>
                        {c.cueEn ? ` (${c.cueEn})` : ""}
                      </p>
                    )}
                    {c.note && <p className="text-xs text-[var(--color-ink-soft)] mt-1">💡 {c.note}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ---------------- main ---------------- */

type View =
  | { kind: "home" }
  | { kind: "brief"; unit: Unit; lesson: Lesson; start: () => void }
  | { kind: "session"; key: number; title: string; steps: E.Step[]; lessonId?: string; again: () => void }
  | { kind: "results"; summary: Summary; again: () => void };

type Tab = "today" | "rules" | "course" | "verbs" | "review" | "talk" | "phrasebook";

/* ---------------- theme ---------------- */

const AURORA =
  "radial-gradient(900px 500px at 0% -10%, rgba(167,139,250,0.45), transparent 60%), radial-gradient(800px 500px at 100% 10%, rgba(34,211,238,0.35), transparent 60%), radial-gradient(900px 600px at 50% 120%, rgba(52,211,153,0.30), transparent 60%), linear-gradient(160deg, #120d3a 0%, #1d1660 45%, #0c2f55 100%)";
const AURORA_BUTTON = "linear-gradient(135deg, #7c3aed 0%, #2563eb 55%, #06b6d4 100%)";

/** One gradient per stage, so every unit, lesson and button in a stage shares a colour. */
const STAGE_GRADIENTS: Record<number, string> = {
  1: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
  2: "linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)",
  3: "linear-gradient(135deg, #ec4899 0%, #f97316 100%)",
  4: "linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)",
  5: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)",
  6: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)",
  7: "linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)",
  8: "linear-gradient(135deg, #14b8a6 0%, #22c55e 50%, #a855f7 100%)",
  9: "linear-gradient(135deg, #ef4444 0%, #b91c1c 60%, #1e3a8a 100%)",
};
const stageGradient = (u: Unit) => STAGE_GRADIENTS[Number(u.stage.match(/\d+/)?.[0] ?? 1)] ?? STAGE_GRADIENTS[1];

/** Light panel that sits on the aurora background, for anything text-heavy. Module-level so it keeps its identity across renders. */
function Panel({ children }: { children: React.ReactNode }) {
  return <div className="rounded-[28px] bg-[#fbfaff] text-[var(--color-ink)] shadow-[0_20px_60px_-20px_rgba(0,0,0,0.45)] p-4 sm:p-6 md:p-8">{children}</div>;
}

export function NorskTutor() {
  const speech = useSpeech();
  const { p, update, loaded } = useProgress();
  const [view, setView] = useState<View>({ kind: "home" });
  const [tab, setTab] = useState<Tab>("today");
  const [openPrimer, setOpenPrimer] = useState<string | null>(null);
  const [openUnit, setOpenUnit] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const top = useRef<HTMLDivElement>(null);
  const [speakPref, setSpeakPref] = useState(true);
  const [ui, setUiState] = useState<Ui>("simple");
  /** False until the saved view is read, so a "full" learner doesn't see the simple home flash first. */
  const [uiReady, setUiReady] = useState(false);
  /** The soft look: the simple view, or a lesson / check-up opened from it. */
  const soft = uiReady && ui === "simple";
  const [simpleLesson, setSimpleLesson] = useState<{ day: Day; startAt: "listen" | "talk"; key: number; track?: "course" | "interview" } | null>(null);
  /** The job-interview corner is open (lessons opened from it come back to it). */
  const [interview, setInterview] = useState(false);
  /** My charts is open. */
  const [charts, setCharts] = useState(false);
  const [checkup, setCheckup] = useState<number | null>(null);
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("ui");
      const v = q === "full" || q === "simple" ? q : localStorage.getItem(PREF_UI);
      if (v === "full") setUiState("full");
    } catch {
      /* ignore */
    }
    setUiReady(true);
  }, []);
  const setUi = (v: Ui) => {
    setUiState(v);
    setSimpleLesson(null);
    setCheckup(null);
    setInterview(false);
    setCharts(false);
    setView({ kind: "home" });
    try {
      localStorage.setItem(PREF_UI, v);
    } catch {
      /* ignore */
    }
  };
  useEffect(() => {
    try {
      if (localStorage.getItem(PREF_SPEAK) === "0") setSpeakPref(false);
    } catch {
      /* ignore */
    }
  }, []);
  const toggleSpeak = () => {
    const v = !speakPref;
    setSpeakPref(v);
    try {
      localStorage.setItem(PREF_SPEAK, v ? "1" : "0");
    } catch {
      /* ignore */
    }
  };
  /** Speaking steps are only built when the browser can recognize speech and the learner wants them. */
  const speakOn = speech.canListen && speakPref;

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const learned = useMemo(() => Object.keys(p.cards).filter((k) => REVIEW_CARD.has(k)), [p.cards]);
  const due = useMemo(() => learned.filter((k) => E.isDue(p.cards[k], now)), [learned, p.cards, now]);
  const nextDue = useMemo(() => Math.min(...learned.map((k) => p.cards[k].due).filter((d) => d > now)), [learned, p.cards, now]);
  const mastered = learned.filter((k) => p.cards[k].box >= 4).length;

  const scrollTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const startLesson = useCallback(
    (unit: Unit, lesson: Lesson) => {
      const go = () => {
        const steps = E.lessonSteps(lesson, unitPools.get(unit.id)!, E.mulberry32((Math.random() * 2 ** 32) >>> 0), speakOn);
        setView({ kind: "session", key: Date.now(), title: lesson.en, steps, lessonId: lesson.id, again: go });
        scrollTop();
      };
      // Explain first, then the exercises. "Practice again" goes straight to the exercises.
      setView({ kind: "brief", unit, lesson, start: go });
      scrollTop();
    },
    [speakOn],
  );

  const startWords = useCallback(
    (unit: Unit) => {
      const cards = (unit.primer?.words ?? []).map(wordCard);
      const lesson: Lesson = { id: `words-${unit.id}`, title: unit.title, en: `Words: ${unit.en}`, tip: "", cards };
      const go = () => {
        const steps = E.lessonSteps(lesson, E.poolsFrom(cards), E.mulberry32((Math.random() * 2 ** 32) >>> 0), speakOn);
        setView({ kind: "session", key: Date.now(), title: lesson.en, steps, lessonId: lesson.id, again: go });
        scrollTop();
      };
      go();
    },
    [speakOn],
  );

  const startReview = useCallback(
    (keys: string[], title: string) => {
      const go = () => {
        const cards = keys.map((k) => REVIEW_CARD.get(k)!).filter(Boolean);
        const steps = E.reviewSteps(cards, poolsForCard, E.mulberry32((Math.random() * 2 ** 32) >>> 0), speakOn);
        setView({ kind: "session", key: Date.now(), title, steps, again: go });
        scrollTop();
      };
      go();
    },
    [speakOn],
  );

  const onAnswer = useCallback(
    (card: Card, right: boolean) => {
      const t = Date.now();
      update((cur) => ({ ...cur, xp: cur.xp + (right ? 1 : 0), cards: { ...cur.cards, [card.no]: E.grade(cur.cards[card.no], right, t) } }));
    },
    [update],
  );

  const onDone = useCallback(
    (s: Summary, again: () => void) => {
      const t = Date.now();
      const pct = s.questions ? s.firstTry / s.questions : 1;
      update((cur) => {
        const lessons = { ...cur.lessons };
        if (s.lessonId) {
          const prev = lessons[s.lessonId];
          lessons[s.lessonId] = { best: Math.max(prev?.best ?? 0, pct), times: (prev?.times ?? 0) + 1, at: t };
        }
        return { ...cur, lessons, xp: cur.xp + 10, streak: E.bumpStreak(cur.streak, t) };
      });
      setNow(t);
      setView({ kind: "results", summary: s, again });
      scrollTop();
    },
    [update],
  );

  /** A finished day's phrase cards join review tomorrow; cards already in review keep their schedule. */
  const addDayCards = useCallback(
    (cs: Card[]) => {
      const t = Date.now();
      update((cur) => {
        const cards = { ...cur.cards };
        for (const c of cs) if (!cards[c.no]) cards[c.no] = E.grade(undefined, true, t);
        return { ...cur, cards };
      });
    },
    [update],
  );

  /** Highest course stage with a finished lesson, so the tutor can pitch its language. */
  const stageReached = Math.max(
    1,
    ...ALL_LESSONS.filter(({ lesson }) => p.lessons[lesson.id]).map(({ unit }) => Number(unit.stage.match(/\d/)?.[0] ?? 1)),
  );
  const lockOf = (u: Unit) => E.unitLock(u, UNITS, p.lessons);
  const nextLesson = ALL_LESSONS.find(({ unit, lesson }) => !p.lessons[lesson.id] && lockOf(unit).open);
  const reviewBatch = (keys: string[]) =>
    [...keys].sort((a, b) => p.cards[a].box - p.cards[b].box || p.cards[a].due - p.cards[b].due).slice(0, 12);

  // Weakest cards: most wrong relative to right, for practice when nothing is due.
  const weakest = [...learned]
    .sort((a, b) => p.cards[b].wrong - p.cards[b].right * 0.3 - (p.cards[a].wrong - p.cards[a].right * 0.3) || p.cards[a].box - p.cards[b].box)
    .slice(0, 12);

  const unitDone = (u: Unit) => u.lessons.filter((l) => p.lessons[l.id]).length;
  const totalLessons = ALL_LESSONS.length;
  const lessonsDone = ALL_LESSONS.filter(({ lesson }) => p.lessons[lesson.id]).length;
  const shownUnit = UNITS.find((u) => u.id === openUnit) ?? null;
  const stages = UNITS.reduce<{ stage: string; units: Unit[] }[]>((acc, u) => {
    const last = acc[acc.length - 1];
    if (last && last.stage === u.stage) last.units.push(u);
    else acc.push({ stage: u.stage, units: [u] });
    return acc;
  }, []);

  return (
    <div ref={top} className="scroll-mt-24">
      <div
        className={`relative overflow-hidden rounded-[32px] px-3 py-4 sm:px-5 md:p-8 ${soft ? "text-[var(--color-ink)]" : "text-white"}`}
        style={{ background: soft ? SOFT_BG : AURORA }}
        data-testid="app"
        data-look={soft ? "soft" : "aurora"}
      >
        {!soft && (
          <>
            <div aria-hidden className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 rounded-full bg-[#a78bfa] opacity-30 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute top-40 -right-24 w-80 h-80 rounded-full bg-[#22d3ee] opacity-25 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/3 w-96 h-72 rounded-full bg-[#34d399] opacity-20 blur-3xl" />
          </>
        )}

        <div className="relative">
          {/* ---------- top bar ---------- */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <button type="button" onClick={() => { setView({ kind: "home" }); setOpenUnit(null); setTab("today"); setSimpleLesson(null); setCheckup(null); setInterview(false); setCharts(false); }} className="flex items-center gap-3 text-left">
              <span className={`w-11 h-11 rounded-2xl backdrop-blur flex items-center justify-center text-2xl ${soft ? "bg-[#0f1f3d] shadow-lg" : "bg-white/15 shadow-inner"}`}>🇳🇴</span>
              <span>
                <span className="block text-lg font-semibold leading-tight">Norsk</span>
                <span className={`block text-xs ${soft ? "text-[var(--color-ink-soft)]" : "text-white/70"}`}>Din personlige lærer</span>
              </span>
            </button>
            {ui === "full" && view.kind === "home" && !checkup && !simpleLesson && !interview && !charts && (
              <button type="button" data-testid="full-checkup" onClick={() => setCheckup(Date.now())} className="order-last sm:order-none rounded-full bg-white/15 border border-white/25 px-4 py-1.5 text-sm font-semibold">
                🩺 Check-up
              </button>
            )}
            {ui === "full" && (
              <button type="button" data-testid="ui-simple" onClick={() => setUi("simple")} className="order-last sm:order-none rounded-full bg-white text-[#1b1466] px-4 py-1.5 text-sm font-semibold">
                ← Simple view
              </button>
            )}
            <div className={`flex-wrap gap-2 ${ui === "full" ? "flex" : "hidden"}`} data-testid="stats" data-loaded={loaded ? "1" : "0"} data-ui={ui}>
              {[
                { icon: "🔥", v: p.streak.count, label: p.streak.count === 1 ? "day" : "days" },
                { icon: "📚", v: learned.length, label: "learned" },
                { icon: "🧠", v: mastered, label: "mastered" },
                { icon: "⏰", v: due.length, label: "due", id: "due" },
              ].map((c) => (
                <span key={c.label} className="inline-flex items-center gap-1.5 rounded-full bg-white/12 backdrop-blur px-3 py-1.5 text-sm border border-white/15">
                  <span aria-hidden>{c.icon}</span>
                  <span className="font-semibold tabular-nums" data-testid={c.id}>
                    {c.v}
                  </span>
                  <span className="text-white/70 text-xs">{c.label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Home only: the browser can report its voices late, and a notice appearing mid-lesson would shift the page. */}
          {speech.hasVoice === false && view.kind === "home" && ui === "simple" && !simpleLesson && !checkup && !interview && !charts && (
            <div className="mb-5 rounded-2xl bg-white/60 border border-white backdrop-blur px-4 py-3 text-[var(--color-ink-soft)]" data-testid="no-voice">
              🔇 This device has no Norwegian voice, so you won&apos;t hear the words. You can still read along.
            </div>
          )}
          {speech.hasVoice === false && view.kind !== "results" && ui === "full" && (
            <div className="mb-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur px-4 py-3 text-sm leading-relaxed text-white/90" data-testid="no-voice">
              <strong>🔇 No Norwegian voice on this device, so audio and listening exercises are off.</strong> Listening steps turn into reading
              steps for now. On a Mac: System Settings → Accessibility → Spoken Content → System voice → Manage Voices → add Norwegian (Nora). On
              iPhone: Settings → Accessibility → Spoken Content → Voices. Android phones and Safari usually already have one.
            </div>
          )}

          {view.kind === "session" && (
            <Panel>
              <Session
                key={view.key}
                title={view.title}
                steps={view.steps}
                speech={speech}
                lessonId={view.lessonId}
                onAnswer={onAnswer}
                onDone={(s) => onDone(s, view.again)}
                onQuit={() => setView({ kind: "home" })}
              />
            </Panel>
          )}

          {view.kind === "brief" && (
            <Panel>
              <Brief unit={view.unit} lesson={view.lesson} speech={speech} onStart={view.start} onBack={() => setView({ kind: "home" })} />
            </Panel>
          )}

          {view.kind === "results" && (
            <Panel>
              <Results s={view.summary} speech={speech} onHome={() => setView({ kind: "home" })} onAgain={view.again} />
            </Panel>
          )}

          {view.kind === "home" && uiReady && (ui === "simple" || simpleLesson || checkup || interview || charts) && (
            <div className={ui === "simple" ? "" : "rounded-[28px] p-3 sm:p-5 md:p-6"} style={ui === "simple" ? undefined : { background: SOFT_BG }}>
              {checkup && !simpleLesson ? (
                <Checkup
                  key={checkup}
                  voice={speech}
                  onLesson={(day) => {
                    setCheckup(null);
                    setSimpleLesson({ day, startAt: "listen", key: Date.now() });
                  }}
                  onExit={() => {
                    setCheckup(null);
                    setNow(Date.now());
                    scrollTop();
                  }}
                />
              ) : simpleLesson ? (
                <SimpleLesson
                  key={simpleLesson.key}
                  day={simpleLesson.day}
                  startAt={simpleLesson.startAt}
                  track={simpleLesson.track}
                  voice={speech}
                  stage={stageReached}
                  onFinish={addDayCards}
                  onExit={() => {
                    setSimpleLesson(null);
                    setNow(Date.now());
                    scrollTop();
                  }}
                />
              ) : charts ? (
                <MyCharts
                  voice={speech}
                  onExit={() => {
                    setCharts(false);
                    setNow(Date.now());
                    scrollTop();
                  }}
                />
              ) : interview ? (
                <Interview
                  voice={speech}
                  onLesson={(day) => setSimpleLesson({ day, startAt: "listen", key: Date.now(), track: "interview" })}
                  onMock={() => setSimpleLesson({ day: MOCK, startAt: "talk", key: Date.now(), track: "interview" })}
                  onExit={() => {
                    setInterview(false);
                    setNow(Date.now());
                    scrollTop();
                  }}
                />
              ) : (
                <SimpleHome
                  due={due.length}
                  onLesson={(day) => setSimpleLesson({ day, startAt: "listen", key: Date.now() })}
                  onTalk={(day) => setSimpleLesson({ day, startAt: "talk", key: Date.now() })}
                  onReview={() => startReview(reviewBatch(due), "Practise old words")}
                  onCheckup={() => setCheckup(Date.now())}
                  onInterview={() => {
                    setInterview(true);
                    scrollTop();
                  }}
                  onCharts={() => {
                    setCharts(true);
                    scrollTop();
                  }}
                  onFull={() => setUi("full")}
                />
              )}
            </div>
          )}

          {view.kind === "home" && uiReady && ui === "full" && !simpleLesson && !checkup && !interview && !charts && (
            <>
              {/* ---------- tabs ---------- */}
              <div className="grid grid-cols-4 md:grid-cols-7 gap-1 md:gap-1.5 p-1.5 rounded-2xl bg-black/20 backdrop-blur mb-6" role="tablist">
                {(
                  [
                    ["today", "📅", "I dag", "Today"],
                    ["rules", "🧩", "Regler", "Rules"],
                    ["course", "🧭", "Kurs", "Course"],
                    ["verbs", "💪", "Verb", "Verbs"],
                    ["review", "🔁", "Repetisjon", `Review${due.length ? ` (${due.length})` : ""}`],
                    ["talk", "💬", "Samtale", "Talk"],
                    ["phrasebook", "📖", "Parlør", "Phrasebook"],
                  ] as [Tab, string, string, string][]
                ).map(([t, icon, no, en]) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={`min-w-0 rounded-xl px-1.5 py-2 md:py-2.5 text-center transition-all ${tab === t ? "bg-white text-[#1b1466] shadow-lg" : "text-white/80 hover:bg-white/10"}`}
                  >
                    <span className="block text-base leading-none mb-1" aria-hidden>
                      {icon}
                    </span>
                    <span className="block text-[12px] md:text-sm font-semibold truncate" lang="nb">
                      {no}
                    </span>
                    <span className={`block text-[10px] md:text-[11px] truncate ${tab === t ? "text-[#1b1466]/60" : "text-white/55"}`}>{en}</span>
                  </button>
                ))}
              </div>

              {(tab === "course" || tab === "review") && (
                <div className="flex flex-wrap items-center gap-3 mb-6 text-sm text-white/85" data-testid="speak-setting">
                  {speech.canListen ? (
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none rounded-full bg-white/10 border border-white/15 px-3 py-1.5">
                      <input type="checkbox" checked={speakPref} onChange={toggleSpeak} className="accent-[#34d399] w-4 h-4" data-testid="speak-toggle" />
                      🎙️ Speaking exercises
                      <span className="text-white/60 hidden sm:inline">· say it out loud, the tutor checks it</span>
                    </label>
                  ) : (
                    <span className="rounded-full bg-white/10 border border-white/15 px-3 py-1.5 text-white/75">
                      🎙️ Speaking exercises need Chrome, Edge or Safari
                    </span>
                  )}
                </div>
              )}

              {/* ---------- course: all units ---------- */}
              {tab === "course" && !shownUnit && (
                <div className="space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-[1.6fr_1fr] gap-4">
                    {nextLesson ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenUnit(nextLesson.unit.id);
                          startLesson(nextLesson.unit, nextLesson.lesson);
                        }}
                        className="text-left rounded-[28px] p-6 md:p-7 shadow-xl hover:-translate-y-0.5 transition-transform"
                        style={{ background: stageGradient(nextLesson.unit) }}
                        data-testid="continue-hero"
                      >
                        <span className="text-xs font-semibold uppercase tracking-widest text-white/80">Fortsett · Continue</span>
                        <span className="flex items-center gap-4 mt-3">
                          <span className="text-5xl" aria-hidden>
                            {nextLesson.unit.emoji}
                          </span>
                          <span>
                            <span className="block text-2xl md:text-3xl font-bold leading-tight">{nextLesson.lesson.en}</span>
                            <span className="block text-sm text-white/80 mt-1">
                              {nextLesson.unit.en} · {nextLesson.unit.stage}
                            </span>
                          </span>
                        </span>
                        <span className="mt-5 block h-2 rounded-full bg-white/25 overflow-hidden">
                          <span className="block h-full bg-white rounded-full" style={{ width: `${(lessonsDone / totalLessons) * 100}%` }} />
                        </span>
                        <span className="mt-2 flex justify-between text-xs text-white/80">
                          <span>
                            {lessonsDone} of {totalLessons} lessons
                          </span>
                          <span className="font-semibold">Start →</span>
                        </span>
                      </button>
                    ) : (
                      <div className="rounded-[28px] p-6 bg-white/10 border border-white/15">
                        <p className="text-2xl font-bold">🏆 Every lesson done!</p>
                        <p className="text-white/80 text-sm mt-2">Keep your reviews going, and practice with the tutor.</p>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => (due.length ? startReview(reviewBatch(due), "Review") : setTab("review"))}
                      className="text-left rounded-[28px] p-6 bg-white/10 border border-white/15 backdrop-blur hover:bg-white/15 transition-colors"
                    >
                      <span className="text-xs font-semibold uppercase tracking-widest text-white/70">Repetisjon · Review</span>
                      <span className="block text-4xl font-bold mt-3 tabular-nums">{due.length}</span>
                      <span className="block text-sm text-white/80">{due.length ? (due.length === 1 ? "word is due today" : "words are due today") : "Nothing due. All caught up! 🎉"}</span>
                      {due.length > 0 && <span className="mt-4 inline-block rounded-full bg-white text-[#1b1466] px-4 py-1.5 text-sm font-semibold">Review now →</span>}
                    </button>
                  </div>

                  {stages.map(({ stage, units }) => (
                    <section key={stage}>
                      <div className="flex items-center gap-3 mb-4" data-testid="stage" data-stage={stage}>
                        <span className="rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow" style={{ background: stageGradient(units[0]) }}>
                          {stage.split("·")[0].trim()}
                        </span>
                        <span className="text-lg md:text-xl font-semibold">{stage.split("·")[1]?.trim()}</span>
                        <span className="flex-1 h-px bg-white/20" />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                        {units.map((u) => {
                          const lock = lockOf(u);
                          const d = unitDone(u);
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                setOpenUnit(u.id);
                                setOpenPrimer(null);
                                scrollTop();
                              }}
                              data-unit={u.id}
                              data-testid={lock.open ? undefined : "locked"}
                              className={`group text-left rounded-[26px] bg-white text-[var(--color-ink)] overflow-hidden shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)] hover:-translate-y-1 transition-transform ${lock.open ? "" : "opacity-80"}`}
                            >
                              <span className="block h-24 relative" style={{ background: stageGradient(u) }}>
                                <span className="absolute left-5 bottom-3 text-5xl drop-shadow" aria-hidden>
                                  {u.emoji}
                                </span>
                                {!lock.open && (
                                  <span className="absolute right-4 top-4 rounded-full bg-black/30 text-white text-xs px-2.5 py-1">🔒 {lock.done}/{lock.total}</span>
                                )}
                                {lock.open && d === u.lessons.length && (
                                  <span className="absolute right-4 top-4 rounded-full bg-white text-xs font-semibold px-2.5 py-1 text-[#11694d]">✓ Done</span>
                                )}
                              </span>
                              <span className="block p-5">
                                <span className="block text-xl font-bold leading-tight" lang="nb">
                                  {u.title}
                                </span>
                                <span className="block text-sm text-[var(--color-muted)]">{u.en}</span>
                                <span className="mt-4 block h-2 rounded-full bg-[#eeeaf7] overflow-hidden">
                                  <span className="block h-full rounded-full" style={{ width: `${(d / u.lessons.length) * 100}%`, background: stageGradient(u) }} />
                                </span>
                                <span className="mt-2 block text-xs text-[var(--color-muted)]">
                                  {lock.open ? `${d} of ${u.lessons.length} lessons` : `Unlocks after ${lock.names.join(", ")}`}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {/* ---------- course: one unit ---------- */}
              {tab === "course" && shownUnit && (
                <div>
                  <button type="button" onClick={() => setOpenUnit(null)} className="mb-4 text-sm text-white/80 hover:text-white" data-testid="unit-back">
                    ← All units
                  </button>
                  <div className="rounded-[28px] p-6 md:p-8 shadow-xl mb-5" style={{ background: stageGradient(shownUnit) }} data-testid="unit-view">
                    <div className="flex items-start gap-4">
                      <span className="text-6xl" aria-hidden>
                        {shownUnit.emoji}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-widest text-white/80">{shownUnit.stage}</p>
                        <h2 className="text-3xl md:text-4xl font-bold leading-tight mt-1" lang="nb">
                          {shownUnit.title}
                        </h2>
                        <p className="text-white/85">{shownUnit.en}</p>
                      </div>
                    </div>
                    <p className="text-sm md:text-[15px] text-white/90 leading-relaxed mt-4 max-w-3xl">{shownUnit.blurb}</p>
                    <div className="mt-5 h-2 rounded-full bg-white/25 overflow-hidden max-w-md">
                      <div className="h-full bg-white rounded-full" style={{ width: `${(unitDone(shownUnit) / shownUnit.lessons.length) * 100}%` }} />
                    </div>
                    <p className="text-xs text-white/80 mt-2">
                      {unitDone(shownUnit)} of {shownUnit.lessons.length} lessons done
                    </p>
                    {!lockOf(shownUnit).open && (
                      <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-black/25 px-3 py-2 text-sm">
                        🔒 Unlocks after {lockOf(shownUnit).names.join(", ")}: {lockOf(shownUnit).done} of {lockOf(shownUnit).total} lessons done
                      </p>
                    )}
                  </div>

                  {shownUnit.primer && (
                    <button
                      type="button"
                      onClick={() => setOpenPrimer(openPrimer === shownUnit.id ? null : shownUnit.id)}
                      aria-expanded={openPrimer === shownUnit.id}
                      data-primer={shownUnit.id}
                      className="w-full text-left rounded-[24px] bg-white text-[var(--color-ink)] p-5 mb-5 flex items-center gap-4 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)] hover:-translate-y-0.5 transition-transform"
                    >
                      <span className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl text-white shrink-0" style={{ background: stageGradient(shownUnit) }} aria-hidden>
                        📖
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-bold">{openPrimer === shownUnit.id ? "Hide grammar & words" : "Read first: grammar & words"}</span>
                        <span className="block text-sm text-[var(--color-muted)]">
                          {shownUnit.primer.grammar.length} grammar notes · {shownUnit.primer.words.length} words
                          {p.lessons[`words-${shownUnit.id}`] ? " · ✓ words practiced" : ""}
                        </span>
                      </span>
                      <span className="text-xl text-[var(--color-muted)]" aria-hidden>
                        {openPrimer === shownUnit.id ? "▴" : "▾"}
                      </span>
                    </button>
                  )}
                  {openPrimer === shownUnit.id && shownUnit.primer && <PrimerPanel unit={shownUnit} speech={speech} onPractice={() => startWords(shownUnit)} />}

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {shownUnit.lessons.map((lesson, li) => {
                      const locked = !lockOf(shownUnit).open;
                      const done = p.lessons[lesson.id];
                      const isNext = nextLesson?.lesson.id === lesson.id;
                      return (
                        <div
                          key={lesson.id}
                          className={`min-w-0 rounded-[24px] bg-white text-[var(--color-ink)] p-5 md:p-6 flex flex-col shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)] ${isNext ? "ring-4 ring-[#fde68a]" : ""} ${locked ? "opacity-70" : ""}`}
                        >
                          <div className="flex items-center gap-3 mb-3">
                            <span className="w-10 h-10 rounded-xl text-white font-bold flex items-center justify-center shrink-0" style={{ background: stageGradient(shownUnit) }}>
                              {done ? "✓" : li + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <h3 className="text-lg font-bold leading-tight">{lesson.en}</h3>
                              <p className="text-sm text-[var(--color-muted)] italic truncate" lang="nb">
                                {lesson.title}
                              </p>
                            </div>
                            {done ? (
                              <span className="rounded-full bg-[#e3f4ec] text-[#11694d] text-xs font-semibold px-2.5 py-1 whitespace-nowrap">{Math.round(done.best * 100)}%</span>
                            ) : isNext ? (
                              <span className="rounded-full bg-[#fef3c7] text-[#92400e] text-xs font-semibold px-2.5 py-1 whitespace-nowrap">Up next</span>
                            ) : null}
                          </div>
                          <p className="text-sm text-[var(--color-ink-soft)] leading-relaxed mb-4 flex-1 line-clamp-2">{lesson.tip}</p>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-xs text-[var(--color-muted)]">{lesson.cards.length} phrases</span>
                            <button
                              type="button"
                              onClick={() => startLesson(shownUnit, lesson)}
                              disabled={locked}
                              data-lesson={lesson.id}
                              className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-transform disabled:cursor-not-allowed ${locked ? "bg-[#eeeaf7] text-[var(--color-muted)]" : done && !isNext ? "bg-[#eeeaf7] text-[#1b1466] hover:scale-105" : "text-white shadow-md hover:scale-105"}`}
                              style={!locked && (!done || isNext) ? { background: stageGradient(shownUnit) } : undefined}
                            >
                              {locked ? "🔒 Locked" : done ? "Practice again" : "Start →"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ---------- review ---------- */}
              {tab === "review" && (
                <Panel>
                  <div className="max-w-2xl">
                    <h2 className="text-2xl font-bold mb-2">Repetisjon</h2>
                    <p className="text-sm text-[var(--color-ink-soft)] leading-relaxed mb-6">
                      Every phrase you learn goes into spaced repetition. Get it right and it comes back later: 1 day, then 3, 7, 16, 35, 90. Get it
                      wrong and it starts over. A few minutes a day here moves more into long-term memory than any lesson.
                    </p>
                    {!learned.length ? (
                      <p className="text-[var(--color-muted)]">Start a lesson first. Its phrases will show up here.</p>
                    ) : due.length ? (
                      <button
                        type="button"
                        onClick={() => startReview(reviewBatch(due), "Review")}
                        className="px-6 py-3 rounded-full text-white font-semibold shadow-md hover:scale-105 transition-transform"
                        style={{ background: AURORA_BUTTON }}
                        data-testid="start-review"
                      >
                        Review {Math.min(due.length, 12)} of {due.length} due →
                      </button>
                    ) : (
                      <div className="space-y-4">
                        <p>
                          All caught up. 🎉{" "}
                          {Number.isFinite(nextDue) && (
                            <span className="text-[var(--color-muted)]">
                              Next review: {new Date(nextDue).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}.
                            </span>
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={() => startReview(weakest, "Weak spots")}
                          className="px-6 py-3 rounded-full bg-[#eeeaf7] text-[#1b1466] font-semibold hover:scale-105 transition-transform"
                        >
                          Practice my weak spots anyway
                        </button>
                      </div>
                    )}
                    {learned.length > 0 && (
                      <div className="mt-10">
                        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-3">Memory strength</p>
                        <div className="flex gap-1.5 items-end h-28">
                          {E.INTERVALS.map((_, b) => {
                            const n = learned.filter((k) => p.cards[k].box === b).length;
                            const max = Math.max(1, ...E.INTERVALS.map((__, bb) => learned.filter((k) => p.cards[k].box === bb).length));
                            return (
                              <div key={b} className="flex-1 flex flex-col items-center gap-1">
                                <span className="text-xs tabular-nums">{n}</span>
                                <div className="w-full rounded-t-lg" style={{ height: `${Math.max(4, (n / max) * 72)}px`, background: AURORA_BUTTON, opacity: 0.35 + (b / E.MAX_BOX) * 0.65 }} />
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex gap-1.5 mt-1">
                          {E.INTERVALS.map((d, b) => (
                            <span key={b} className="flex-1 text-center font-mono text-[10px] text-[var(--color-muted)]">
                              {b === 0 ? "new" : `${d}d`}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </Panel>
              )}

              {tab === "today" && (
                <Panel>
                  <Today
                    onGo={(t) => setTab(t as Tab)}
                    voice={speech}
                    stage={stageReached}
                    renderMap={(m) => <SentenceMap map={m} />}
                    onCards={addDayCards}
                  />
                </Panel>
              )}

              {tab === "rules" && (
                <Panel>
                  <RuleGym voice={speech} />
                </Panel>
              )}

              {tab === "verbs" && (
                <Panel>
                  <VerbGym voice={speech} />
                </Panel>
              )}

              {tab === "talk" && (
                <Panel>
                  <TalkHub speech={speech} stage={stageReached} isOpen={(id) => lockOf(UNITS.find((u) => u.id === id)!).open} onGo={(t) => setTab(t as Tab)} />
                </Panel>
              )}

              {tab === "phrasebook" && (
                <Panel>
                  <Phrasebook speech={speech} />
                </Panel>
              )}

              {loaded && p.xp > 0 && (
                <div className="mt-10 flex justify-between items-center text-xs text-white/60">
                  <span>⭐ {p.xp} XP · progress is saved in this browser</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("Reset all progress? This can't be undone.")) update(() => E.emptyProgress());
                    }}
                    className="underline hover:text-white"
                  >
                    Reset progress
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
