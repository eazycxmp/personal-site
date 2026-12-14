"use client";
/* Role-play one course conversation with the AI tutor. Locked with a passcode (the API is paid). */
import { useEffect, useRef, useState } from "react";
import type { Convo, Scenario } from "./content";
import { MAX_CHARS, MAX_TURNS, type ChatMessage, type Correction, type TutorTurn } from "./tutor-shared";
import type { Speech } from "../espanol-tutor";

const PASS_KEY = "espanol:tutor-pass";

const ERROR_TEXT: Record<string, string> = {
  not_configured: "The tutor isn't set up yet: it needs ANTHROPIC_API_KEY and a tutor passcode in the site's environment variables.",
  bad_passcode: "That passcode didn't work.",
  busy: "The tutor is busy. Wait a moment and send again.",
  too_long: `That message is too long (max ${MAX_CHARS} characters).`,
  no_reply: "The tutor couldn't answer that one. Try rephrasing.",
  upstream: "Something went wrong reaching the tutor. Try again.",
  network: "Couldn't reach the server. Check your connection.",
  bad_request: "Something went wrong. Start a new conversation.",
};

type Msg = { role: "assistant"; es: string; en: string; suggestion?: { es: string; en: string | null } } | { role: "user"; text: string; corrections?: Correction[] };

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } };

