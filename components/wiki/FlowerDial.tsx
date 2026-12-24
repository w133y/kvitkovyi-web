"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import Link from "next/link";
import type { Layer } from "./flower-pixels";
import { useRoulette } from "./use-roulette";

export type Petal = { href: string; title: string; icon: number; hint: string; layers: Layer[] };

const ICON_COLS = 20;
// Survives leaving for a section, so "back" returns to the same petal.
let last = 0;

function Icon({ n, x, y, size }: { n: number; x: number; y: number; size: number }) {
  return (
    <svg x={x - size / 2} y={y - size / 2} width={size} height={size} viewBox={`${n % ICON_COLS} ${Math.floor(n / ICON_COLS)} 1 1`}>
      <image href="/guide/img/icons.png" width={ICON_COLS} height={ICON_COLS} />
    </svg>
  );
}

// Works like an iPod click wheel: circle over the petals to choose, a
// Minecraft item tooltip names the choice, the middle opens it. Clicking the chosen petal opens it too.
// Left alone, it plays roulette (use-roulette.ts).
export default function FlowerDial({
  petals,
  core,
  shadow,
  grid,
  coreRadius,
}: {
  petals: Petal[];
  core: Layer[];
  shadow: Layer[];
  grid: number;
  coreRadius: number;
}) {
  const [selected, setSelected] = useState(last);
  useEffect(() => {
    last = selected;
  }, [selected]);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const dragged = useRef(false);
  const turn = (2 * Math.PI) / petals.length;
  const mid = grid / 2;
  const current = petals[selected];
  // One full turn of the petal about its own middle. Not a CSS animation on
  // .selected: the choice moves on long before the turn is over.
  function twirl(i: number) {
    const x = Math.sin(i * turn) * 34;
    const y = -Math.cos(i * turn) * 34;
    const at = (degrees: number) => ({ transform: `translate(${x}px, ${y}px) rotate(${degrees}deg) translate(${-x}px, ${-y}px)` });
    links.current[i]?.querySelector(".wf-art")?.animate([at(0), at(360)], { duration: 650, easing: "ease-out" });
  }

  const { spinning, input } = useRoulette(petals.length, selected, (i) => {
    setSelected(i);
    twirl(i);
  });

  function select(i: number) {
    if (i === selected) return false;
    setSelected(i);
    return true;
  }

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    if (!input.current.moved) return;
    const box = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - box.left - box.width / 2;
    const dy = e.clientY - box.top - box.height / 2;
    const r = (Math.hypot(dx, dy) / box.width) * grid;
    if (r < coreRadius || r > mid) return;
    const i = (Math.round(Math.atan2(dx, -dy) / turn) + petals.length) % petals.length;
    if (select(i) && e.buttons) {
      dragged.current = true;
      navigator.vibrate?.(8);
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    links.current[(selected + step + petals.length) % petals.length]?.focus();
  }

  return (
    <>
      <div className="wf-tip" role="status">
        {/* Passing names would only flicker by. */}
        <strong>{spinning ? "Що ж випаде?" : current.title}</strong>
        <span>{spinning ? "Квітка обирає розділ" : current.hint}</span>
        <em>Крутіть пелюстки, відкрийте серединкою</em>
      </div>
      <svg
        className={spinning ? "wf-dial spinning" : "wf-dial"}
        viewBox={`0 0 ${grid} ${grid}`}
        onPointerDown={(e) => {
          // The tap that stops the roulette opens nothing: what it hit was a matter of luck.
          dragged.current = input.current.stoppedSpin;
          // A touch has no hover to show the name first, so the first tap only picks.
          const i = links.current.findIndex((a) => a?.contains(e.target as Node));
          if (i >= 0 && select(i) && e.pointerType !== "mouse") dragged.current = true;
        }}
        onPointerMove={onPointerMove}
        onKeyDown={onKeyDown}
        onDragStart={(e) => e.preventDefault()}
        // Letting go after circling only leaves the choice, it doesn't open it.
        onClickCapture={(e) => {
          if (!dragged.current) return;
          dragged.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <g className="wf-shadow" transform="translate(2 3)">
          {shadow.map((l) => (
            <path key={l.fill} {...l} />
          ))}
        </g>
        {petals.map((p, i) => {
          const x = Math.sin(i * turn);
          const y = -Math.cos(i * turn);
          return (
            <Link
              key={p.href}
              href={p.href}
              aria-label={p.title}
              ref={(a) => {
                links.current[i] = a;
              }}
              className={i === selected ? "wf-petal selected" : "wf-petal"}
              onFocus={() => select(i)}
              style={{ "--i": i, "--x": `${Math.round(x * 3)}px`, "--y": `${Math.round(y * 3)}px` } as CSSProperties}
            >
              {/* Stays put while the drawn petal moves, so the edge can't flicker. */}
              <path className="wf-hit" d={p.layers.map((l) => l.d).join("")} />
              <g className="wf-art">
                {p.layers.map((l) => (
                  <path key={l.fill} {...l} />
                ))}
                <g className="wf-icon">
                  <Icon n={p.icon} x={mid + x * 34} y={mid + y * 34} size={12} />
                </g>
              </g>
            </Link>
          );
        })}
        {/* key: a new choice restarts the pollen burst. */}
        <g key={spinning ? "spin" : current.href} className="wf-pollen" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => {
            const a = selected * turn + (i - 4) * 0.42;
            return (
              <rect
                key={i}
                x={Math.round(mid + Math.sin(selected * turn) * 40)}
                y={Math.round(mid - Math.cos(selected * turn) * 40)}
                width={1}
                height={1}
                style={
                  {
                    "--x": `${Math.round(Math.sin(a) * (7 + (i % 3) * 3))}px`,
                    "--y": `${Math.round(-Math.cos(a) * (7 + (i % 3) * 3))}px`,
                  } as CSSProperties
                }
              />
            );
          })}
        </g>
        <Link href={current.href} className="wf-core" aria-label={`Відкрити: ${current.title}`}>
          {core.map((l) => (
            <path key={l.fill} {...l} />
          ))}
          <g key={selected} className="wf-current">
            <Icon n={current.icon} x={mid} y={mid - 1.5} size={13} />
            <path className="wf-play" d={`M${mid - 0.8} ${mid + 6.8}${"h.6v.6".repeat(3)}${"h-.6v.6".repeat(2)}h-.6z`} />
          </g>
        </Link>
      </svg>
    </>
  );
}
