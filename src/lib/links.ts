/**
 * Whether following a link takes you off this page, and what to render if so.
 *
 * The rule lived inline in three components as `href.startsWith("http")`, and
 * it had already drifted from what it meant: the resume is a PDF served from
 * this origin, so it failed that test and opened over the site, replacing the
 * page someone was reading with a document viewer. One implementation, so the
 * next asset added cannot miss the same way.
 *
 * The question is not "is it another origin", it is "does this replace the
 * page". A PDF on this domain does. A mailto: does not: it hands off to a mail
 * client, and a new tab would only leave an empty one behind.
 */

/** Anything served from here that is not the page itself. */
const ASSET = /\.(pdf|zip|docx?|pptx?|xlsx?|csv|txt)$/i;

export function leavesPage(href: string): boolean {
  if (/^https?:\/\//i.test(href)) return true;
  if (/^(mailto:|tel:|sms:)/i.test(href)) return false;
  return ASSET.test(href.split(/[?#]/)[0]);
}

/**
 * Spread onto an anchor. `noopener` is the one that matters: without it the
 * opened page gets a handle on this one through `window.opener` and can
 * navigate it. `noreferrer` implies it, and covers browsers old enough not to
 * default it.
 */
export function newTab(href: string) {
  return leavesPage(href)
    ? ({ target: "_blank", rel: "noreferrer noopener" } as const)
    : ({} as const);
}

/**
 * Appends the warning a sighted visitor gets for free.
 *
 * A new tab moves you somewhere the back button will not return from, and
 * without this a screen reader announces the link identically either way.
 * Composed here rather than written into the content file so it cannot fall
 * out of step with the attribute above: both read the same predicate.
 */
export function newTabLabel(label: string, href: string): string {
  return leavesPage(href) ? `${label}, opens in a new tab` : label;
}
