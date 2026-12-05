"use client";
/*
 * The simple view: what a learner sees by default. One big "start today's lesson" button, and a
 * lesson that shows one thing per screen (listen → words → practise → talk). Everything else
 * (grammar, verb tables, the course, the 16-week plan) lives behind "Show everything".
 */
import { useEffect, useMemo, useRef, useState } from "react";
import * as D from "./days";
import { DAYS, DAY_BY_ID, loadDayProgress, saveDayProgress } from "./day-data";
import { BuildRound, type Voice } from "./today";
import { TalkGame } from "./talk-game";
import { gloss } from "./picture";
import type { Card } from "./content";
import * as PL from "./plan";

/** Nouns shown on the Words screen. */
export const SIMPLE_WORDS = 6;

function tickHour(block: string) {
  try {
    const log = PL.parseHour(localStorage.getItem(PL.HOUR_STORE));
    localStorage.setItem(PL.HOUR_STORE, JSON.stringify(PL.toggleBlock(log, PL.dayKey(Date.now()), block, true)));
  } catch {
    /* private mode */
  }
}

/** The lesson to do next, and whether every lesson is already done. */
function nextLesson(p: D.DayProgress): { day: D.Day; allDone: boolean } {
  const cur = DAY_BY_ID.get(p.current) ?? DAYS[0];
  const allDone = DAYS.every((d) => p.completed[d.id]);
  return { day: cur, allDone };
}

/** The day's words, preferring the ones that appear in its scene. */
export function lessonWords(day: D.Day): D.Noun[] {
  const scene = day.scenario.lines.map((l) => l.no.toLowerCase()).join(" ");
  const inScene = (n: D.Noun) => [n.indef, n.def, n.plural, n.plural_def].some((f) => f && new RegExp(`(^|[^a-zæøå])${f.toLowerCase()}([^a-zæøå]|$)`).test(scene));
  const first = day.nouns.filter(inScene);
  const rest = day.nouns.filter((n) => !inScene(n));
  return [...first, ...rest].slice(0, SIMPLE_WORDS);
}

const BIG_BTN = "w-full sm:w-auto px-8 py-4 rounded-full text-lg md:text-xl font-semibold";
const PRIMARY = `${BIG_BTN} bg-[var(--color-ink)] text-white hover:bg-[var(--color-accent)]`;
const SECONDARY = `${BIG_BTN} border-2 border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)]`;

/* ---------- home ---------- */

