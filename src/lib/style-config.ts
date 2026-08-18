/**
 * The style system.
 *
 * Every visual decision on the page resolves through CSS custom properties.
 * This file owns the vocabulary: which knobs exist, what values they accept,
 * and how a choice is serialised into a shareable URL. The CSS in
 * `globals.css` reacts to the data-* attributes written onto <html>.
 */

export type PresetId = "terminal" | "editorial" | "brutalist" | "soft";
export type AccentId = "cyan" | "violet" | "emerald" | "amber" | "rose" | "blue";
export type TypeId = "geometric" | "mono" | "serif";
export type DensityId = "compact" | "regular" | "roomy";
export type MotionId = "full" | "reduced" | "off";
export type BackdropId = "network" | "grid" | "none";
export type CursorId = "native" | "dot" | "ring" | "halo";
export type TrailId = "trail" | "snap";

export type StyleConfig = {
  preset: PresetId;
  accent: AccentId;
  type: TypeId;
  density: DensityId;
  motion: MotionId;
  backdrop: BackdropId;
  cursor: CursorId;
  trail: TrailId;
};

export type Scheme = "dark" | "light";

type PresetDef = {
  id: PresetId;
  label: string;
  blurb: string;
  scheme: Scheme;
  /** Applied when the visitor switches to this preset. */
  defaults: Pick<StyleConfig, "accent" | "type" | "backdrop" | "cursor">;
  /** Two-tone chip shown in the switcher. */
  swatch: [string, string];
};

export const PRESETS: PresetDef[] = [
  {
    id: "terminal",
    label: "Terminal",
    blurb: "Dark, monospaced accents, pointer-reactive network.",
    scheme: "dark",
    defaults: { accent: "cyan", type: "geometric", backdrop: "network", cursor: "dot" },
    swatch: ["#0a0b10", "#67e8f9"],
  },
  {
    id: "editorial",
    label: "Editorial",
    blurb: "Warm paper, serif headlines, print-like rules.",
    scheme: "light",
    defaults: { accent: "amber", type: "serif", backdrop: "none", cursor: "ring" },
    swatch: ["#faf7f0", "#b45309"],
  },
  {
    id: "brutalist",
    label: "Brutalist",
    blurb: "Hard borders, offset shadows, everything monospaced.",
    scheme: "light",
    defaults: { accent: "blue", type: "mono", backdrop: "grid", cursor: "ring" },
    swatch: ["#ffffff", "#1d4ed8"],
  },
  {
    id: "soft",
    label: "Soft",
    blurb: "Low-contrast plum, generous radii, quiet edges.",
    scheme: "dark",
    defaults: { accent: "violet", type: "geometric", backdrop: "grid", cursor: "halo" },
    swatch: ["#17141f", "#c4b5fd"],
  },
];

export const PRESET_SCHEME: Record<PresetId, Scheme> = PRESETS.reduce(
  (acc, p) => Object.assign(acc, { [p.id]: p.scheme }),
  {} as Record<PresetId, Scheme>,
);

export const ACCENTS: { id: AccentId; label: string; dot: Record<Scheme, string> }[] = [
  { id: "cyan", label: "Cyan", dot: { dark: "#67e8f9", light: "#0e7490" } },
  { id: "violet", label: "Violet", dot: { dark: "#c4b5fd", light: "#6d28d9" } },
  { id: "emerald", label: "Emerald", dot: { dark: "#6ee7b7", light: "#047857" } },
  { id: "amber", label: "Amber", dot: { dark: "#fcd34d", light: "#b45309" } },
  { id: "rose", label: "Rose", dot: { dark: "#fda4af", light: "#be123c" } },
  { id: "blue", label: "Blue", dot: { dark: "#93c5fd", light: "#1d4ed8" } },
];

export const TYPE_OPTIONS: { id: TypeId; label: string; hint: string }[] = [
  { id: "geometric", label: "Geometric", hint: "Sora headings, Inter body" },
  { id: "mono", label: "Mono", hint: "JetBrains Mono throughout" },
  { id: "serif", label: "Serif", hint: "Newsreader headings, Inter body" },
];

export const DENSITY_OPTIONS: { id: DensityId; label: string }[] = [
  { id: "compact", label: "Compact" },
  { id: "regular", label: "Regular" },
  { id: "roomy", label: "Roomy" },
];

export const MOTION_OPTIONS: { id: MotionId; label: string; hint: string }[] = [
  { id: "full", label: "Full", hint: "Scramble, reveals, live backdrop" },
  { id: "reduced", label: "Reduced", hint: "Reveals only, static backdrop" },
  { id: "off", label: "Off", hint: "Nothing moves" },
];

export const BACKDROP_OPTIONS: { id: BackdropId; label: string }[] = [
  { id: "network", label: "Network" },
  { id: "grid", label: "Grid" },
  { id: "none", label: "None" },
];