export function TutorChat({ convo, scenario, speech }: { convo: Convo; scenario: Scenario; speech: Speech }) {
  const first = convo.lines[0];
  // If the learner speaks first in the model dialogue, the tutor opens with a short greeting in role.
  const opener = first.you ? { es: "¡Hola! ¿En qué le puedo ayudar?", en: "Hi! How can I help you?" } : { es: first.es, en: first.en };
  const [pass, setPass] = useState<string | null>(null);
  const [passInput, setPassInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", ...opener }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showEn, setShowEn] = useState<Record<number, boolean>>({});
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPass(get(PASS_KEY));
  }, []);
  // Braces matter: newer browsers return a Promise from scrollIntoView, and an effect must not return one.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [msgs, busy]);

  const userTurns = msgs.filter((m) => m.role === "user").length;
  const over = userTurns >= MAX_TURNS;

  const history = (all: Msg[]): ChatMessage[] => {
    // The API wants the learner first. The tutor's opener is folded into the first user turn as context.
    const out: ChatMessage[] = [];
    all.forEach((m, i) => {
      if (i === 0 && m.role === "assistant") return;
      if (m.role === "user") out.push({ role: "user", content: out.length === 0 ? `(You opened with: "${opener.es}")\n${m.text}` : m.text });
      else out.push({ role: "assistant", content: m.es });
    });
    return out;
  };

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t || busy || !pass || over) return;
    const next: Msg[] = [...msgs, { role: "user", text: t }];
    setMsgs(next);
    setText("");
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/espanol/tutor", {
        method: "POST",
        headers: { "content-type": "application/json", "x-tutor-passcode": pass },
        body: JSON.stringify({ convo: convo.id, messages: history(next) }),
      });
      const data = (await res.json().catch(() => ({ error: "upstream" }))) as TutorTurn & { error?: string };
      if (!res.ok || data.error) {
        if (data.error === "bad_passcode") { set(PASS_KEY, null); setPass(null); }
        setErr(ERROR_TEXT[data.error ?? "upstream"] ?? ERROR_TEXT.upstream);
        setMsgs(msgs);
        setText(t);
        return;
      }
      setMsgs([
        ...next.slice(0, -1),
        { role: "user", text: t, corrections: data.corrections },
        { role: "assistant", es: data.reply, en: data.reply_en, suggestion: data.suggestion ? { es: data.suggestion, en: data.suggestion_en } : undefined },
      ]);
      speech.speak(data.reply);
    } catch {
      setErr(ERROR_TEXT.network);
      setMsgs(msgs);
      setText(t);
    } finally {
      setBusy(false);
    }
  };

  const card = "rounded-[24px] bg-white/80 backdrop-blur border border-white shadow-[0_18px_50px_-28px_rgba(120,50,20,0.35)] p-6 md:p-8";
  const btn = "px-6 py-3 rounded-full font-medium bg-[#2b1a12] text-white hover:bg-[#c2410c] disabled:opacity-40";

  if (!pass)
    return (
      <div className={card}>
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#9a5b3c]">AI tutor</p>
        <h2 className="text-3xl font-semibold mt-1 mb-2">{convo.title}</h2>
        <p className="text-[#5b3d2e] mb-5">The tutor plays the other person and corrects you as you go. It runs on a paid AI, so it&apos;s locked with a passcode.</p>
        <form onSubmit={(e) => { e.preventDefault(); if (!passInput.trim()) return; set(PASS_KEY, passInput.trim()); setPass(passInput.trim()); setErr(null); }} className="flex flex-wrap gap-3">
          <input type="password" value={passInput} onChange={(e) => setPassInput(e.target.value)} aria-label="Tutor passcode" placeholder="Passcode" className="flex-1 min-w-[200px] px-5 py-3 rounded-full border-2 border-[#2b1a12]/15 bg-white focus:outline-none focus:border-[#c2410c]" />
          <button type="submit" className={btn}>Unlock</button>
        </form>
        {err && <p className="mt-3 text-[#b91c1c]">{err}</p>}
      </div>
    );

  return (
    <div className={card}>
      <div className="flex flex-wrap justify-between items-start gap-3 mb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#9a5b3c]">{scenario.emoji} AI tutor · level {convo.level}</p>
          <h2 className="text-3xl font-semibold mt-1">{convo.title}</h2>
          <p className="text-[#7a5a48] text-sm">Write in Spanish. Accents are optional. Stuck? Write in English and it will help.</p>
        </div>
        <button type="button" onClick={() => { setMsgs([{ role: "assistant", ...opener }]); setErr(null); }} className="text-sm underline text-[#9a5b3c]">Start over</button>
      </div>
      <div className="grid gap-3 max-h-[60vh] overflow-y-auto pr-1">
        {msgs.map((m, i) =>
          m.role === "assistant" ? (
            <div key={i} className="flex justify-start">
              <div className="max-w-[88%] rounded-2xl px-4 py-3 bg-[#fff7ed] border border-[#fed7aa]">
                <button type="button" onClick={() => speech.speak(m.es)} className="text-left text-lg leading-snug">{m.es}</button>
                <button type="button" onClick={() => setShowEn((s) => ({ ...s, [i]: !s[i] }))} className="block text-xs text-[#9a5b3c] mt-1 underline">{showEn[i] ? m.en : "English"}</button>
                {m.suggestion && (
                  <div className="mt-2 text-sm rounded-xl bg-white px-3 py-2 border border-[#fed7aa]">
                    💡 You could say: <button type="button" className="font-medium underline" onClick={() => setText(m.suggestion!.es)}>{m.suggestion.es}</button>
                    {m.suggestion.en && <span className="text-[#7a5a48]"> ({m.suggestion.en})</span>}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div key={i} className="flex flex-col items-end gap-1">
              <div className="max-w-[88%] rounded-2xl px-4 py-3 bg-[#2b1a12] text-white text-lg">{m.text}</div>
              {m.corrections?.map((c, k) => (
                <div key={k} className="max-w-[88%] text-sm rounded-xl bg-[#fef3c7] border border-[#fde68a] px-3 py-2">
                  <span className="line-through text-[#92400e]">{c.you_said}</span> → <span className="font-semibold">{c.better}</span>
                  <span className="block text-[#78350f]">{c.why}</span>
                </div>
              ))}
              {m.corrections && m.corrections.length === 0 && <span className="text-xs text-[#15803d]">✓ Looks right</span>}
            </div>
          ),
        )}
        {busy && <p className="text-[#9a5b3c] text-sm">Escribiendo…</p>}
        <div ref={end} />
      </div>
      {err && <p className="mt-3 text-[#b91c1c]">{err}</p>}
      {over ? (
        <p className="mt-4 text-[#5b3d2e]">That&apos;s a full conversation. ¡Muy bien! Start over to go again.</p>
      ) : (
        <form onSubmit={send} className="mt-4 flex flex-wrap gap-3">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_CHARS} aria-label="Your message" placeholder="Escribe aquí…" className="flex-1 min-w-[200px] px-5 py-3 rounded-full border-2 border-[#2b1a12]/15 bg-white focus:outline-none focus:border-[#c2410c]" />
          {speech.canListen && (
            <button type="button" aria-label="Speak" className="w-12 h-12 rounded-full bg-white border-2 border-[#2b1a12]/15" onClick={() => speech.listen((alts) => alts && setText(alts[0]))}>🎤</button>
          )}
          <button type="submit" disabled={busy || !text.trim()} className={btn}>Send</button>
        </form>
      )}
    </div>
  );
}
