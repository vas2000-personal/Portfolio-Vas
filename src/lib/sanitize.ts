/**
 * Input cleaning for the two mail routes.
 *
 * Two different jobs, kept as two functions because mixing them up is exactly
 * the bug this file exists to prevent.
 *
 * A header field (a name that lands in a subject, a recipient, a subject line)
 * loses every control character, newlines included: a newline in a header is
 * the oldest injection there is. Resend takes JSON and encodes headers itself,
 * so this is defense in depth rather than the only thing standing there.
 *
 * A body field (the message) keeps its line breaks and tabs. The templates
 * split on blank lines for paragraphs, lists, and quotes, so stripping `\n`
 * there flattened every email into one paragraph and made the composer's
 * Markdown toolbar a no-op. CRLF and lone CR are folded to `\n` first so a
 * Windows paste reads the same as anything else.
 */

/** For values that end up in a mail header: every control character goes. */
export function cleanHeader(v: unknown): string {
  // Deliberate, and the one thing the rule exists to catch by accident:
  // these characters are the subject here, not a stray paste.
  // eslint-disable-next-line no-control-regex
  return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim() : "";
}

/** For message bodies: line breaks and tabs survive, other controls do not. */
export function cleanBody(v: unknown): string {
  if (typeof v !== "string") return "";
  return (
    v
      .replace(/\r\n?/g, "\n")
      // Everything below 0x20 except tab (0x09) and line feed (0x0a), plus DEL.
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ")
      // Trailing whitespace only. Leading indentation is meaningful: it is
      // how a nested list item is written. trimEnd() rather than /\s+$/: the
      // regex retries from every whitespace position when something follows
      // the run, which is quadratic on input anyone can send. Same character
      // set, linear time.
      .trimEnd()
      .replace(/^\n+/, "")
  );
}
