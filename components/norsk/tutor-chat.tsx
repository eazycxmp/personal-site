"use client";

import { useEffect, useRef, useState } from "react";
import { RULE_BY_ID, noteTutorMiss } from "./rule-data";
import {
  CATEGORY_LABEL,
  MAX_CHARS,
  MAX_TURNS,
  SCENARIOS,
  type ChatMessage,
  type Correction,
  type ErrorCategory,
  type Scenario,
  type TutorTurn,
} from "./tutor-shared";

/** The bits of the speech hook the chat needs. */
export type ChatSpeech = {
  hasVoice: boolean | null;
  speak: (text: string, slow?: boolean) => void;
  canListen: boolean;
  listen: (onHeard: (r: { alts: string[] } | { error: "denied" | "silence" | "failed" }) => void) => void;
};

const PASS_KEY = "norsk:tutor-pass";
const AUTOPLAY_KEY = "norsk:tutor-autoplay";

type Msg =
  | { role: "assistant"; turn: Pick<TutorTurn, "reply" | "reply_en">; suggestion?: { no: string; en: string | null } }
  | { role: "user"; text: string; corrections?: Correction[] };

const ERROR_TEXT: Record<string, string> = {
  not_configured:
    "The tutor isn't set up yet. It needs ANTHROPIC_API_KEY and NORSK_TUTOR_PASSCODE in the site's Vercel environment variables.",
  bad_passcode: "That passcode didn't work.",
  busy: "The tutor is busy right now. Wait a moment and send again.",
  too_long: `That message is too long (max ${MAX_CHARS} characters).`,
  no_reply: "The tutor couldn't answer that one. Try rephrasing.",
  upstream: "Something went wrong reaching the tutor. Try again.",
  network: "Couldn't reach the server. Check your connection.",
  bad_request: "Something went wrong with that message. Start a new conversation.",
};

function safeGet(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSet(k: string, v: string | null) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* ignore */
  }
}

/** The conversation as the API wants it: starts with the learner, tutor turns as their Norwegian text. */
export function toApiMessages(msgs: Msg[]): ChatMessage[] {
  const out: ChatMessage[] = msgs.map((m) => (m.role === "user" ? { role: "user", content: m.text } : { role: "assistant", content: m.turn.reply }));
  let trimmed = out.slice(-MAX_TURNS * 2);
  while (trimmed.length && trimmed[0].role !== "user") trimmed = trimmed.slice(1);
  return trimmed;
}

