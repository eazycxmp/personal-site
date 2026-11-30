"use client";
/* Sheet music: one or more staff lines in SVG, shared by the course and song mode. */
import { accidentalOf, staffPos, totalBeats, type Clef, type Ev } from "./theory";

/* ================= staff ================= */

const LINE = 10; // px between staff lines

export function Staff({
  events,
  clef,
  current = -1,
  marks = {},
  beatsPerBar,
  playheadBeat,
  hidden = false,
  perLine = 8,
  height,
  width = 560,
  spanBeats,
}: {
  events: Ev[];
  clef: Clef;
  current?: number;
  marks?: Record<number, string>;
  beatsPerBar?: number;
  playheadBeat?: number | null;
  hidden?: boolean;
  /** Events per staff line (song mode shows one line per window). */
  perLine?: number;
  /** Fixed rendered height in px (song mode keeps the strip a constant size). */
  height?: number;
  /** viewBox width: wider for a wide strip, so notes aren't squeezed. */
  width?: number;
  /** Lay notes out over this many beats (so two staves stacked line up beat for beat). */
  spanBeats?: number;
}) {
  const lines: { evs: Ev[]; offset: number; beat0: number }[] = [];
  let beat = 0;
  for (let i = 0; i < events.length; i += perLine) {
    const evs = events.slice(i, i + perLine);
    lines.push({ evs, offset: i, beat0: beat });
    beat += totalBeats(evs);
  }
  const W = width;
  const left = 64;
  const step = (W - left - 16) / perLine;
  const top = 44;
  const H = top + LINE * 4 + 48;
  return (
    <div className="space-y-2" data-testid="staff">
      {lines.map(({ evs, offset, beat0 }, li) => {
        const lineBeats = spanBeats ?? totalBeats(evs);
        const usable = spanBeats ? W - left - 16 - 20 : step * evs.length - 20;
        let b = beat0;
        const xs = evs.map((e) => {
          const x = left + 18 + (((b - beat0) / Math.max(lineBeats, 1)) * usable || 0);
          b += e.beats;
          return x;
        });
        const y = (pos: number) => top + LINE * 4 - (pos * LINE) / 2;
        const ph = playheadBeat != null && playheadBeat >= beat0 && playheadBeat < beat0 + lineBeats ? left + 18 + ((playheadBeat - beat0) / lineBeats) * usable : null;
        return (
          <svg key={li} viewBox={`0 0 ${W} ${H}`} className={height ? "w-full" : "w-full h-auto"} style={height ? { height } : undefined} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Sheet music">
            {[0, 1, 2, 3, 4].map((k) => (
              <line key={k} x1={8} x2={W - 8} y1={top + k * LINE} y2={top + k * LINE} stroke="#3b2f4a" strokeWidth={1} />
            ))}
            <text x={12} y={clef === "treble" ? top + LINE * 3.6 : top + LINE * 2.4} fontSize={clef === "treble" ? 52 : 34} fill="#3b2f4a" fontFamily="'Noto Music','Bravura','Segoe UI Symbol','Apple Symbols',serif">
              {clef === "treble" ? "𝄞" : "𝄢"}
            </text>
            {beatsPerBar &&
              (() => {
                const bars: number[] = [];
                for (let bb = Math.ceil(beat0 / beatsPerBar) * beatsPerBar; bb <= beat0 + lineBeats; bb += beatsPerBar) if (bb > beat0) bars.push(bb);
                return bars.map((bb) => {
                  const x = left + 8 + ((bb - beat0) / lineBeats) * usable;
                  return <line key={bb} x1={x} x2={x} y1={top} y2={top + LINE * 4} stroke="#3b2f4a" strokeWidth={1.2} />;
                });
              })()}
            {ph != null && <rect x={ph - 2} y={top - 18} width={4} height={LINE * 4 + 36} rx={2} fill="#f43f5e" opacity={0.75} />}
            {evs.map((e, k) => {
              const idx = offset + k;
              const x = xs[k];
              const color = marks[idx] ?? (idx === current ? "#7c3aed" : "#231b2e");
              if (!e.midis.length) {
                return (
                  <g key={k}>
                    <rect x={x - 6} y={y(4) - 3} width={12} height={6} rx={1} fill={color} opacity={0.7} />
                    <text x={x} y={top + LINE * 4 + 30} fontSize={9} textAnchor="middle" fill="#8b7f99">
                      rest
                    </text>
                  </g>
                );
              }
              if (hidden) return <circle key={k} cx={x} cy={y(4)} r={5} fill={marks[idx] ?? "#c9bfd6"} />;
              const hollow = e.beats >= 2;
              const positions = e.spelled.map((s) => staffPos(s, clef));
              const hi = Math.max(...positions);
              const lo = Math.min(...positions);
              const stemUp = (hi + lo) / 2 < 4;
              return (
                <g key={k}>
                  {e.spelled.map((s, j) => {
                    const pos = positions[j];
                    const ledgers: number[] = [];
                    for (let l = -2; l >= pos; l -= 2) ledgers.push(l);
                    for (let l = 10; l <= pos; l += 2) ledgers.push(l);
                    const acc = accidentalOf(s);
                    return (
                      <g key={j}>
                        {ledgers.map((l) => (
                          <line key={l} x1={x - 11} x2={x + 11} y1={y(l)} y2={y(l)} stroke="#3b2f4a" strokeWidth={1} />
                        ))}
                        {acc && (
                          <text x={x - 16} y={y(pos) + 5} fontSize={15} textAnchor="middle" fill={color}>
                            {acc}
                          </text>
                        )}
                        <ellipse cx={x} cy={y(pos)} rx={6.4} ry={4.6} transform={`rotate(-18 ${x} ${y(pos)})`} fill={hollow ? "#fffaf5" : color} stroke={color} strokeWidth={hollow ? 2 : 1} />
                      </g>
                    );
                  })}
                  {e.beats < 4 && <line x1={stemUp ? x + 6 : x - 6} x2={stemUp ? x + 6 : x - 6} y1={stemUp ? y(lo) : y(hi)} y2={stemUp ? y(hi) - 30 : y(lo) + 30} stroke={color} strokeWidth={1.4} />}
                  {e.beats <= 0.75 && <path d={stemUp ? `M${x + 6} ${y(hi) - 30} q 10 8 8 20` : `M${x - 6} ${y(lo) + 30} q 10 -8 8 -20`} stroke={color} strokeWidth={1.6} fill="none" />}
                  {[1.5, 3, 0.75].includes(e.beats) && <circle cx={x + 11} cy={y(lo) - 2} r={1.8} fill={color} />}
                </g>
              );
            })}
          </svg>
        );
      })}
    </div>
  );
}

