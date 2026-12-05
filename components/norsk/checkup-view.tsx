"use client";
/*
 * The check-up screens: a short quiz, then your score per area, what you're struggling with,
 * and the lessons to do for it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import * as C from "./checkup";
import { DAYS, loadDayProgress } from "./day-data";
import { DRILLS, noteTutorMiss } from "./rule-data";
import { mulberry32 } from "./engine";
import type { Day } from "./days";
import type { Voice } from "./today";

const BIG_BTN = "w-full sm:w-auto px-8 py-4 rounded-full text-lg md:text-xl font-semibold";
const PRIMARY = `${BIG_BTN} bg-[var(--color-ink)] text-white hover:bg-[var(--color-accent)]`;
const SECONDARY = `${BIG_BTN} border-2 border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)]`;
const seed = () => (Math.random() * 2 ** 32) >>> 0;

function loadHistory(): C.History {
  try {
    return C.parseHistory(localStorage.getItem(C.CHECKUP_STORE));
  } catch {
    return [];
  }
}
function saveHistory(h: C.History) {
  try {
    localStorage.setItem(C.CHECKUP_STORE, JSON.stringify(h));
  } catch {
    /* private mode */
  }
}

/** One question per screen. Calls onDone with every answer, first try only. */
function Quiz({ questions, voice, onDone }: { questions: C.Question[]; voice: Voice; onDone: (a: C.Answer[]) => void }) {
  const [i, setI] = useState(0);
  const [given, setGiven] = useState<string | null>(null);
  const answers = useRef<C.Answer[]>([]);
  const q = questions[i];
  const pick = (o: string) => {
    if (given) return;
    setGiven(o);
    answers.current.push({ id: q.id, area: q.area, rule_ids: q.rule_ids, right: o === q.answer, verb: q.verb });
    voice.speak(q.prompt.includes("___") ? q.prompt.replace("___", q.answer) : q.answer);
  };
  const next = () => {
    if (i + 1 >= questions.length) return onDone(answers.current);
    setI(i + 1);
    setGiven(null);
  };
  const area = C.AREA_BY_ID.get(q.area)!;
  const right = given === q.answer;
  return (
    <section data-testid="checkup-quiz" data-q={q.id} data-area={q.area}>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-2 rounded-full bg-[var(--color-line)] overflow-hidden">
          <div className="h-full bg-[var(--color-good)]" style={{ width: `${(i / questions.length) * 100}%` }} />
        </div>
        <span className="text-sm tabular-nums text-[var(--color-muted)]" data-testid="checkup-counter">
          {i + 1} of {questions.length}
        </span>
      </div>
      <div className="rounded-[28px] bg-white border border-[var(--color-line-strong)] p-6 md:p-10 text-center">
        <p className="text-sm md:text-base text-[var(--color-muted)]">
          {area.emoji} {area.title}
        </p>
        <p className="text-2xl md:text-4xl font-semibold mt-3 leading-snug" lang="nb">
          {q.prompt.includes("___")
            ? q.prompt.split("___").map((part, k, arr) => (
                <span key={k}>
                  {part}
                  {k < arr.length - 1 && (
                    <span className="inline-block min-w-[3ch] border-b-4 border-[var(--color-accent)] text-[var(--color-accent)]">{given ? q.answer : " "}</span>
                  )}
                </span>
              ))
            : q.prompt}
        </p>
        <p className="text-lg md:text-xl text-[var(--color-ink-soft)] mt-3">{q.en}</p>
        <div className="mt-6 grid grid-cols-1 gap-2.5 max-w-xl mx-auto">
          {q.options.map((o) => (
            <button
              key={o}
              type="button"
              data-option={o}
              disabled={!!given}
              onClick={() => pick(o)}
              lang="nb"
              className={`rounded-2xl border-2 px-5 py-4 text-xl md:text-2xl ${given && o === q.answer ? "border-[var(--color-good)] bg-[#e6f6ee]" : given === o ? "border-[var(--color-bad)] bg-[#fde2dc]" : "border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)]"}`}
            >
              {o}
            </button>
          ))}
        </div>
        {given && (
          <div className={`mt-5 rounded-2xl px-5 py-4 text-left max-w-xl mx-auto ${right ? "bg-[#e6f6ee]" : "bg-[#fde2dc]"}`} data-testid="checkup-feedback" data-right={String(right)}>
            <p className="font-semibold text-lg">{right ? "✅ Riktig!" : "Not quite."}</p>
            {!right && (
              <p className="mt-1 text-lg" lang="nb">
                Answer: <b>{q.answer}</b>
              </p>
            )}
            {!right && q.notes?.[given] && <p className="mt-1">💡 {q.notes[given]}</p>}
          </div>
        )}
        {given && (
          <div className="mt-6 flex justify-center">
            <button type="button" data-testid="checkup-next" onClick={next} className={PRIMARY}>
              {i + 1 >= questions.length ? "See my results" : "Next →"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

type Screen = { kind: "intro" } | { kind: "quiz"; qs: C.Question[]; key: number } | { kind: "results"; r: C.Result; asked: C.Question[]; answers: C.Answer[] } | { kind: "practice"; area: C.AreaId; qs: C.Question[]; key: number; back: Screen } | { kind: "practice-done"; area: C.AreaId; right: number; total: number; back: Screen };

export function Checkup({ voice, onLesson, onExit }: { voice: Voice; onLesson: (day: Day) => void; onExit: () => void }) {
  const [screen, setScreen] = useState<Screen>({ kind: "intro" });
  const [history, setHistory] = useState<C.History>([]);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setHistory(loadHistory());
  }, []);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [screen.kind]);
  const last = history[history.length - 1];

  const start = () => setScreen({ kind: "quiz", qs: C.buildCheckup(DRILLS, mulberry32(seed())), key: Date.now() });
  const finish = (qs: C.Question[], answers: C.Answer[]) => {
    const r = C.score(answers, Date.now());
    const h = C.addResult(loadHistory(), r);
    saveHistory(h);
    setHistory(h);
    // Each rule you missed comes back in rule review, the same as a tutor correction.
    for (const rule of new Set(answers.filter((a) => !a.right).flatMap((a) => a.rule_ids))) noteTutorMiss(rule);
    setScreen({ kind: "results", r, asked: qs, answers });
  };

  return (
    <div ref={top} data-testid="checkup" data-screen={screen.kind} className="scroll-mt-24 max-w-3xl mx-auto min-w-0">
      <div className="flex items-center justify-between gap-3 mb-4">
        <button type="button" onClick={onExit} data-testid="checkup-exit" className="text-base text-[var(--color-muted)] hover:text-[var(--color-ink)]">
          ← Home
        </button>
        <span className="text-sm md:text-base text-[var(--color-muted)]">🩺 Check-up</span>
      </div>

      {screen.kind === "intro" && (
        <section className="text-center py-4" data-testid="checkup-intro">
          <p className="text-6xl">🩺</p>
          <p className="text-3xl md:text-4xl font-black mt-3">What should I work on?</p>
          <p className="text-lg md:text-xl text-[var(--color-ink-soft)] mt-3 max-w-xl mx-auto">
            {C.AREAS.length * C.PER_AREA} quick questions, just tap the answer. Mistakes are fine: they show what to practise. At the end you get a score
            and the lessons to do next.
          </p>
          <ul className="mt-5 flex flex-wrap justify-center gap-2 text-sm md:text-base">
            {C.AREAS.map((a) => (
              <li key={a.id} className="rounded-full bg-white border border-[var(--color-line-strong)] px-3 py-1">
                {a.emoji} {a.title}
              </li>
            ))}
          </ul>
          {last && (
            <p className="mt-4 text-[var(--color-muted)]" data-testid="checkup-last">
              Last time: {last.right} of {last.total}
            </p>
          )}
          <div className="mt-6 flex justify-center">
            <button type="button" data-testid="checkup-start" onClick={start} className={PRIMARY}>
              Start the check-up
            </button>
          </div>
        </section>
      )}

      {screen.kind === "quiz" && <Quiz key={screen.key} questions={screen.qs} voice={voice} onDone={(a) => finish(screen.qs, a)} />}

      {screen.kind === "results" && (
        <Results
          r={screen.r}
          answers={screen.answers}
          prev={history.length >= 2 ? history[history.length - 2] : undefined}
          onLesson={onLesson}
          onPractise={(area) =>
            setScreen({ kind: "practice", area, qs: C.areaQuestions(area, DRILLS, 8, mulberry32(seed()), new Set(screen.asked.map((q) => q.id))), key: Date.now(), back: screen })
          }
          onAgain={start}
          onExit={onExit}
        />
      )}

      {screen.kind === "practice" && (
        <>
          <p className="text-center text-xl md:text-2xl font-semibold mb-4">
            Practise: {C.AREA_BY_ID.get(screen.area)!.emoji} {C.AREA_BY_ID.get(screen.area)!.title}
          </p>
          <Quiz
            key={screen.key}
            questions={screen.qs}
            voice={voice}
            onDone={(a) => {
              for (const rule of new Set(a.filter((x) => !x.right).flatMap((x) => x.rule_ids))) noteTutorMiss(rule);
              setScreen({ kind: "practice-done", area: screen.area, right: a.filter((x) => x.right).length, total: a.length, back: screen.back });
            }}
          />
        </>
      )}

      {screen.kind === "practice-done" && (
        <section className="text-center py-6" data-testid="checkup-practice-done">
          <p className="text-6xl">{screen.right / screen.total >= 0.75 ? "🎉" : "💪"}</p>
          <p className="text-3xl font-black mt-3">
            {screen.right} of {screen.total} right
          </p>
          <p className="text-[var(--color-ink-soft)] md:text-lg mt-2">{screen.right / screen.total >= 0.75 ? "Much better. Keep it up!" : "It takes a few rounds. Try the lesson for it too."}</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button type="button" data-testid="checkup-back" onClick={() => setScreen(screen.back)} className={PRIMARY}>
              Back to my results
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function Results({
  r,
  answers,
  prev,
  onLesson,
  onPractise,
  onAgain,
  onExit,
}: {
  r: C.Result;
  answers: C.Answer[];
  prev?: C.Result;
  onLesson: (day: Day) => void;
  onPractise: (area: C.AreaId) => void;
  onAgain: () => void;
  onExit: () => void;
}) {
  const weak = C.struggles(r);
  const p = useMemo(() => loadDayProgress(), []);
  const missedVerbs = answers.filter((a) => a.area === "verbs" && !a.right && a.verb).map((a) => a.verb!);
  const pct = Math.round((r.right / r.total) * 100);
  return (
    <section data-testid="checkup-results">
      <div className="text-center">
        <p className="text-lg text-[var(--color-ink-soft)]">Your score</p>
        <p className="text-5xl md:text-6xl font-black tabular-nums" data-testid="checkup-score">
          {r.right} <span className="text-[var(--color-muted)] text-3xl md:text-4xl">of {r.total}</span>
        </p>
        <p className="text-lg md:text-xl mt-1">
          {pct >= 85 ? "Fantastisk! 🌟" : pct >= 65 ? "Bra jobbet! 👍" : "A good start. Here's where to focus. 💪"}
          {prev && <span className="text-[var(--color-muted)]"> · last time {prev.right} of {prev.total}</span>}
        </p>
      </div>

      <ul className="mt-6 space-y-2" data-testid="checkup-areas">
        {r.areas.map((s) => {
          const a = C.AREA_BY_ID.get(s.area)!;
          const bad = weak.some((w) => w.area === s.area);
          return (
            <li key={s.area} data-area={s.area} data-right={s.right} data-weak={String(bad)} className="flex items-center gap-3 rounded-2xl bg-white border border-[var(--color-line-strong)] px-4 py-3">
              <span className="text-2xl w-8 text-center" aria-hidden>
                {a.emoji}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold md:text-lg">{a.title}</span>
                <span className="block h-2 mt-1 rounded-full bg-[var(--color-line)] overflow-hidden">
                  <span className={`block h-full ${bad ? "bg-[var(--color-bad)]" : "bg-[var(--color-good)]"}`} style={{ width: `${s.pct * 100}%` }} />
                </span>
              </span>
              <span className="tabular-nums font-semibold md:text-lg">
                {s.right}/{s.total}
              </span>
            </li>
          );
        })}
      </ul>

      {weak.length === 0 ? (
        <div className="mt-6 rounded-2xl bg-[#e6f6ee] p-5 text-center" data-testid="checkup-none">
          <p className="text-xl font-semibold">Nothing stands out. 🎉</p>
          <p className="mt-1 md:text-lg">You got at least 2 of 3 everywhere. Keep going with your daily lessons.</p>
        </div>
      ) : (
        <div className="mt-8" data-testid="checkup-focus">
          <p className="text-2xl md:text-3xl font-bold text-center">What you&apos;re struggling with</p>
          <div className="mt-4 space-y-4">
            {weak.slice(0, 3).map((s) => {
              const a = C.AREA_BY_ID.get(s.area)!;
              const lessons = C.lessonsFor(s.area, DAYS, p, missedVerbs);
              return (
                <div key={s.area} data-focus={s.area} className="rounded-[24px] border-2 border-[var(--color-line-strong)] bg-white p-5 md:p-6">
                  <p className="text-xl md:text-2xl font-bold">
                    {a.emoji} {a.title} <span className="text-[var(--color-muted)] font-normal text-lg">· {s.right} of {s.total} right</span>
                  </p>
                  <p className="text-[var(--color-ink-soft)] md:text-lg mt-1">{a.en}</p>
                  {s.area === "verbs" && missedVerbs.length > 0 && (
                    <p className="mt-1 md:text-lg" lang="nb">
                      Missed: {missedVerbs.join(", ")}
                    </p>
                  )}
                  {lessons.length > 0 && (
                    <>
                      <p className="mt-4 font-semibold">Lessons to do:</p>
                      <ul className="mt-2 space-y-2">
                        {lessons.map(({ day, open }) => (
                          <li key={day.id}>
                            {open ? (
                              <button
                                type="button"
                                data-lesson={day.id}
                                onClick={() => onLesson(day)}
                                className="w-full flex items-center justify-between gap-3 rounded-xl bg-[var(--color-cream)] px-4 py-3 text-left hover:bg-[#ece6ff]"
                              >
                                <span>
                                  <span className="block font-semibold" lang="nb">
                                    Lesson {day.day} · {day.title}
                                  </span>
                                  <span className="block text-sm text-[var(--color-ink-soft)]">
                                    {day.en}
                                    {p.completed[day.id] ? " · do it again" : ""}
                                  </span>
                                </span>
                                <span className="font-bold">▶</span>
                              </button>
                            ) : (
                              <div data-lesson={day.id} data-locked="true" className="rounded-xl border border-dashed border-[var(--color-line-strong)] px-4 py-3 text-[var(--color-ink-soft)]">
                                <span className="font-semibold" lang="nb">
                                  Coming up: Lesson {day.day} · {day.title}
                                </span>{" "}
                                <span className="text-sm">(opens as you go)</span>
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <button type="button" data-practise={s.area} onClick={() => onPractise(s.area)} className="mt-4 w-full sm:w-auto px-6 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold">
                    Practise 8 more now →
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
        <button type="button" data-testid="checkup-again" onClick={onAgain} className={SECONDARY}>
          Take it again
        </button>
        <button type="button" data-testid="checkup-done" onClick={onExit} className={PRIMARY}>
          Back home
        </button>
      </div>
    </section>
  );
}
