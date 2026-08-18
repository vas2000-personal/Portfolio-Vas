"use client";

import { profile } from "@/content/profile";
import { ScrambleText } from "./ScrambleText";
import styles from "./site.module.css";

const WORDS = profile.name.split(" ");

/**
 * The name, one word per line, each resolving out of noise on its own.
 *
 * Split deliberately rather than left to wrap. The scramble swaps letters for
 * glyphs of other widths, and a heading that wrapped naturally would re-break
 * partway through the animation, changing its own height and shoving the rest
 * of the rail down a line and back. Fixing the line count makes the block's
 * height depend on the font size alone, so nothing below it can move.
 *
 * Its own component for the same reason: the scramble re-renders on every
 * frame, and there is nothing else inside this boundary for it to re-render.
 *
 * The split is a visual device, so the heading carries the whole name as its
 * label and the pieces are hidden. Otherwise the words would be read back
 * jammed together, with no space where the line break is.
 */
export function Name() {
  return (
    <h1 className={styles.name} aria-label={profile.name}>
      {WORDS.map((word, i) => (
        <span key={word} className={styles.nameLine} aria-hidden="true">
          {/* Staggered, so the lines resolve one after the other rather than
              as one block of noise. */}
          <ScrambleText text={word} duration={820 + i * 220} />
          {i === WORDS.length - 1 && <span className={styles.caret} />}
        </span>
      ))}
    </h1>
  );
}
