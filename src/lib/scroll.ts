/**
 * Moves to an on-page section without touching the URL.
 *
 * The address bar stays clean until there is a second page to route to. When
 * one exists it should be a real route, not a fragment.
 */
export function scrollToSection(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;

  // No behaviour argument: this defers to the CSS `scroll-behavior`, which the
  // motion setting already controls.
  el.scrollIntoView();

  // Keyboard and screen-reader users need focus to follow the scroll, or the
  // next Tab continues from wherever they were.
  el.focus({ preventScroll: true });
}
