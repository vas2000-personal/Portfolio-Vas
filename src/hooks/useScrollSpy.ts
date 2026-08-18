"use client";

import { useEffect, useState } from "react";

/**
 * Tracks which section is currently in the reading band. The margins keep the
 * band in the middle of the viewport so the nav highlight matches what the
 * reader is actually looking at rather than whatever is technically on screen.
 */
export function useScrollSpy(ids: string[], initial: string): string {
  const [active, setActive] = useState(initial);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.getAttribute("data-spy");
          if (id) setActive(id);
        }
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 },
    );

    const nodes = ids
      .map((id) => document.querySelector(`[data-spy="${id}"]`))
      .filter((n): n is Element => n !== null);
    nodes.forEach((n) => io.observe(n));

    return () => io.disconnect();
  }, [ids]);

  return active;
}
