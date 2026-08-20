"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_CONFIG,
  PRESETS,
  PRESET_SCHEME,
  STORAGE_KEY,
  URL_KEY,
  decodeLook,
  domAttributes,
  encodeLook,
  sanitize,
  type PresetId,
  type Scheme,
  type StyleConfig,
} from "@/lib/style-config";

type StyleContextValue = {
  config: StyleConfig;
  scheme: Scheme;
  /** True once the stored look has been read. Panels wait for it. */
  ready: boolean;
  set: <K extends keyof StyleConfig>(key: K, value: StyleConfig[K]) => void;
  /** Switching preset also adopts that preset's palette, type, and backdrop. */
  setPreset: (preset: PresetId) => void;
  reset: () => void;
  look: string;
};

const StyleContext = createContext<StyleContextValue | null>(null);

function readInitial(): StyleConfig {
  let stored: unknown = {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) stored = JSON.parse(raw);
  } catch {
    stored = {};
  }

  let fromUrl: Partial<StyleConfig> = {};
  try {
    fromUrl = decodeLook(new URLSearchParams(window.location.search).get(URL_KEY));
  } catch {
    fromUrl = {};
  }

  return sanitize({ ...DEFAULT_CONFIG, ...(stored as object), ...fromUrl });
}

/**
 * `?look=` is transport, not state. Once the look it carries has been applied
 * and stored, the parameter has done its job, so it comes back out of the
 * address bar. replaceState keeps it out of the back button too.
 */
function stripLookParam(): void {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(URL_KEY)) return;
    url.searchParams.delete(URL_KEY);
    // .toString(), not .size: that property is Safari 17 and later, and where
    // it is missing it reads as falsy, which would drop every other parameter
    // on the URL along with this one.
    const rest = url.searchParams.toString();
    const clean = url.pathname + (rest ? `?${rest}` : "") + url.hash;
    window.history.replaceState(window.history.state, "", clean);
  } catch {
    // A malformed URL is not worth failing the page over.
  }
}

export function StyleProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<StyleConfig>(DEFAULT_CONFIG);
  const [ready, setReady] = useState(false);

  // The inline no-flash script has already written the correct attributes.
  // Mirror them into React state before this component starts driving the DOM,
  // otherwise the first commit would stomp the stored look with defaults.
  useEffect(() => {
    setConfig(readInitial());
    setReady(true);
    stripLookParam();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    for (const [attr, value] of Object.entries(domAttributes(config))) {
      root.setAttribute(attr, value);
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Private browsing or a full quota. The look still applies this session.
    }
  }, [config, ready]);

  const set = useCallback<StyleContextValue["set"]>((key, value) => {
    setConfig((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
  }, []);

  const setPreset = useCallback((preset: PresetId) => {
    setConfig((prev) => {
      if (prev.preset === preset) return prev;
      const def = PRESETS.find((p) => p.id === preset);
      if (!def) return prev;
      // Density and motion are accessibility preferences, not design choices,
      // so they survive a preset change.
      return { ...prev, preset, ...def.defaults };
    });
  }, []);

  const reset = useCallback(() => setConfig(DEFAULT_CONFIG), []);

  const value = useMemo<StyleContextValue>(
    () => ({
      config,
      scheme: PRESET_SCHEME[config.preset],
      ready,
      set,
      setPreset,
      reset,
      look: encodeLook(config),
    }),
    [config, ready, set, setPreset, reset],
  );

  return <StyleContext.Provider value={value}>{children}</StyleContext.Provider>;
}

export function useStyle(): StyleContextValue {
  const ctx = useContext(StyleContext);
  if (!ctx) throw new Error("useStyle must be used inside <StyleProvider>");
  return ctx;
}

/**
 * Resolves the effective motion level, folding in the OS preference so
 * "Full" never overrides someone who asked their system for less movement.
 */
export function useEffectiveMotion(): "full" | "reduced" | "off" {
  const { config } = useStyle();
  const [systemReduced, setSystemReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (config.motion === "off") return "off";
  if (systemReduced) return "reduced";
  return config.motion;
}
