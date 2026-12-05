"use client";
/*
 * The simple view: what a learner sees by default. One big "start today's lesson" card with the
 * week's lessons beside it, and a lesson that shows one thing per screen (listen → words →
 * practise → talk) with its outline on the side. Everything else (grammar, verb tables, the
 * course, the 16-week plan) lives behind "Show everything".
 * Look: a soft sky-to-mint background, frosted white cards, a navy pill for "you are here".
 */
import { useEffect, useMemo, useRef, useState } from "react";
import * as D from "./days";
import { DAYS, DAY_BY_ID, loadDayProgress, saveDayProgress } from "./day-data";
import { BuildRound, type Voice } from "./today";
import { TalkGame } from "./talk-game";
import { gloss } from "./picture";
import * as G from "./dialogue";
import { WordSlots } from "./word-slots";
import { mulberry32 } from "./engine";
import type { Card } from "./content";
import * as PL from "./plan";
import { completeInterview, loadInterview, saveInterview } from "./interview";

/** Nouns shown on the Words screen. */
export const SIMPLE_WORDS = 6;

/* ---------- the look ---------- */

/** The page background behind the simple view. */
export const SOFT_BG =
  "radial-gradient(900px 600px at 0% 0%, rgba(186,214,250,0.9), transparent 60%), radial-gradient(900px 700px at 100% 100%, rgba(196,236,219,0.9), transparent 60%), linear-gradient(135deg,#e4eefb 0%,#ecf5f1 55%,#fbf2e2 100%)";
/** A frosted card. */
export const GLASS = "rounded-[28px] bg-white/70 backdrop-blur-xl border border-white shadow-[0_18px_50px_-24px_rgba(30,60,120,0.30)]";
const BIG_BTN = "w-full sm:w-auto px-8 py-4 rounded-full text-lg md:text-xl font-medium transition-colors";
const PRIMARY = `${BIG_BTN} bg-[#0f1f3d] text-white hover:bg-[#2456c9]`;
const SECONDARY = `${BIG_BTN} bg-white/90 border border-white shadow-sm hover:bg-white`;
/** Speaker chips, like name tags: sky blue for others, amber for you. */
const chip = (you: boolean) => `inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${you ? "bg-[#fde7c2] text-[#8a5300]" : "bg-[#d9e7fd] text-[#1f47a8]"}`;
const who = (w: string) => (w === "Du" ? "You" : w);
/** A day's rough length in the simple lesson, for the outline. */
const STEP_MIN = { listen: 3, words: 2, practice: 6, yourturn: 4, talk: 5 } as const;
const LESSON_MIN = STEP_MIN.listen + STEP_MIN.words + STEP_MIN.practice + STEP_MIN.yourturn + STEP_MIN.talk;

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

/** A progress ring with the percentage in the middle. */
function Ring({ pct, size = 56 }: { pct: number; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }} data-testid="ring" data-pct={Math.round(pct * 100)}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="white" stroke="#dfe8f7" strokeWidth={4} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#2456c9" strokeWidth={4} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      </svg>
      <span className="absolute text-xs font-semibold tabular-nums">{Math.round(pct * 100)}%</span>
    </span>
  );
}

/** One row of an outline: a box (check, number or lock), a title, the minutes. The current row is a black pill. */
function OutlineRow({ state, n, title, sub, minutes, onClick, testid }: { state: "done" | "now" | "next" | "locked"; n: number | string; title: string; sub?: string; minutes: number; onClick?: () => void; testid?: Record<string, string> }) {
  const box =
    state === "done" ? (
      <span className="w-10 h-10 rounded-xl bg-[#d3f0e4] text-[#11694d] inline-flex items-center justify-center text-lg">✓</span>
    ) : state === "locked" ? (
      <span className="w-10 h-10 rounded-xl bg-[#f6ead6] text-[#8a6a2c] inline-flex items-center justify-center text-sm" aria-label="locked">
        🔒
      </span>
    ) : (
      <span className={`w-10 h-10 rounded-xl inline-flex items-center justify-center font-semibold ${state === "now" ? "bg-white text-[#0f1f3d]" : "bg-white/90 border border-[#e3eaf6]"}`}>{n}</span>
    );
  const cls = `w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left ${state === "now" ? "bg-[#0f1f3d] text-white shadow-lg" : state === "locked" ? "opacity-70" : "hover:bg-white/70"}`;
  const inner = (
    <>
      {box}
      <span className="flex-1 min-w-0">
        <span className="block font-medium md:text-lg leading-tight truncate" lang="nb">
          {title}
        </span>
        {sub && <span className={`block text-sm truncate ${state === "now" ? "text-white/70" : "text-[var(--color-ink-soft)]"}`}>{sub}</span>}
      </span>
      <span className={`text-sm tabular-nums shrink-0 ${state === "now" ? "text-white/80" : "text-[var(--color-ink-soft)]"}`}>{minutes} min</span>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={cls} {...testid}>
      {inner}
    </button>
  ) : (
    <div className={cls} {...testid}>
      {inner}
    </div>
  );
}

