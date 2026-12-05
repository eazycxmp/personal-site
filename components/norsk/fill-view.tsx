"use client";
/*
 * The typing steps of a lesson, made for a keyboard:
 *   FillIn  the scene again with the day's words blanked out; type each one from the context.
 *   Charts  the day's verbs (present, past, perfect) and nouns (en/ei/et, the …, plural, the …s) as
 *           tables you fill in. "Show the chart" lets you study it first.
 * Tab moves between gaps, Enter checks, and after a check Enter again either retries the misses or
 * goes on. Right answers stay locked in; only the misses come back.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Day, Noun } from "./days";
import type { Voice } from "./today";
import * as F from "./fill";
import * as K from "./my-charts";

const BTN = "rounded-full px-6 py-3 text-lg font-medium transition-colors";
const PRIMARY = `${BTN} bg-[#0f1f3d] text-white hover:bg-[#2456c9]`;
const SECONDARY = `${BTN} bg-white/90 border border-white shadow-sm hover:bg-white`;
const GLASS = "rounded-[28px] bg-white/70 backdrop-blur-xl border border-white shadow-[0_18px_50px_-24px_rgba(30,60,120,0.30)]";

export type Cell = { id: string; grade: (given: string) => F.CellVerdict; answer: string };
type State = "open" | "right" | "nordic" | "wrong";

/** Values, verdicts and focus for a set of typed cells. */
export function useCells(cells: Cell[]) {
  const [vals, setVals] = useState<Record<string, string>>({});
  const [state, setState] = useState<Record<string, State>>({});
  const [checked, setChecked] = useState(false);
  const refs = useRef<Record<string, HTMLInputElement | null>>({});
  const open = cells.filter((c) => (state[c.id] ?? "open") === "open" || state[c.id] === "wrong");
  const right = cells.filter((c) => state[c.id] === "right" || state[c.id] === "nordic").length;
  const wrong = cells.filter((c) => state[c.id] === "wrong").length;
  const focusFirst = useCallback((ids: string[]) => {
    const id = ids[0];
    if (id) setTimeout(() => refs.current[id]?.focus(), 0);
  }, []);
  return {
    vals,
    state,
    checked,
    right,
    wrong,
    total: cells.length,
    allRight: checked && right === cells.length,
    refs,
    set: (id: string, v: string) => setVals((x) => ({ ...x, [id]: v })),
    check: () => {
      const next = { ...state };
      for (const c of open) {
        const v = c.grade(vals[c.id] ?? "");
        next[c.id] = v === "wrong" ? "wrong" : v;
      }
      setState(next);
      setChecked(true);
    },
    retry: () => {
      const ids = cells.filter((c) => state[c.id] === "wrong").map((c) => c.id);
      setVals((x) => ({ ...x, ...Object.fromEntries(ids.map((id) => [id, ""])) }));
      setState((x) => ({ ...x, ...Object.fromEntries(ids.map((id) => [id, "open" as State])) }));
      setChecked(false);
      focusFirst(ids);
    },
    focusFirst,
  };
}
export type Cells = ReturnType<typeof useCells>;

/** One gap: an input sized to its answer, coloured by its verdict, with the answer shown under a miss. */
export function Gap({ cell, c, label, hint, width }: { cell: Cell; c: Cells; label: string; hint?: string; width?: number }) {
  const st = c.state[cell.id] ?? "open";
  const locked = st === "right" || st === "nordic";
  const ring =
    st === "right" || st === "nordic"
      ? "border-[#3fae86] bg-[#e7f7ef] text-[#11694d]"
      : st === "wrong"
        ? "border-[#e0796b] bg-[#fdecea] text-[#8c2a1d]"
        : "border-[#c9d8f0] bg-white focus:border-[#2456c9]";
  return (
    <span className="inline-flex flex-col items-center align-top mx-0.5">
      <input
        ref={(el) => {
          c.refs.current[cell.id] = el;
        }}
        data-cell={cell.id}
        data-state={st}
        aria-label={label}
        value={c.vals[cell.id] ?? ""}
        onChange={(e) => c.set(cell.id, e.target.value)}
        readOnly={locked}
        tabIndex={locked ? -1 : 0}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        lang="nb"
        style={{ width: `${width ?? Math.max(cell.answer.length, 3) + 2}ch` }}
        className={`rounded-lg border-2 px-1.5 py-0.5 text-center outline-none font-medium ${ring}`}
      />
      {st === "wrong" ? (
        <span className="text-sm text-[#8c2a1d] font-medium" data-answer={cell.id} lang="nb">
          {cell.answer}
        </span>
      ) : st === "nordic" && (c.vals[cell.id] ?? "").trim().toLowerCase() !== cell.answer.toLowerCase() ? (
        <span className="text-sm text-[#11694d]" lang="nb">
          {cell.answer}
        </span>
      ) : hint ? (
        <span className="text-xs text-[var(--color-ink-soft)] whitespace-nowrap" lang="nb">
          {hint}
        </span>
      ) : null}
    </span>
  );
}