export const CURSOR_OPTIONS: { id: CursorId; label: string; hint: string }[] = [
  { id: "dot", label: "Dot", hint: "Dot with a trailing ring" },
  { id: "ring", label: "Ring", hint: "Outline only, no dot" },
  { id: "halo", label: "Halo", hint: "Soft filled disc" },
  { id: "native", label: "Native", hint: "Your system cursor" },
];

export const TRAIL_OPTIONS: { id: TrailId; label: string; hint: string }[] = [
  { id: "trail", label: "Trail", hint: "The ring eases in behind" },
  { id: "snap", label: "Snap", hint: "Ring locked to the pointer" },
];

export const DEFAULT_CONFIG: StyleConfig = {
  preset: "terminal",
  accent: "cyan",
  type: "geometric",
  density: "regular",
  motion: "full",
  backdrop: "network",
  cursor: "dot",
  trail: "trail",
};

export const STORAGE_KEY = "portfolio-vas.look.v1";
export const URL_KEY = "look";

/**
 * Order matters: it defines the URL serialisation. Append only. Older links
 * missing the newer segments still decode, since anything absent falls back to
 * the default.
 */
const ORDER = [
  "preset",
  "accent",
  "type",
  "density",
  "motion",
  "backdrop",
  "cursor",
  "trail",
] as const;

const ALLOWED: Record<(typeof ORDER)[number], readonly string[]> = {
  preset: PRESETS.map((p) => p.id),
  accent: ACCENTS.map((a) => a.id),
  type: TYPE_OPTIONS.map((t) => t.id),
  density: DENSITY_OPTIONS.map((d) => d.id),
  motion: MOTION_OPTIONS.map((m) => m.id),
  backdrop: BACKDROP_OPTIONS.map((b) => b.id),
  cursor: CURSOR_OPTIONS.map((c) => c.id),
  trail: TRAIL_OPTIONS.map((t) => t.id),
};

/** Discards anything unrecognised rather than trusting stored or URL input. */
export function sanitize(input: unknown): StyleConfig {
  const source = (input ?? {}) as Record<string, unknown>;
  const out = { ...DEFAULT_CONFIG } as Record<string, string>;
  for (const key of ORDER) {
    const value = source[key];
    if (typeof value === "string" && ALLOWED[key].includes(value)) out[key] = value;
  }
  return out as StyleConfig;
}

export function encodeLook(config: StyleConfig): string {
  return ORDER.map((key) => config[key]).join("-");
}

export function decodeLook(value: string | null | undefined): Partial<StyleConfig> {
  if (!value) return {};
  const parts = value.split("-");
  const out: Record<string, string> = {};
  ORDER.forEach((key, i) => {
    const part = parts[i];
    if (part && ALLOWED[key].includes(part)) out[key] = part;
  });
  return out as Partial<StyleConfig>;
}

/** The attribute set CSS keys off. Shared by the provider and the no-flash script. */
export function domAttributes(config: StyleConfig): Record<string, string> {
  return {
    "data-preset": config.preset,
    "data-scheme": PRESET_SCHEME[config.preset],
    "data-accent": config.accent,
    "data-type": config.type,
    "data-density": config.density,
    "data-motion": config.motion,
    "data-backdrop": config.backdrop,
  };
}

/**
 * Runs before first paint, inlined into <head>, so a stored look never flashes
 * the default one. Kept dependency-free and defensive: any failure falls
 * through to the markup defaults.
 */
export function noFlashScript(): string {
  return `(function(){try{
var A=${JSON.stringify(ALLOWED)},O=${JSON.stringify(ORDER)},S=${JSON.stringify(PRESET_SCHEME)},D=${JSON.stringify(DEFAULT_CONFIG)};
var c={};for(var i=0;i<O.length;i++)c[O[i]]=D[O[i]];
var raw=null;try{raw=localStorage.getItem(${JSON.stringify(STORAGE_KEY)})}catch(e){}
if(raw){try{var p=JSON.parse(raw);for(var j=0;j<O.length;j++){var k=O[j];if(typeof p[k]==='string'&&A[k].indexOf(p[k])>-1)c[k]=p[k]}}catch(e){}}
var q=null;try{q=new URLSearchParams(location.search).get(${JSON.stringify(URL_KEY)})}catch(e){}
if(q){var s=q.split('-');for(var m=0;m<O.length;m++){var kk=O[m];if(s[m]&&A[kk].indexOf(s[m])>-1)c[kk]=s[m]}}
var e=document.documentElement;
e.classList.add('pv-js');
e.setAttribute('data-preset',c.preset);e.setAttribute('data-scheme',S[c.preset]);
e.setAttribute('data-accent',c.accent);e.setAttribute('data-type',c.type);
e.setAttribute('data-density',c.density);e.setAttribute('data-motion',c.motion);
e.setAttribute('data-backdrop',c.backdrop);
}catch(e){}})();`;
}
