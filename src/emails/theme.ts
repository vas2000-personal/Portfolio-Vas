import {
  PRESET_SCHEME,
  type AccentId,
  type DensityId,
  type PresetId,
  type TypeId,
} from "@/lib/style-config";

/**
 * The visitor's chosen look, resolved to something a mail client can render.
 *
 * The site resolves every colour through CSS custom properties, and none of
 * those exist in an inbox: no variables, no external stylesheet, no webfonts.
 * So the four presets are duplicated here as flat hex, with translucent borders
 * composited against the surface behind them ahead of time.
 *
 * It is a copy, and it will drift if the presets are ever re-coloured.
 * `tests/contact-email.spec.ts` pins the values so the drift is at least loud.
 */

type Palette = {
  bg: string;
  surface: string;
  raised: string;
  border: string;
  borderWidth: number;
  radius: number;
  text: string;
  strong: string;
  muted: string;
  faint: string;
};

/** globals.css, with alpha borders flattened against the surface beneath them. */
const PRESETS: Record<PresetId, Palette> = {
  terminal: {
    bg: "#0a0b10", surface: "#0d0f16", raised: "#10121b", border: "#1e2230",
    borderWidth: 1, radius: 11,
    text: "#e6e8ee", strong: "#f4f6fb", muted: "#909aad", faint: "#717a8c",
  },
  editorial: {
    bg: "#faf7f0", surface: "#fffdf8", raised: "#f6f2e8", border: "#e0dbd0",
    borderWidth: 1, radius: 4,
    text: "#241f19", strong: "#100d09", muted: "#6b6357", faint: "#796f60",
  },
  brutalist: {
    bg: "#ffffff", surface: "#ffffff", raised: "#f4f4f4", border: "#131313",
    borderWidth: 2, radius: 0,
    text: "#131313", strong: "#000000", muted: "#4a4a4a", faint: "#757575",
  },
  soft: {
    bg: "#17141f", surface: "#1e1a29", raised: "#241f31", border: "#2b2736",
    borderWidth: 1, radius: 18,
    text: "#e6e0f0", strong: "#f6f2ff", muted: "#a49bba", faint: "#847b9a",
  },
};

const ACCENTS: Record<AccentId, { dark: string; light: string }> = {
  cyan: { dark: "#67e8f9", light: "#0e7490" },
  violet: { dark: "#c4b5fd", light: "#6d28d9" },
  emerald: { dark: "#6ee7b7", light: "#047857" },
  amber: { dark: "#fcd34d", light: "#b45309" },
  rose: { dark: "#fda4af", light: "#be123c" },
  blue: { dark: "#93c5fd", light: "#1d4ed8" },
};

/**
 * The webfonts the site loads are not available, so each type set maps to the
 * nearest stack a mail client already has. Newsreader becomes Georgia, Sora
 * becomes the system UI face, JetBrains Mono becomes whatever monospace is
 * installed. The shape of the choice survives; the exact face does not.
 */
const SANS = `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, Consolas, monospace`;
const SERIF = `Georgia, "Times New Roman", Times, serif`;

const TYPES: Record<TypeId, { display: string; body: string }> = {
  geometric: { display: SANS, body: SANS },
  mono: { display: MONO, body: MONO },
  serif: { display: SERIF, body: SANS },
};

const SCALE: Record<DensityId, number> = { compact: 0.92, regular: 1, roomy: 1.1 };

export type EmailStyle = {
  preset: PresetId;
  accent: AccentId;
  type: TypeId;
  density: DensityId;
};

const DEFAULT_STYLE: EmailStyle = {
  preset: "terminal",
  accent: "cyan",
  type: "geometric",
  density: "regular",
};

/**
 * Narrows whatever arrived in the request body to the vocabulary.
 *
 * The result is interpolated into inline CSS, so nothing from the client is
 * ever placed into the document directly: every field is a key looked up in a
 * table above, and anything unrecognised falls back. A value that is not in
 * these records cannot reach the template at all.
 */
export function resolveStyle(input: unknown): EmailStyle {
  const raw = (input ?? {}) as Record<string, unknown>;
  const pick = <T extends string>(value: unknown, allowed: Record<T, unknown>, fallback: T): T =>
    typeof value === "string" && Object.prototype.hasOwnProperty.call(allowed, value)
      ? (value as T)
      : fallback;

  return {
    preset: pick(raw.preset, PRESETS, DEFAULT_STYLE.preset),
    accent: pick(raw.accent, ACCENTS, DEFAULT_STYLE.accent),
    type: pick(raw.type, TYPES, DEFAULT_STYLE.type),
    density: pick(raw.density, SCALE, DEFAULT_STYLE.density),
  };
}


export type { PresetId, AccentId, TypeId, DensityId };

export type Resolved = {
  c: Palette;
  accent: string;
  onAccent: string;
  font: { display: string; body: string };
  mono: string;
  /** Multiplies the spacing and type scale, from the density setting. */
  px: (n: number) => string;
};

export function resolve(style: EmailStyle): Resolved {
  const c = PRESETS[style.preset];
  const scheme = PRESET_SCHEME[style.preset];
  const k = SCALE[style.density];
  return {
    c,
    accent: ACCENTS[style.accent][scheme],
    onAccent: scheme === "dark" ? "#08111a" : "#ffffff",
    font: TYPES[style.type],
    mono: MONO,
    px: (n: number) => `${Math.round(n * k * 10) / 10}px`,
  };
}

export function schemeOf(style: EmailStyle) {
  return PRESET_SCHEME[style.preset];
}

export type { Palette };
