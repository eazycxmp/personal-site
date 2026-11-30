"use client";
/* The on-screen keyboard, shared by the course and song mode. Key geometry is exported so the
 * falling-notes highway can line its lanes up with the keys exactly. */
import { isBlack, noteName, pcName, pitchClass } from "./theory";

/* ================= keyboard ================= */

export const KEYMAP: Record<string, number> = { a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72, o: 73, l: 74, p: 75, ";": 76 };

export function Keyboard({
  lo,
  hi,
  hints,
  alt,
  flash,
  onTap,
}: {
  lo: number;
  hi: number;
  hints: Set<number>;
  /** A second set of hints in another colour (song mode: the left hand). */
  alt?: Set<number>;
  flash: Map<number, "ok" | "bad" | "on">;
  onTap: (midi: number) => void;
}) {
  const whites: number[] = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const wPct = 100 / whites.length;
  return (
    <div className="relative w-full select-none touch-manipulation" style={{ height: "clamp(110px, 22vw, 190px)" }} data-testid="keyboard">
      {whites.map((m, i) => {
        const f = flash.get(m);
        return (
          <button
            key={m}
            type="button"
            data-key={m}
            aria-label={noteName(m)}
            onPointerDown={(e) => {
              e.preventDefault();
              onTap(m);
            }}
            className="absolute top-0 bottom-0 rounded-b-xl border border-[#d9cfe6] flex items-end justify-center pb-2 transition-colors"
            style={{
              left: `${i * wPct}%`,
              width: `${wPct}%`,
              background: f === "ok" ? "#86efac" : f === "bad" ? "#fca5a5" : f === "on" ? "#e9d5ff" : hints.has(m) ? "#fef3c7" : alt?.has(m) ? "#bae6fd" : "#fff",
              boxShadow: "inset 0 -6px 0 rgba(0,0,0,0.06)",
            }}
          >
            <span className={`text-[10px] md:text-xs ${pitchClass(m) === 0 ? "font-bold text-[#7c3aed]" : "text-[#a99bb8]"}`}>{pitchClass(m) === 0 ? noteName(m) : hints.has(m) || alt?.has(m) ? pcName(m) : ""}</span>
          </button>
        );
      })}
      {Array.from({ length: hi - lo + 1 }, (_, k) => lo + k)
        .filter(isBlack)
        .map((m) => {
          const whiteIdx = whites.filter((w) => w < m).length;
          const f = flash.get(m);
          return (
            <button
              key={m}
              type="button"
              data-key={m}
              aria-label={noteName(m)}
              onPointerDown={(e) => {
                e.preventDefault();
                onTap(m);
              }}
              className="absolute top-0 rounded-b-lg z-10 flex items-end justify-center pb-1"
              style={{
                left: `calc(${whiteIdx * wPct}% - ${wPct * 0.31}%)`,
                width: `${wPct * 0.62}%`,
                height: "62%",
                background: f === "ok" ? "#22c55e" : f === "bad" ? "#ef4444" : f === "on" ? "#a855f7" : hints.has(m) ? "#d97706" : alt?.has(m) ? "#0284c7" : "linear-gradient(#2b2233,#0f0a14)",
              }}
            >
              {(hints.has(m) || alt?.has(m)) && <span className="text-[9px] text-white">{pcName(m)}</span>}
            </button>
          );
        })}
    </div>
  );
}

/** Keyboard range: whole octaves covering the notes, at least two, defaulting to C4–B5. */
export function rangeFor(notes: number[]): [number, number] {
  const lo0 = notes.length ? Math.min(...notes) : 60;
  const hi0 = notes.length ? Math.max(...notes) : 83;
  let lo = Math.floor(lo0 / 12) * 12;
  let hi = Math.floor(hi0 / 12) * 12 + 11;
  if (hi - lo < 23) hi = lo + 23;
  if (hi - lo > 47) lo = hi - 47;
  return [lo, hi];
}


/**
 * Where each key sits, as fractions of the keyboard's width. Mirrors the layout in Keyboard above
 * (white keys share the width equally; a black key is 62% of a white key, centred on the gap).
 */
export function keyGeometry(lo: number, hi: number): Map<number, { x: number; w: number; black: boolean }> {
  const whites: number[] = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const w = 1 / whites.length;
  const out = new Map<number, { x: number; w: number; black: boolean }>();
  for (let m = lo; m <= hi; m++) {
    const whiteIdx = whites.filter((x) => x < m).length;
    if (isBlack(m)) out.set(m, { x: whiteIdx * w - w * 0.31, w: w * 0.62, black: true });
    else out.set(m, { x: whiteIdx * w, w, black: false });
  }
  return out;
}
