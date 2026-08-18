export type Hsl = { h: number; s: number; l: number };

/** Parses the `r, g, b` triplet CSS custom properties hold. */
export function parseRgbTriplet(value: string, fallback: [number, number, number]): [number, number, number] {
  const parts = value
    .split(",")
    .map((p) => Number.parseFloat(p.trim()))
    .filter((n) => Number.isFinite(n));
  return parts.length === 3 ? (parts as [number, number, number]) : fallback;
}

export function rgbToHsl([r, g, b]: [number, number, number]): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const delta = max - min;

  if (delta === 0) return { h: 0, s: 0, l: l * 100 };

  const s = delta / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rn) h = ((gn - bn) / delta) % 6;
  else if (max === gn) h = (bn - rn) / delta + 2;
  else h = (rn - gn) / delta + 4;

  h *= 60;
  if (h < 0) h += 360;

  return { h, s: s * 100, l: l * 100 };
}

export function hsla({ h, s, l }: Hsl, alpha: number): string {
  return `hsla(${h.toFixed(1)}, ${s.toFixed(1)}%, ${l.toFixed(1)}%, ${alpha.toFixed(3)})`;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * An analogous spread around the accent: the accent itself plus two neighbours
 * either side of it on the wheel. Wide enough that the field reads as colour
 * rather than one flat tint, narrow enough that it still reads as *this*
 * theme's colour rather than a rainbow.
 */
export function analogousPalette(base: Hsl, spread = 34): Hsl[] {
  return [-1, -0.45, 0, 0.45, 1].map((step) => ({
    h: (base.h + step * spread + 360) % 360,
    // Nudge saturation up off-centre so the outliers stay distinguishable
    // even when the accent itself is muted.
    s: clamp(base.s + Math.abs(step) * 12, 0, 100),
    l: base.l,
  }));
}
