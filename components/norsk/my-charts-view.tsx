"use client";
/*
 * My charts: all the verbs and nouns you've met in the course, plus your own, as charts.
 *   Study     the full charts, filtered by week or a search; click a word to hear its forms.
 *   Practise  a batch of rows with the forms blanked out, weakest first. The first check of each
 *             row is remembered (norsk:chart-stats), so rows you keep getting right move to the back.
 *   Add       your own verb or noun with all its forms; a verb the course knows can be filled in for you.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Noun } from "./days";
import type { Voice } from "./today";
import { DAYS, loadDayProgress } from "./day-data";
import * as F from "./fill";
import * as K from "./my-charts";
import { CheckBar, KEYS_TIP, NounTable, VerbTable, chartCells, useCells } from "./fill-view";

const BTN = "rounded-full px-5 py-2.5 text-base font-medium transition-colors";
const PRIMARY = `${BTN} bg-[#0f1f3d] text-white hover:bg-[#2456c9]`;
const SECONDARY = `${BTN} bg-white/90 border border-white shadow-sm hover:bg-white`;
const GLASS = "rounded-[28px] bg-white/70 backdrop-blur-xl border border-white shadow-[0_18px_50px_-24px_rgba(30,60,120,0.30)]";
const FIELD = "rounded-lg border-2 border-[#c9d8f0] bg-white px-2.5 py-1.5 text-base outline-none focus:border-[#2456c9]";

/** Every noun in the course by its indefinite form, for "fill from the course". */
const COURSE_NOUNS = new Map<string, Noun>(DAYS.flatMap((d) => d.nouns.map((n) => [n.indef, n] as const)));

function load<T>(key: string, parse: (raw: string | null) => T): T {
  try {
    return parse(localStorage.getItem(key));
  } catch {
    return parse(null);
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* private mode: it just won't be remembered */
  }
}

const DOT: Record<K.Strength, { c: string; label: string }> = {
  new: { c: "#c9d8f0", label: "new" },
  weak: { c: "#e0796b", label: "needs work" },
  learning: { c: "#f0b44c", label: "learning" },
  known: { c: "#3fae86", label: "known" },
};

type Tab = "verbs" | "nouns";
type Filter = "all" | "mine" | number;

