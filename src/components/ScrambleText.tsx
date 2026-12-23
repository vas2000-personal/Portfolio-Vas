"use client";

import { useEffect, useRef } from "react";
import { scramble } from "@/lib/scramble";
import { useEffectiveMotion } from "./StyleProvider";

/**
 * Resolves a single string out of noise once, on mount. The final text is what
 * renders on the server, so search engines and readers with motion off see the
 * real value and nothing else.
 */
export function ScrambleText({ text, duration = 1000 }: { text: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const motion = useEffectiveMotion();

  useEffect(() => {
    if (motion !== "full") {
      if (ref.current) ref.current.textContent = text;
      return;
    }
    const node = ref.current;
    if (!node) return;

    const start = performance.now();
    let raf = 0;
    let last = 0;

    const tick = (now: number) => {
      if (now - last > 42) {
        last = now;
        const progress = Math.min(1, (now - start) / duration);
        node.textContent = scramble(text, progress);
        if (progress >= 1) {
          node.textContent = text;
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      node.textContent = text;
    };
  }, [text, duration, motion]);

  return <span ref={ref}>{text}</span>;
}

/** Cycles through phrases, scrambling into each one. */
export function Ticker({
  phrases,
  scrambleMs = 700,
  holdMs = 2600,
}: {
  phrases: string[];
  scrambleMs?: number;
  holdMs?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const motion = useEffectiveMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node || phrases.length === 0) return;

    if (motion !== "full") {
      node.textContent = phrases[0];
      return;
    }

    let index = 0;
    let cycleStart: number | null = null;
    let last = 0;
    let raf = 0;
    let hold: number | undefined;

    // Only when it changes. Rewriting the same text still replaces the text
    // node and invalidates layout, about 24 times a second through a hold.
    const write = (text: string) => {
      if (node.textContent !== text) node.textContent = text;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last <= 42) return;
      last = now;

      if (cycleStart === null) cycleStart = now;
      const elapsed = now - cycleStart;

      if (elapsed < scrambleMs) {
        write(scramble(phrases[index], elapsed / scrambleMs));
      } else if (elapsed < scrambleMs + holdMs) {
        // Nothing changes until the hold ends, so stop polling and sleep
        // through it rather than waking every frame to find that out.
        write(phrases[index]);
        cancelAnimationFrame(raf);
        hold = window.setTimeout(() => {
          raf = requestAnimationFrame(tick);
        }, scrambleMs + holdMs - elapsed);
      } else {
        index = (index + 1) % phrases.length;
        cycleStart = now;
        write(scramble(phrases[index], 0));
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(hold);
    };
  }, [phrases, scrambleMs, holdMs, motion]);

  return <span ref={ref}>{phrases[0]}</span>;
}