/* ---------- home ---------- */

export function SimpleHome({
  due,
  onLesson,
  onReview,
  onTalk,
  onCheckup,
  onInterview,
  onFull,
}: {
  due: number;
  onCheckup: () => void;
  onInterview: () => void;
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
  const week = DAYS.filter((d) => d.week === day.week);
  const weekDone = week.filter((d) => p.completed[d.id]).length;
  const preview = day.scenario.lines.slice(0, 2);

  return (
    <div data-testid="simple-home" className="min-w-0">
      <h2 className="text-3xl md:text-5xl font-medium tracking-tight">Hei! 👋</h2>
      <p className="text-[var(--color-ink-soft)] text-lg md:text-xl mt-2">
        {doneCount === 0 ? "Let's learn some Norwegian, one short lesson at a time." : `You've done ${doneCount} ${doneCount === 1 ? "lesson" : "lessons"}. Keep going!`}
      </p>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <div className="min-w-0">
          {/* the next lesson, like a video card: a scene preview and a Start button */}
          <button type="button" data-testid="simple-start" data-day={day.id} onClick={() => onLesson(day)} className={`${GLASS} block w-full p-2.5 text-left group`}>
            <span
              className="block rounded-[22px] p-5 md:p-8 min-h-[15rem] md:min-h-[19rem] relative overflow-hidden"
              style={{ background: "radial-gradient(500px 300px at 20% 10%, #cfe2fb, transparent 70%), radial-gradient(500px 300px at 90% 90%, #cdeedf, transparent 70%), linear-gradient(135deg,#e6f0fd,#eaf7f1)" }}
            >
              <span className="block text-sm md:text-base text-[#1f47a8] font-medium">{allDone ? "Do it again" : `Lesson ${day.day} · ${day.scenario.setting}`}</span>
              <span className="mt-4 flex flex-col gap-3 max-w-xl">
                {preview.map((l, i) => (
                  <span key={i} className={`flex flex-col gap-1 ${l.who === "Du" ? "items-end self-end text-right" : "items-start"}`}>
                    <span className={chip(l.who === "Du")}>{who(l.who)}</span>
                    <span className="rounded-2xl bg-white/85 px-4 py-2.5 text-lg md:text-2xl shadow-sm" lang="nb">
                      {l.no}
                    </span>
                  </span>
                ))}
              </span>
              <span className="absolute left-4 right-4 bottom-4 md:left-6 md:right-6 md:bottom-5 flex items-center gap-3 rounded-full bg-black/55 backdrop-blur px-3 py-2 text-white">
                <span className="w-9 h-9 rounded-full bg-white text-[#0f1f3d] inline-flex items-center justify-center text-sm shrink-0">▶</span>
                <span className="text-sm tabular-nums shrink-0">~{LESSON_MIN} min</span>
                <span className="flex-1 h-1.5 rounded-full bg-white/30 overflow-hidden">
                  <span className="block h-full bg-white/90" style={{ width: `${(weekDone / week.length) * 100}%` }} />
                </span>
                <span className="text-sm shrink-0 hidden sm:inline">
                  week {day.week}: {weekDone}/{week.length}
                </span>
              </span>
            </span>
            <span className="flex flex-wrap items-center justify-between gap-3 px-3 md:px-4 pt-4 pb-2">
              <span className="min-w-0">
                <span className="block text-2xl md:text-4xl font-medium tracking-tight" lang="nb">
                  {day.title}
                </span>
                <span className="block text-lg text-[var(--color-ink-soft)]">{day.en}</span>
              </span>
              <span className="rounded-full bg-[#0f1f3d] text-white px-7 py-3 text-lg font-medium group-hover:bg-[#2456c9]">▶ Start</span>
            </span>
          </button>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {[
              { id: "simple-review", icon: "🔁", title: "Practise old words", sub: due ? `${due} ready to practise` : "Nothing to practise yet", on: onReview, off: due === 0 },
              { id: "simple-talk", icon: "💬", title: "Talk with your tutor", sub: talkDay.talk.title, on: () => onTalk(talkDay), day: talkDay.id, nb: true },
              { id: "simple-checkup", icon: "🩺", title: "Check-up", sub: "What should I work on?", on: onCheckup },
              { id: "simple-interview", icon: "💼", title: "Job interview", sub: "Practise for an interview in Norwegian", on: onInterview },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={t.id}
                data-day={t.day}
                disabled={t.off}
                onClick={t.on}
                className={`${GLASS} rounded-[22px] p-5 text-left hover:bg-white/90 disabled:opacity-60 disabled:hover:bg-white/70`}
              >
                <span className="w-11 h-11 rounded-xl bg-[#d9e7fd] inline-flex items-center justify-center text-2xl">{t.icon}</span>
                <span className="block text-lg md:text-xl font-medium mt-3">{t.title}</span>
                <span className="block text-[var(--color-ink-soft)]" lang={t.nb ? "nb" : undefined}>
                  {t.sub}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* this week's lessons */}
        <aside className={`${GLASS} p-3 md:p-4`} data-testid="simple-week">
          <div className="flex items-center gap-3 px-2 pt-1 pb-3">
            <Ring pct={weekDone / week.length} />
            <span className="min-w-0">
              <span className="block text-xl font-medium">This week</span>
              <span className="block text-sm text-[var(--color-ink-soft)]">
                Week {day.week} · {weekDone} of {week.length} done
              </span>
            </span>
          </div>
          <div className="space-y-1">
            {week.map((d) => {
              const done = !!p.completed[d.id];
              const now = d.id === day.id && !allDone;
              const open = D.isDayOpen(DAYS, p, d.id);
              return (
                <OutlineRow
                  key={d.id}
                  state={now ? "now" : done ? "done" : open ? "next" : "locked"}
                  n={d.day}
                  title={d.title}
                  sub={d.en}
                  minutes={LESSON_MIN}
                  onClick={open ? () => onLesson(d) : undefined}
                  testid={{ "data-week-day": d.id }}
                />
              );
            })}
          </div>
        </aside>
      </div>

      <div className="mt-8 text-center">
        <button type="button" data-testid="simple-full" onClick={onFull} className="text-sm underline text-[var(--color-muted)] hover:text-[var(--color-ink)]">
          Show everything (grammar, verbs, the full course)
        </button>
      </div>
    </div>
  );
}

/* ---------- a lesson, one screen at a time ---------- */

type Step = "listen" | "words" | "practice" | "yourturn" | "ask-talk" | "talk" | "done";
const STEP_NAMES: { id: "listen" | "words" | "practice" | "yourturn" | "talk"; label: string; heading: string }[] = [
  { id: "listen", label: "Listen", heading: "Listen to the conversation" },
  { id: "words", label: "Words", heading: "New words" },
  { id: "practice", label: "Practise", heading: "Practise" },
  { id: "yourturn", label: "Your turn", heading: "Your turn" },
  { id: "talk", label: "Talk", heading: "Talk with your tutor" },
];
const stepIndex = (s: Step) => (s === "ask-talk" ? STEP_NAMES.length - 1 : s === "done" ? STEP_NAMES.length : STEP_NAMES.findIndex((x) => x.id === s));

/** The step dots, for screens too narrow for the outline. */
function Steps({ step }: { step: Step }) {
  const at = stepIndex(step);
  return (
    <ol className="flex lg:hidden items-center justify-center gap-2 mb-5" data-testid="simple-steps">
      {STEP_NAMES.map((s, i) => (
        <li key={s.id} className={`flex items-center gap-1.5 text-sm ${i === at ? "font-semibold" : "text-[var(--color-ink-soft)]"}`}>
          <span className={`w-8 h-8 rounded-full inline-flex items-center justify-center text-sm ${i < at ? "bg-[#d3f0e4] text-[#11694d]" : i === at ? "bg-[#0f1f3d] text-white" : "bg-white/80"}`}>{i < at ? "✓" : i + 1}</span>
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
  track = "course",
  onFinish,
  onExit,
}: {
  day: D.Day;
  /** "interview": a job-interview lesson, outside the course (its own progress; you pick how to answer). */
  track?: "course" | "interview";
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
  const at = stepIndex(step);

  const go = (s: Step) => {
    setStep(s);
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const finish = (talked: boolean) => {
    if (!finished.current && !talkOnly) {
      finished.current = true;
      if (track === "interview") saveInterview(completeInterview(loadInterview(), day.id, Date.now()));
      else saveDayProgress(D.completeDay(DAYS, loadDayProgress(), day.id, Date.now()));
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

  const label = track === "interview" ? "Interview" : "Lesson";
  const heading = talkOnly ? "Talk with your tutor" : step === "done" ? "All done" : step === "ask-talk" ? "One more thing" : STEP_NAMES[at].heading;

  return (
    <div ref={top} data-testid="simple-lesson" data-step={step} data-day={day.id} className="scroll-mt-24 min-w-0">
      <div className="flex items-center justify-between gap-3 mb-2">
        <button type="button" onClick={onExit} data-testid="simple-exit" className="rounded-full bg-white/80 border border-white px-4 py-2 text-base shadow-sm hover:bg-white">
          ← Home
        </button>
        <span className="text-sm md:text-base text-[var(--color-ink-soft)] truncate" lang="nb">
          {label} {day.day} · {day.title}
        </span>
      </div>
      <h2 className="text-3xl md:text-5xl font-medium tracking-tight mt-4 mb-5">{heading}</h2>
      {!talkOnly && <Steps step={step} />}

      <div className={`grid grid-cols-1 ${talkOnly ? "" : "lg:grid-cols-[minmax(0,1fr)_320px]"} gap-5 items-start`}>
        <div className="min-w-0">
          {step === "listen" && (
            <section className={`${GLASS} p-4 md:p-6`} data-testid="simple-listen" data-line={line}>
              <p className="text-lg text-[var(--color-ink-soft)] mb-3">{day.scenario.setting}</p>
              {/* the conversation so far, small, then the current line big */}
              {line > 0 && (
                <div className="space-y-2 mb-4" data-testid="simple-history">
                  {lines.slice(0, line).map((l, i) => (
                    <div key={i} className={`flex items-center gap-2 ${l.who === "Du" ? "justify-end" : ""}`}>
                      <span className={chip(l.who === "Du")}>{who(l.who)}</span>
                      <span className="rounded-2xl bg-white/80 px-3 py-1.5 text-[var(--color-ink-soft)]" lang="nb">
                        {l.no}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div
                className="rounded-[22px] p-6 md:p-10 min-h-[15rem] flex flex-col justify-center text-center"
                style={{ background: "radial-gradient(500px 280px at 15% 0%, #cfe2fb, transparent 70%), radial-gradient(500px 280px at 90% 100%, #fbe6c4, transparent 70%), linear-gradient(135deg,#e8f1fd,#fbf3e6)" }}
              >
                <span className="self-center">
                  <span className={chip(lines[line].who === "Du")}>{who(lines[line].who)}</span>
                </span>
                <p className="text-3xl md:text-5xl font-medium leading-tight mt-3" lang="nb" data-testid="simple-no">
                  {lines[line].no}
                </p>
                <p className="text-xl md:text-2xl text-[var(--color-ink-soft)] mt-4">{lines[line].en}</p>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span className="text-sm tabular-nums text-[var(--color-ink-soft)] shrink-0">
                  {line + 1}/{lines.length}
                </span>
                <span className="flex-1 h-1.5 rounded-full bg-[#dfe8f7] overflow-hidden">
                  <span className="block h-full bg-[#2456c9]" style={{ width: `${((line + 1) / lines.length) * 100}%` }} />
                </span>
              </div>
              <div className="mt-5 flex flex-col sm:flex-row gap-3 justify-center">
                <Hear voice={voice} text={lines[line].no} />
                <button type="button" data-testid="simple-next" onClick={() => (line + 1 < lines.length ? setLine(line + 1) : go("words"))} className={PRIMARY}>
                  Next →
                </button>
              </div>
            </section>
          )}

          {step === "words" && (
            <section className={`${GLASS} p-4 md:p-6`} data-testid="simple-words">
              <p className="text-[var(--color-ink-soft)] text-lg mb-4">{voice.hasVoice ? "Tap a word to hear it." : "Say each word out loud."}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {words.map((n) => {
                  const icon = gloss(n.indef)?.icon ?? gloss(n.def)?.icon;
                  return (
                    <button
                      key={n.indef}
                      type="button"
                      data-word={n.indef}
                      onClick={() => voice.speak(n.def)}
                      className="flex items-center gap-4 rounded-2xl bg-white/85 border border-white p-4 text-left shadow-sm hover:bg-white"
                    >
                      <span className="w-14 h-14 rounded-2xl bg-[#e3eefc] text-3xl inline-flex items-center justify-center shrink-0" aria-hidden>
                        {icon ?? "🔊"}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-2xl md:text-3xl font-medium" lang="nb">
                          {n.def}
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

          {step === "practice" && <BuildRound day={day} voice={voice} simple onDone={() => go("yourturn")} />}

          {step === "yourturn" && <YourTurn day={day} voice={voice} choose={track === "interview"} onDone={() => go("ask-talk")} />}

          {step === "ask-talk" && (
            <section className={`${GLASS} p-6 md:p-10 text-center`} data-testid="simple-ask-talk">
              <span className="w-16 h-16 rounded-2xl bg-[#d9e7fd] text-4xl inline-flex items-center justify-center">💬</span>
              <p className="text-2xl md:text-3xl font-medium mt-4">Want to try a short chat?</p>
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
            <section className={`${GLASS} p-3 md:p-5`} data-testid="simple-talk-step">
              <TalkGame day={day} speech={voice as never} stage={stage} simple />
              <div className="mt-6 flex justify-center">
                <button type="button" data-testid="simple-finish" onClick={() => finish(true)} className={PRIMARY}>
                  {talkOnly ? "I'm done" : "Finish the lesson ✓"}
                </button>
              </div>
            </section>
          )}

          {step === "done" && (
            <section className={`${GLASS} p-8 md:p-12 text-center`} data-testid="simple-done">
              <p className="text-6xl">🎉</p>
              <p className="text-3xl md:text-4xl font-medium tracking-tight mt-3">{talkOnly ? "Godt jobbet!" : `${label} ${day.day} done!`}</p>
              <p className="text-[var(--color-ink-soft)] md:text-lg mt-2">
                {talkOnly ? "Well done." : track === "interview" ? "Bra jobbet! These answers now come back in Practise old words, so they stick." : "Bra jobbet! Come back tomorrow for the next one. The words from today come back for practice."}
              </p>
              <div className="mt-6 flex justify-center">
                <button type="button" data-testid="simple-home-btn" onClick={onExit} className={PRIMARY}>
                  Back home
                </button>
              </div>
            </section>
          )}
        </div>

        {/* the lesson's outline: done steps checked, the current one a black pill */}
        {!talkOnly && (
          <aside className={`${GLASS} p-3 md:p-4 hidden lg:block`} data-testid="simple-outline">
            <div className="flex items-center gap-3 px-2 pt-1 pb-3">
              <Ring pct={Math.min(at, STEP_NAMES.length) / STEP_NAMES.length} />
              <span className="min-w-0">
                <span className="block text-xl font-medium truncate" lang="nb">
                  {day.title}
                </span>
                <span className="block text-sm text-[var(--color-ink-soft)]">
                  {label} {day.day}
                </span>
              </span>
            </div>
            <div className="space-y-1">
              {STEP_NAMES.map((s, i) => (
                <OutlineRow key={s.id} state={i < at ? "done" : i === at ? "now" : "next"} n={i + 1} title={s.label} minutes={STEP_MIN[s.id]} testid={{ "data-outline": s.id }} />
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

/* ---------- your turn: the scene again, and you answer ---------- */

/** The week the learner has reached in the course (for how hard "Your turn" starts outside the course). */
function courseWeek(): number {
  try {
    return DAY_BY_ID.get(loadDayProgress().current)?.week ?? 1;
  } catch {
    return 1;
  }
}
const MODE_SHORT: Record<G.Mode, string> = { pick: "Choose", build: "Build", write: "Write" };

type Answered = { turn: G.Turn; verdict: "right" | "close" | "wrong"; given: string };

/** The day's scene with you in it: the other person speaks, you answer each of your lines. */
export function YourTurn({
  day,
  voice,
  choose = false,
  onDone,
}: {
  day: D.Day;
  voice: Voice;
  /** Let the learner pick how to answer (interview lessons); otherwise the course week decides. */
  choose?: boolean;
  onDone: (right: number, total: number) => void;
}) {
  const ts = useMemo(() => G.turns(day), [day]);
  const [mode, setMode] = useState<G.Mode>(() => (choose ? G.modeFor(courseWeek()) : G.modeFor(day.week)));
  const rng = useMemo(() => mulberry32((Math.random() * 2 ** 32) >>> 0), []);
  const [i, setI] = useState(0);
  const [done, setDone] = useState<Answered[]>([]);
  const [fb, setFb] = useState<Answered | null>(null);
  const [hint, setHint] = useState(false);
  const [typed, setTyped] = useState("");
  const [placed, setPlaced] = useState<number[]>([]);
  const t = ts[i];
  const options = useMemo(() => (mode === "pick" && t ? G.pickOptions(day, t, DAYS, rng) : []), [mode, t, day, rng]);
  const tiles = useMemo(() => (mode === "build" && t ? G.buildTiles(t, rng) : []), [mode, t, rng]);
  const speak = voice.speak;
  useEffect(() => {
    if (t?.before) speak(t.before.no);
  }, [t, speak]);

  if (!t) return null;
  const answer = (verdict: Answered["verdict"], given: string) => {
    if (fb) return;
    setFb({ turn: t, verdict, given });
    voice.speak(t.you.no);
  };
  const next = () => {
    const all = [...done, fb!];
    if (i + 1 >= ts.length) return onDone(all.filter((a) => a.verdict === "right").length, ts.length);
    setDone(all);
    setI(i + 1);
    setFb(null);
    setHint(false);
    setTyped("");
    setPlaced([]);
  };
  // The conversation so far: every line before this turn (your answered lines as you should say them).
  const history = day.scenario.lines.slice(0, t.before ? t.at - 1 : t.at);

  return (
    <section className={`${GLASS} p-4 md:p-6`} data-testid="yourturn" data-mode={mode} data-turn={i}>
      <div className="rounded-[22px] bg-white/80 border border-white p-4 md:p-5">
        <p className="text-sm uppercase tracking-wider text-[#1f47a8] font-medium">The situation</p>
        <p className="text-lg md:text-xl mt-1">{day.scenario.setting}</p>
        <p className="text-[var(--color-ink-soft)] mt-1">
          This time you speak. You answer {ts.length} times. {G.MODE_LABEL[mode]}.
        </p>
        {choose && (
          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="How do you want to answer?" data-testid="yourturn-modes">
            <span className="text-sm text-[var(--color-ink-soft)]">Answer by:</span>
            {(["pick", "build", "write"] as G.Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                data-mode-choice={m}
                aria-pressed={mode === m}
                disabled={!!fb}
                onClick={() => {
                  setMode(m);
                  setTyped("");
                  setPlaced([]);
                  setHint(false);
                }}
                className={`rounded-full px-4 py-1.5 text-sm font-medium border disabled:opacity-50 ${mode === m ? "bg-[#0f1f3d] text-white border-[#0f1f3d]" : "bg-white border-white hover:border-[#2456c9]"}`}
              >
                {MODE_SHORT[m]}
              </button>
            ))}
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="space-y-2 mt-4" data-testid="yourturn-history">
          {history.map((l, k) => (
            <div key={k} className={`flex items-center gap-2 ${l.who === "Du" ? "justify-end" : ""}`}>
              <span className={chip(l.who === "Du")}>{who(l.who)}</span>
              <span className="rounded-2xl bg-white/80 px-3 py-1.5 text-[var(--color-ink-soft)]" lang="nb">
                {l.no}
              </span>
            </div>
          ))}
        </div>
      )}

      {t.before && (
        <div className="mt-4 rounded-[22px] p-5 md:p-6" style={{ background: "linear-gradient(135deg,#e8f1fd,#eef8f3)" }} data-testid="yourturn-before">
          <span className={chip(false)}>{who(t.before.who)}</span>
          <p className="text-2xl md:text-4xl font-medium mt-2 leading-snug" lang="nb">
            {t.before.no}
          </p>
          <p className="text-lg text-[var(--color-ink-soft)] mt-1">{t.before.en}</p>
        </div>
      )}

      <div className="mt-4 text-center">
        <span className={chip(true)}>You</span>
        <p className="text-xl md:text-2xl font-medium mt-2">What do you say?</p>
        {mode === "pick" && !fb ? (
          hint ? (
            <p className="text-[var(--color-ink-soft)] md:text-lg mt-1" data-testid="yourturn-cue">
              You want to say: “{t.you.en}”
            </p>
          ) : (
            <button type="button" data-testid="yourturn-hint" onClick={() => setHint(true)} className="mt-1 text-sm underline text-[var(--color-muted)]">
              Show a hint
            </button>
          )
        ) : (
          <p className="text-[var(--color-ink-soft)] md:text-lg mt-1" data-testid="yourturn-cue">
            You want to say: “{t.you.en}”
          </p>
        )}
      </div>

      {mode === "pick" && (
        <div className="mt-4 grid grid-cols-1 gap-2.5 max-w-2xl mx-auto">
          {options.map((o) => (
            <button
              key={o}
              type="button"
              data-option={o}
              disabled={!!fb}
              onClick={() => answer(o === t.you.no ? "right" : "wrong", o)}
              lang="nb"
              className={`rounded-2xl border-2 px-5 py-4 text-lg md:text-2xl text-left shadow-sm ${fb && o === t.you.no ? "border-[var(--color-good)] bg-[#e6f6ee]" : fb?.given === o ? "border-[var(--color-bad)] bg-[#fde2dc]" : "border-white bg-white hover:border-[#2456c9]"}`}
            >
              {o}
            </button>
          ))}
        </div>
      )}

      {mode === "build" && (
        <div className="text-center">
          <WordSlots tiles={tiles} order={tiles.map((_, k) => k)} placed={placed} setPlaced={setPlaced} slots={tiles.length} disabled={!!fb} />
          {!fb && (
            <button
              type="button"
              data-testid="yourturn-check"
              disabled={placed.length === 0}
              onClick={() => answer(G.buildRight(placed.map((k) => tiles[k]), t) ? "right" : "wrong", placed.map((k) => tiles[k]).join(" "))}
              className={`${PRIMARY} mt-5 disabled:opacity-40`}
            >
              Check
            </button>
          )}
        </div>
      )}

      {mode === "write" && (
        <form
          className="mt-4 flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto"
          onSubmit={(e) => {
            e.preventDefault();
            if (!typed.trim()) return;
            const v = G.writeVerdict(typed, t);
            answer(v === "nordic" ? "right" : v, typed);
          }}
        >
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={!!fb}
            aria-label="Your answer"
            data-testid="yourturn-input"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            lang="nb"
            className="flex-1 min-w-0 rounded-2xl border-2 border-white bg-white px-4 py-3 text-lg md:text-2xl shadow-sm focus:border-[#2456c9] outline-none"
          />
          {!fb && (
            <button type="submit" data-testid="yourturn-check" className={PRIMARY}>
              Check
            </button>
          )}
        </form>
      )}

      {fb && (
        <div
          className={`mt-5 rounded-2xl px-5 py-4 max-w-2xl mx-auto ${fb.verdict === "right" ? "bg-[#e6f6ee]" : fb.verdict === "close" ? "bg-[#fdf1d8]" : "bg-[#fde2dc]"}`}
          data-testid="yourturn-feedback"
          data-verdict={fb.verdict}
        >
          <p className="font-semibold text-lg">{fb.verdict === "right" ? "✅ Riktig!" : fb.verdict === "close" ? "Almost! Compare:" : "Not quite. You'd say:"}</p>
          <p className="text-xl md:text-2xl mt-1" lang="nb">
            {t.you.no}
          </p>
          <p className="text-[var(--color-ink-soft)]">{t.you.en}</p>
        </div>
      )}

      {fb && (
        <div className="mt-5 flex justify-center">
          <button type="button" data-testid="yourturn-next" onClick={next} className={PRIMARY}>
            {i + 1 >= ts.length ? "Done →" : "Next →"}
          </button>
        </div>
      )}
      <p className="mt-4 text-center text-sm text-[var(--color-muted)]">
        {i + 1} of {ts.length}
      </p>
    </section>
  );
}
