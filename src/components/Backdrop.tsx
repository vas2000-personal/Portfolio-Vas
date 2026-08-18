"use client";

import { useEffect, useRef } from "react";
import { analogousPalette, hsla, parseRgbTriplet, rgbToHsl, type Hsl } from "@/lib/color";
import { useEffectiveMotion, useStyle } from "./StyleProvider";
import styles from "./Backdrop.module.css";

type Point = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tone: number;
  /** Eased pull offset from the drift position, so gravity lags and springs back. */
  ox: number;
  oy: number;
};

const COUNT = 46;
const LINK_DIST = 0.155;
const POINTER_DIST = 0.21;

/**
 * The gravity well is an annulus, not a disc. Points further out than
 * `GRAVITY_OUTER` are untouched; points already inside `GRAVITY_INNER` are left
 * alone, and no point is ever pulled across that inner edge — the cursor keeps
 * a clearance ring around itself instead of collapsing the field onto a dot.
 * Measured in viewport-height units so the well stays circular on wide screens.
 */
const GRAVITY_OUTER = 0.26;
const GRAVITY_INNER = 0.075;
/** Furthest a point will travel from its drift position at full pull. */
const GRAVITY_REACH = 0.06;
/** Per-frame easing toward the pull target: low enough to read as attraction. */
const GRAVITY_EASE = 0.07;

/**
 * The pointer-reactive point network, coloured from the live accent.
 *
 * Every point is assigned a hue from an analogous spread around the accent, and
 * each link is drawn as a gradient between its two endpoints' hues, so the
 * field shifts colour across itself instead of sitting at one flat tint. Change
 * the accent and the whole backdrop follows.
 */
export function Backdrop() {
  const { config } = useStyle();
  const motion = useEffectiveMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<Point[] | null>(null);

  const animated = motion === "full";

  useEffect(() => {
    if (config.backdrop !== "network" || motion === "off") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rootStyle = getComputedStyle(document.documentElement);
    const accent = rgbToHsl(
      parseRgbTriplet(rootStyle.getPropertyValue("--accent-rgb"), [103, 232, 249]),
    );
    const palette: Hsl[] = analogousPalette(accent);
    const isDark = document.documentElement.dataset.scheme !== "light";

    // Light backgrounds need less ink to read as the same strength.
    const linkAlpha = isDark ? 0.34 : 0.24;
    const nodeAlpha = isDark ? 0.85 : 0.6;
    const pointerAlpha = isDark ? 0.62 : 0.45;

    if (!pointsRef.current) {
      pointsRef.current = Array.from({ length: COUNT }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.0006,
        vy: (Math.random() - 0.5) * 0.0006,
        // Stable per point, so a point keeps its hue as it drifts.
        tone: i % palette.length,
        ox: 0,
        oy: 0,
      }));
    }
    const points = pointsRef.current;

    let pointer: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
    };
    const onLeave = () => {
      pointer = null;
    };
    if (animated) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerleave", onLeave);
    }

    let raf = 0;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(rect.width * dpr);
      const h = Math.floor(rect.height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      if (animated) {
        for (const p of points) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > 1) p.vx *= -1;
          if (p.y < 0 || p.y > 1) p.vy *= -1;
        }
      }

      const mx = pointer ? (pointer.x - rect.left) / rect.width : null;
      const my = pointer ? (pointer.y - rect.top) / rect.height : null;

      // Normalised coordinates squash x on wide viewports; correcting by aspect
      // keeps the well a circle on screen rather than an ellipse.
      const aspect = rect.width / rect.height;

      for (const p of points) {
        let targetOx = 0;
        let targetOy = 0;

        if (mx !== null && my !== null) {
          const dx = (mx - p.x) * aspect;
          const dy = my - p.y;
          const d = Math.hypot(dx, dy);

          if (d > GRAVITY_INNER && d < GRAVITY_OUTER) {
            // Strongest at the inner edge, fading to nothing at the outer one.
            const t = (GRAVITY_OUTER - d) / (GRAVITY_OUTER - GRAVITY_INNER);
            const strength = t * t * (3 - 2 * t); // smoothstep
            // Never let the pull carry a point past the inner circle.
            const travel = Math.min(GRAVITY_REACH * strength, d - GRAVITY_INNER);
            targetOx = (dx / d) * travel / aspect;
            targetOy = (dy / d) * travel;
          }
        }

        // Easing both ways: points slide in behind the cursor and drift home
        // once it moves on.
        p.ox += (targetOx - p.ox) * GRAVITY_EASE;
        p.oy += (targetOy - p.oy) * GRAVITY_EASE;
      }

      // Drawing reads the pulled position; drift and gravity stay separate so
      // the field never accumulates displacement.
      const px = (p: Point) => p.x + p.ox;
      const py = (p: Point) => p.y + p.oy;

      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = dpr;

      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const a = points[i];
          const b = points[j];
          const d = Math.hypot(px(a) - px(b), py(a) - py(b));
          if (d >= LINK_DIST) continue;

          const strength = 1 - d / LINK_DIST;
          const ax = px(a) * w;
          const ay = py(a) * h;
          const bx = px(b) * w;
          const by = py(b) * h;

          // A gradient between the two endpoints' hues: the link belongs to
          // both points rather than picking a winner.
          const gradient = ctx.createLinearGradient(ax, ay, bx, by);
          gradient.addColorStop(0, hsla(palette[a.tone], linkAlpha * strength));
          gradient.addColorStop(1, hsla(palette[b.tone], linkAlpha * strength));
          ctx.strokeStyle = gradient;

          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }

      if (mx !== null && my !== null) {
        for (const p of points) {
          const d = Math.hypot(px(p) - mx, py(p) - my);
          if (d >= POINTER_DIST) continue;
          const strength = 1 - d / POINTER_DIST;
          ctx.strokeStyle = hsla(palette[p.tone], pointerAlpha * strength);
          ctx.beginPath();
          ctx.moveTo(px(p) * w, py(p) * h);
          ctx.lineTo(mx * w, my * h);
          ctx.stroke();
        }
      }

      for (const p of points) {
        // Points near the pointer brighten and swell, so the cursor reads as
        // energising the field rather than just drawing lines to it.
        let lift = 0;
        if (mx !== null && my !== null) {
          const d = Math.hypot(px(p) - mx, py(p) - my);
          if (d < POINTER_DIST) lift = 1 - d / POINTER_DIST;
        }
        ctx.fillStyle = hsla(palette[p.tone], Math.min(1, nodeAlpha * (0.7 + lift * 0.6)));
        ctx.beginPath();
        ctx.arc(px(p) * w, py(p) * h, (1.35 + lift * 1.5) * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (animated) {
      const loop = () => {
        draw();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else {
      // A single still frame: the texture without the movement.
      draw();
    }

    const onResize = () => draw();
    window.addEventListener("resize", onResize);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
    // Redrawn whenever the palette changes so the field matches the new theme.
  }, [config.backdrop, config.preset, config.accent, animated, motion]);

  if (config.backdrop === "none") return null;
  if (config.backdrop === "grid") return <div className={styles.grid} aria-hidden="true" data-print-hide />;
  if (motion === "off") return null;

  return <canvas ref={canvasRef} className={styles.layer} aria-hidden="true" data-print-hide />;
}
