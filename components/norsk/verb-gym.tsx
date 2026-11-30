"use client";
/*
 * The verb gym: pick a conjugation group, read every verb written out with the rule, drill the
 * forms, then learn the nouns and phrases each verb usually comes with.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mulberry32 } from "./engine";
import * as V from "./verbs";

type Voice = { hasVoice: boolean | null; speak: (text: string) => void };

function Play({ voice, text, label }: { voice: Voice; text: string; label?: string }) {
  if (!voice.hasVoice) return null;
  return (
    <button
      type="button"
      onClick={() => voice.speak(text)}
      aria-label={`Play: ${label ?? text}`}
      className="shrink-0 w-8 h-8 md:w-9 md:h-9 rounded-full bg-[var(--color-ink)] text-white text-sm hover:bg-[var(--color-accent)] inline-flex items-center justify-center"
    >
      ▶
    </button>
  );
}

/** A verb form with the part that changed from the infinitive highlighted. */
function Form({ inf, form, hot }: { inf: string; form: string; hot?: boolean }) {
  const { stem, end } = V.ending(inf, form);
  return (
    <span lang="nb" className={hot ? "rounded-md bg-[#fff1d6] ring-2 ring-[#f4c97a] px-1.5" : ""}>
      {stem}
      <span className="text-[#c2410c] font-bold">{end}</span>
    </span>
  );
}

const COLS: { t: V.Tense; label: string; sub: string; pre?: string }[] = [
  { t: "inf", label: "Infinitive", sub: "å …", pre: "å " },
  { t: "pres", label: "Present", sub: "now, usually" },
  { t: "past", label: "Past", sub: "i går, yesterday" },
  { t: "perf", label: "Perfect", sub: "har …, have done", pre: "har " },
];

