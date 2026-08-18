const GLYPHS = "!<>-_\\/[]{}=+*^?#01@$%&";

/**
 * Reveals `target` left to right, filling the not-yet-revealed tail with
 * random glyphs. `progress` runs 0 to 1. Spaces are never scrambled so the
 * word shape stays stable while the letters resolve.
 */
export function scramble(target: string, progress: number): string {
  const revealed = Math.floor(progress * target.length);
  let out = "";
  for (let i = 0; i < target.length; i++) {
    const ch = target[i];
    out += i < revealed || ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
  }
  return out;
}
