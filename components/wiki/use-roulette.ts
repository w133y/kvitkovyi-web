import { useEffect, useRef, useState } from "react";

const IDLE_MS = 8000;
const SPIN_MS = 7000;
const ROUNDS = 3;

const easeOut = (t: number) => 1 - (1 - t) ** 2.4;

// While nobody touches the page, the choice runs round the petals like a
// casino ball and slows down on a random one, again and again. Any input stops
// it. `pick` gets every petal it passes.
export function useRoulette(count: number, selected: number, pick: (petal: number) => void) {
  const [spinning, setSpinning] = useState(false);
  // moved: false for the moves browsers invent when things slide under a
  // resting mouse. stoppedSpin: the last tap only stopped the roulette.
  const input = useRef({ x: -1, y: -1, moved: false, stoppedSpin: false });
  const latest = useRef({ selected, pick });
  useEffect(() => {
    latest.current = { selected, pick };
  });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    let frame = 0;
    let running = false;

    const wait = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => (document.hidden ? wait() : spin()), IDLE_MS);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      running = false;
      setSpinning(false);
    };

    const spin = () => {
      const start = performance.now();
      const from = latest.current.selected;
      // Never the petal it starts from.
      const steps = ROUNDS * count + 1 + Math.floor(Math.random() * (count - 1));
      let step = 0;
      running = true;
      setSpinning(true);
      const draw = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / SPIN_MS));
        const reached = Math.round(steps * easeOut(t));
        if (reached > step) {
          step = reached;
          latest.current.pick((from + step) % count);
        }
        if (step < steps) {
          frame = requestAnimationFrame(draw);
          return;
        }
        stop();
        wait();
      };
      frame = requestAnimationFrame(draw);
    };

    const onInput = (e: Event) => {
      if (e instanceof PointerEvent) {
        const { x, y } = input.current;
        const moved = e.type !== "pointermove" || e.clientX !== x || e.clientY !== y;
        const stoppedSpin = e.type === "pointerdown" ? running : input.current.stoppedSpin;
        input.current = { x: e.clientX, y: e.clientY, moved, stoppedSpin };
        if (!moved) return;
      }
      if (running) stop();
      wait();
    };

    const events = ["pointermove", "pointerdown", "keydown", "wheel", "scroll", "touchmove"];
    // Capture: before the dial's own handlers.
    for (const name of events) window.addEventListener(name, onInput, { capture: true, passive: true });
    wait();
    return () => {
      for (const name of events) window.removeEventListener(name, onInput, { capture: true });
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [count]);

  return { spinning, input };
}