export function MyCharts({ voice, onExit }: { voice: Voice; onExit: () => void }) {
  const [ready, setReady] = useState(false);
  const [met, setMet] = useState<{ verbs: K.VerbRow[]; nouns: K.NounRow[] }>({ verbs: [], nouns: [] });
  const [mine, setMine] = useState<K.MyWords>(K.EMPTY_WORDS);
  const [stats, setStats] = useState<K.ChartStats>({});
  const [tab, setTab] = useState<Tab>("verbs");
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [mode, setMode] = useState<"study" | "practice">("study");
  const [round, setRound] = useState(0);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setMet(K.metWords(DAYS, loadDayProgress(), (inf) => F.VERB_BY_INF.get(inf)));
    setMine(load(K.MY_WORDS_STORE, K.parseMyWords));
    setStats(load(K.CHART_STATS, K.parseStats));
    setReady(true);
  }, []);

  const rows = useMemo(() => K.allRows(met, mine), [met, mine]);
  const weeks = useMemo(() => [...new Set([...rows.verbs, ...rows.nouns].flatMap((r) => (r.src.kind === "course" ? [r.src.week] : [])))].sort((a, b) => a - b), [rows]);
  const keep = (r: { src: K.Source }, words: string[]) =>
    (filter === "all" || (filter === "mine" ? r.src.kind === "mine" : r.src.kind === "course" && r.src.week === filter)) &&
    (!q.trim() || words.some((w) => w.toLowerCase().includes(q.trim().toLowerCase())));
  const verbs = rows.verbs.filter((r) => keep(r, [r.verb.inf, r.verb.pres, r.verb.past, r.verb.perf, r.verb.en]));
  const nouns = rows.nouns.filter((r) => keep(r, [r.noun.indef, r.noun.def, r.noun.plural ?? "", r.noun.plural_def ?? "", r.noun.en]));
  const shown = tab === "verbs" ? verbs : nouns;
  const tally = (list: { key: string }[]) => {
    const t: Record<K.Strength, number> = { new: 0, weak: 0, learning: 0, known: 0 };
    for (const r of list) t[K.strength(stats[r.key])]++;
    return t;
  };
  const t = tally(shown);

  const setMineSaved = (w: K.MyWords) => {
    setMine(w);
    save(K.MY_WORDS_STORE, w);
  };
  const recordRows = (results: [string, boolean][]) => {
    setStats((s) => {
      const at = Date.now();
      const next = results.reduce((acc, [key, ok]) => K.record(acc, key, ok, at), s);
      save(K.CHART_STATS, next);
      return next;
    });
  };

  const srcOf = new Map<string, K.Source>([...rows.verbs, ...rows.nouns].map((r) => [r.key, r.src]));
  const note = (key: string) => {
    const src = srcOf.get(key);
    const s = K.strength(stats[key]);
    return (
      <span className="mt-1 flex items-center gap-2 text-xs text-[var(--color-ink-soft)]" data-strength={s}>
        <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: DOT[s].c }} title={DOT[s].label} />
        {src?.kind === "mine" ? <span className="rounded-full bg-[#e9e2fb] text-[#4b2c9e] px-2">mine</span> : src ? <span>week {src.week}</span> : null}
      </span>
    );
  };
  const tail = {
    head: "",
    cell: (key: string) =>
      srcOf.get(key)?.kind === "mine" ? (
        <button type="button" tabIndex={-1} data-testid="mycharts-delete" onClick={() => setMineSaved(K.removeWord(mine, key))} className="text-sm text-[var(--color-ink-soft)] underline hover:text-[#8c2a1d]">
          remove
        </button>
      ) : null,
  };

  const tabBtn = (id: Tab, label: string, n: number) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      data-testid={`mycharts-tab-${id}`}
      onClick={() => {
        setTab(id);
        setRound((r) => r + 1);
      }}
      className={`rounded-full px-5 py-2 text-base font-medium ${tab === id ? "bg-[#0f1f3d] text-white" : "bg-white/80 hover:bg-white"}`}
    >
      {label} <span className="opacity-70">{n}</span>
    </button>
  );

  return (
    <div data-testid="mycharts" data-ready={String(ready)} className="min-w-0">
      <div className="flex items-center justify-between gap-3 mb-2">
        <button type="button" onClick={onExit} data-testid="mycharts-exit" className="rounded-full bg-white/80 border border-white px-4 py-2 text-base shadow-sm hover:bg-white">
          ← Home
        </button>
        <span className="text-sm md:text-base text-[var(--color-ink-soft)]" lang="nb">
          Mine tabeller
        </span>
      </div>
      <h2 className="text-3xl md:text-5xl font-medium tracking-tight mt-4">My charts</h2>
      <p className="text-lg text-[var(--color-ink-soft)] mt-2 max-w-3xl">
        Every verb and noun from the lessons you&apos;ve reached, and any you add. Study the charts, then practise: the ones you miss come back first.
      </p>

      {/* controls */}
      <div className={`${GLASS} mt-6 p-4 flex flex-wrap items-center gap-3`}>
        <div className="flex gap-2" role="tablist">
          {tabBtn("verbs", "Verbs", verbs.length)}
          {tabBtn("nouns", "Nouns", nouns.length)}
        </div>
        <select
          data-testid="mycharts-week"
          aria-label="Which words"
          value={String(filter)}
          onChange={(e) => {
            const v = e.target.value;
            setFilter(v === "all" || v === "mine" ? v : Number(v));
            setRound((r) => r + 1);
          }}
          className={FIELD}
        >
          <option value="all">All weeks</option>
          {weeks.map((w) => (
            <option key={w} value={w}>
              Week {w}
            </option>
          ))}
          <option value="mine">My own words</option>
        </select>
        <input
          type="search"
          data-testid="mycharts-search"
          aria-label="Search"
          placeholder="Search…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setRound((r) => r + 1);
          }}
          className={`${FIELD} w-44`}
          lang="nb"
          autoComplete="off"
          spellCheck={false}
        />
        <span className="flex-1" />
        <div className="flex gap-2">
          <button type="button" data-testid="mycharts-mode-study" onClick={() => setMode("study")} className={mode === "study" ? PRIMARY : SECONDARY}>
            👀 Study
          </button>
          <button
            type="button"
            data-testid="mycharts-mode-practice"
            disabled={shown.length === 0}
            onClick={() => {
              setMode("practice");
              setRound((r) => r + 1);
            }}
            className={`${mode === "practice" ? PRIMARY : SECONDARY} disabled:opacity-50`}
          >
            ✍️ Practise
          </button>
          <button type="button" data-testid="mycharts-add" onClick={() => setAdding(!adding)} className={SECONDARY}>
            ＋ Add a word
          </button>
        </div>
      </div>

      {adding && (
        <AddWord
          kind={tab === "verbs" ? "verb" : "noun"}
          onAdd={(w) => {
            setMineSaved("inf" in w ? K.addVerb(mine, w) : K.addNoun(mine, w));
            setTab("inf" in w ? "verbs" : "nouns");
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      )}

      <p className="mt-4 text-sm text-[var(--color-ink-soft)] flex flex-wrap gap-x-4 gap-y-1" data-testid="mycharts-tally" data-known={t.known} data-learning={t.learning} data-weak={t.weak} data-new={t.new}>
        {(["known", "learning", "weak", "new"] as K.Strength[]).map((s) => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ background: DOT[s].c }} />
            {t[s]} {DOT[s].label}
          </span>
        ))}
      </p>

      <div className="mt-3">
        {!ready ? null : shown.length === 0 ? (
          <div className={`${GLASS} p-8 text-center text-lg text-[var(--color-ink-soft)]`} data-testid="mycharts-empty">
            {q || filter !== "all" ? "No words match. Try another week or search." : "No words here yet. Do a lesson, or add your own."}
          </div>
        ) : mode === "study" ? (
          tab === "verbs" ? (
            <VerbTable
              rows={verbs.map((r) => r.verb)}
              voice={voice}
              study
              title={`Verbs (${verbs.length})`}
              note={(v) => note(K.verbKey(v.inf))}
              tail={{ head: tail.head, cell: (v) => tail.cell(K.verbKey(v.inf)) }}
              testid="mycharts-verbs"
            />
          ) : (
            <NounTable
              rows={nouns.map((r) => r.noun)}
              voice={voice}
              study
              title={`Nouns (${nouns.length})`}
              note={(n) => note(K.nounKey(n.indef))}
              tail={{ head: tail.head, cell: (n) => tail.cell(K.nounKey(n.indef)) }}
              testid="mycharts-nouns"
            />
          )
        ) : (
          <Practice
            key={`${tab}-${round}`}
            tab={tab}
            verbs={tab === "verbs" ? K.batch(verbs, stats).map((r) => r.verb) : []}
            nouns={tab === "nouns" ? K.batch(nouns, stats).map((r) => r.noun) : []}
            voice={voice}
            note={(key) => note(key)}
            onFirstCheck={recordRows}
            onNext={() => setRound((r) => r + 1)}
          />
        )}
      </div>
    </div>
  );
}

