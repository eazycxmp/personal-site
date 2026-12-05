"use client";
/*
 * Build a sentence by dragging (or tapping) word tiles into a row of slots. Works with mouse,
 * touch and pen (pointer events, not HTML5 drag, which phones don't support).
 * Tap a tile → it goes in the next empty slot. Tap a placed word → back to the bank.
 * Drag a tile onto a slot → it goes there; drag a placed word off the row → back to the bank.
 */
import { useRef, useState } from "react";
import { moveTile } from "./slots";

type Drag = { k: number; text: string; x: number; y: number; x0: number; y0: number; moved: boolean };

export function WordSlots({ tiles, order, placed, setPlaced, slots, disabled }: {
  tiles: string[];
  /** The bank's display order (tile indexes, shuffled). */
  order: number[];
  placed: number[];
  setPlaced: (p: number[]) => void;
  slots: number;
  disabled: boolean;
}) {
  // The live drag is in a ref (pointer events can outrun renders); the state copy is only for drawing.
  const live = useRef<Drag | null>(null);
  const [drag, setDragState] = useState<Drag | null>(null);
  const setDrag = (d: Drag | null) => {
    live.current = d;
    setDragState(d);
  };
  const justDragged = useRef(false);
  const n = Math.max(slots, placed.length);

  const start = (e: React.PointerEvent, k: number) => {
    if (disabled || e.button > 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    justDragged.current = false;
    setDrag({ k, text: tiles[k], x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false });
  };
  const move = (e: React.PointerEvent) => {
    const d = live.current;
    if (!d) return;
    const moved = d.moved || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 6;
    setDrag({ ...d, x: e.clientX, y: e.clientY, moved });
  };
  const end = (e: React.PointerEvent) => {
    const d = live.current;
    if (!d) return;
    setDrag(null);
    if (!d.moved) return; // a tap: the click handler does it
    justDragged.current = true;
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const slot = hit?.closest("[data-slot]");
    const row = hit?.closest("[data-testid='placed']");
    if (slot) setPlaced(moveTile(placed, d.k, Number(slot.getAttribute("data-slot"))));
    else if (row) setPlaced(moveTile(placed, d.k, placed.length));
    else setPlaced(moveTile(placed, d.k, null));
  };
  const tap = (fn: () => void) => () => {
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    fn();
  };
  const handlers = (k: number) => ({ onPointerDown: (e: React.PointerEvent) => start(e, k), onPointerMove: move, onPointerUp: end, onPointerCancel: () => setDrag(null) });
  const lifted = (k: number) => drag?.moved && drag.k === k;

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2.5 justify-center" data-testid="placed" data-slots={n} lang="nb">
        {Array.from({ length: n }, (_, pos) =>
          pos < placed.length ? (
            <button
              key={pos}
              type="button"
              data-slot={pos}
              data-word={tiles[placed[pos]]}
              disabled={disabled}
              {...handlers(placed[pos])}
              onClick={tap(() => setPlaced(moveTile(placed, placed[pos], null)))}
              className={`min-w-[5.5rem] rounded-2xl bg-[#0f1f3d] text-white px-4 py-3 text-lg md:text-2xl shadow-lg touch-none select-none cursor-grab ${lifted(placed[pos]) ? "opacity-30" : ""}`}
            >
              {tiles[placed[pos]]}
            </button>
          ) : (
            <span
              key={pos}
              data-slot={pos}
              data-empty="true"
              className={`min-w-[5.5rem] h-[3.25rem] md:h-[3.75rem] rounded-2xl ${drag?.moved ? "ring-2 ring-[#7fa6e8]" : ""} ${pos === placed.length ? "border-2 border-dashed border-[#7fa6e8] bg-[#eef4fd]" : "bg-gradient-to-b from-[#e3eefc] to-[#cddff9]"}`}
            />
          ),
        )}
      </div>
      <p className="mt-2 text-sm text-[var(--color-muted)]">Drag the words into the boxes, or tap them.</p>
      <div className="mt-4 flex flex-wrap gap-2.5 justify-center" lang="nb" data-testid="bank">
        {order.map((k) => (
          <button
            key={k}
            type="button"
            data-tile={tiles[k]}
            disabled={disabled || placed.includes(k)}
            {...handlers(k)}
            onClick={tap(() => setPlaced(moveTile(placed, k, placed.length)))}
            className={`rounded-2xl bg-white border border-[#e3eaf6] shadow-sm px-4 py-3 text-lg md:text-2xl hover:border-[#2456c9] disabled:opacity-0 touch-none select-none cursor-grab ${lifted(k) ? "opacity-30" : ""}`}
          >
            {tiles[k]}
          </button>
        ))}
      </div>
      {drag?.moved && (
        <span
          aria-hidden
          data-testid="drag-ghost"
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 rotate-[-4deg] rounded-2xl bg-[#0f1f3d] text-white px-4 py-3 text-lg md:text-2xl shadow-2xl"
          style={{ left: drag.x, top: drag.y }}
          lang="nb"
        >
          {drag.text}
        </span>
      )}
    </>
  );
}