function useVerbProgress() {
  const [p, setP] = useState<V.VerbProgress>({});
  useEffect(() => {
    try {
      setP(V.parseVerbProgress(localStorage.getItem(V.VERB_STORE)));
    } catch {
      /* private mode */
    }
  }, []);
  const save = useCallback((group: string, kind: "forms" | "phrases", pct: number) => {
    setP((old) => {
      const next = { ...old, [group]: { ...old[group], [kind]: Math.max(old[group]?.[kind] ?? 0, pct) } };
      try {
        localStorage.setItem(V.VERB_STORE, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return { p, save };
}

type View = { kind: "home" } | { kind: "group"; id: string } | { kind: "drill"; id: string; mode: "forms" | "phrases"; key: number };

export function VerbGym({ voice }: { voice: Voice }) {
  const [view, setView] = useState<View>({ kind: "home" });
  const { p, save } = useVerbProgress();
  const top = useRef<HTMLDivElement>(null);
  const go = (v: View) => {
    setView(v);
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const group = view.kind !== "home" ? V.VERB_GROUPS.find((g) => g.id === view.id)! : null;

  return (
    <div ref={top} data-testid="verb-gym" className="scroll-mt-24">
      {view.kind === "home" && (
        <div>
          <h2 className="text-2xl md:text-3xl font-bold mb-2">Verb</h2>
          <p className="text-sm md:text-base text-[var(--color-ink-soft)] leading-relaxed max-w-3xl mb-6">
            Every verb, written out by how it conjugates. Pick a group: read the rule and the whole table first, then practice the forms until they&apos;re
            automatic, then learn the words and phrases each verb usually comes with.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {V.VERB_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                data-group={g.id}
                onClick={() => go({ kind: "group", id: g.id })}
                className="text-left rounded-2xl border border-[var(--color-line-strong)] bg-white p-5 md:p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all min-w-0"
              >
                <span className="text-3xl" aria-hidden>
                  {g.emoji}
                </span>
                <span className="block text-lg md:text-xl font-bold mt-2" lang="nb">
                  {g.title}
                </span>
                <span className="block text-sm text-[var(--color-ink-soft)] mt-1">{g.en}</span>
                <span className="block font-mono text-xs md:text-sm mt-3 text-[#c2410c] break-words" lang="nb">
                  {g.pattern}
                </span>
                <span className="block text-xs text-[var(--color-muted)] mt-3">
                  {g.verbs.length} verbs
                  {p[g.id]?.forms !== undefined && ` · forms ${p[g.id]!.forms}%`}
                  {p[g.id]?.phrases !== undefined && ` · phrases ${p[g.id]!.phrases}%`}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {view.kind === "group" && group && <GroupPage g={group} voice={voice} onBack={() => go({ kind: "home" })} onDrill={(mode) => go({ kind: "drill", id: group.id, mode, key: Date.now() })} onNext={(id) => go({ kind: "group", id })} />}

      {view.kind === "drill" && group && (
        <Drill
          key={view.key}
          g={group}
          mode={view.mode}
          voice={voice}
          onDone={(pct) => save(group.id, view.mode, pct)}
          onAgain={() => go({ ...view, key: Date.now() })}
          onBack={() => go({ kind: "group", id: group.id })}
        />
      )}
    </div>
  );
}

function GroupPage({ g, voice, onBack, onDrill, onNext }: { g: V.VerbGroup; voice: Voice; onBack: () => void; onDrill: (m: "forms" | "phrases") => void; onNext: (id: string) => void }) {
  const ex = g.verbs[0];
  const idx = V.VERB_GROUPS.indexOf(g);
  const next = V.VERB_GROUPS[idx + 1];
  return (
    <div data-testid="verb-group" data-group={g.id}>
      <button type="button" onClick={onBack} className="text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)] mb-4">
        ← All verb groups
      </button>
      <h2 className="text-2xl md:text-4xl font-bold" lang="nb">
        {g.emoji} {g.title}
      </h2>
      <p className="text-base md:text-xl text-[var(--color-ink-soft)] mt-1">{g.en}</p>

      {/* the pattern, big */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3" data-testid="verb-pattern">
        {COLS.map((c) => (
          <div key={c.t} className="rounded-2xl bg-[var(--color-cream)] px-4 py-4 md:py-6 text-center">
            <p className="font-mono text-[10px] md:text-xs uppercase tracking-wider text-[var(--color-muted)]">{c.label}</p>
            <p className="text-2xl md:text-4xl font-semibold mt-2">
              {c.pre && <span className="text-[var(--color-muted)] font-normal">{c.pre}</span>}
              <Form inf={ex.inf} form={ex[c.t]} />
            </p>
            <p className="text-xs md:text-sm text-[var(--color-muted)] mt-1">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-[var(--color-line-strong)] bg-white p-5 md:p-8">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-3">The rule</p>
        <ol className="space-y-3" data-testid="verb-rule">
          {g.rule.map((r, k) => (
            <li key={k} className="flex gap-3 md:gap-4 text-[15px] md:text-lg xl:text-xl leading-relaxed">
              <span className="shrink-0 w-6 h-6 md:w-8 md:h-8 rounded-full bg-[var(--color-cream)] text-xs md:text-sm font-mono flex items-center justify-center mt-0.5">{k + 1}</span>
              <span>{r}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* every verb written out */}
      <div className="mt-6 rounded-2xl border border-[var(--color-line-strong)] bg-white p-3 md:p-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-3 px-2">All {g.verbs.length} verbs in this group</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px] md:text-xl" data-testid="verb-table">
            <thead>
              <tr className="font-mono text-[10px] md:text-xs uppercase tracking-wider text-[var(--color-muted)]">
                <th className="py-2 px-2 font-normal" />
                {COLS.map((c) => (
                  <th key={c.t} className="py-2 px-2 font-normal">
                    {c.label}
                  </th>
                ))}
                <th className="py-2 px-2 font-normal">English</th>
              </tr>
            </thead>
            <tbody>
              {g.verbs.map((v) => (
                <tr key={v.inf} data-verb={v.inf} className="border-t border-[var(--color-line)]">
                  <td className="py-2.5 px-2 w-10">
                    <Play voice={voice} text={`å ${v.inf}, ${v.pres}, ${v.past}, har ${v.perf}`} label={v.inf} />
                  </td>
                  {COLS.map((c) => (
                    <td key={c.t} className="py-2.5 px-2 whitespace-nowrap">
                      {c.pre && <span className="text-[var(--color-muted)] text-[0.8em]">{c.pre}</span>}
                      <Form inf={v.inf} form={v[c.t]} />
                    </td>
                  ))}
                  <td className="py-2.5 px-2 text-sm md:text-base text-[var(--color-ink-soft)] min-w-[8rem]">
                    {v.en}
                    {v.alt?.past && <span className="block text-xs text-[var(--color-muted)]" lang="nb">also: {v.alt.past.join(", ")}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          data-testid="practice-forms"
          onClick={() => onDrill("forms")}
          className="px-6 py-3 md:px-8 md:py-4 rounded-full bg-[var(--color-ink)] text-white font-semibold md:text-lg hover:bg-[var(--color-accent)]"
        >
          💪 Practice the forms
        </button>
      </div>

      {/* what goes with each verb */}
      <div className="mt-10" data-testid="goes-with">
        <h3 className="text-xl md:text-3xl font-bold">Goes with</h3>
        <p className="text-sm md:text-lg text-[var(--color-ink-soft)] mt-1 mb-5">
          The words that usually come after each verb, and things you&apos;ll hear people say with it.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {g.verbs.map((v) => (
            <div key={v.inf} data-with={v.inf} className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-4 md:p-5 min-w-0">
              <p className="text-lg md:text-2xl font-bold" lang="nb">
                å {v.inf} <span className="text-sm md:text-base font-normal text-[var(--color-muted)]">· {v.en}</span>
              </p>
              <ul className="mt-3 space-y-2">
                {v.with.map((w) => (
                  <li key={w.no} className="flex items-center gap-2.5">
                    <Play voice={voice} text={`${v.inf} ${w.no}`} />
                    <span className="min-w-0">
                      <span lang="nb" className="font-medium md:text-lg">
                        {v.inf} <span className="text-[#1d3f99]">{w.no}</span>
                      </span>
                      <span className="block text-xs md:text-sm text-[var(--color-muted)]">{w.en}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 pt-3 border-t border-dashed border-[var(--color-line)] space-y-2">
                {v.heard.map((h) => (
                  <div key={h.no} className="flex items-center gap-2.5">
                    <Play voice={voice} text={h.no} />
                    <span className="min-w-0">
                      <span className="text-sm md:text-base" lang="nb">
                        💬 “{h.no}”
                      </span>
                      <span className="block text-xs md:text-sm text-[var(--color-muted)]">{h.en}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            data-testid="practice-phrases"
            onClick={() => onDrill("phrases")}
            className="px-6 py-3 md:px-8 md:py-4 rounded-full bg-[var(--color-ink)] text-white font-semibold md:text-lg hover:bg-[var(--color-accent)]"
          >
            🗣️ Practice the phrases
          </button>
          {next && (
            <button type="button" onClick={() => onNext(next.id)} className="px-6 py-3 md:px-8 md:py-4 rounded-full border border-[var(--color-line-strong)] bg-white font-semibold md:text-lg">
              Next: {next.title} →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** One verb's row of forms, with the asked form highlighted: shown after every forms answer. */
function VerbRow({ v, hot }: { v: V.Verb; hot?: V.Tense }) {
  return (
    <div className="flex flex-wrap justify-center gap-2 md:gap-3 mt-3" data-testid="verb-row">
      {COLS.map((c) => (
        <span key={c.t} className="rounded-xl bg-white border border-[var(--color-line)] px-3 py-2 text-center min-w-[5.5rem]">
          <span className="block font-mono text-[9px] md:text-[10px] uppercase tracking-wider text-[var(--color-muted)]">{c.label}</span>
          <span className="text-lg md:text-2xl">
            {c.pre && <span className="text-[var(--color-muted)] text-[0.75em]">{c.pre}</span>}
            <Form inf={v.inf} form={v[c.t]} hot={c.t === hot} />
          </span>
        </span>
      ))}
    </div>
  );
}

type Item = { q: V.Q; retry: boolean };

function Drill({ g, mode, voice, onDone, onAgain, onBack }: { g: V.VerbGroup; mode: "forms" | "phrases"; voice: Voice; onDone: (pct: number) => void; onAgain: () => void; onBack: () => void }) {
  const initial = useMemo(() => {
    const rng = mulberry32((Math.random() * 2 ** 32) >>> 0);
    return (mode === "forms" ? V.formDrill(g, rng) : V.phraseDrill(g, rng)).map((q) => ({ q, retry: false }));
  }, [g, mode]);
  const [queue, setQueue] = useState<Item[]>(initial);
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState("");
  const [fb, setFb] = useState<{ right: boolean; given: string } | null>(null);
  const [score, setScore] = useState({ first: 0, firstRight: 0, missed: new Set<string>() });
  const [done, setDone] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const item = queue[i];
  const q = item?.q;

  useEffect(() => {
    if (q && (q.kind === "form" || q.kind === "phrase") && !fb) input.current?.focus();
  }, [q, fb]);

  const check = useCallback(
    (given: string) => {
      if (!q || fb || !given.trim()) return;
      const right = V.isRight(q, given);
      setFb({ right, given });
      if (!item.retry)
        setScore((s) => ({ first: s.first + 1, firstRight: s.firstRight + (right ? 1 : 0), missed: right ? s.missed : new Set([...s.missed, q.verb.inf]) }));
      if (!right && !item.retry) setQueue((qs) => [...qs, { q, retry: true }]);
      if (q.kind === "heard" || q.kind === "gap") voice.speak(q.kind === "heard" ? q.item.no : sentence(q));
    },
    [q, fb, item, voice],
  );

  const next = useCallback(() => {
    if (i + 1 >= queue.length) {
      setDone(true);
      onDone(Math.round((score.firstRight / Math.max(1, score.first)) * 100));
    } else {
      setI(i + 1);
      setTyped("");
      setFb(null);
    }
  }, [i, queue.length, onDone, score]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || done) return;
      if (fb) {
        e.preventDefault();
        next();
      } else if (q && (q.kind === "form" || q.kind === "phrase")) {
        e.preventDefault();
        check(typed);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fb, next, check, typed, q, done]);

  if (done) {
    const pct = Math.round((score.firstRight / Math.max(1, score.first)) * 100);
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-[var(--color-line-strong)] bg-white p-8 md:p-10 text-center" data-testid="verb-results">
        <p className="text-5xl" aria-hidden>
          {pct >= 90 ? "🏆" : pct >= 70 ? "💪" : "🔁"}
        </p>
        <p className="text-4xl md:text-5xl font-bold mt-3" data-testid="verb-score">
          {pct}%
        </p>
        <p className="text-[var(--color-ink-soft)] mt-2">
          {score.firstRight} of {score.first} right the first time · {g.title}, {mode}
        </p>
        {score.missed.size > 0 && (
          <p className="mt-4 text-sm" lang="nb">
            Look at these again: <b>{[...score.missed].join(", ")}</b>
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          <button type="button" onClick={onAgain} data-testid="verb-again" className="px-6 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold">
            Practice again
          </button>
          <button type="button" onClick={onBack} className="px-6 py-3 rounded-full border border-[var(--color-line-strong)] bg-white font-semibold">
            Back to the table
          </button>
        </div>
      </div>
    );
  }
  if (!q) return null;

  const opts = q.kind === "gap" || q.kind === "heard" ? q.options : [];
  return (
    <div className="max-w-2xl lg:max-w-4xl mx-auto" data-testid="verb-drill" data-kind={q.kind} data-verb={q.verb.inf} data-tense={"tense" in q ? q.tense : ""}>
      <div className="flex items-center gap-3 mb-4">
        <button type="button" onClick={onBack} aria-label="Quit" className="text-xl text-[var(--color-muted)] hover:text-[var(--color-ink)]">
          ×
        </button>
        <div className="flex-1 h-2 rounded-full bg-[var(--color-line)] overflow-hidden">
          <div className="h-full bg-[var(--color-accent)] transition-all" style={{ width: `${(i / queue.length) * 100}%` }} />
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--color-muted)]" data-testid="verb-counter">
          {i + 1}/{queue.length}
        </span>
      </div>

      <div className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-6 md:p-10 text-center min-h-[22rem] flex flex-col">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-6">
          {item.retry ? "Again · " : ""}
          {q.kind === "form" ? "Write the form" : q.kind === "gap" ? "Fill the gap" : q.kind === "phrase" ? "Say it in Norwegian" : "What does it mean?"}
        </p>

        {q.kind === "form" && (
          <div>
            <p className="text-3xl md:text-5xl font-semibold" lang="nb">
              å {q.verb.inf}
            </p>
            <p className="text-[var(--color-muted)] mt-1 md:text-lg">{q.verb.en}</p>
            <p className="mt-5 text-lg md:text-2xl">
              <span className="rounded-full bg-[#fff1d6] px-4 py-1.5 font-semibold">{V.TENSE_LABEL[q.tense]}</span>
            </p>
            <p className="mt-5 text-xl md:text-3xl" lang="nb">
              {q.tense === "perf" ? "Jeg har " : q.tense === "past" ? "I går " : "Jeg "}
              <span className="text-[var(--color-muted)]">____</span>
              {q.tense === "past" ? " jeg." : q.tense === "pres" ? " nå." : "."}
            </p>
          </div>
        )}
        {q.kind === "gap" && (
          <div>
            <p className="text-2xl md:text-4xl leading-snug" lang="nb">
              {V.frame(q.verb, q.tense).before} <span className="inline-block min-w-[4ch] border-b-4 border-[var(--color-accent)] text-[var(--color-accent)] font-semibold">{fb ? q.verb[q.tense] : " "}</span>{" "}
              {V.frame(q.verb, q.tense).after}
            </p>
            <p className="text-sm md:text-base text-[var(--color-muted)] mt-3">
              å {q.verb.inf} · {q.verb.en}
            </p>
            <p className="mt-3 text-xs md:text-sm">
              <span className="rounded-full bg-[var(--color-cream)] px-3 py-1">💡 {V.frame(q.verb, q.tense).cue}</span>
            </p>
          </div>
        )}
        {q.kind === "phrase" && (
          <div>
            <p className="text-3xl md:text-5xl font-semibold">{q.item.en}</p>
            <p className="text-[var(--color-muted)] mt-3 md:text-lg" lang="nb">
              verb: å {q.verb.inf}
            </p>
          </div>
        )}
        {q.kind === "heard" && (
          <div className="flex flex-col items-center gap-3">
            <p className="text-3xl md:text-5xl font-semibold" lang="nb">
              {q.item.no}
            </p>
            <Play voice={voice} text={q.item.no} />
          </div>
        )}

        <div className="mt-8">
          {(q.kind === "form" || q.kind === "phrase") && (
            <div className="flex gap-2 max-w-lg mx-auto">
              <input
                ref={input}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                disabled={!!fb}
                aria-label="Your answer"
                data-testid="verb-input"
                autoCapitalize="off"
                autoComplete="off"
                spellCheck={false}
                lang="nb"
                className="flex-1 min-w-0 rounded-xl border-2 border-[var(--color-line-strong)] px-4 py-3 text-lg md:text-2xl focus:border-[var(--color-ink)] outline-none"
              />
              {!fb && (
                <button type="button" onClick={() => check(typed)} data-testid="verb-check" className="shrink-0 px-5 rounded-xl bg-[var(--color-ink)] text-white font-semibold">
                  Check
                </button>
              )}
            </div>
          )}
          {opts.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {opts.map((o, k) => {
                const isAns = fb && V.isRight(q, o);
                const isPicked = fb && fb.given === o;
                return (
                  <button
                    key={o}
                    type="button"
                    data-option={o}
                    disabled={!!fb}
                    onClick={() => check(o)}
                    className={`rounded-xl border-2 px-4 py-3 md:py-4 text-lg md:text-2xl text-left transition-colors ${
                      isAns ? "border-[var(--color-good)] bg-[#e6f6ee]" : isPicked ? "border-[var(--color-bad)] bg-[#fde2dc]" : "border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)]"
                    }`}
                    lang={q.kind === "gap" ? "nb" : undefined}
                  >
                    <span className="font-mono text-xs text-[var(--color-muted)] mr-2">{k + 1}</span>
                    {o}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {fb && (
          <div className={`mt-6 rounded-xl px-4 py-4 ${fb.right ? "bg-[#e6f6ee]" : "bg-[#fde2dc]"}`} data-testid="verb-feedback" data-right={String(fb.right)}>
            <p className="font-semibold md:text-lg">{fb.right ? "✅ Riktig!" : "Not quite."}</p>
            {!fb.right && (
              <p className="mt-1 md:text-lg">
                Answer: <b lang="nb">{answerText(q)}</b>
                {!item.retry && <span className="block text-xs text-[var(--color-muted)] mt-1">This one comes back before the end.</span>}
              </p>
            )}
            {(q.kind === "form" || q.kind === "gap") && <VerbRow v={q.verb} hot={q.tense} />}
            {q.kind === "heard" && <p className="mt-1 text-sm">{q.item.en}</p>}
            {q.kind === "phrase" && (
              <p className="mt-1 text-sm" lang="nb">
                Past: {q.verb.past} {q.item.no} · Perfect: har {q.verb.perf} {q.item.no}
              </p>
            )}
          </div>
        )}
        {fb && (
          <div className="mt-auto pt-6 flex justify-end">
            <button type="button" onClick={next} data-testid="verb-continue" className="px-7 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold">
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function sentence(q: Extract<V.Q, { kind: "gap" }>): string {
  const f = V.frame(q.verb, q.tense);
  return `${f.before} ${q.verb[q.tense]} ${f.after}`;
}

function answerText(q: V.Q): string {
  if (q.kind === "phrase") return `${q.verb.inf} ${q.item.no}`;
  if (q.kind === "heard") return q.item.en;
  return V.formsOf(q.verb, q.tense).join(" / ");
}
