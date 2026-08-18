"use client";

import { useEffect, useRef, useState } from "react";
import { useEffectiveMotion, useStyle } from "./StyleProvider";
import styles from "./Cursor.module.css";

const TEXT_FIELD = "input, textarea, [contenteditable='true']";
const BUTTON = 'button, [role="button"], summary, label[for], select';

/**
 * Whether this exact element renders text of its own.
 *
 * An enumerated tag list misses too much: half the small print on this page
 * lives in divs and spans, and the pointer targets whichever element is
 * innermost, so a list of block tags leaves gaps right where the words are.
 * Asking the element whether it holds a non-empty text node has no such gaps.
 */
function rendersText(el: Element): boolean {
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "") return true;
  }
  return false;
}

/** How much of the gap the ring closes per frame. Lower trails further behind. */
const EASE = 0.2;

type CursorState = "default" | "text" | "interactive" | "external";
type Resolved = { state: CursorState; label: string };

/** Names where a link goes, for links that leave the page. */
function resolveLink(link: Element): Resolved {
  const href = link.getAttribute("href") ?? "";

  if (href.startsWith("mailto:")) return { state: "external", label: "email" };
  if (/\.pdf(\?|#|$)/i.test(href)) return { state: "external", label: "pdf" };

  if (/^https?:/i.test(href)) {
    try {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) {
        // "github.com" reads better as "github" on a cursor.
        return { state: "external", label: url.hostname.replace(/^www\./, "").split(".")[0] };
      }
    } catch {
      // A malformed href is just a link.
    }
  }
  return { state: "interactive", label: "" };
}

/**
 * Works out what the pointer is actually over. Order matters: a link wrapping a
 * paragraph is a link, not prose, and a text field inside a label is a field.
 */
function resolve(el: Element): Resolved {
  if (el.closest(TEXT_FIELD)) return { state: "text", label: "" };

  const link = el.closest("a[href]");
  if (link) return resolveLink(link);

  if (el.closest(BUTTON)) return { state: "interactive", label: "" };

  // Text the visitor could actually select. Anything opted out of selection is
  // furniture, not content.
  if (rendersText(el) && getComputedStyle(el).userSelect !== "none") {
    return { state: "text", label: "" };
  }

  return { state: "default", label: "" };
}

/**
 * A cursor drawn in the page.
 *
 * Hiding the native cursor is a real risk: if this ever fails to draw, the
 * pointer is simply gone. So the class that hides it is added by this component
 * after it mounts and removed when it unmounts, and it never activates without
 * a fine pointer. No JavaScript, a touch screen, or motion off all keep the
 * ordinary cursor.
 *
 * It also has to replace what the native cursor communicated, not just look
 * like something. Text gets an I-beam, controls get a target, links that leave
 * the page say where they go.
 */
export function Cursor() {
  const motion = useEffectiveMotion();
  const { config } = useStyle();
  const [finePointer, setFinePointer] = useState(false);
  const enabled = finePointer && config.cursor !== "native" && motion !== "off";

  // Survives effect re-runs, so changing a cursor option never blanks it.
  const pointerRef = useRef({
    x: 0,
    y: 0,
    seen: false,
  });
  const layerRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  // A coarse pointer has no cursor to replace.
  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const update = () => setFinePointer(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const layer = layerRef.current;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!layer || !dot || !ring || !label) return;

    const root = document.documentElement;
    root.classList.add("facet-cursor");

    // Pointer state lives in a ref, not in this closure. Changing a cursor
    // option re-runs this effect, and a local `seen` would reset to false and
    // blank the cursor until the next mouse move, which reads as the cursor
    // vanishing the moment you click something in the panel.
    const pointer = pointerRef.current;
    let ringX = pointer.x;
    let ringY = pointer.y;
    layer.dataset.visible = pointer.seen ? "true" : "false";

    // Reduced motion drops the trailing lag regardless of the setting: a ring
    // chasing the pointer is exactly the kind of movement it asks to avoid.
    const ease = motion === "full" && config.trail === "trail" ? EASE : 1;

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!pointer.seen) {
        pointer.seen = true;
        ringX = pointer.x;
        ringY = pointer.y;
      }
      layer.dataset.visible = "true";
    };

    const applyFor = (el: Element | null) => {
      if (!el || typeof el.closest !== "function") return;
      const next = resolve(el);
      if (layer.dataset.state !== next.state) layer.dataset.state = next.state;
      if (label.textContent !== next.label) label.textContent = next.label;
    };

    const onOver = (e: PointerEvent) => applyFor(e.target as Element | null);

    // Scrolling moves content under a stationary pointer, and that fires no
    // pointer event. Without this the cursor keeps whatever state it had when
    // the wheel started, which is wrong the moment anything scrolls past.
    let scrollRaf = 0;
    const onScroll = () => {
      if (scrollRaf || !pointer.seen) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        applyFor(document.elementFromPoint(pointer.x, pointer.y));
      });
    };

    // A press is proof the pointer is in the window and exactly where. Adopt the
    // position and force visibility, so no amount of re-rendering or event
    // weirdness around a click can leave the cursor hidden.
    const onDown = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.seen = true;
      layer.dataset.visible = "true";
      layer.dataset.pressed = "true";
    };
    const onUp = () => {
      layer.dataset.pressed = "false";
      layer.dataset.visible = "true";
    };
    const show = () => {
      if (pointer.seen) layer.dataset.visible = "true";
    };
    const hide = () => {
      layer.dataset.visible = "false";
      // A pointerup can be missed while the window is unfocused, which would
      // otherwise leave the cursor stuck in its pressed state.
      layer.dataset.pressed = "false";
    };
    // A null relatedTarget alone is not enough to conclude the pointer left the
    // window: clicking a control re-renders it, and the DOM churn fires mouseout
    // with no related target while the pointer is still sitting right there.
    // That is what made the cursor vanish on click. Confirm against the viewport
    // bounds before hiding anything.
    const onOut = (e: MouseEvent) => {
      if (e.relatedTarget) return;
      const outside =
        e.clientX <= 0 ||
        e.clientY <= 0 ||
        e.clientX >= window.innerWidth ||
        e.clientY >= window.innerHeight;
      if (outside) hide();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseout", onOut);
    document.addEventListener("mouseover", show);
    // The pointer can also leave via a tab switch or a native dialog, and come
    // back the same way.
    window.addEventListener("blur", hide);
    window.addEventListener("focus", show);
    // Capture, so inner scroll containers are caught as well as the page.
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });

    let raf = 0;
    const loop = () => {
      ringX += (pointer.x - ringX) * ease;
      ringY += (pointer.y - ringY) * ease;
      dot.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      label.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      root.classList.remove("facet-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseout", onOut);
      document.removeEventListener("mouseover", show);
      window.removeEventListener("blur", hide);
      window.removeEventListener("focus", show);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [enabled, motion, config.trail]);

  if (!enabled) return null;

  return (
    <div
      ref={layerRef}
      className={styles.layer}
      data-state="default"
      data-variant={config.cursor}
      // Rendered from the ref rather than hard-coded, so a re-render caused by
      // changing a cursor option cannot paint the cursor back out of existence.
      data-visible={pointerRef.current.seen ? "true" : "false"}
      aria-hidden="true"
      data-print-hide
    >
      <div ref={ringRef} className={styles.ring} />
      <div ref={dotRef} className={styles.dot} />
      <span ref={labelRef} className={styles.label} />
    </div>
  );
}
