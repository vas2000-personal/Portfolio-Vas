"use client";

import { useCallback, useEffect, type RefObject } from "react";

type Options = {
  /** Never tighten past this; below it the element scrolls instead. */
  minScale?: number;
  /** Above this width the element is pinned beside the content and needs fitting. */
  breakpoint?: number;
  /** Breathing room left below the element. */
  bottomGap?: number;
  /** CSS custom property the element's own rules multiply by. */
  property?: string;
};

/**
 * Tightens an element until it fits the viewport height.
 *
 * The factor written here is spacing-only by contract: the consuming CSS must
 * not wire it to font sizes. Type belongs to the visitor's density and type
 * settings, and a window resize is not a reason to override a choice they made
 * deliberately. Once whitespace is exhausted the element scrolls instead.
 *
 * Because the factor only moves whitespace, height is affine in it: a fixed
 * text height plus spacing that scales. Two probes, at the top and bottom of
 * the range, pin that line exactly, so the factor is solved rather than
 * approached. A couple of corrective passes absorb the one non-linear part,
 * text rewrapping at width thresholds.
 *
 * It also deliberately avoids a ResizeObserver on the element itself, which
 * would observe its own writes and loop.
 */
export function useFitToViewport(
  ref: RefObject<HTMLElement | null>,
  /** Changing this re-measures: density, type, and preset all alter height. */
  key: string,
  { minScale = 0.45, breakpoint = 980, bottomGap = 20, property = "--rail-fit" }: Options = {},
) {
  const fit = useCallback(() => {
    const el = ref.current;
    if (!el) return;

    // Below the breakpoint the element stacks above the content and has the
    // whole page to grow into, so it is never worth shrinking.
    if (window.innerWidth <= breakpoint) {
      el.style.removeProperty(property);
      return;
    }

    el.style.setProperty(property, "1");

    // A sticky element sits at two different heights: its resting place in the
    // document flow, and its pinned offset once scrolled. Fit against whichever
    // leaves less room, so it never clips in either state.
    const stickyTop = Number.parseFloat(getComputedStyle(el).top) || 0;
    const restingTop = el.getBoundingClientRect().top + window.scrollY;
    const offset = Math.max(stickyTop, Math.min(restingTop, window.innerHeight));

    // A pixel of slack, so rounding the factor cannot tip it back into overflow.
    const available = window.innerHeight - offset - bottomGap - 1;
    if (available <= 0) return;

    const apply = (value: number) => {
      el.style.setProperty(property, String(Math.round(value * 1000) / 1000));
      return el.scrollHeight;
    };

    const atFull = el.scrollHeight;
    if (atFull <= 0 || atFull <= available) return; // Already fits at full spacing.

    const atFloor = apply(minScale);
    if (atFloor >= available) return; // Cannot fit even bare; the element scrolls.

    // Height as a function of the factor: atFloor at minScale, atFull at 1.
    const slope = (atFull - atFloor) / (1 - minScale);
    let factor = minScale + (available - atFloor) / slope;

    let height = apply(Math.min(1, factor));
    for (let pass = 0; pass < 3 && height > available; pass++) {
      factor = Math.max(minScale, factor - (height - available) / slope);
      height = apply(factor);
    }
  }, [ref, minScale, breakpoint, bottomGap, property]);

  useEffect(() => {
    fit();

    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    window.addEventListener("resize", onResize);

    // Webfonts change text metrics, and they swap in after first paint.
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) fit();
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [fit, key]);
}