/** Score, then: retry the misses / continue. The main button takes Enter. */
export function CheckBar({ c, onDone, doneLabel, testid }: { c: Cells; onDone: () => void; doneLabel: string; testid: string }) {
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (c.allRight) next.current?.focus();
  }, [c.allRight]);
  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-3" data-testid={`${testid}-bar`}>
      {c.checked && (
        <p className="w-full text-center text-lg" data-testid={`${testid}-score`} data-right={c.right} data-total={c.total}>
          {c.allRight ? "All right! 🎉" : `${c.right} of ${c.total} right.`}
          {!c.allRight && c.wrong > 0 && <span className="text-[var(--color-ink-soft)]"> The answers are under the red ones.</span>}
        </p>
      )}
      {!c.checked ? (
        <button type="submit" data-testid={`${testid}-check`} className={PRIMARY}>
          Check ↵
        </button>
      ) : c.allRight ? (
        <button type="button" ref={next} data-testid={`${testid}-next`} onClick={onDone} className={PRIMARY}>
          {doneLabel}
        </button>
      ) : (
        <>
          <button type="submit" data-testid={`${testid}-retry`} className={PRIMARY}>
            Try the red ones again ↵
          </button>
          <button type="button" data-testid={`${testid}-next`} onClick={onDone} className={SECONDARY}>
            {doneLabel}
          </button>
        </>
      )}
    </div>
  );
}

export const KEYS_TIP = "No Norwegian keys? On a Mac: ⌥' æ · ⌥o ø · ⌥a å. Or type ae, oe, aa.";

/* ---------- fill in the scene ---------- */

