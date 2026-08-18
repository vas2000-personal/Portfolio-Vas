"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useEffectiveMotion } from "./StyleProvider";

/**
 * Fades a section in the first time it enters the viewport. Content is present
 * in the DOM from the first render either way, so nothing depends on
 * JavaScript to be readable.
 */
export function Reveal({
  children,
  className,
  id,
  as: Tag = "section",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: "section" | "div";
} & React.HTMLAttributes<HTMLElement>) {
  const motion = useEffectiveMotion();
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (motion === "off" || !("IntersectionObserver" in window)) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(true);
            io.disconnect();
          }
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);

    // If the observer never fires (short pages, odd viewports), show anyway.
    const failsafe = window.setTimeout(() => setShown(true), 1600);

    return () => {
      io.disconnect();
      window.clearTimeout(failsafe);
    };
  }, [motion]);

  // The hidden state lives in CSS behind an `html.facet-js` guard rather than
  // in an inline style. Without JavaScript the guard never matches, so the
  // page renders fully visible instead of blank.
  return (
    <Tag
      ref={ref as React.Ref<HTMLElement & HTMLDivElement>}
      id={id}
      className={className}
      data-reveal={shown ? "shown" : "pending"}
      {...rest}
    >
      {children}
    </Tag>
  );
}
