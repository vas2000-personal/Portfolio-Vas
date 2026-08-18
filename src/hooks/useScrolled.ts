"use client";

import { useEffect, useState } from "react";

/**
 * Whether the page is currently scrolled past `threshold` pixels.
 *
 * Used to gate controls that only mean something once you have moved: at the
 * top of the page a "back to top" link is a button that cannot act, and
 * offering it there is worse than not offering it at all.
 *
 * Starts false and is only ever raised by a real scroll position, so the
 * server-rendered markup and the first client paint agree. It reads the
 * position once on mount too, since a reload can restore a scroll offset
 * without ever firing an event.
 */
export function useScrolled(threshold = 240): boolean {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    // Passive: this never calls preventDefault, and saying so keeps it off the
    // main thread's critical path while the page is being flung.
    const read = () => setScrolled(window.scrollY > threshold);
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [threshold]);

  return scrolled;
}
