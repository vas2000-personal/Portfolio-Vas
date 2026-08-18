"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { useStyle } from "./StyleProvider";
import {
  ACCENTS,
  BACKDROP_OPTIONS,
  CURSOR_OPTIONS,
  DENSITY_OPTIONS,
  MOTION_OPTIONS,
  PRESETS,
  TRAIL_OPTIONS,
  TYPE_OPTIONS,
  URL_KEY,
} from "@/lib/style-config";
import styles from "./StyleSwitcher.module.css";

export function StyleSwitcher() {
  const { config, scheme, ready, set, setPreset, reset, look } = useStyle();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualUrl, setManualUrl] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const copyLook = useCallback(async () => {
    const url = new URL(window.location.href);
    url.searchParams.set(URL_KEY, look);
    const href = url.toString();
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      setManualUrl(null);
    } catch {
      // Clipboard blocked, by permissions or an insecure origin. Show the link
      // to copy by hand. It deliberately does not go into the address bar: the
      // parameter is transport, and a shared look is stripped on arrival.
      setManualUrl(href);
    }
  }, [look]);

  const activeType = TYPE_OPTIONS.find((t) => t.id === config.type);
  const activeMotion = MOTION_OPTIONS.find((m) => m.id === config.motion);
  const activeCursor = CURSOR_OPTIONS.find((c) => c.id === config.cursor);
  const activeTrail = TRAIL_OPTIONS.find((t) => t.id === config.trail);

  return (
    <div className={styles.dock} data-print-hide>
      {open && ready && (
        <div
          ref={panelRef}
          className={`${styles.panel} facet-quiet-scroll`}
          role="dialog"
          aria-label="Appearance settings"
          id="facet-style-panel"
        >
          <div className={styles.panelHead}>
            <span className={styles.panelTitle}>Appearance</span>
            <button
              type="button"
              className={styles.close}
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close appearance settings"
            >
              <Icon name="close" size={15} />
            </button>
          </div>

          <div className={styles.group}>
            <span className={styles.groupLabel} id="facet-preset-label">
              Style
            </span>
            <div className={styles.presetGrid} role="group" aria-labelledby="facet-preset-label">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={styles.preset}
                  aria-pressed={config.preset === p.id}
                  onClick={() => setPreset(p.id)}
                  title={p.blurb}
                >
                  <span className={styles.presetSwatch} aria-hidden="true">
                    <span style={{ background: p.swatch[0] }} />
                    <span style={{ background: p.swatch[1] }} />
                  </span>
                  <span className={styles.presetName}>{p.label}</span>
                </button>
              ))}
            </div>
            <p className={styles.hint}>
              Switching style adopts its palette, type, and backdrop. Density and motion stay put.
            </p>
          </div>

          <div className={styles.group}>
            <span className={styles.groupLabel} id="facet-accent-label">
              Accent
            </span>
            <div className={styles.dots} role="group" aria-labelledby="facet-accent-label">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={styles.dot}
                  aria-pressed={config.accent === a.id}
                  aria-label={a.label}
                  title={a.label}
                  onClick={() => set("accent", a.id)}
                >
                  <span style={{ background: a.dot[scheme] }} />
                </button>
              ))}
            </div>
          </div>

          <div className={styles.group}>
            <span className={styles.groupLabel} id="facet-type-label">
              Type
            </span>
            <div className={styles.chips} role="group" aria-labelledby="facet-type-label">
              {TYPE_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={config.type === t.id}
                  onClick={() => set("type", t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {activeType && <p className={styles.hint}>{activeType.hint}</p>}
          </div>

          <div className={styles.group}>
            <span className={styles.groupLabel} id="facet-density-label">
              Density
            </span>
            <div className={styles.chips} role="group" aria-labelledby="facet-density-label">
              {DENSITY_OPTIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={config.density === d.id}
                  onClick={() => set("density", d.id)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.group}>
            <span className={styles.groupLabel} id="facet-motion-label">
              Motion
            </span>
            <div className={styles.chips} role="group" aria-labelledby="facet-motion-label">
              {MOTION_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={config.motion === m.id}
                  onClick={() => set("motion", m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {activeMotion && <p className={styles.hint}>{activeMotion.hint}</p>}
          </div>

          <div className={styles.group}>
            <span className={styles.groupLabel} id="facet-backdrop-label">
              Backdrop
            </span>
            <div className={styles.chips} role="group" aria-labelledby="facet-backdrop-label">
              {BACKDROP_OPTIONS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={config.backdrop === b.id}
                  onClick={() => set("backdrop", b.id)}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.group}>
            <span className={styles.groupLabel} id="facet-cursor-label">
              Cursor
            </span>
            <div className={styles.chips} role="group" aria-labelledby="facet-cursor-label">
              {CURSOR_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={styles.chip}
                  aria-pressed={config.cursor === c.id}
                  onClick={() => set("cursor", c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            {activeCursor && <p className={styles.hint}>{activeCursor.hint}</p>}
          </div>

          {config.cursor !== "native" && (
            <div className={styles.group}>
              <span className={styles.groupLabel} id="facet-trail-label">
                Cursor motion
              </span>
              <div className={styles.chips} role="group" aria-labelledby="facet-trail-label">
                {TRAIL_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={styles.chip}
                    aria-pressed={config.trail === t.id}
                    onClick={() => set("trail", t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {activeTrail && <p className={styles.hint}>{activeTrail.hint}</p>}
            </div>
          )}

          <div className={styles.footerRow}>
            <button type="button" className={styles.action} onClick={copyLook}>
              <Icon name={copied ? "check" : "link"} size={14} />
              {copied ? "copied" : "copy this look"}
            </button>
            <button type="button" className={styles.action} onClick={reset}>
              reset
            </button>
          </div>

          {manualUrl && (
            <input
              className={styles.manualUrl}
              type="text"
              readOnly
              value={manualUrl}
              aria-label="Link to this look, copy it manually"
              onFocus={(e) => e.currentTarget.select()}
              ref={(el) => el?.select()}
            />
          )}
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="facet-style-panel"
      >
        <span className={styles.triggerDot} aria-hidden="true" />
        <Icon name="sliders" size={15} />
        <span>{open ? "close" : "restyle"}</span>
      </button>
    </div>
  );
}