export function SimpleHome({
  due,
  onLesson,
  onReview,
  onTalk,
  onCheckup,
  onFull,
}: {
  due: number;
  onCheckup: () => void;
  onLesson: (day: D.Day) => void;
  onReview: () => void;
  onTalk: (day: D.Day) => void;
  onFull: () => void;
}) {
  const [p, setP] = useState<D.DayProgress | null>(null);
  useEffect(() => {
    setP(loadDayProgress());
  }, []);
  if (!p) return <div className="min-h-[24rem]" />;
  const { day, allDone } = nextLesson(p);
  const doneCount = DAYS.filter((d) => p.completed[d.id]).length;
  // Talk about the last lesson you finished, or today's if none yet.
  const talkDay = [...DAYS].reverse().find((d) => p.completed[d.id]) ?? day;

  return (
    <div data-testid="simple-home" className="max-w-2xl mx-auto text-center">
      <p className="text-2xl md:text-3xl font-semibold">Hei! 👋</p>
      <p className="text-[var(--color-ink-soft)] md:text-lg mt-1">
        {doneCount === 0 ? "Let's learn some Norwegian. One short lesson at a time." : `You've done ${doneCount} ${doneCount === 1 ? "lesson" : "lessons"}. Keep going!`}
      </p>

      <button
        type="button"
        data-testid="simple-start"
        data-day={day.id}
        onClick={() => onLesson(day)}
        className="mt-6 w-full rounded-[28px] p-7 md:p-10 text-white text-left shadow-xl hover:scale-[1.01] transition-transform"
        style={{ background: "linear-gradient(135deg,#4f46e5,#7c3aed 55%,#db2777)" }}
      >
        <span className="block text-sm md:text-base uppercase tracking-wider text-white/80">
          {allDone ? "Do it again" : `Lesson ${day.day}`}
        </span>
        <span className="block text-3xl md:text-5xl font-black mt-1" lang="nb">
          {day.title}
        </span>
        <span className="block text-lg md:text-2xl text-white/85 mt-1">{day.en}</span>
        <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-white text-[#1b1466] px-7 py-3 text-lg md:text-xl font-bold">▶ Start</span>
      </button>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          data-testid="simple-review"
          disabled={due === 0}
          onClick={onReview}
          className="rounded-2xl border-2 border-[var(--color-line-strong)] bg-white p-5 text-left hover:border-[var(--color-ink)] disabled:opacity-60 disabled:hover:border-[var(--color-line-strong)]"
        >
          <span className="block text-3xl">🔁</span>
          <span className="block text-lg md:text-xl font-semibold mt-1">Practise old words</span>
          <span className="block text-[var(--color-ink-soft)]">{due ? `${due} ready to practise` : "Nothing to practise yet"}</span>
        </button>
        <button
          type="button"
          data-testid="simple-talk"
          data-day={talkDay.id}
          onClick={() => onTalk(talkDay)}
          className="rounded-2xl border-2 border-[var(--color-line-strong)] bg-white p-5 text-left hover:border-[var(--color-ink)]"
        >
          <span className="block text-3xl">💬</span>
          <span className="block text-lg md:text-xl font-semibold mt-1">Talk with your tutor</span>
          <span className="block text-[var(--color-ink-soft)]" lang="nb">
            {talkDay.talk.title}
          </span>
        </button>
        <button
          type="button"
          data-testid="simple-checkup"
          onClick={onCheckup}
          className="rounded-2xl border-2 border-[var(--color-line-strong)] bg-white p-5 text-left hover:border-[var(--color-ink)]"
        >
          <span className="block text-3xl">🩺</span>
          <span className="block text-lg md:text-xl font-semibold mt-1">Check-up</span>
          <span className="block text-[var(--color-ink-soft)]">What should I work on?</span>
        </button>
      </div>

      <button type="button" data-testid="simple-full" onClick={onFull} className="mt-8 text-sm underline text-[var(--color-muted)] hover:text-[var(--color-ink)]">
        Show everything (grammar, verbs, the full course)
      </button>
    </div>
  );
}

/* ---------- a lesson, one screen at a time ---------- */

type Step = "listen" | "words" | "practice" | "ask-talk" | "talk" | "done";
const STEP_NAMES: { id: Step; label: string }[] = [
  { id: "listen", label: "Listen" },
  { id: "words", label: "Words" },
  { id: "practice", label: "Practise" },
  { id: "talk", label: "Talk" },
];

function Steps({ step }: { step: Step }) {
  const at = step === "ask-talk" ? 3 : step === "done" ? 4 : STEP_NAMES.findIndex((s) => s.id === step);
  return (
    <ol className="flex items-center justify-center gap-2 md:gap-3 mb-6" data-testid="simple-steps">
      {STEP_NAMES.map((s, i) => (
        <li key={s.id} className={`flex items-center gap-1.5 text-sm md:text-base ${i === at ? "font-bold text-[var(--color-ink)]" : i < at ? "text-[var(--color-good)]" : "text-[var(--color-muted)]"}`}>
          <span className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-sm ${i < at ? "bg-[var(--color-good)] text-white" : i === at ? "bg-[var(--color-ink)] text-white" : "bg-[var(--color-line)]"}`}>
            {i < at ? "✓" : i + 1}
          </span>
          <span className="hidden sm:inline">{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

function Hear({ voice, text, label = "🔊 Hear it again" }: { voice: Voice; text: string; label?: string }) {
  if (!voice.hasVoice) return null;
  return (
    <button type="button" onClick={() => voice.speak(text)} className={SECONDARY} data-testid="simple-hear">
      {label}
    </button>
  );
}

export function SimpleLesson({
  day,
  voice,
  stage,
  startAt = "listen",
  onFinish,
  onExit,
}: {
  day: D.Day;
  voice: Voice;
  stage: number;
  /** "talk" opens straight into the conversation (the home screen's Talk button). */
  startAt?: "listen" | "talk";
  /** Called once, when the lesson is finished, with the phrase cards it adds to review. */
  onFinish: (cards: Card[]) => void;
  onExit: () => void;
}) {
  const [step, setStep] = useState<Step>(startAt);
  const [line, setLine] = useState(0);
  const finished = useRef(false);
  const top = useRef<HTMLDivElement>(null);
  const words = useMemo(() => lessonWords(day), [day]);
  const lines = day.scenario.lines;
  const talkOnly = startAt === "talk";

  const go = (s: Step) => {
    setStep(s);
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const finish = (talked: boolean) => {
    if (!finished.current && !talkOnly) {
      finished.current = true;
      const p = loadDayProgress();
      saveDayProgress(D.completeDay(DAYS, p, day.id, Date.now()));
      onFinish(D.dayCards(day));
      tickHour("lesson");
    }
    if (talked) tickHour("talk");
    go("done");
  };

  // Bring the lesson to the top of the screen when it opens.
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, []);

  // Read each scene line aloud when it appears.
  const speak = voice.speak;
  useEffect(() => {
    if (step === "listen") speak(lines[line].no);
  }, [step, line, lines, speak]);

  return (
    <div ref={top} data-testid="simple-lesson" data-step={step} data-day={day.id} className="scroll-mt-24 max-w-3xl mx-auto min-w-0">
      <div className="flex items-center justify-between gap-3 mb-4">
        <button type="button" onClick={onExit} data-testid="simple-exit" className="text-base text-[var(--color-muted)] hover:text-[var(--color-ink)]">
          ← Home
        </button>
        <span className="text-sm md:text-base text-[var(--color-muted)]" lang="nb">
          Lesson {day.day} · {day.title}
        </span>
      </div>
      {!talkOnly && <Steps step={step} />}

      {step === "listen" && (
        <section className="text-center" data-testid="simple-listen" data-line={line}>
          {line === 0 && <p className="text-lg md:text-xl text-[var(--color-ink-soft)] mb-4">{day.scenario.setting}</p>}
          <div className="rounded-[28px] bg-white border border-[var(--color-line-strong)] p-6 md:p-10 min-h-[16rem] flex flex-col justify-center">
            <p className="text-base md:text-lg font-semibold text-[var(--color-accent)]">{lines[line].who === "Du" ? "You" : lines[line].who}</p>
            <p className="text-3xl md:text-5xl font-semibold leading-tight mt-2" lang="nb" data-testid="simple-no">
              {lines[line].no}
            </p>
            <p className="text-xl md:text-2xl text-[var(--color-ink-soft)] mt-4">{lines[line].en}</p>
          </div>
          <p className="mt-3 text-[var(--color-muted)]">
            {line + 1} of {lines.length}
          </p>
          <div className="mt-5 flex flex-col sm:flex-row gap-3 justify-center">
            <Hear voice={voice} text={lines[line].no} />
            <button
              type="button"
              data-testid="simple-next"
              onClick={() => (line + 1 < lines.length ? setLine(line + 1) : go("words"))}
              className={PRIMARY}
            >
              Next →
            </button>
          </div>
        </section>
      )}

      {step === "words" && (
        <section data-testid="simple-words">
          <p className="text-center text-2xl md:text-3xl font-semibold mb-1">New words</p>
          <p className="text-center text-[var(--color-ink-soft)] md:text-lg mb-5">{voice.hasVoice ? "Tap a word to hear it." : "Say each word out loud."}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {words.map((n) => {
              const icon = gloss(n.indef)?.icon ?? gloss(n.def)?.icon;
              const say = n.def;
              return (
                <button
                  key={n.indef}
                  type="button"
                  data-word={n.indef}
                  onClick={() => voice.speak(say)}
                  className="flex items-center gap-4 rounded-2xl bg-white border-2 border-[var(--color-line-strong)] p-4 md:p-5 text-left hover:border-[var(--color-ink)]"
                >
                  <span className="text-4xl w-12 text-center shrink-0" aria-hidden>
                    {icon ?? "🔊"}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-2xl md:text-3xl font-semibold" lang="nb">
                      {say}
                    </span>
                    <span className="block text-lg text-[var(--color-ink-soft)]">the {n.en}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex justify-center">
            <button type="button" data-testid="simple-next" onClick={() => go("practice")} className={PRIMARY}>
              Let&apos;s practise →
            </button>
          </div>
        </section>
      )}

      {step === "practice" && <BuildRound day={day} voice={voice} simple onDone={() => go("ask-talk")} />}

      {step === "ask-talk" && (
        <section className="text-center" data-testid="simple-ask-talk">
          <p className="text-5xl">💬</p>
          <p className="text-2xl md:text-3xl font-semibold mt-3">Want to try a short chat?</p>
          <p className="text-[var(--color-ink-soft)] md:text-lg mt-2 max-w-xl mx-auto">
            Your tutor plays a part in today&apos;s scene. Write or say anything in Norwegian, and it fixes your mistakes as you go.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button type="button" data-testid="simple-talk-yes" onClick={() => go("talk")} className={PRIMARY}>
              Yes, let&apos;s talk
            </button>
            <button type="button" data-testid="simple-talk-skip" onClick={() => finish(false)} className={SECONDARY}>
              Skip, finish the lesson
            </button>
          </div>
        </section>
      )}

      {step === "talk" && (
        <section data-testid="simple-talk-step">
          <TalkGame day={day} speech={voice as never} stage={stage} simple />
          <div className="mt-6 flex justify-center">
            <button type="button" data-testid="simple-finish" onClick={() => finish(true)} className={PRIMARY}>
              {talkOnly ? "I'm done" : "Finish the lesson ✓"}
            </button>
          </div>
        </section>
      )}

      {step === "done" && (
        <section className="text-center py-6" data-testid="simple-done">
          <p className="text-6xl">🎉</p>
          <p className="text-3xl md:text-4xl font-black mt-3">{talkOnly ? "Godt jobbet!" : `Lesson ${day.day} done!`}</p>
          <p className="text-[var(--color-ink-soft)] md:text-lg mt-2">
            {talkOnly ? "Well done." : "Bra jobbet! Come back tomorrow for the next one. The words from today come back for practice."}
          </p>
          <div className="mt-6 flex justify-center">
            <button type="button" data-testid="simple-home-btn" onClick={onExit} className={PRIMARY}>
              Back home
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
