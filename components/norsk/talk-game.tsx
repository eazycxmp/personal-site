"use client";
/*
 * Samtalespill · the conversation game. Talk back and forth with the tutor in a day's scene:
 * points for every sentence, a combo for clean ones, missions to complete, corrections as you go.
 */
import { useCallback, useEffect, useState } from "react";
import * as D from "./days";
import * as G from "./game";
import { DAYS } from "./day-data";
import { loadDayProgress } from "./day-data";
import { RULE_BY_ID } from "./rule-data";
import { TutorChat } from "./tutor-chat";
import type { TutorTurn } from "./tutor-shared";

type ChatSpeech = Parameters<typeof TutorChat>[0]["speech"];

function loadRecords(): G.GameRecords {
  try {
    return G.parseRecords(localStorage.getItem(G.GAME_STORE));
  } catch {
    return {};
  }
}
function saveRecords(r: G.GameRecords) {
  try {
    localStorage.setItem(G.GAME_STORE, JSON.stringify(r));
  } catch {
    /* private mode */
  }
}

const Stars = ({ n, size = "text-2xl" }: { n: number; size?: string }) => (
  <span className={size} aria-label={`${n} of 3 stars`}>
    {[1, 2, 3].map((k) => (
      <span key={k} className={k <= n ? "" : "opacity-25 grayscale"}>
        ⭐
      </span>
    ))}
  </span>
);

/** A mission without the course's jargon, e.g. "Ask for something to be passed (frame C)" → "Ask for something to be passed". */
export const plainMission = (m: string) => m.replace(/\s*\((?:frames?|rule)\b[^)]*\)/gi, "").trim();

