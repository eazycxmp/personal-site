"use client";
/*
 * Grammar rules as decision trees. Each rule: the deciding question, the tree drawn out, a guided
 * walk through one example, and drills. A wrong pick walks you back through the tree and shows the
 * step where you went off. Mastery is tracked per rule; the next rule opens at 85% across two days.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { mulberry32 } from "./engine";
import * as R from "./rules";
import { DRILLS, RULES, RULE_BY_ID, loadRuleProgress, saveRuleProgress } from "./rule-data";
import prepPlaces from "@/content/norsk/prep-places.json";

type RefList = { note?: string; pa: { no: string; en: string }[]; i: { no: string; en: string }[] };
const REFS: Record<string, RefList> = { "prep-places": prepPlaces as RefList };

/** A reference list attached to a tree question (e.g. which places take på), behind a "See the list" link. */
function RefLink({ refId }: { refId?: string }) {
  const [open, setOpen] = useState(false);
  const list = refId ? REFS[refId] : undefined;
  if (!list) return null;
  return (
    <div className="mt-1.5 ml-1">
      <button type="button" data-testid="ref-toggle" onClick={() => setOpen(!open)} className="text-xs md:text-sm underline text-[#4628B8] hover:text-[var(--color-ink)]">
        {open ? "Hide the list" : "See the list: på-places and i-places"}
      </button>
      {open && (
        <div data-testid="ref-list" className="mt-2 rounded-xl border border-[var(--color-line-strong)] bg-white p-3 md:p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {(["pa", "i"] as const).map((k) => (
            <div key={k} className="min-w-0">
              <p className="font-semibold mb-1.5">{k === "pa" ? "på …" : "i …"}</p>
              <ul className="space-y-1">
                {list[k].map((x) => (
                  <li key={x.no} className="flex flex-wrap gap-x-2">
                    <span lang="nb" className="font-medium">
                      {x.no}
                    </span>
                    <span className="text-[var(--color-muted)]">{x.en}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {list.note && <p className="sm:col-span-2 text-xs text-[var(--color-ink-soft)]">💡 {list.note}</p>}
        </div>
      )}
    </div>
  );
}

type Voice = { hasVoice: boolean | null; speak: (text: string) => void };
type View = { kind: "home" } | { kind: "rule"; id: string } | { kind: "drill"; title: string; drills: R.Drill[]; key: number; back: View; /** Set for a one-rule session: every answer counts for this rule. */ ruleId?: string };

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function RuleGym({ voice }: { voice: Voice }) {
  const [p, setP] = useState<R.RuleProgress>(R.emptyRules);
  const [view, setView] = useState<View>({ kind: "home" });
  // Reload whenever the home screen shows: the tutor may have flagged a rule in the meantime.
  useEffect(() => {
    if (view.kind === "home") setP(loadRuleProgress());
  }, [view.kind]);
  const now = Date.now();
  const due = R.dueRules(RULES, p, now);
  const rng = () => mulberry32((Math.random() * 2 ** 32) >>> 0);

  const finish = useCallback((answers: { drill: R.Drill; right: boolean }[], ruleId?: string) => {
    let next = loadRuleProgress();
    const byRule = new Map<string, boolean[]>();
    for (const a of answers) {
      // In a one-rule session a drill borrowed from another rule (tagged with both) counts for the rule being practised.
      const id = ruleId && a.drill.rule_ids.includes(ruleId) ? ruleId : a.drill.rule_ids[0];
      byRule.set(id, [...(byRule.get(id) ?? []), a.right]);
    }
    for (const [id, ans] of byRule) next = R.recordSession(next, id, ans, Date.now());
    saveRuleProgress(next);
    setP(next);
  }, []);

  if (view.kind === "drill")
    return <RuleDrill key={view.key} title={view.title} drills={view.drills} voice={voice} progress={p} ruleId={view.ruleId} onFinish={(a) => finish(a, view.ruleId)} onBack={() => setView(view.back)} onAgain={() => setView({ ...view, key: Date.now(), drills: view.drills })} />;
  if (view.kind === "rule") {
    const rule = RULE_BY_ID.get(view.id)!;
    return (
      <RulePage
        rule={rule}
        state={p.rules[rule.id]}
        onBack={() => setView({ kind: "home" })}
        onPractice={() => setView({ kind: "drill", title: rule.title, drills: R.ruleSession(DRILLS, rule.id, rng()), key: Date.now(), back: view, ruleId: rule.id })}
      />
    );
  }

  return (
    <div data-testid="rule-gym">
      <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)]">Tier 1 · Pattern engine · A1–A2</p>
      <h2 className="text-2xl md:text-3xl font-bold mt-1">Regler · The rules</h2>
      <p className="text-sm md:text-lg text-[var(--color-ink-soft)] leading-relaxed max-w-3xl mt-2">
        Each rule is a short set of yes/no questions. Work through them and the right form falls out. Get one wrong and you&apos;ll see the exact step where
        you went off. A rule counts as mastered at 85% across two different days, and that opens the next one. Mistakes the Talk tutor catches, and misses in the daily lessons, come back here.
      </p>

      <div className="mt-6 rounded-2xl p-5 md:p-6 bg-[var(--color-cream)] flex flex-wrap items-center gap-4" data-testid="rule-review">
        <div className="flex-1 min-w-[12rem]">
          <p className="font-semibold md:text-lg">{due.length ? `${due.length} rule${due.length > 1 ? "s" : ""} to review` : "No rules due right now"}</p>
          <p className="text-sm text-[var(--color-ink-soft)]">
            {due.length ? due.map((r) => r.en).join(" · ") : "Rules come back for review on a schedule, and right away when the tutor catches a mistake."}
          </p>
        </div>
        {due.length > 0 && (
          <button
            type="button"
            data-testid="start-rule-review"
            onClick={() => setView({ kind: "drill", title: "Rule review", drills: R.reviewSession(DRILLS, due.map((r) => r.id), p, rng()), key: Date.now(), back: { kind: "home" } })}
            className="px-6 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold"
          >
            Review now →
          </button>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {RULES.map((r, k) => {
          const s = p.rules[r.id];
          const open = R.isOpen(RULES, p, r.id);
          const m = R.mastery(s);
          const done = R.mastered(s);
          return (
            <button
              key={r.id}
              type="button"
              data-rule={r.id}
              data-open={String(open)}
              disabled={!open}
              onClick={() => setView({ kind: "rule", id: r.id })}
              className={`text-left rounded-2xl border p-5 md:p-6 min-w-0 transition-all ${open ? "bg-white border-[var(--color-line-strong)] hover:shadow-lg hover:-translate-y-0.5" : "bg-white/50 border-dashed border-[var(--color-line-strong)] opacity-70 cursor-not-allowed"}`}
            >
              <span className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-[var(--color-ink)] text-white text-sm font-bold inline-flex items-center justify-center">{k + 1}</span>
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--color-muted)]">{done ? "✅ mastered" : open ? (s?.seen ? "in progress" : "open") : "🔒 locked"}</span>
                {s?.tutorMisses ? <span className="ml-auto text-xs rounded-full bg-[#fde2dc] text-[#9a2f12] px-2 py-0.5">⚑ {s.tutorMisses} flagged</span> : null}
              </span>
              <span className="block text-lg md:text-xl font-bold mt-3" lang="nb">
                {r.title}
              </span>
              <span className="block text-sm md:text-base text-[var(--color-ink-soft)] mt-1.5">{r.decide}</span>
              <span className="block mt-4 h-2 rounded-full bg-[var(--color-line)] overflow-hidden">
                <span className="block h-full rounded-full bg-[var(--color-accent)]" style={{ width: pct(m) }} />
              </span>
              <span className="block text-xs text-[var(--color-muted)] mt-1.5">
                {s?.seen ? `${pct(m)} of the last ${s.recent.length} · passed on ${s.passDays.length} day${s.passDays.length === 1 ? "" : "s"}` : open ? "Not started" : `Opens when rule ${k} is mastered`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- the tree, drawn ---------------- */

function Tree({ rule, at, highlight }: { rule: R.Rule; at: string; highlight?: Set<string> }) {
  const n = rule.nodes[at];
  return (
    <div className="min-w-0">
      <div className="rounded-xl bg-[#ece6ff] text-[#2b1a7a] px-4 py-3 font-semibold md:text-lg">❓ {n.q}</div>
      {n.note && <p className="text-xs md:text-sm text-[var(--color-ink-soft)] mt-1.5 ml-1">💡 {n.note}</p>}
      <RefLink refId={n.ref} />
      <div className="mt-2 ml-3 md:ml-6 pl-3 md:pl-5 border-l-2 border-[var(--color-line-strong)] space-y-3">
        {n.branches.map((b) => {
          const hot = highlight?.has(`${at}:${b.value}`);
          return (
            <div key={b.value} className="min-w-0">
              <p className={`text-sm md:text-base font-semibold ${hot ? "text-[var(--color-accent)]" : "text-[var(--color-ink-soft)]"}`}>→ {b.label}</p>
              <div className="mt-1.5">
                {b.to.startsWith("leaf:") ? (
                  <div className={`rounded-xl px-4 py-3 ${hot ? "bg-[#e6f6ee] ring-2 ring-[var(--color-good)]" : "bg-[var(--color-cream)]"}`}>
                    <p className="font-medium md:text-lg">{rule.leaves[b.to.slice(5)].label}</p>
                    <p className="text-sm md:text-base mt-0.5" lang="nb">
                      e.g. <b>{rule.leaves[b.to.slice(5)].example}</b>
                    </p>
                  </div>
                ) : (
                  <Tree rule={rule} at={b.to} highlight={highlight} />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RulePage({ rule, state, onBack, onPractice }: { rule: R.Rule; state?: R.RuleState; onBack: () => void; onPractice: () => void }) {
  const examples = useMemo(() => DRILLS.filter((d) => d.rule_ids[0] === rule.id), [rule.id]);
  const n = DRILLS.filter((d) => d.rule_ids.includes(rule.id)).length;
  return (
    <div data-testid="rule-page" data-rule={rule.id}>
      <button type="button" onClick={onBack} className="text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)] mb-4">
        ← All rules
      </button>
      <h2 className="text-2xl md:text-4xl font-bold" lang="nb">
        {rule.title}
      </h2>
      <p className="mt-3 text-lg md:text-2xl leading-relaxed rounded-2xl bg-[#fff1d6] px-5 py-4" data-testid="rule-decide">
        {rule.decide}
      </p>
      {state?.seen ? (
        <p className="text-sm text-[var(--color-muted)] mt-2">
          Mastery {pct(R.mastery(state))} · next review {new Date(state.due).toLocaleDateString()}
        </p>
      ) : null}

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-5 md:p-7 min-w-0" data-testid="rule-tree">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-4">The decision</p>
          <Tree rule={rule} at={rule.start} />
        </div>
        <Walkthrough rule={rule} drills={examples} />
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" data-testid="rule-practice" onClick={onPractice} className="px-7 py-3 md:px-9 md:py-4 rounded-full bg-[var(--color-ink)] text-white font-semibold md:text-lg hover:bg-[var(--color-accent)]">
          💪 Practice this rule ({Math.min(n, R.MAX_SESSION)})
        </button>
      </div>
    </div>
  );
}

/** Walk one example through the tree yourself, one question at a time. */
function Walkthrough({ rule, drills }: { rule: R.Rule; drills: R.Drill[] }) {
  const [k, setK] = useState(() => Math.floor(Math.random() * drills.length));
  const [step, setStep] = useState(0);
  const [miss, setMiss] = useState<string | null>(null);
  const d = drills[k % drills.length];
  const steps = R.walk(rule, d.tree_path);
  const done = step >= steps.length;
  const leaf = R.leafOf(rule, d.tree_path);
  const next = () => {
    setK(k + 1);
    setStep(0);
    setMiss(null);
  };
  return (
    <div className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-5 md:p-7 min-w-0" data-testid="walkthrough">
      <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-4">Walk through one</p>
      <p className="text-2xl md:text-3xl" lang="nb">
        {done ? d.prompt.replace("___", d.answer) : !d.prompt.includes("___") ? d.options.join("  /  ") : d.prompt}
      </p>
      <p className="text-sm text-[var(--color-muted)] mt-1">{d.en}</p>
      <ol className="mt-5 space-y-3">
        {steps.slice(0, step).map((s) => (
          <li key={s.node} className="rounded-xl bg-[#e6f6ee] px-4 py-2.5">
            <p className="text-sm text-[var(--color-ink-soft)]">{s.q}</p>
            <p className="font-semibold">
              ✓ {s.label}
              {d.notes?.[s.node] && <span className="font-normal text-sm text-[var(--color-ink-soft)]"> ({d.notes[s.node]})</span>}
            </p>
          </li>
        ))}
      </ol>
      {!done && (
        <div className="mt-4">
          <p className="font-semibold md:text-lg">{steps[step].q}</p>
          <RefLink refId={rule.nodes[steps[step].node].ref} />
          <div className="mt-3 flex flex-wrap gap-2">
            {rule.nodes[steps[step].node].branches.map((b) => (
              <button
                key={b.value}
                type="button"
                data-branch={b.value}
                onClick={() => {
                  if (b.value === steps[step].value) {
                    setStep(step + 1);
                    setMiss(null);
                  } else setMiss(b.value);
                }}
                className={`rounded-full border-2 px-4 py-2 md:text-lg ${miss === b.value ? "border-[var(--color-bad)] bg-[#fde2dc]" : "border-[var(--color-line-strong)] hover:border-[var(--color-ink)]"}`}
              >
                {b.label}
              </button>
            ))}
          </div>
          {miss && (
            <p className="mt-3 text-sm md:text-base text-[#9a2f12]" data-testid="walk-miss">
              Not here. {d.notes?.[steps[step].node] ? `Hint: ${d.notes[steps[step].node]}.` : "Look at the sentence again."}
            </p>
          )}
        </div>
      )}
      {done && (
        <div className="mt-4 rounded-xl bg-[#e6f6ee] ring-2 ring-[var(--color-good)] px-4 py-3" data-testid="walk-done">
          <p className="font-semibold md:text-lg">{leaf.label}</p>
          <p className="md:text-lg mt-1" lang="nb">
            → <b>{d.answer}</b>
          </p>
        </div>
      )}
      <button type="button" onClick={next} className="mt-5 text-sm underline text-[var(--color-muted)] hover:text-[var(--color-ink)]">
        Another example →
      </button>
    </div>
  );
}

/* ---------------- drills ---------------- */

/** The path through the tree, with the step where a wrong answer went off marked. */
function WalkBack({ drill, picked }: { drill: R.Drill; picked: string | null }) {
  const rule = RULE_BY_ID.get(drill.rule_ids[0])!;
  const steps = R.walk(rule, drill.tree_path);
  const wrongPath = picked ? drill.wrong_paths?.[picked] : undefined;
  const off = wrongPath ? R.divergence(rule, drill.tree_path, wrongPath) : null;
  const note = picked ? drill.wrong_notes?.[picked] : undefined;
  const leaf = R.leafOf(rule, drill.tree_path);
  return (
    <ol className="mt-3 space-y-2 text-left" data-testid="walk-back">
      {steps.map((s, i) => {
        const wentOff = off?.at === i;
        return (
          <li key={s.node} data-off={String(wentOff)} className={`rounded-xl px-4 py-2.5 ${wentOff ? "bg-white ring-2 ring-[var(--color-bad)]" : "bg-white/70"}`}>
            <p className="text-sm text-[var(--color-ink-soft)]">
              {i + 1}. {s.q}
            </p>
            {wentOff && (
              <p className="text-[#9a2f12] font-semibold" data-testid="went-off">
                ✗ You went: {off!.took.label}
              </p>
            )}
            <p className="font-semibold">
              ✓ {s.label}
              {drill.notes?.[s.node] && <span className="font-normal text-sm text-[var(--color-ink-soft)]"> ({drill.notes[s.node]})</span>}
            </p>
          </li>
        );
      })}
      <li className="rounded-xl px-4 py-2.5 bg-[#e6f6ee]">
        <p className="font-semibold">{leaf.label}</p>
        {note && <p className="text-sm mt-1 text-[#9a2f12]">{note}</p>}
      </li>
    </ol>
  );
}

type Item = { drill: R.Drill; retry: boolean };

function RuleDrill({
  title,
  drills,
  voice,
  progress,
  ruleId,
  onFinish,
  onBack,
  onAgain,
}: {
  title: string;
  drills: R.Drill[];
  voice: Voice;
  progress: R.RuleProgress;
  ruleId?: string;
  onFinish: (a: { drill: R.Drill; right: boolean }[]) => void;
  onBack: () => void;
  onAgain: () => void;
}) {
  const [queue, setQueue] = useState<Item[]>(() => drills.map((drill) => ({ drill, retry: false })));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ drill: R.Drill; right: boolean }[]>([]);
  const [done, setDone] = useState(false);
  const item = queue[i];
  const d = item?.drill;
  const right = picked !== null && d ? R.isRight(d, picked) : null;

  const pick = useCallback(
    (o: string) => {
      if (!d || picked !== null) return;
      setPicked(o);
      const ok = R.isRight(d, o);
      if (!item.retry) setAnswers((a) => [...a, { drill: d, right: ok }]);
      if (!ok && !item.retry) setQueue((q) => [...q, { drill: d, retry: true }]);
      voice.speak(d.prompt.includes("___") ? d.prompt.replace("___", d.answer) : d.answer);
    },
    [d, picked, item, voice],
  );
  const next = useCallback(() => {
    if (i + 1 >= queue.length) {
      setDone(true);
      onFinish(answers);
    } else {
      setI(i + 1);
      setPicked(null);
    }
  }, [i, queue.length, onFinish, answers]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done || !d) return;
      if (e.key === "Enter" && picked !== null) {
        e.preventDefault();
        next();
      }
      if (picked === null && /^[1-9]$/.test(e.key)) {
        const o = d.options[Number(e.key) - 1];
        if (o) pick(o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, d, picked, next, pick]);

  if (done) {
    const firstRight = answers.filter((a) => a.right).length;
    const ruleIds = [...new Set(answers.map((a) => (ruleId && a.drill.rule_ids.includes(ruleId) ? ruleId : a.drill.rule_ids[0])))];
    const fresh = loadRuleProgressSafe(progress);
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-[var(--color-line-strong)] bg-white p-8 md:p-10 text-center" data-testid="rule-results">
        <p className="text-4xl md:text-5xl font-bold" data-testid="rule-score">
          {pct(firstRight / Math.max(1, answers.length))}
        </p>
        <p className="text-[var(--color-ink-soft)] mt-2">
          {firstRight} of {answers.length} right the first time · {title}
        </p>
        <ul className="mt-5 space-y-1.5 text-sm md:text-base">
          {ruleIds.map((id) => {
            const s = fresh.rules[id];
            return (
              <li key={id} data-result-rule={id}>
                <b>{RULE_BY_ID.get(id)!.en}</b>: mastery {pct(R.mastery(s))}
                {R.mastered(s) ? " ✅ mastered" : s?.passDays.length === 1 ? " · pass it again on another day to master it" : ""}
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          <button type="button" onClick={onAgain} className="px-6 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold">
            Practice again
          </button>
          <button type="button" onClick={onBack} data-testid="rule-results-back" className="px-6 py-3 rounded-full border border-[var(--color-line-strong)] bg-white font-semibold">
            Back
          </button>
        </div>
      </div>
    );
  }
  if (!d) return null;
  const isChoice = !d.prompt.includes("___");
  return (
    <div className="max-w-2xl lg:max-w-4xl mx-auto" data-testid="rule-drill" data-drill={d.id}>
      <div className="flex items-center gap-3 mb-4">
        <button type="button" onClick={onBack} aria-label="Quit" className="text-xl text-[var(--color-muted)] hover:text-[var(--color-ink)]">
          ×
        </button>
        <div className="flex-1 h-2 rounded-full bg-[var(--color-line)] overflow-hidden">
          <div className="h-full bg-[var(--color-accent)] transition-all" style={{ width: `${(i / queue.length) * 100}%` }} />
        </div>
        <span className="font-mono text-xs tabular-nums text-[var(--color-muted)]" data-testid="rule-counter">
          {i + 1}/{queue.length}
        </span>
      </div>
      <div className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-6 md:p-10 text-center min-h-[22rem] flex flex-col">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)] mb-5">
          {item.retry ? "Again · " : ""}
          {RULE_BY_ID.get(d.rule_ids[0])!.en}
        </p>
        {!isChoice && (
          <p className="text-3xl md:text-5xl leading-snug" lang="nb">
            {d.prompt.split("___").map((part, k, arr) => (
              <span key={k}>
                {part}
                {k < arr.length - 1 && <span className="inline-block min-w-[3ch] border-b-4 border-[var(--color-accent)] text-[var(--color-accent)] font-semibold">{picked !== null ? d.answer : " "}</span>}
              </span>
            ))}
          </p>
        )}
        <p className="text-[var(--color-muted)] mt-3 md:text-lg">{isChoice ? `“${d.en}” · ${d.prompt}` : d.en}</p>
        <div className={`mt-8 grid gap-3 ${isChoice ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-3"}`}>
          {d.options.map((o, k) => {
            const isAns = picked !== null && o === d.answer;
            const isPicked = picked === o;
            return (
              <button
                key={o}
                type="button"
                data-option={o}
                disabled={picked !== null}
                onClick={() => pick(o)}
                lang="nb"
                className={`rounded-xl border-2 px-4 py-3 md:py-4 text-lg md:text-2xl transition-colors ${isChoice ? "text-left" : ""} ${
                  isAns ? "border-[var(--color-good)] bg-[#e6f6ee]" : isPicked ? "border-[var(--color-bad)] bg-[#fde2dc]" : "border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)]"
                }`}
              >
                <span className="font-mono text-xs text-[var(--color-muted)] mr-2">{k + 1}</span>
                {o}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <div className={`mt-6 rounded-xl px-4 py-4 text-left ${right ? "bg-[#e6f6ee]" : "bg-[#fde2dc]"}`} data-testid="rule-feedback" data-right={String(right)}>
            <p className="font-semibold md:text-lg">{right ? "✅ Riktig! Here's the path:" : "Let's walk it back:"}</p>
            <WalkBack drill={d} picked={right ? null : picked} />
            {!right && !item.retry && <p className="text-xs text-[var(--color-muted)] mt-2">This one comes back before the end.</p>}
          </div>
        )}
        {picked !== null && (
          <div className="mt-auto pt-6 flex justify-end">
            <button type="button" onClick={next} data-testid="rule-continue" className="px-7 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold">
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Progress as saved after this session (onFinish has just written it). */
function loadRuleProgressSafe(fallback: R.RuleProgress): R.RuleProgress {
  try {
    return loadRuleProgress();
  } catch {
    return fallback;
  }
}