export function TutorChat({
  speech,
  stage,
  isOpen,
  fixed,
  game = false,
  onTurn,
  locked = false,
}: {
  speech: ChatSpeech;
  stage: number;
  isOpen: (unitId: string) => boolean;
  fixed?: Scenario;
  /** Conversation game: the server scores missions for this day's role-play. */
  game?: boolean;
  /** Called with every tutor turn (the game uses it to score). */
  onTurn?: (turn: TutorTurn) => void;
  /** No more messages (the game is over). */
  locked?: boolean;
}) {
  const [pass, setPass] = useState<string | null>(null);
  const [passInput, setPassInput] = useState("");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEn, setShowEn] = useState<Set<number>>(new Set());
  const [autoplay, setAutoplay] = useState(true);
  const [tally, setTally] = useState<Partial<Record<ErrorCategory, number>>>({});
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setPass(safeGet(PASS_KEY));
    setAutoplay(safeGet(AUTOPLAY_KEY) !== "0");
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [msgs, busy]);

  const weakSpots = (Object.entries(tally) as [ErrorCategory, number][])
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);

  const start = (s: Scenario) => {
    setScenario(s);
    setMsgs([{ role: "assistant", turn: { reply: s.opener, reply_en: "" } }]);
    setShowEn(new Set());
    setTally({});
    setError(null);
    if (autoplay) speech.speak(s.opener);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  // A fixed scenario (a daily lesson's role-play) starts straight away, with no picker.
  useEffect(() => {
    if (fixed && pass && !scenario) start(fixed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixed, pass, scenario]);

  const send = async (textArg?: string) => {
    const text = (textArg ?? input).trim();
    if (!text || busy || !scenario || !pass || locked) return;
    if (text.length > (scenario.maxChars ?? MAX_CHARS)) return setError(`That message is too long (max ${scenario.maxChars ?? MAX_CHARS} characters).`);
    const userIdx = msgs.length;
    const next: Msg[] = [...msgs, { role: "user", text }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/norsk/tutor", {
        method: "POST",
        headers: { "content-type": "application/json", "x-tutor-passcode": pass },
        body: JSON.stringify({ scenario: scenario.id, messages: toApiMessages(next), weakSpots: weakSpots.slice(0, 3), stage, game }),
      });
      const data = await res.json().catch(() => ({ error: "upstream" }));
      if (!res.ok) {
        if (data.error === "bad_passcode") {
          safeSet(PASS_KEY, null);
          setPass(null);
        }
        setError(ERROR_TEXT[data.error] ?? ERROR_TEXT.upstream);
        // Put the message back so it isn't lost.
        setMsgs(msgs);
        setInput(text);
        return;
      }
      const turn = data as TutorTurn;
      setMsgs((cur) => {
        const copy = cur.slice();
        const u = copy[userIdx];
        if (u && u.role === "user") copy[userIdx] = { ...u, corrections: turn.corrections };
        copy.push({
          role: "assistant",
          turn: { reply: turn.reply, reply_en: turn.reply_en },
          suggestion: turn.suggestion ? { no: turn.suggestion, en: turn.suggestion_en } : undefined,
        });
        return copy;
      });
      if (turn.corrections.length) {
        setTally((t) => {
          const n = { ...t };
          for (const c of turn.corrections) n[c.category] = (n[c.category] ?? 0) + 1;
          return n;
        });
        // Mistakes tagged with a grammar rule go back to that rule's drills.
        for (const c of turn.corrections) if (c.rule_id && c.rule_id !== "none") noteTutorMiss(c.rule_id);
      }
      onTurn?.(turn);
      if (autoplay) speech.speak(turn.reply);
    } catch {
      setError(ERROR_TEXT.network);
      setMsgs(msgs);
      setInput(text);
    } finally {
      setBusy(false);
    }
  };

  const mic = () => {
    if (listening || busy) return;
    setListening(true);
    speech.listen((h) => {
      setListening(false);
      if ("error" in h) {
        setError(h.error === "denied" ? "Microphone blocked. Allow it in the browser's address bar." : "Didn't catch that. Tap the mic and speak.");
        return;
      }
      setError(null);
      setInput((cur) => (cur ? `${cur} ${h.alts[0]}` : h.alts[0]));
      setTimeout(() => inputRef.current?.focus(), 30);
    });
  };

  /* ---------- passcode gate ---------- */
  if (!pass) {
    return (
      <div className="max-w-md" data-testid="tutor-gate">
        <h2 className="serif-display text-3xl mb-2">Snakk med en lærer</h2>
        <p className="text-sm text-[var(--color-ink-soft)] leading-relaxed mb-5">
          A conversation partner that talks back in Norwegian, corrects your sentences as you go, and slows down when you&apos;re stuck. It
          runs on a paid AI, so it&apos;s locked with a passcode.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!passInput.trim()) return;
            safeSet(PASS_KEY, passInput.trim());
            setPass(passInput.trim());
            setPassInput("");
            setError(null);
          }}
          className="flex gap-2"
        >
          <input
            type="password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            placeholder="Passcode"
            aria-label="Tutor passcode"
            className="flex-1 min-w-0 px-4 py-3 rounded-xl border border-[var(--color-line-strong)] bg-white outline-none focus:border-[var(--color-ink)]"
          />
          <button type="submit" className="shrink-0 px-5 py-3 rounded-xl bg-[var(--color-ink)] text-white hover:bg-[var(--color-accent)]">
            Unlock
          </button>
        </form>
        {error && <p className="text-sm text-[var(--color-bad)] mt-3" data-testid="tutor-error">{error}</p>}
      </div>
    );
  }

  /* ---------- scenario picker ---------- */
  if (!scenario) {
    return (
      <div data-testid="tutor-scenarios">
        <h2 className="serif-display text-3xl mb-2">Velg en samtale</h2>
        <p className="text-sm text-[var(--color-ink-soft)] leading-relaxed mb-6 max-w-2xl">
          Pick a situation. The tutor plays the other person, keeps the conversation going, and corrects you as you go. Type or use the mic.
          Write in English or say &quot;jeg skjønner ikke&quot; when you&apos;re stuck, and it will slow down and help.
        </p>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {SCENARIOS.filter((s) => !s.requiresUnit || isOpen(s.requiresUnit)).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => start(s)}
              data-scenario={s.id}
              className="text-left rounded-xl border border-[var(--color-line-strong)] bg-white p-5 hover:border-[var(--color-ink)] transition-colors"
            >
              <span className="text-2xl">{s.emoji}</span>
              <span className="block font-medium mt-2" lang="nb">
                {s.title}
              </span>
              <span className="block text-sm text-[var(--color-muted)]">{s.en}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            safeSet(PASS_KEY, null);
            setPass(null);
          }}
          className="mt-8 text-xs underline text-[var(--color-muted)] hover:text-[var(--color-ink)]"
        >
          Change passcode
        </button>
      </div>
    );
  }

  /* ---------- conversation ---------- */
  return (
    <div className="max-w-2xl" data-testid="tutor-chat">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--color-muted)]">
          {scenario.emoji} {scenario.en}
        </p>
        <div className="flex items-center gap-4 text-sm">
          {speech.hasVoice && (
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-[var(--color-muted)]">
              <input
                type="checkbox"
                checked={autoplay}
                onChange={() => {
                  setAutoplay(!autoplay);
                  safeSet(AUTOPLAY_KEY, autoplay ? "0" : "1");
                }}
                className="accent-[var(--color-accent)]"
              />
              Read replies aloud
            </label>
          )}
          {!fixed && (
            <button type="button" onClick={() => setScenario(null)} className="underline text-[var(--color-muted)] hover:text-[var(--color-ink)]">
              New conversation
            </button>
          )}
        </div>
      </div>

      {weakSpots.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2 items-center text-xs" data-testid="tally">
          <span className="text-[var(--color-muted)]">This conversation&apos;s mistakes:</span>
          {weakSpots.map((c) => (
            <span key={c} className="px-2.5 py-1 rounded-full bg-[#fbf1d9] text-[#6b4d0b]">
              {CATEGORY_LABEL[c]} × {tally[c]}
            </span>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--color-line-strong)] bg-white p-4 md:p-6 space-y-4 min-h-[320px]" data-testid="messages">
        {msgs.map((m, k) =>
          m.role === "assistant" ? (
            <div key={k} className="flex flex-col items-start gap-1.5" data-role="assistant">
              <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-[var(--color-cream)] px-4 py-3">
                <p lang="nb" className="leading-relaxed">
                  {m.turn.reply}
                </p>
                {showEn.has(k) && m.turn.reply_en && <p className="text-sm text-[var(--color-muted)] mt-1.5">{m.turn.reply_en}</p>}
              </div>
              <div className="flex gap-3 text-xs text-[var(--color-muted)] pl-1">
                {speech.hasVoice && (
                  <>
                    <button type="button" onClick={() => speech.speak(m.turn.reply)} className="hover:text-[var(--color-ink)]">
                      ▶ Play
                    </button>
                    <button type="button" onClick={() => speech.speak(m.turn.reply, true)} className="hover:text-[var(--color-ink)]">
                      🐢 Slow
                    </button>
                  </>
                )}
                {m.turn.reply_en && (
                  <button
                    type="button"
                    onClick={() =>
                      setShowEn((s) => {
                        const n = new Set(s);
                        if (n.has(k)) n.delete(k);
                        else n.add(k);
                        return n;
                      })
                    }
                    className="hover:text-[var(--color-ink)]"
                  >
                    {showEn.has(k) ? "Hide English" : "English"}
                  </button>
                )}
              </div>
              {m.suggestion && (
                <button
                  type="button"
                  onClick={() => {
                    setInput(m.suggestion!.no);
                    inputRef.current?.focus();
                  }}
                  className="text-left text-sm rounded-xl border border-dashed border-[var(--color-accent)] px-3 py-2 max-w-[85%] hover:bg-[var(--color-cream)]"
                  data-testid="suggestion"
                >
                  💡 Try saying: <span lang="nb" className="font-medium">{m.suggestion.no}</span>
                  {m.suggestion.en && <span className="text-[var(--color-muted)]"> ({m.suggestion.en})</span>}
                </button>
              )}
            </div>
          ) : (
            <div key={k} className="flex flex-col items-end gap-1.5" data-role="user">
              <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[var(--color-ink)] text-white px-4 py-3">
                <p lang="nb" className="leading-relaxed whitespace-pre-wrap">
                  {m.text}
                </p>
              </div>
              {m.corrections && m.corrections.length > 0 && (
                <div className="max-w-[85%] space-y-1.5" data-testid="corrections">
                  {m.corrections.map((c, j) => (
                    <div key={j} className="rounded-xl bg-[#fbf1d9] text-[#4d3708] px-3 py-2 text-sm">
                      <p>
                        <span className="line-through opacity-70" lang="nb">
                          {c.you_said}
                        </span>{" "}
                        →{" "}
                        <span className="font-semibold" lang="nb">
                          {c.better}
                        </span>
                      </p>
                      <p className="text-xs mt-0.5 opacity-90">
                        {c.why} <span className="opacity-70">· {CATEGORY_LABEL[c.category]}</span>
                      </p>
                      {c.rule_id && RULE_BY_ID.has(c.rule_id) && (
                        <p className="text-xs mt-1 font-semibold" data-rule-tag={c.rule_id}>
                          🧩 Rule: {RULE_BY_ID.get(c.rule_id)!.en} · added to your rule review
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {m.corrections && m.corrections.length === 0 && <p className="text-xs text-[var(--color-good)] pr-1">✓ Riktig</p>}
            </div>
          ),
        )}
        {busy && (
          <div className="flex" data-testid="typing">
            <div className="rounded-2xl rounded-bl-sm bg-[var(--color-cream)] px-4 py-3 text-[var(--color-muted)] animate-pulse">…</div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <p className="text-sm text-[var(--color-bad)] mt-3" data-testid="tutor-error">
          {error}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="mt-4"
      >
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !scenario.maxChars) {
              e.preventDefault();
              send();
            }
          }}
          rows={scenario.maxChars ? 10 : 2}
          lang="nb"
          maxLength={scenario.maxChars ?? MAX_CHARS}
          placeholder={scenario.maxChars ? "Skriv teksten din her…" : "Skriv på norsk… (or English if you're stuck)"}
          aria-label="Your message"
          disabled={locked}
          className="w-full px-4 py-3 rounded-xl border-2 border-[var(--color-line-strong)] focus:border-[var(--color-ink)] outline-none bg-white resize-none"
        />
        <div className="flex flex-wrap items-center gap-2 mt-2">
          {["æ", "ø", "å"].map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => {
                setInput((t) => t + ch);
                inputRef.current?.focus();
              }}
              className="w-10 h-10 rounded-lg border border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)]"
            >
              {ch}
            </button>
          ))}
          {speech.canListen && (
            <button
              type="button"
              onClick={mic}
              disabled={busy}
              aria-label="Speak your message"
              className={`h-10 px-4 rounded-lg text-sm ${listening ? "bg-[var(--color-bad)] text-white animate-pulse" : "border border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)]"}`}
            >
              {listening ? "🎙️ Listening…" : "🎙️ Speak"}
            </button>
          )}
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="ml-auto h-10 px-6 rounded-full bg-[var(--color-ink)] text-white hover:bg-[var(--color-accent)] disabled:opacity-40"
            data-testid="send"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
