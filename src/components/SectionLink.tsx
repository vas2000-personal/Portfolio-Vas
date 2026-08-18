"use client";

import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { scrollToSection } from "@/lib/scroll";

type Props = {
  to: string;
  children: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">;

/**
 * An in-page link that scrolls without leaving a fragment in the URL.
 *
 * It keeps a real `href`, so it stays a link: focusable, announced as one, and
 * still openable in a new tab. Modified clicks are left to the browser, which
 * is the one case where the fragment genuinely is the destination.
 */
export function SectionLink({ to, children, onClick, ...rest }: Props) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

    e.preventDefault();
    scrollToSection(to);
  };

  return (
    <a href={`#${to}`} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