export function FillIn({ day, voice, onDone }: { day: Day; voice: Voice; onDone: () => void }) {
  const lines = useMemo(() => F.cloze(day), [day]);
  const blanks = useMemo(() => lines.flatMap((l) => l.parts.filter(F.isBlank)), [lines]);
  const cells = useMemo<Cell[]>(() => blanks.map((b) => ({ id: b.id, answer: b.answer, grade: (g) => F.gradeBlank(b, g) })), [blanks]);
  const c = useCells(cells);
  const [showEn, setShowEn] = useState(true);
  const { focusFirst } = c;
  useEffect(() => {
    focusFirst(cells.map((x) => x.id));
  }, [cells, focusFirst]);
  // Nothing to fill (shouldn't happen with the course's scenes): move straight on.
  useEffect(() => {
    if (!cells.length) onDone();
  }, [cells.length, onDone]);

  return (
    <form
      className={`${GLASS} p-5 md:p-7`}
      data-testid="fill"
      onSubmit={(e) => {
        e.preventDefault();
        if (c.allRight) onDone();
        else if (c.checked) c.retry();
        else c.check();
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="text-lg text-[var(--color-ink-soft)] max-w-2xl">
          The same conversation. Type the missing words: the small word under each gap is the dictionary form, so think about which form fits.
        </p>
        <label className="flex items-center gap-2 text-sm text-[var(--color-ink-soft)] shrink-0">
          <input type="checkbox" checked={showEn} onChange={(e) => setShowEn(e.target.checked)} data-testid="fill-en" />
          Show English
        </label>
      </div>
      <div className="mt-5 space-y-4">
        {lines.map((l, li) => (
          <div key={li} className={`flex gap-3 rounded-2xl px-3 py-2 ${l.who === "Du" ? "bg-[#eef4fd]" : ""}`} data-fill-line={li}>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => voice.speak(l.no)}
              title="Hear the whole line"
              className={`shrink-0 h-9 rounded-full px-3 text-sm font-medium ${l.who === "Du" ? "bg-[#0f1f3d] text-white" : "bg-[#e3eefc] text-[#1f47a8]"}`}
            >
              {l.who} 🔊
            </button>
            <div className="min-w-0">
              <p className="text-xl md:text-2xl leading-[2.6rem]" lang="nb">
                {l.parts.map((p, i) =>
                  F.isBlank(p) ? (
                    <Gap key={i} cell={cells.find((x) => x.id === p.id)!} c={c} label={`Missing word (${p.hint})`} hint={p.hint} width={Math.max(p.answer.length, p.hint.length * 0.75, 3) + 2} />
                  ) : (
                    <span key={i}>{p}</span>
                  ),
                )}
              </p>
              {showEn && <p className="text-[var(--color-ink-soft)] mt-0.5">{l.en}</p>}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-5 text-sm text-[var(--color-ink-soft)] text-center">{KEYS_TIP}</p>
      <CheckBar c={c} onDone={onDone} doneLabel="On to the charts →" testid="fill" />
    </form>
  );
}

/* ---------- the charts ---------- */

const TENSE_HEAD: Record<F.ChartTense, { no: string; en: string }> = {
  pres: { no: "nå", en: "present" },
  past: { no: "i går", en: "past" },
  perf: { no: "har …", en: "perfect" },
};
const NOUN_HEAD: Record<F.NounCol, { no: string; en: string }> = {
  gender: { no: "en/ei/et", en: "gender" },
  def: { no: "the …", en: "definite" },
  plural: { no: "flere", en: "plural" },
  plural_def: { no: "the …s", en: "definite plural" },
};

export const verbKey = (v: F.ChartVerb) => K.verbKey(v.inf);
export const nounKey = (n: Noun) => K.nounKey(n.indef);

/** The typed cells for a set of chart rows. Cell ids are `<row key>:<column>`. */
export function chartCells(verbs: F.ChartVerb[], nouns: Noun[]): Cell[] {
  return [
    ...verbs.flatMap((v) => F.CHART_TENSES.map((t) => ({ id: `${verbKey(v)}:${t}`, answer: v[t], grade: (g: string) => F.gradeVerb(v, t, g) }))),
    ...nouns.flatMap((n) =>
      F.NOUN_COLS.filter((col) => F.nounAnswers(n, col)).map((col) => ({ id: `${nounKey(n)}:${col}`, answer: F.nounAnswers(n, col)!.join(" / "), grade: (g: string) => F.gradeNoun(n, col, g) })),
    ),
  ];
}

const TH = "px-3 py-2 text-left font-medium align-bottom";
const TD = "px-3 py-2 align-top";
const SUB = "block text-xs font-normal text-[var(--color-ink-soft)]";

type TableProps<R> = {
  rows: R[];
  voice: Voice;
  /** Show the forms (study) instead of gaps. */
  study: boolean;
  c?: Cells;
  byId?: Map<string, Cell>;
  title?: string;
  /** An extra first-column note under the English (e.g. "Week 3" or "Mine"). */
  note?: (r: R) => React.ReactNode;
  /** An extra last column (e.g. a delete button). */
  tail?: { head: string; cell: (r: R) => React.ReactNode };
  testid: string;
};

export function VerbTable({ rows, voice, study, c, byId, title = "Verbs", note, tail, testid }: TableProps<F.ChartVerb>) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white/80 border border-white">
      <table className="w-full text-lg" data-testid={testid}>
        <caption className="text-left px-3 pt-3 font-medium text-xl">{title}</caption>
        <thead className="border-b border-[#dfe8f7]">
          <tr>
            <th className={TH}>Verb</th>
            {F.CHART_TENSES.map((t) => (
              <th key={t} className={TH}>
                <span lang="nb">{TENSE_HEAD[t].no}</span>
                <span className={SUB}>{TENSE_HEAD[t].en}</span>
              </th>
            ))}
            {tail && <th className={TH}>{tail.head}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((v) => (
            <tr key={v.inf} className="border-b border-[#eef3fb] last:border-0" data-verb={v.inf}>
              <td className={TD}>
                <button type="button" tabIndex={-1} onClick={() => voice.speak(`å ${v.inf}, ${v.pres}, ${v.past}, har ${v.perf}`)} className="text-left hover:text-[#2456c9]">
                  <span className="block font-medium" lang="nb">
                    å {v.inf} <span aria-hidden>🔊</span>
                  </span>
                  <span className={SUB}>to {v.en}</span>
                </button>
                {note?.(v)}
              </td>
              {F.CHART_TENSES.map((t) => {
                const cell = byId?.get(`${verbKey(v)}:${t}`);
                return (
                  <td key={t} className={TD}>
                    {t === "perf" && <span className="text-[var(--color-ink-soft)] mr-1">har</span>}
                    {study || !cell || !c ? (
                      <span className="font-medium text-[#1f47a8]" lang="nb">
                        {F.chartForms(v, t).join(" / ")}
                      </span>
                    ) : (
                      <Gap cell={cell} c={c} label={`${v.inf}: ${TENSE_HEAD[t].en}`} width={Math.max(v[t].length, 5) + (t === "perf" ? 6 : 3)} />
                    )}
                  </td>
                );
              })}
              {tail && <td className={TD}>{tail.cell(v)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function NounTable({ rows, voice, study, c, byId, title = "Nouns", note, tail, testid }: TableProps<Noun>) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white/80 border border-white">
      <table className="w-full text-lg" data-testid={testid}>
        <caption className="text-left px-3 pt-3 font-medium text-xl">{title}</caption>
        <thead className="border-b border-[#dfe8f7]">
          <tr>
            <th className={TH}>Noun</th>
            {F.NOUN_COLS.map((col) => (
              <th key={col} className={TH}>
                <span lang="nb">{NOUN_HEAD[col].no}</span>
                <span className={SUB}>{NOUN_HEAD[col].en}</span>
              </th>
            ))}
            {tail && <th className={TH}>{tail.head}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((n) => (
            <tr key={n.indef} className="border-b border-[#eef3fb] last:border-0" data-noun={n.indef}>
              <td className={TD}>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => voice.speak([`${n.gender} ${n.indef}`, n.def, n.plural, n.plural_def].filter(Boolean).join(", "))}
                  className="text-left hover:text-[#2456c9]"
                >
                  <span className="block font-medium" lang="nb">
                    {n.indef} <span aria-hidden>🔊</span>
                  </span>
                  <span className={SUB}>{n.en}</span>
                </button>
                {note?.(n)}
              </td>
              {F.NOUN_COLS.map((col) => {
                const a = F.nounAnswers(n, col);
                const cell = byId?.get(`${nounKey(n)}:${col}`);
                return (
                  <td key={col} className={TD}>
                    {!a ? (
                      <span className="text-[var(--color-ink-soft)]" title="No plural">
                        —
                      </span>
                    ) : study || !cell || !c ? (
                      <span className="font-medium text-[#1f47a8]" lang="nb">
                        {a.join(" / ")}
                      </span>
                    ) : (
                      <Gap cell={cell} c={c} label={`${n.indef}: ${NOUN_HEAD[col].en}`} width={col === "gender" ? 5 : Math.max(a[0].length, 5) + 3} />
                    )}
                  </td>
                );
              })}
              {tail && <td className={TD}>{tail.cell(n)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-3 pb-3 pt-1 text-sm text-[var(--color-ink-soft)]">ei-words take -a or -en: boka or boken both count.</p>
    </div>
  );
}

export function Charts({ day, nouns, voice, onDone }: { day: Day; nouns: Noun[]; voice: Voice; onDone: () => void }) {
  const verbs = useMemo(() => F.verbRows(day), [day]);
  const cells = useMemo(() => chartCells(verbs, nouns), [verbs, nouns]);
  const byId = useMemo(() => new Map(cells.map((x) => [x.id, x])), [cells]);
  const c = useCells(cells);
  const [study, setStudy] = useState(false);
  const { focusFirst } = c;
  useEffect(() => {
    if (!study) focusFirst(cells.map((x) => x.id));
  }, [cells, focusFirst, study]);

  return (
    <form
      className={`${GLASS} p-5 md:p-7`}
      data-testid="charts"
      data-study={String(study)}
      onSubmit={(e) => {
        e.preventDefault();
        if (study) return setStudy(false);
        if (c.allRight) onDone();
        else if (c.checked) c.retry();
        else c.check();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg text-[var(--color-ink-soft)] max-w-2xl">Fill in every form. Not sure yet? Look at the chart first, then hide it and fill it in.</p>
        <button type="button" data-testid="charts-study" onClick={() => setStudy(!study)} className={SECONDARY}>
          {study ? "Hide it and fill in ✍️" : "👀 Show the chart"}
        </button>
      </div>
      {verbs.length > 0 && (
        <div className="mt-5">
          <VerbTable rows={verbs} voice={voice} study={study} c={c} byId={byId} testid="chart-verbs" />
        </div>
      )}
      {nouns.length > 0 && (
        <div className="mt-5">
          <NounTable rows={nouns} voice={voice} study={study} c={c} byId={byId} testid="chart-nouns" />
        </div>
      )}
      <p className="mt-5 text-sm text-[var(--color-ink-soft)] text-center">{KEYS_TIP}</p>
      {study ? (
        <div className="mt-6 flex justify-center">
          <button type="submit" data-testid="charts-hide" className={PRIMARY}>
            Hide it and fill in ✍️ ↵
          </button>
        </div>
      ) : (
        <CheckBar c={c} onDone={onDone} doneLabel="Let's practise →" testid="charts" />
      )}
    </form>
  );
}
