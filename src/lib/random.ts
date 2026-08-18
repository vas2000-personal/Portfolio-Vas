/**
 * A uniform integer in [0, max), drawn from the platform CSPRNG.
 *
 * `crypto.getRandomValues() % max` is the obvious version and it is biased:
 * unless max divides 2^32 exactly, the low residues come up slightly more
 * often. Rejection sampling discards the short tail at the top of the range so
 * every value really is equally likely.
 */
export function randomInt(max: number): number {
  if (max <= 0) return 0;
  if (max === 1) return 0;

  const buf = new Uint32Array(1);
  const range = 0x100000000; // 2^32
  const limit = Math.floor(range / max) * max;

  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);

  return value % max;
}

/** Uniform pick from a list, never repeating `avoid` unless it is the only option. */
export function pickIndex(length: number, avoid = -1): number {
  if (length <= 0) return -1;
  if (length === 1) return 0;
  if (avoid < 0 || avoid >= length) return randomInt(length);

  // Draw from the length-1 options that are not `avoid`, then shift past it.
  // Uniform over the remaining set, and no rerolling.
  const i = randomInt(length - 1);
  return i >= avoid ? i + 1 : i;
}