/** One batch of rows to fill in. Each row's first check is reported (all right or not). */
function Practice({
  tab,
  verbs,
  nouns,
  voice,
  note,
  onFirstCheck,
  onNext,
}: {
  tab: Tab;
  verbs: F.ChartVerb[];
  nouns: Noun[];
  voice: Voice;
  note: (key: string) => React.ReactNode;
  onFirstCheck: (r: [string, boolean][]) => void;
  onNext: () => void;
}) {
  // The batch is chosen once per round; stats changing after the check must not reshuffle it.
  const [frozen] = useState({ verbs, nouns });
  const cells = useMemo(() => chartCells(frozen.verbs, frozen.nouns), [frozen]);
  const byId = useMemo(() => new Map(cells.map((x) => [x.id, x])), [cells]);
  const c = useCells(cells);
  const reported = useRef(false);
  const { focusFirst } = c;
  useEffect(() => {
    focusFirst(cells.map((x) => x.id));
  }, [cells, focusFirst]);

  const rowKeys = [...frozen.verbs.map((v) => K.verbKey(v.inf)), ...frozen.nouns.map((n) => K.nounKey(n.indef))];
  const n = rowKeys.length;

  return (
    <form
      className={`${GLASS} p-5 md:p-7`}
      data-testid="mycharts-practice"
      data-rows={rowKeys.join(" ")}
      onSubmit={(e) => {
        e.preventDefault();
        if (c.allRight) return onNext();
        if (c.checked) return c.retry();
        if (!reported.current) {
          reported.current = true;
          onFirstCheck(rowKeys.map((key) => [key, cells.filter((x) => x.id.startsWith(`${key}:`)).every((x) => F.counts(x.grade(c.vals[x.id] ?? "")))]));
        }
        c.check();
      }}
    >
      <p className="text-lg text-[var(--color-ink-soft)]">
        {n} {tab === "verbs" ? "verbs" : "nouns"} to fill in, the ones that need it most first. Tab moves on, Enter checks.
      </p>
      <div className="mt-4">
        {tab === "verbs" ? (
          <VerbTable rows={frozen.verbs} voice={voice} study={false} c={c} byId={byId} title="Practise" note={(v) => note(K.verbKey(v.inf))} testid="mycharts-verbs" />
        ) : (
          <NounTable rows={frozen.nouns} voice={voice} study={false} c={c} byId={byId} title="Practise" note={(x) => note(K.nounKey(x.indef))} testid="mycharts-nouns" />
        )}
      </div>
      <p className="mt-5 text-sm text-[var(--color-ink-soft)] text-center">{KEYS_TIP}</p>
      <CheckBar c={c} onDone={onNext} doneLabel="Next batch →" testid="mycharts" />
    </form>
  );
}

