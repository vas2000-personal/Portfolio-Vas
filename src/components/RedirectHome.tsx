"use client";

import { useEffect, useState } from "react";
import { ScrambleText } from "./ScrambleText";
import styles from "./site.module.css";

/**
 * Counts down on the 404 page, then sends the visitor home.
 *
 * There is only one real page here, so every 404 is a typo or a stale link and
 * the useful thing to do is get out of the way. The count is visible rather
 * than silent: a page that navigates on its own with no warning reads as a
 * glitch, and anyone who wanted to see the address they mistyped never gets
 * the chance.
 *
 * `replace` rather than `assign`, so the bad URL does not go into history.
 * Landing on it and pressing back would otherwise return here and redirect
 * again, which traps you.
 *
 * The link beside this is the real control. This is a convenience on top of
 * it, which is also what keeps the countdown from being a WCAG timing problem:
 * nothing here is the only way through, and the fallback works with the timer
 * stopped or JavaScript off.
 */
export function RedirectHome({ seconds = 5 }: { seconds?: number }) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (left <= 0) {
      window.location.replace("/");
      return;
    }
    const timer = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [left]);

  return (
    // Polite, so a screen reader finishes the heading before it mentions the
    // countdown, and announces the redirect rather than springing it.
    <p className={styles.notFoundRedirect} aria-live="polite">
      <ScrambleText text="Redirecting you back to home" duration={700} />
      <span className={styles.notFoundDots} aria-hidden="true">
        ...
      </span>
      {/* Each tick resolves out of noise again rather than swapping the digit.
          Well under the one-second interval, or it would never finish landing
          before the next one starts.

          Hidden from the live region around it. The sentence above is worth
          announcing once; the digit changes every second, and a region that
          re-reads "4s, 3s, 2s" over the top of whatever else is being spoken
          is noise rather than information. */}
      <span className={styles.notFoundCount} aria-hidden="true">
        <ScrambleText text={left > 0 ? `${left}s` : "now"} duration={380} />
      </span>
    </p>
  );
}
