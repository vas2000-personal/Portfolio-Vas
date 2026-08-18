import type { Page } from "@playwright/test";

/**
 * Style presets, pinned through the URL rather than through the switcher UI.
 *
 * The `look` parameter is read by the no-flash script in the document head, so
 * the choice is applied before the first paint. Driving the switcher instead
 * would mean asserting against a page that had already rendered once in some
 * other style.
 *
 * Order is the ORDER array in src/lib/style-config.ts:
 *   preset-accent-type-density-motion-backdrop-cursor-trail
 */
export type Look = {
  preset: string;
  accent: string;
  type: string;
  density: string;
  motion: string;
  backdrop: string;
  cursor: string;
  trail: string;
};

/**
 * Everything that moves on its own, switched off.
 *
 * Motion off kills the scramble, the ticker, and the blinking caret; the
 * network backdrop is a canvas that never settles; the custom cursor is drawn
 * wherever the pointer last was. None of it is layout, and all of it would
 * make a baseline image differ from itself.
 */
export const STILL: Look = {
  preset: "terminal",
  accent: "cyan",
  type: "geometric",
  density: "regular",
  motion: "off",
  backdrop: "none",
  cursor: "native",
  trail: "snap",
};

/**
 * The accent and typeface each preset picks for itself, from PRESETS in
 * src/lib/style-config.ts.
 *
 * Naming a preset should give the look a visitor actually gets when they choose
 * it, not that preset's colours wearing the default typeface. Brutalist in
 * particular is monospaced, and mono is the widest set the rail has to hold to
 * one line, so it is the case worth having a baseline of.
 *
 * Backdrop and cursor are not taken from the defaults: those are the two parts
 * that never hold still for a screenshot.
 */
const PRESET_DEFAULTS: Record<string, Pick<Look, "accent" | "type">> = {
  terminal: { accent: "cyan", type: "geometric" },
  editorial: { accent: "amber", type: "serif" },
  brutalist: { accent: "blue", type: "mono" },
  soft: { accent: "violet", type: "geometric" },
};

export function look(overrides: Partial<Look> = {}): string {
  const preset = overrides.preset ?? STILL.preset;
  const l = { ...STILL, ...PRESET_DEFAULTS[preset], ...overrides };
  return [l.preset, l.accent, l.type, l.density, l.motion, l.backdrop, l.cursor, l.trail].join("-");
}

/** Navigates to the page in a given look, and waits for webfonts to settle. */
export async function open(page: Page, overrides: Partial<Look> = {}) {
  await page.goto(`/?look=${look(overrides)}`);
  await page.evaluate(() => document.fonts.ready);
}