/* ---------- adding your own word ---------- */

const VERB_FIELDS: { k: keyof K.VerbInput; label: string; ph: string }[] = [
  { k: "inf", label: "å …", ph: "skrive" },
  { k: "en", label: "to … (English)", ph: "write" },
  { k: "pres", label: "nå (present)", ph: "skriver" },
  { k: "past", label: "i går (past)", ph: "skrev" },
  { k: "perf", label: "har … (perfect)", ph: "skrevet" },
];
const NOUN_FIELDS: { k: keyof K.NounInput; label: string; ph: string }[] = [
  { k: "indef", label: "noun", ph: "bok" },
  { k: "en", label: "English", ph: "book" },
  { k: "def", label: "the … ", ph: "boka" },
  { k: "plural", label: "plural", ph: "bøker" },
  { k: "plural_def", label: "the …s", ph: "bøkene" },
];
const EMPTY_VERB: K.VerbInput = { inf: "", en: "", pres: "", past: "", perf: "" };
const EMPTY_NOUN: K.NounInput = { gender: "en", indef: "", en: "", def: "", plural: "", plural_def: "" };

function AddWord({ kind: start, onAdd, onCancel }: { kind: "verb" | "noun"; onAdd: (w: F.ChartVerb | Noun) => void; onCancel: () => void }) {
  const [kind, setKind] = useState(start);
  const [v, setV] = useState<K.VerbInput>(EMPTY_VERB);
  const [n, setN] = useState<K.NounInput>(EMPTY_NOUN);
  const [errors, setErrors] = useState<string[]>([]);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    first.current?.focus();
  }, [kind]);

  const known = kind === "verb" ? F.VERB_BY_INF.get(v.inf.trim().toLowerCase().replace(/^å\s+/, "")) : COURSE_NOUNS.get(n.indef.trim().toLowerCase().replace(/^(en|ei|et)\s+/, ""));
  const fillFromCourse = () => {
    if (!known) return;
    if ("inf" in known) setV({ inf: known.inf, en: known.en, pres: known.pres, past: known.past, perf: known.perf });
    else setN({ gender: known.gender, indef: known.indef, en: known.en, def: known.def, plural: known.plural ?? "", plural_def: known.plural_def ?? "" });
    setErrors([]);
  };

  return (
    <form
      className={`${GLASS} mt-4 p-5 md:p-6`}
      data-testid="mycharts-addform"
      onSubmit={(e) => {
        e.preventDefault();
        const rv = kind === "verb" ? K.cleanVerb(v) : null;
        const rn = kind === "noun" ? K.cleanNoun(n) : null;
        setErrors(rv?.errors ?? rn?.errors ?? []);
        const w = rv?.verb ?? rn?.noun;
        if (w) onAdd(w);
      }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xl font-medium">Add a word</span>
        <div className="flex gap-1 rounded-full bg-white/80 p-1">
          {(["verb", "noun"] as const).map((k) => (
            <button
              key={k}
              type="button"
              data-testid={`mycharts-addkind-${k}`}
              onClick={() => {
                setKind(k);
                setErrors([]);
              }}
              className={`rounded-full px-4 py-1.5 ${kind === k ? "bg-[#0f1f3d] text-white" : "hover:bg-white"}`}
            >
              {k === "verb" ? "Verb" : "Noun"}
            </button>
          ))}
        </div>
        {known && (
          <button type="button" data-testid="mycharts-fillcourse" onClick={fillFromCourse} className="text-sm underline text-[#1f47a8]">
            The course has this word: fill in its forms
          </button>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        {kind === "noun" && (
          <label className="flex flex-col text-sm text-[var(--color-ink-soft)]">
            en/ei/et
            <select data-field="gender" value={n.gender} onChange={(e) => setN({ ...n, gender: e.target.value })} className={`${FIELD} mt-1 text-[var(--color-ink)]`}>
              <option value="en">en</option>
              <option value="ei">ei</option>
              <option value="et">et</option>
            </select>
          </label>
        )}
        {(kind === "verb" ? VERB_FIELDS : NOUN_FIELDS).map((f, i) => (
          <label key={f.k} className="flex flex-col text-sm text-[var(--color-ink-soft)]">
            {f.label}
            <input
              ref={i === 0 ? first : undefined}
              data-field={f.k}
              value={kind === "verb" ? v[f.k as keyof K.VerbInput] : n[f.k as keyof K.NounInput]}
              onChange={(e) => (kind === "verb" ? setV({ ...v, [f.k]: e.target.value }) : setN({ ...n, [f.k]: e.target.value }))}
              placeholder={f.ph}
              lang={f.k === "en" ? "en" : "nb"}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className={`${FIELD} mt-1 w-36 text-[var(--color-ink)]`}
            />
          </label>
        ))}
      </div>
      {kind === "noun" && <p className="mt-2 text-sm text-[var(--color-ink-soft)]">No plural (like vær or kaffe)? Leave both plurals empty.</p>}
      {errors.length > 0 && (
        <ul className="mt-3 text-[#8c2a1d] list-disc pl-5" data-testid="mycharts-adderrors">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex gap-3">
        <button type="submit" data-testid="mycharts-save" className={PRIMARY}>
          Add it ↵
        </button>
        <button type="button" onClick={onCancel} className={SECONDARY}>
          Cancel
        </button>
      </div>
    </form>
  );
}
