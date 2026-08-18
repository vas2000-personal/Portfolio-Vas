"use client";

import { useEffect, type RefObject } from "react";
import { pickIndex, randomInt } from "@/lib/random";
import { scramble } from "@/lib/scramble";

const GLITCH_ATTR = "data-glitch";
const DURATION = 420;
const MIN_GAP = 2200;
const GAP_SPREAD = 4200;

/**
 * Periodically distorts one random element in the rail, then resolves it.
 *
 * The element is chosen with `pickIndex`, which draws from the CSPRNG and
 * corrects for modulo bias, so no item is quietly favoured over a long session.
 * It also never picks the same element twice in a row: with a dozen candidates,
 * a truly uniform draw repeats often enough to look like a stuck effect rather
 * than a random one.
 *
 * The glyph noise itself stays on Math.random. It is texture, not a selection,
 * and nothing about it needs to be unbiased.
 */
export function useRailGlitch(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const root = ref.current;
    if (!root) return;

    let timer = 0;
    let raf = 0;
    let lastIndex = -1;
    let restore: (() => void) | null = null;

    const schedule = () => {
      timer = window.setTimeout(run, MIN_GAP + randomInt(GAP_SPREAD));
    };

    const run = () => {
      const nodes = Array.from(root.querySelectorAll<HTMLElement>(`[${GLITCH_ATTR}]`));
      const index = pickIndex(nodes.length, lastIndex);
      if (index < 0) {
        schedule();
        return;
      }
      lastIndex = index;

      const el = nodes[index];
      // Read the text now rather than caching it, so restoring can never stomp
      // a value React changed while the effect was mid-flight.
      const original = el.textContent ?? "";
      if (!original.trim()) {
        schedule();
        return;
      }

      restore = () => {
        el.textContent = original;
        restore = null;
      };

      const start = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / DURATION);
        el.textContent = scramble(original, progress);
        if (progress < 1) {
          raf = requestAnimationFrame(step);
          return;
        }
        restore?.();
        schedule();
      };
      raf = requestAnimationFrame(step);
    };

    schedule();

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      // Never unmount leaving scrambled text on screen.
      restore?.();
    };
  }, [ref, active]);
}