/** One game in a day's scene. `simple` hides the scoring rules and grammar links. */
export function TalkGame({ day, speech, stage, onGo, onExit, simple = false }: { day: D.Day; speech: ChatSpeech; stage: number; onGo?: (tab: string) => void; onExit?: () => void; simple?: boolean }) {
  const [run, setRun] = useState(0);
  const [s, setS] = useState<G.GameState>(G.newGame);
  const [saved, setSaved] = useState(false);
  const missions = day.talk.goals;
  const onTurn = useCallback((turn: TutorTurn) => setS((cur) => G.applyTurn(cur, turn, missions.length)), [missions.length]);
  const end = () => setS((cur) => ({ ...cur, done: true }));
  useEffect(() => {
    if (s.done && !saved && s.turns > 0) {
      saveRecords(G.record(loadRecords(), day.id, s.score, G.stars(s, missions.length)));
      setSaved(true);
    }
  }, [s, saved, day.id, missions.length]);
  const again = () => {
    setS(G.newGame());
    setSaved(false);
    setRun((r) => r + 1);
  };

  return (
    <div data-testid="talk-game" data-done={String(s.done)} className="min-w-0">
      {/* scoreboard */}
      <div className="rounded-2xl p-4 md:p-5 text-white mb-4" style={{ background: "linear-gradient(135deg,#4f46e5,#7c3aed 55%,#db2777)" }}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="min-w-0">
            <p className="font-mono text-[10px] md:text-xs uppercase tracking-wider text-white/75">🎮 Samtalespill · {day.talk.title}</p>
            <p className="text-3xl md:text-4xl font-black tabular-nums" data-testid="game-score">
              {s.score}
            </p>
          </div>
          <div className="flex gap-4 text-sm">
            <span>
              🔥 combo <b data-testid="game-combo">{s.combo}</b>
            </span>
            <span>
              💬 <b data-testid="game-turns">{s.turns}</b>/{G.MAX_GAME_TURNS}
            </span>
          </div>
          {s.last && !s.done && (
            <span key={s.turns} data-testid="game-pop" className={`ml-auto rounded-full px-3 py-1 text-sm font-bold animate-bounce ${s.last.clean ? "bg-emerald-400 text-emerald-950" : "bg-amber-300 text-amber-950"}`}>
              +{s.last.points} {s.last.missions.length ? "· mission done! 🎯" : s.last.clean ? "· clean! ✨" : ""}
            </span>
          )}
        </div>
        <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-1.5" data-testid="game-missions">
          {missions.map((m, i) => {
            const done = s.met.includes(i + 1);
            return (
              <li key={m} data-mission={i + 1} data-met={String(done)} className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${done ? "bg-white text-[#1b1466]" : "bg-white/12 text-white"}`}>
                <span aria-hidden>{done ? "✅" : "🎯"}</span>
                <span className={done ? "line-through decoration-2" : ""}>{simple ? plainMission(m) : m}</span>
              </li>
            );
          })}
        </ul>
        {!simple && <p className="mt-2 text-[11px] text-white/75">10 points a clean sentence, more for clean ones in a row · 50 per mission · 100 for finishing them all.</p>}
      </div>

      {s.done && (
        <div data-testid="game-results" className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-6 md:p-8 mb-4 text-center">
          <Stars n={G.stars(s, missions.length)} size="text-4xl" />
          <p className="text-3xl md:text-4xl font-black mt-2">{s.score} poeng</p>
          <p className="text-[var(--color-ink-soft)] mt-1">
            {s.met.length}/{missions.length} missions · {s.clean}/{s.turns} clean sentences · best combo {s.bestCombo}
          </p>
          {!simple && G.byRule(s).length > 0 && (
            <div className="mt-4 text-left max-w-md mx-auto">
              <p className="font-semibold mb-1">What to practise</p>
              <ul className="space-y-1 text-sm" data-testid="game-rules">
                {G.byRule(s).map((r) => (
                  <li key={r.rule} className="flex justify-between gap-3 rounded-lg bg-[var(--color-cream)] px-3 py-1.5">
                    <span>{r.rule === "other" ? "Other corrections" : `🧩 ${RULE_BY_ID.get(r.rule)?.en ?? r.rule}`}</span>
                    <b>{r.count}×</b>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-3 justify-center">
            <button type="button" data-testid="game-again" onClick={again} className="px-6 py-3 rounded-full bg-[var(--color-ink)] text-white font-semibold">
              Play again
            </button>
            {!simple && G.byRule(s).some((r) => r.rule !== "other") && onGo && (
              <button type="button" onClick={() => onGo("rules")} className="px-6 py-3 rounded-full border border-[var(--color-line-strong)] bg-white font-semibold">
                Practise these rules →
              </button>
            )}
            {onExit && (
              <button type="button" onClick={onExit} className="px-6 py-3 rounded-full border border-[var(--color-line-strong)] bg-white font-semibold">
                Other scenes
              </button>
            )}
          </div>
        </div>
      )}

      <TutorChat key={run} speech={speech} stage={stage} isOpen={() => true} fixed={D.dayScenario(day)} game onTurn={onTurn} locked={s.done} />
      {!s.done && s.turns > 0 && (
        <div className="mt-3 flex justify-end">
          <button type="button" data-testid="game-end" onClick={end} className="text-sm underline text-[var(--color-muted)] hover:text-[var(--color-ink)]">
            End the game and see my score
          </button>
        </div>
      )}
    </div>
  );
}

/** The Talk tab: the conversation game (scenes from the daily lessons) or free conversation. */
export function TalkHub({ speech, stage, isOpen, onGo }: { speech: ChatSpeech; stage: number; isOpen: (unitId: string) => boolean; onGo?: (tab: string) => void }) {
  const [mode, setMode] = useState<"game" | "free">("game");
  const [scene, setScene] = useState<string | null>(null);
  const [records, setRecords] = useState<G.GameRecords>({});
  const [open, setOpen] = useState<Set<string>>(new Set([DAYS[0].id]));
  useEffect(() => {
    setRecords(loadRecords());
    const p = loadDayProgress();
    setOpen(new Set(DAYS.filter((d) => D.isDayOpen(DAYS, p, d.id)).map((d) => d.id)));
  }, [scene, mode]);
  const day = scene ? DAYS.find((d) => d.id === scene) : null;

  return (
    <div data-testid="talk-hub">
      <div className="inline-flex rounded-full bg-[var(--color-cream)] p-1 mb-5" role="tablist">
        {(
          [
            ["game", "🎮 Samtalespill", "game"],
            ["free", "💬 Fri samtale", "free talk"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            data-talk-mode={m}
            onClick={() => {
              setMode(m);
              setScene(null);
            }}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${mode === m ? "bg-white shadow text-[var(--color-ink)]" : "text-[var(--color-muted)]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "free" && <TutorChat speech={speech} stage={stage} isOpen={isOpen} />}

      {mode === "game" && !day && (
        <div>
          <h2 className="text-2xl md:text-3xl font-bold">Samtalespill</h2>
          <p className="text-sm md:text-base text-[var(--color-ink-soft)] mt-1 mb-5 max-w-3xl">
            Pick a scene and talk. Every sentence scores points, clean sentences in a row build a combo, and the tutor corrects you as you go. Complete the
            missions to win. Scenes open as you finish their daily lessons.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="game-scenes">
            {DAYS.map((d) => {
              const ok = open.has(d.id);
              const r = records[d.id];
              return (
                <button
                  key={d.id}
                  type="button"
                  data-scene={d.id}
                  data-open={String(ok)}
                  disabled={!ok}
                  onClick={() => setScene(d.id)}
                  className={`text-left rounded-2xl border p-4 min-w-0 ${ok ? "bg-white border-[var(--color-line-strong)] hover:shadow-lg" : "bg-white/50 border-dashed border-[var(--color-line-strong)] opacity-60"}`}
                >
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
                    Dag {d.day} {ok ? "" : "🔒"}
                  </span>
                  <span className="block font-bold md:text-lg" lang="nb">
                    {d.talk.title}
                  </span>
                  <span className="block text-sm text-[var(--color-ink-soft)]">{d.talk.goals.length} missions</span>
                  {r && (
                    <span className="block mt-2 text-sm">
                      <Stars n={r.stars} size="text-base" /> <span className="text-[var(--color-muted)]">best {r.best}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {mode === "game" && day && (
        <div>
          <button type="button" onClick={() => setScene(null)} className="text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)] mb-3">
            ← All scenes
          </button>
          <TalkGame day={day} speech={speech} stage={stage} onGo={onGo} onExit={() => setScene(null)} />
        </div>
      )}
    </div>
  );
}
