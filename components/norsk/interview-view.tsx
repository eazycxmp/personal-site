"use client";
/*
 * Jobbintervju: the job-interview corner of the simple view. A mock interview with the tutor,
 * six short lessons (each a piece of an interview where you answer), how Norwegian interviews
 * work, the questions you'll hear and phrases to use, every line tappable to hear it.
 */
import { useMemo, useState } from "react";
import type { Day } from "./days";
import type { Voice } from "./today";
import { GLASS } from "./simple";
import { GUIDE, INTERVIEW, MOCK, loadInterview } from "./interview";

const PILL = "rounded-full bg-[#0f1f3d] text-white px-6 py-3 text-lg font-medium hover:bg-[#2456c9]";

function Say({ no, en, voice, testid }: { no: string; en: string; voice: Voice; testid?: string }) {
  return (
    <button
      type="button"
      data-testid={testid}
      onClick={() => voice.speak(no)}
      className="w-full text-left rounded-2xl bg-white/80 border border-white px-4 py-3 hover:bg-white flex items-start gap-3"
    >
      <span aria-hidden className="text-lg leading-7">🔊</span>
      <span className="min-w-0">
        <span className="block text-lg leading-7" lang="nb">
          {no}
        </span>
        <span className="block text-[var(--color-ink-soft)]">{en}</span>
      </span>
    </button>
  );
}

export function Interview({ voice, onLesson, onMock, onExit }: { voice: Voice; onLesson: (d: Day) => void; onMock: () => void; onExit: () => void }) {
  const done = useMemo(() => loadInterview().completed, []);
  const next = INTERVIEW.find((d) => !done[d.id]) ?? INTERVIEW[0];
  const groups = useMemo(() => [...new Set(GUIDE.phrases.map((p) => p.group))], []);
  const [group, setGroup] = useState(groups[0]);

  return (
    <div data-testid="interview" className="min-w-0">
      <div className="flex items-center justify-between gap-3 mb-2">
        <button type="button" onClick={onExit} data-testid="interview-exit" className="rounded-full bg-white/80 border border-white px-4 py-2 text-base shadow-sm hover:bg-white">
          ← Home
        </button>
        <span className="text-sm md:text-base text-[var(--color-ink-soft)]" lang="nb">
          Jobbintervju
        </span>
      </div>
      <h2 className="text-3xl md:text-5xl font-medium tracking-tight mt-4">Job interview</h2>
      <p className="text-lg text-[var(--color-ink-soft)] mt-2 max-w-2xl">
        Get ready to answer the usual questions in Norwegian. Do the six short lessons, then try a whole interview with your tutor.
      </p>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <div className="min-w-0 space-y-5">
          {/* the mock interview */}
          <section className="rounded-[28px] p-6 md:p-8 text-white" style={{ background: "linear-gradient(135deg,#0f1f3d,#1f47a8 60%,#2f7d6d)" }} data-testid="interview-mock-card">
            <p className="text-sm uppercase tracking-wider text-white/70 font-medium">Mock interview</p>
            <p className="text-2xl md:text-3xl font-medium tracking-tight mt-2">A whole interview, in Norwegian</p>
            <p className="text-white/80 mt-2 max-w-xl">
              Your tutor plays a hiring manager in Oslo. One question at a time, with follow-ups. You get corrections as you go, and feedback at the end: what went well and what to work on.
            </p>
            <button type="button" data-testid="interview-mock" onClick={onMock} className="mt-5 rounded-full bg-white text-[#0f1f3d] px-6 py-3 text-lg font-medium hover:bg-[#d9e7fd]">
              ▶ Start the mock interview
            </button>
          </section>

          {/* how it works in Norway */}
          <section className={`${GLASS} p-5 md:p-6`} data-testid="interview-tips">
            <h3 className="text-xl md:text-2xl font-medium">How interviews work in Norway</h3>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GUIDE.tips.map((t) => (
                <div key={t.title} className="rounded-2xl bg-white/80 border border-white p-4">
                  <p className="font-medium">{t.title}</p>
                  <p className="text-[var(--color-ink-soft)] mt-1">{t.en}</p>
                </div>
              ))}
            </div>
          </section>

          {/* questions you'll hear */}
          <section className={`${GLASS} p-5 md:p-6`} data-testid="interview-questions">
            <h3 className="text-xl md:text-2xl font-medium">Questions you'll hear</h3>
            <p className="text-[var(--color-ink-soft)]">Tap one to hear it.</p>
            <div className="mt-3 space-y-2">
              {GUIDE.questions.map((q) => (
                <Say key={q.no} no={q.no} en={q.en} voice={voice} testid="interview-q" />
              ))}
            </div>
          </section>

          {/* phrases, by part of the interview */}
          <section className={`${GLASS} p-5 md:p-6`} data-testid="interview-phrases">
            <h3 className="text-xl md:text-2xl font-medium">Useful phrases</h3>
            <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Part of the interview">
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="tab"
                  aria-selected={g === group}
                  data-group={g}
                  onClick={() => setGroup(g)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium border ${g === group ? "bg-[#0f1f3d] text-white border-[#0f1f3d]" : "bg-white border-white hover:border-[#2456c9]"}`}
                >
                  {g}
                </button>
              ))}
            </div>
            <div className="mt-3 space-y-2" role="tabpanel">
              {GUIDE.phrases
                .filter((p) => p.group === group)
                .map((p) => (
                  <Say key={p.no} no={p.no} en={p.en} voice={voice} testid="interview-phrase" />
                ))}
            </div>
          </section>
        </div>

        {/* the lessons */}
        <aside className={`${GLASS} p-3 md:p-4`} data-testid="interview-lessons">
          <div className="px-2 pt-1 pb-3">
            <span className="block text-xl font-medium">Lessons</span>
            <span className="block text-sm text-[var(--color-ink-soft)]">
              {INTERVIEW.filter((d) => done[d.id]).length} of {INTERVIEW.length} done · about 20 min each
            </span>
          </div>
          <div className="space-y-1">
            {INTERVIEW.map((d) => {
              const isDone = !!done[d.id];
              const now = d.id === next.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  data-iv={d.id}
                  data-done={String(isDone)}
                  onClick={() => onLesson(d)}
                  className={`w-full text-left flex items-center gap-3 rounded-2xl px-3 py-2.5 ${now ? "bg-[#0f1f3d] text-white" : "hover:bg-white/70"}`}
                >
                  <span
                    className={`w-9 h-9 shrink-0 rounded-xl inline-flex items-center justify-center font-medium ${isDone ? "bg-[#d6f1e3] text-[#11694d]" : now ? "bg-white text-[#0f1f3d]" : "bg-white/80"}`}
                  >
                    {isDone ? "✓" : d.day}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium truncate" lang="nb">
                      {d.title}
                    </span>
                    <span className={`block text-sm truncate ${now ? "text-white/75" : "text-[var(--color-ink-soft)]"}`}>{d.en}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="px-2 pt-4 pb-1">
            <button type="button" data-testid="interview-next" onClick={() => onLesson(next)} className={`${PILL} w-full`}>
              ▶ {done[next.id] ? "Do it again" : `Lesson ${next.day}`}
            </button>
          </div>
        </aside>
      </div>
      <p className="mt-5 text-sm text-[var(--color-ink-soft)]">
        The answers are examples. Swap in your own story, then practise until they come easily. Mock interview: {MOCK.talk.goals.length} things to get done.
      </p>
    </div>
  );
}
