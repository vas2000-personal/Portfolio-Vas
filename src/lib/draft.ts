/**
 * The contact form's unsent draft, kept for the life of the tab.
 *
 * A long message is the most expensive thing anyone types on this site, and a
 * reload, a crash, or a misclick on a link throws it away. So the three fields
 * a person fills are mirrored into sessionStorage as they type, and read back
 * when the form mounts.
 *
 * sessionStorage, not localStorage, on purpose. It belongs to one tab and
 * ends with it, so a message is never sitting on a shared machine the next
 * day, and a second tab starts empty rather than racing the first. The draft
 * is removed once the message is accepted, and never includes the honeypot.
 *
 * What is read back is untrusted: anything can be in storage. It is parsed
 * defensively and capped to the same lengths the inputs enforce, and anything
 * malformed is treated as no draft at all.
 */

export const DRAFT_KEY = "portfolio-vas.contact-draft.v1";

/** The same caps as the form's maxLength attributes. */
export const DRAFT_LIMITS = { name: 120, email: 200, message: 6000 } as const;

export type Draft = { name: string; email: string; message: string };

export const EMPTY_DRAFT: Draft = { name: "", email: "", message: "" };

/** True when there is nothing worth keeping. */
export function isEmptyDraft(d: Draft): boolean {
  return !d.name.trim() && !d.email.trim() && !d.message.trim();
}

/** Parses a stored draft, or returns null for anything that is not one. */
export function parseDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const rec = data as Record<string, unknown>;
  const field = (k: keyof Draft) => (typeof rec[k] === "string" ? (rec[k] as string).slice(0, DRAFT_LIMITS[k]) : "");
  const draft = { name: field("name"), email: field("email"), message: field("message") };
  return isEmptyDraft(draft) ? null : draft;
}

/** Serializes a draft for storage, or null when it should be removed. */
export function serializeDraft(d: Draft): string | null {
  if (isEmptyDraft(d)) return null;
  return JSON.stringify({
    name: d.name.slice(0, DRAFT_LIMITS.name),
    email: d.email.slice(0, DRAFT_LIMITS.email),
    message: d.message.slice(0, DRAFT_LIMITS.message),
  });
}

/** Storage can throw (disabled, private mode, quota). A draft is best effort. */
function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function loadDraft(): Draft | null {
  try {
    return parseDraft(storage()?.getItem(DRAFT_KEY) ?? null);
  } catch {
    return null;
  }
}

export function saveDraft(d: Draft): void {
  const s = storage();
  if (!s) return;
  try {
    const value = serializeDraft(d);
    if (value === null) s.removeItem(DRAFT_KEY);
    else s.setItem(DRAFT_KEY, value);
  } catch {
    // Quota or a disabled store: the form still works, it just forgets.
  }
}

export function clearDraft(): void {
  try {
    storage()?.removeItem(DRAFT_KEY);
  } catch {
    // As above.
  }
}
