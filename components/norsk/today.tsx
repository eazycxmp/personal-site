"use client";
/*
 * I dag · Today: one daily lesson built around a real situation.
 * scenario → frames → verbs → nouns → build → talk → done, about 15 minutes.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { mulberry32 } from "./engine";
import * as D from "./days";
import { DAYS, DAY_BY_ID, loadDayProgress, saveDayProgress } from "./day-data";
import { RULE_BY_ID, noteTutorMiss } from "./rule-data";
import { VERB_GROUPS, type Verb } from "./verbs";
import { TalkGame } from "./talk-game";
import { WordSlots } from "./word-slots";
import type { Card } from "./content";
import planJson from "@/content/norsk/plan.json";
import * as PL from "./plan";

const PLAN = planJson as unknown as PL.Plan;

function loadHour(): PL.HourLog {
  try {
    return PL.parseHour(localStorage.getItem(PL.HOUR_STORE));
  } catch {
    return PL.parseHour(null);
  }
}
function saveHour(l: PL.HourLog) {
  try {
    localStorage.setItem(PL.HOUR_STORE, JSON.stringify(l));
  } catch {
    /* private mode */
  }
}

/** Today's hour: the week and phase you're in, and the blocks that make up the 60 minutes. */
function HourCard({ week, onGo, log, onToggle }: { week: number; onGo: (tab: string) => void; log: PL.HourLog; onToggle: (id: string, done: boolean) => void }) {
  const [showPlan, setShowPlan] = useState(false);
  const phase = PL.phaseOf(PLAN, week);
  const w = PLAN.weeks[week - 1];
  const today = PL.dayKey(Date.now());
  const done = new Set(log.days[today] ?? []);
  const mins = PL.minutesOn(log, today, phase.hour);
  return (
    <section data-testid="hour" className="mb-6 rounded-2xl border border-[var(--color-line-strong)] bg-white p-4 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[10px] md:text-xs uppercase tracking-wider text-[var(--color-muted)]">
            Uke {week} av {PLAN.weeks.length} · {phase.title} · {phase.en}
          </p>
          <p className="text-lg md:text-2xl font-bold mt-0.5">
            Dagens time <span className="font-normal text-[var(--color-ink-soft)] text-base md:text-lg">· {w.title} ({w.en})</span>
          </p>
        </div>
        <p className="text-sm text-[var(--color-ink-soft)]" data-testid="hour-stats">
          <b data-testid="hour-minutes">{mins}</b>/{PLAN.minutesPerDay} min today · 🔥 {PL.streak(log, Date.now())} days · {Math.round(PL.totalMinutes(log, phase.hour) / 6) / 10} h total
        </p>
      </div>
      <div className="mt-3 h-2 rounded-full bg-[var(--color-line)] overflow-hidden">
        <div className="h-full bg-[var(--color-good)] transition-all" style={{ width: `${(mins / PLAN.minutesPerDay) * 100}%` }} />
      </div>
      {w.status === "outline" && (
        <p className="mt-3 text-sm rounded-lg bg-[#fff1d6] text-[#8a5200] px-3 py-2" data-testid="week-outline">
          This week&apos;s daily lessons aren&apos;t written yet. Until they are: replay last week&apos;s days, and use the Talk tab for the topics below.
        </p>
      )}
      <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
        {phase.hour.map((b) => (
          <li key={b.id} data-block={b.id} data-done={String(done.has(b.id))} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${done.has(b.id) ? "bg-[#e6f6ee] border-[#9bd8bb]" : "border-[var(--color-line-strong)]"}`}>
            <input type="checkbox" aria-label={`Done: ${b.title}`} checked={done.has(b.id)} onChange={(e) => onToggle(b.id, e.target.checked)} className="w-5 h-5 shrink-0 accent-[var(--color-good)]" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-sm md:text-base">
                {b.title} <span className="font-normal text-[var(--color-muted)]">· {b.minutes} min</span>
              </span>
              <span className="block text-xs text-[var(--color-ink-soft)]">{b.en}</span>
            </span>
            {b.tab !== "today" && (
              <button type="button" onClick={() => onGo(b.tab)} className="shrink-0 text-xs rounded-full bg-[var(--color-ink)] text-white px-3 py-1.5">
                Go →
              </button>
            )}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setShowPlan(!showPlan)} data-testid="roadmap-toggle" className="mt-4 text-sm underline text-[var(--color-muted)] hover:text-[var(--color-ink)]">
        {showPlan ? "Hide" : "Show"} the 16-week plan
      </button>
      {showPlan && (
        <div className="mt-4 space-y-5" data-testid="roadmap">
          {PLAN.phases.map((ph) => (
            <div key={ph.id}>
              <p className="font-semibold md:text-lg">
                {ph.title} · {ph.en} <span className="font-normal text-sm text-[var(--color-muted)]">weeks {ph.weeks[0]}–{ph.weeks[1]}</span>
              </p>
              <p className="text-sm text-[var(--color-ink-soft)]">{ph.goal}</p>
              <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                {PLAN.weeks
                  .filter((x) => x.week >= ph.weeks[0] && x.week <= ph.weeks[1])
                  .map((x) => (
                    <div key={x.week} data-plan-week={x.week} className={`rounded-xl border px-3 py-2 text-sm ${x.week === week ? "border-[var(--color-ink)] bg-[var(--color-cream)]" : "border-[var(--color-line)]"}`}>
                      <p className="font-semibold">
                        Uke {x.week}: {x.title} <span className="font-normal text-[var(--color-muted)]">· {x.en}</span>{" "}
                        <span className={`ml-1 text-[10px] rounded-full px-1.5 py-0.5 ${x.status === "ready" ? "bg-[#e6f6ee] text-[#11694d]" : "bg-[#f1efeb] text-[#777]"}`}>{x.status === "ready" ? "ready" : "outline"}</span>
                      </p>
                      <p className="text-xs text-[var(--color-ink-soft)] mt-0.5" lang="nb">
                        {x.days.join(" · ")}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export type Voice = {
  hasVoice: boolean | null;
  speak: (text: string) => void;
  canListen: boolean;
  listen: (
    cb: (
      r: { alts: string[] } | { error: "denied" | "silence" | "failed" },
    ) => void,
  ) => void;
};

const VERB_BY_INF = new Map<string, Verb>(
  VERB_GROUPS.flatMap((g) => g.verbs.map((v) => [v.inf, v] as const)),
);
const STEP_LABEL: Record<D.StepName, string> = {
  scenario: "Scene",
  frames: "Frames",
  verbs: "Verbs",
  nouns: "Nouns",
  build: "Build",
  talk: "Talk",
  done: "Done",
};
const GENDER_STYLE: Record<D.Gender, string> = {
  en: "bg-[#dfe8ff] text-[#1d3f99]",
  ei: "bg-[#fde7f1] text-[#9b1f5a]",
  et: "bg-[#ddf3e8] text-[#11694d]",
};

function Play({ voice, text }: { voice: Voice; text: string }) {
  if (!voice.hasVoice) return null;
  return (
    <button
      type="button"
      onClick={() => voice.speak(text)}
      aria-label={`Play: ${text}`}
      className="shrink-0 w-8 h-8 rounded-full bg-[var(--color-ink)] text-white text-sm hover:bg-[var(--color-accent)] inline-flex items-center justify-center"
    >
      ▶
    </button>
  );
}

function RuleChips({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {ids.map((id) => (
        <span
          key={id}
          className="text-[11px] rounded-full bg-[#ece6ff] text-[#4628B8] px-2 py-0.5"
        >
          🧩{" "}
          {RULE_BY_ID.get(id)?.en ?? (id === D.NOUN_FORMS ? "Noun forms" : id)}
        </span>
      ))}
    </span>
  );
}

export function Today({
  voice,
  stage,
  renderMap,
  onCards,
  onGo = () => {},
}: {
  voice: Voice;
  stage: number;
  renderMap: (map: string) => ReactNode;
  /** Called when a day is finished, with the phrase cards it adds to review. */
  onCards: (cards: Card[]) => void;
  /** Switch to another tab (for the hour's blocks). */
  onGo?: (tab: string) => void;
}) {
  const [p, setP] = useState<D.DayProgress>(() =>
    D.parseDays(null, DAYS[0].id),
  );
  const [dayId, setDayId] = useState(DAYS[0].id);
  const [step, setStep] = useState<D.StepName>("scenario");
  const [run, setRun] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const [hour, setHour] = useState<PL.HourLog>({ days: {} });
  const toggle = (id: string, done: boolean) => {
    const next = PL.toggleBlock(loadHour(), PL.dayKey(Date.now()), id, done);
    saveHour(next);
    setHour(next);
  };
  useEffect(() => {
    setHour(loadHour());
    const loaded = loadDayProgress();
    setP(loaded);
    setDayId(DAY_BY_ID.has(loaded.current) ? loaded.current : DAYS[0].id);
  }, []);
  const day = DAY_BY_ID.get(dayId)!;
  const lastDay = DAYS[DAYS.length - 1];
  const planWeek = p.completed[lastDay.id] && p.current === lastDay.id ? Math.min(lastDay.week + 1, PLAN.weeks.length) : (DAY_BY_ID.get(p.current) ?? DAYS[0]).week;
  const si = D.STEPS.indexOf(step);
  const go = (s: D.StepName) => {
    setStep(s);
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const open = (id: string) => {
    setDayId(id);
    setStep("scenario");
    setRun((r) => r + 1);
  };
  const finish = () => {
    const next = D.completeDay(DAYS, p, day.id, Date.now());
    saveDayProgress(next);
    setP(next);
    onCards(D.dayCards(day));
    toggle("lesson", true);
    go("done");
  };
  const nextBtn = (to: D.StepName, label: string) => (
    <div className="mt-6 flex justify-end">
      <button
        type="button"
        data-testid="day-next"
        onClick={() => go(to)}
        className="px-7 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold md:text-lg hover:bg-[var(--color-accent)]"
      >
        {label} →
      </button>
    </div>
  );

  return (
    <div
      ref={top}
      data-testid="today"
      data-day={day.id}
      className="scroll-mt-24 min-w-0"
    >
      <HourCard week={planWeek} onGo={onGo} log={hour} onToggle={toggle} />

      {/* day strip */}
      <div
        className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1"
        data-testid="day-strip"
      >
        {DAYS.map((d, k) => {
          const isOpen = D.isDayOpen(DAYS, p, d.id);
          const done = !!p.completed[d.id];
          const newWeek = k === 0 || DAYS[k - 1].week !== d.week;
          return (
            <span key={d.id} className="contents">
              {newWeek && (
                <span
                  className="shrink-0 self-center font-mono text-[10px] uppercase tracking-wider text-[var(--color-muted)] px-1"
                  data-week-label={d.week}
                >
                  Uke {d.week}
                </span>
              )}
              <button
                type="button"
                data-day-chip={d.id}
                data-open={String(isOpen)}
                disabled={!isOpen}
                onClick={() => open(d.id)}
                className={`shrink-0 rounded-xl px-3 py-2 text-left text-sm border ${d.id === day.id ? "bg-[var(--color-ink)] text-white border-transparent" : isOpen ? "bg-white border-[var(--color-line-strong)]" : "bg-white/50 border-dashed border-[var(--color-line-strong)] opacity-60"}`}
              >
                <span className="block font-mono text-[10px] uppercase tracking-wider opacity-80">
                  Dag {d.day} {done ? "✓" : isOpen ? "" : "🔒"}
                </span>
                <span
                  className="block font-semibold whitespace-nowrap"
                  lang="nb"
                >
                  {d.title}
                </span>
              </button>
            </span>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)]">
          I dag · Today · Week {day.week}, day {day.day}
        </p>
        {day.reviewed === false && (
          <span
            data-testid="unreviewed"
            className="text-[11px] rounded-full bg-[#fff1d6] text-[#8a5200] px-2 py-0.5"
            title="This day's Norwegian hasn't been checked by a native speaker yet."
          >
            not yet reviewed by a native speaker
          </span>
        )}
      </div>
      <h2 className="text-2xl md:text-4xl font-bold mt-1" lang="nb">
        {day.title}
      </h2>
      <p className="text-base md:text-xl text-[var(--color-ink-soft)]">
        {day.en}
      </p>

      {/* progress */}
      <div className="mt-5" data-testid="day-progress" data-step={step}>
        <div className="h-2 rounded-full bg-[var(--color-line)] overflow-hidden">
          <div
            className="h-full bg-[var(--color-accent)] transition-all"
            style={{ width: `${(si / (D.STEPS.length - 1)) * 100}%` }}
          />
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1 text-center">
          {D.STEPS.map((s, k) => (
            <span
              key={s}
              className={`text-[10px] md:text-xs font-mono uppercase tracking-wide truncate ${k <= si ? "text-[var(--color-ink)] font-semibold" : "text-[var(--color-muted)]"}`}
            >
              {STEP_LABEL[s]}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6" key={`${day.id}-${run}`}>
        {step === "scenario" && (
          <section data-testid="day-scenario">
            <p className="text-sm md:text-lg text-[var(--color-ink-soft)] mb-4">
              🎬 {day.scenario.setting}
            </p>
            <div className="space-y-3">
              {day.scenario.lines.map((l, k) => {
                const me = l.who === "Du";
                return (
                  <div
                    key={k}
                    className={`flex ${me ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[90%] md:max-w-[70%] rounded-2xl px-4 py-3 ${me ? "bg-[#dfe8ff] rounded-br-sm" : "bg-[var(--color-cream)] rounded-bl-sm"}`}
                    >
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
                        {l.who}
                      </p>
                      <div className="flex items-start gap-2 mt-0.5">
                        <p
                          className="text-lg md:text-2xl leading-snug flex-1"
                          lang="nb"
                        >
                          {l.no}
                        </p>
                        <Play voice={voice} text={l.no} />
                      </div>
                      <p className="text-sm text-[var(--color-ink-soft)] mt-1">
                        {l.en}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            {nextBtn("frames", "Sentence frames")}
          </section>
        )}

        {step === "frames" && (
          <section data-testid="day-frames">
            <p className="text-sm md:text-lg text-[var(--color-ink-soft)] mb-4">
              The sentence shapes in today&apos;s scene. Learn the shape once,
              then swap in any verb or noun.
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {day.frames.map((f) => (
                <div
                  key={f.id}
                  data-frame={f.id}
                  className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-4 md:p-6 min-w-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-[var(--color-ink)] text-white font-bold inline-flex items-center justify-center">
                      {f.id}
                    </span>
                    <span className="font-semibold md:text-lg">{f.name}</span>
                    <RuleChips ids={f.rule_ids} />
                  </div>
                  <p className="font-mono text-xs md:text-sm text-[var(--color-muted)] mt-2 break-words">
                    {f.pattern}
                  </p>
                  <div className="mt-4 overflow-x-auto">{renderMap(f.map)}</div>
                  <div className="mt-4 flex items-center gap-2">
                    <Play voice={voice} text={f.example.no} />
                    <span className="md:text-xl font-medium" lang="nb">
                      {f.example.no}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-ink-soft)] mt-1">
                    {f.example.en}
                  </p>
                </div>
              ))}
            </div>
            {nextBtn("verbs", "Today's verbs")}
          </section>
        )}

        {step === "verbs" && (
          <section data-testid="day-verbs">
            <p className="text-sm md:text-lg text-[var(--color-ink-soft)] mb-4">
              Every form of today&apos;s verbs, and where each one fits.
            </p>
            <div className="space-y-3">
              {day.verbs.map((dv) => {
                const v = VERB_BY_INF.get(dv.inf)!;
                return (
                  <div
                    key={dv.inf}
                    data-verb={dv.inf}
                    className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-4 md:p-5 min-w-0"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className="text-xl md:text-2xl font-bold" lang="nb">
                        å {v.inf}
                      </span>
                      <span className="text-sm md:text-base text-[var(--color-ink-soft)]">
                        {v.en}
                      </span>
                      <span className="text-xs text-[var(--color-muted)]">
                        frames {dv.frames.join(", ")}
                      </span>
                    </div>
                    <div
                      className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center"
                      lang="nb"
                    >
                      {(
                        [
                          ["now", v.pres],
                          ["yesterday", v.past],
                          ["have done", `har ${v.perf}`],
                          ["will", `skal ${v.inf}`],
                        ] as const
                      ).map(([k, f]) => (
                        <span
                          key={k}
                          className="rounded-xl bg-[var(--color-cream)] px-2 py-2"
                        >
                          <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--color-muted)]">
                            {k}
                          </span>
                          <span className="md:text-lg font-semibold">{f}</span>
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Play voice={voice} text={dv.example.no} />
                      <span className="md:text-lg" lang="nb">
                        {dv.example.no}
                      </span>
                      <span className="text-sm text-[var(--color-muted)]">
                        {dv.example.en}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            {nextBtn("nouns", "Today's nouns")}
          </section>
        )}

        {step === "nouns" && (
          <section data-testid="day-nouns">
            <p className="text-sm md:text-lg text-[var(--color-ink-soft)] mb-2">
              20 nouns with their gender and all four forms.
            </p>
            <p className="text-xs md:text-sm text-[var(--color-muted)] mb-4">
              <span className={`rounded px-1.5 ${GENDER_STYLE.en}`}>en</span>{" "}
              <span className={`rounded px-1.5 ${GENDER_STYLE.ei}`}>ei</span>{" "}
              (en also works){" "}
              <span className={`rounded px-1.5 ${GENDER_STYLE.et}`}>et</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {day.nouns.map((n) => (
                <div
                  key={n.indef}
                  data-noun={n.indef}
                  className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-4 min-w-0"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold rounded px-2 py-0.5 ${GENDER_STYLE[n.gender]}`}
                    >
                      {n.gender}
                    </span>
                    <span className="text-lg md:text-xl font-bold" lang="nb">
                      {n.indef}
                    </span>
                    <span className="text-sm text-[var(--color-muted)] truncate">
                      {n.en}
                    </span>
                    <span className="ml-auto">
                      <Play
                        voice={voice}
                        text={`${n.gender} ${n.indef}, ${n.def}${n.plural ? `, ${n.plural}, ${n.plural_def}` : ""}`}
                      />
                    </span>
                  </div>
                  <div
                    className="mt-2 grid grid-cols-2 gap-1.5 text-sm"
                    lang="nb"
                  >
                    <span className="rounded-lg bg-[var(--color-cream)] px-2 py-1">
                      <span className="block font-mono text-[9px] uppercase text-[var(--color-muted)]">
                        a
                      </span>
                      {n.gender} {n.indef}
                    </span>
                    <span className="rounded-lg bg-[var(--color-cream)] px-2 py-1">
                      <span className="block font-mono text-[9px] uppercase text-[var(--color-muted)]">
                        the
                      </span>
                      {n.def}
                      {n.def_alt && (
                        <span className="text-[var(--color-muted)]">
                          {" "}
                          / {n.def_alt}
                        </span>
                      )}
                    </span>
                    <span className="rounded-lg bg-[var(--color-cream)] px-2 py-1">
                      <span className="block font-mono text-[9px] uppercase text-[var(--color-muted)]">
                        plural
                      </span>
                      {n.plural ?? "—"}
                    </span>
                    <span className="rounded-lg bg-[var(--color-cream)] px-2 py-1">
                      <span className="block font-mono text-[9px] uppercase text-[var(--color-muted)]">
                        the … (pl.)
                      </span>
                      {n.plural_def ?? "—"}
                    </span>
                  </div>
                  {n.good && (
                    <p className="text-sm mt-2" lang="nb">
                      💬 {n.good}
                    </p>
                  )}
                </div>
              ))}
            </div>
            {nextBtn("build", "Build sentences")}
          </section>
        )}

        {step === "build" && (
          <BuildRound day={day} voice={voice} onDone={() => go("talk")} />
        )}

        {step === "talk" && (
          <section data-testid="day-talk">
            <TalkGame day={day} speech={voice as never} stage={stage} onGo={onGo} />
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                data-testid="day-finish"
                onClick={finish}
                className="px-7 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold md:text-lg hover:bg-[var(--color-accent)]"
              >
                Finish today&apos;s lesson →
              </button>
            </div>
          </section>
        )}

        {step === "done" && (
          <section
            data-testid="day-done"
            className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-8 md:p-10 text-center"
          >
            <p className="text-5xl" aria-hidden>
              🎉
            </p>
            <p className="text-2xl md:text-3xl font-bold mt-3">
              Ferdig for i dag!
            </p>
            <p className="text-[var(--color-ink-soft)] mt-2">
              {D.dayCards(day).length} phrases and words from today are now in
              your review.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 justify-center">
              {DAYS[DAYS.indexOf(day) + 1] && (
                <button
                  type="button"
                  data-testid="day-next-day"
                  onClick={() => open(DAYS[DAYS.indexOf(day) + 1].id)}
                  className="px-6 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold"
                >
                  Next: {DAYS[DAYS.indexOf(day) + 1].title} →
                </button>
              )}
              <button
                type="button"
                data-testid="day-replay"
                onClick={() => open(day.id)}
                className="px-6 py-3 rounded-full border border-[var(--color-line-strong)] bg-white font-semibold"
              >
                Replay this day
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

type Item = { d: D.DayDrill; retry: boolean };
/** Questions in the simple lesson's practice round. */
export const SIMPLE_DRILLS = 8;

export function BuildRound({
  day,
  voice,
  onDone,
  simple = false,
}: {
  day: D.Day;
  voice: Voice;
  onDone: () => void;
  /** The easy version: tap-only (no typing), at most 8 questions, no grammar labels. */
  simple?: boolean;
}) {
  const queue0 = useMemo(
    () =>
      D.dayDrills(day, mulberry32((Math.random() * 2 ** 32) >>> 0))
        .filter((d) => !simple || d.type !== "type")
        .slice(0, simple ? SIMPLE_DRILLS : undefined)
        .map((d) => ({ d, retry: false })),
    [day, simple],
  );
  const [queue, setQueue] = useState<Item[]>(queue0);
  const [i, setI] = useState(0);
  const [fb, setFb] = useState<{
    right: boolean;
    given: string;
    nordic?: boolean;
  } | null>(null);
  const [placed, setPlaced] = useState<number[]>([]);
  const [typed, setTyped] = useState("");
  const [firstRight, setFirstRight] = useState(0);
  const item = queue[i];
  const d = item?.d;
  const tiles = useMemo(() => {
    if (!d || d.type !== "build") return [];
    const rng = mulberry32(d.id.length * 7919 + i);
    const a = d.tiles.map((t, k) => ({ t, k }));
    for (let x = a.length - 1; x > 0; x--) {
      const j = Math.floor(rng() * (x + 1));
      [a[x], a[j]] = [a[j], a[x]];
    }
    return a;
  }, [d, i]);

  /** How many slots the answer takes (at least as many as words placed). */
  const slots = useMemo(() => {
    if (!d || d.type !== "build") return 0;
    return Math.max(D.buildOrder(d.tiles, d.answer)?.length ?? d.tiles.length, placed.length);
  }, [d, placed.length]);

  const grade = useCallback(
    (right: boolean, given: string, nordic = false) => {
      if (!d || fb) return;
      setFb({ right, given, nordic });
      if (!item.retry) {
        if (right) setFirstRight((n) => n + 1);
        // A miss on a tagged drill goes back to that rule, the same way tutor corrections do.
        else for (const r of d.rule_ids) noteTutorMiss(r);
      }
      if (!right && !item.retry) setQueue((q) => [...q, { d, retry: true }]);
      voice.speak(
        d.type === "pick" ? d.prompt.replace("___", d.answer) : d.answer,
      );
    },
    [d, fb, item, voice],
  );
  const next = useCallback(() => {
    if (i + 1 >= queue.length) return onDone();
    setI(i + 1);
    setFb(null);
    setPlaced([]);
    setTyped("");
  }, [i, queue.length, onDone]);
  const check = useCallback(() => {
    if (!d || fb) return;
    if (d.type === "build")
      grade(
        D.buildIsRight(
          placed.map((k) => d.tiles[k]),
          d.answer,
          d.alt,
        ),
        placed.map((k) => d.tiles[k]).join(" "),
      );
    if (d.type === "type") {
      const v = D.typedVerdict(typed, d);
      grade(v !== "wrong", typed, v === "nordic");
    }
  }, [d, fb, placed, typed, grade]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || !d) return;
      e.preventDefault();
      if (fb) next();
      else if (d.type !== "pick") check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [d, fb, next, check]);

  if (!d) return null;
  return (
    <section data-testid="day-build">
      <div className="flex items-center gap-3 mb-3">
        <div className="flex-1 h-1.5 rounded-full bg-[var(--color-line)] overflow-hidden">
          <div
            className={`h-full ${simple ? "bg-[#2456c9]" : "bg-[var(--color-good)]"}`}
            style={{ width: `${(i / queue.length) * 100}%` }}
          />
        </div>
        <span
          className="font-mono text-xs tabular-nums text-[var(--color-muted)]"
          data-testid="day-counter"
        >
          {i + 1}/{queue.length}
        </span>
      </div>
      <div
        className={
          simple
            ? "rounded-[28px] bg-white/70 backdrop-blur-xl border border-white shadow-[0_18px_50px_-24px_rgba(30,60,120,0.30)] p-5 md:p-8 text-center min-h-[20rem] flex flex-col"
            : "rounded-2xl border border-[var(--color-line-strong)] bg-white p-5 md:p-8 text-center min-h-[20rem] flex flex-col"
        }
        data-testid="day-drill"
        data-drill={d.id}
        data-type={d.type}
      >
        <div className="flex flex-wrap justify-center items-center gap-2 mb-4">
          <span className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)]">
            {item.retry ? "Again · " : ""}
            {d.type === "pick"
              ? simple
                ? "Tap the right word"
                : "Pick"
              : d.type === "build"
                ? simple
                  ? "Tap the words in order"
                  : "Build the sentence"
                : "Write it"}
          </span>
          {!simple && <RuleChips ids={d.rule_ids} />}
        </div>
        {d.type === "type" && d.cue && (
          <p
            className="mb-3 inline-block mx-auto rounded-2xl rounded-bl-sm bg-[var(--color-cream)] px-4 py-2 md:text-xl"
            lang="nb"
          >
            💬 {d.cue}{" "}
            <span className="block text-xs text-[var(--color-muted)]">
              {d.cueEn}
            </span>
          </p>
        )}
        {d.type === "pick" ? (
          <>
            <p className="text-2xl md:text-4xl" lang="nb">
              {d.prompt.includes("___")
                ? d.prompt.split("___").map((part, k, arr) => (
                    <span key={k}>
                      {part}
                      {k < arr.length - 1 && (
                        <span className="inline-block min-w-[3ch] border-b-4 border-[var(--color-accent)] text-[var(--color-accent)] font-semibold">
                          {fb ? d.answer : " "}
                        </span>
                      )}
                    </span>
                  ))
                : d.prompt}
            </p>
            <p className="text-[var(--color-muted)] mt-2 md:text-lg">{d.en}</p>
            <div
              className={`mt-6 grid gap-2 ${d.options.some((o) => o.length > 14) ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-3"}`}
            >
              {d.options.map((o, k) => (
                <button
                  key={o}
                  type="button"
                  data-option={o}
                  disabled={!!fb}
                  onClick={() => grade(o === d.answer, o)}
                  lang="nb"
                  className={`${simple ? "rounded-2xl shadow-sm" : "rounded-xl"} border-2 px-4 py-3 text-lg md:text-2xl ${fb && o === d.answer ? "border-[var(--color-good)] bg-[#e6f6ee]" : fb && fb.given === o ? "border-[var(--color-bad)] bg-[#fde2dc]" : "border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)]"}`}
                >
                  {!simple && (
                    <span className="font-mono text-xs text-[var(--color-muted)] mr-2">
                      {k + 1}
                    </span>
                  )}
                  {o}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="text-2xl md:text-4xl font-semibold">{d.en}</p>
        )}
        {d.type === "build" && simple && (
          <>
            <WordSlots tiles={d.tiles} order={tiles.map((x) => x.k)} placed={placed} setPlaced={setPlaced} slots={slots} disabled={!!fb} />
          </>
        )}
        {d.type === "build" && !simple && (
          <>
            <div
              className="mt-5 min-h-[3.5rem] rounded-xl border-2 border-dashed border-[var(--color-line-strong)] p-2 flex flex-wrap gap-2 justify-center"
              data-testid="placed"
              lang="nb"
            >
              {placed.map((k, pos) => (
                <button
                  key={pos}
                  type="button"
                  disabled={!!fb}
                  onClick={() => setPlaced(placed.filter((_, q) => q !== pos))}
                  className="rounded-lg bg-[var(--color-ink)] text-white px-3 py-2 md:text-xl"
                >
                  {d.tiles[k]}
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 justify-center" lang="nb">
              {tiles.map(({ t, k }) => (
                <button
                  key={k}
                  type="button"
                  data-tile={t}
                  disabled={!!fb || placed.includes(k)}
                  onClick={() => setPlaced([...placed, k])}
                  className="rounded-lg border-2 border-[var(--color-line-strong)] bg-white px-3 py-2 md:text-xl disabled:opacity-30"
                >
                  {t}
                </button>
              ))}
            </div>
          </>
        )}
        {d.type === "type" && (
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={!!fb}
            aria-label="Your answer"
            data-testid="day-input"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            lang="nb"
            className="mt-5 w-full max-w-xl mx-auto rounded-xl border-2 border-[var(--color-line-strong)] px-4 py-3 text-lg md:text-2xl focus:border-[var(--color-ink)] outline-none"
          />
        )}
        {!fb && d.type !== "pick" && (
          <div className="mt-4">
            <button
              type="button"
              data-testid="day-check"
              onClick={check}
              className={simple ? "px-8 py-4 rounded-full bg-[#0f1f3d] text-white text-lg font-medium" : "px-6 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold"}
            >
              Check
            </button>
          </div>
        )}
        {fb && (
          <div
            className={`mt-5 rounded-xl px-4 py-3 text-left ${fb.right ? "bg-[#e6f6ee]" : "bg-[#fde2dc]"}`}
            data-testid="day-feedback"
            data-right={String(fb.right)}
          >
            <p className="font-semibold md:text-lg">
              {fb.right
                ? fb.nordic
                  ? "✅ Right, but watch æ, ø and å."
                  : "✅ Riktig!"
                : "Not quite."}
            </p>
            <p className="mt-1 md:text-lg" lang="nb">
              {fb.right ? "" : "Answer: "}
              <b>
                {d.type === "pick" && d.prompt.includes("___")
                  ? d.prompt.replace("___", d.answer)
                  : d.answer}
              </b>
            </p>
            {!fb.right && d.type === "pick" && d.wrong_notes[fb.given] && (
              <p className="text-sm mt-1">💡 {d.wrong_notes[fb.given]}</p>
            )}
            {!simple &&
              !fb.right &&
              d.rule_ids.some((r) => RULE_BY_ID.has(r)) &&
              !item.retry && (
                <p
                  className="text-xs mt-2 text-[var(--color-muted)]"
                  data-testid="rule-flagged"
                >
                  Added to your rule review:{" "}
                  {d.rule_ids
                    .filter((r) => RULE_BY_ID.has(r))
                    .map((r) => RULE_BY_ID.get(r)!.en)
                    .join(", ")}
                </p>
              )}
          </div>
        )}
        {fb && (
          <div className="mt-auto pt-5 flex justify-end">
            <button
              type="button"
              data-testid="day-continue"
              onClick={next}
              className={simple ? "px-8 py-4 rounded-full bg-[#0f1f3d] text-white text-lg font-medium" : "px-7 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold"}
            >
              Continue
            </button>
          </div>
        )}
      </div>
      {!simple && (
        <p className="text-xs text-[var(--color-muted)] mt-2 text-center">
          {firstRight} right the first time so far
        </p>
      )}
    </section>
  );
}
