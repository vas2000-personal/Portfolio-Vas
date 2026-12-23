/** @jsxImportSource react */
import type { CSSProperties, ReactNode } from "react";
import { Img, Link, Text } from "@react-email/components";
import type { Resolved } from "./theme";

/**
 * A deliberately small Markdown subset, rendered straight to elements.
 *
 * Not a parser library, and not HTML. Every branch returns React nodes, so
 * there is no point at which a string of markup is assembled and injected. The
 * message comes from whoever is composing, and an email that arrives looking
 * like it came from this domain is a good enough phishing vector that "we
 * trust the author" is not a reason to allow raw HTML through.
 *
 * What is supported is exactly what the composer's toolbar can produce.
 * Anything else stays as the literal characters that were typed, which is the
 * right failure: a stray asterisk is a stray asterisk, not a swallowed line.
 *
 *   **bold**  *italic*  __underline__  `code`  [text](url)  ![alt](url)
 *   - bullets, indented with two spaces      > quote      # and ## headings
 *
 * `__` is underline here rather than Markdown's second spelling of bold,
 * because a mail client has no other way to reach underline and the toolbar is
 * what writes it.
 */

/** Schemes a link may use. Anything else renders as its own text. */
const SAFE = /^(https?:|mailto:)/i;
/** Images must be fetchable by a mail client, so only remote http(s). */
const SAFE_IMG = /^https?:/i;

type Ctx = Resolved;

function inline(text: string, ctx: Ctx, keyBase: string): ReactNode[] {
  const { c, accent, mono } = ctx;
  // Ordered by precedence: code first so its contents are never re-formatted,
  // bold before italic so ** is not read as two separate emphases.
  const token =
    /(`[^`\n]+`)|(!\[[^\]\n]*\]\([^)\s]+\))|(\[[^\]\n]+\]\([^)\s]+\))|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|((?<![\w*])\*[^*\n]+\*(?![\w*]))/g;

  const out: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = token.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const raw = match[0];
    const key = `${keyBase}-${i++}`;

    if (raw.startsWith("`")) {
      out.push(
        <span
          key={key}
          style={{
            fontFamily: mono,
            fontSize: "0.92em",
            color: c.strong,
            backgroundColor: c.raised,
            padding: "1px 5px",
            borderRadius: "3px",
          }}
        >
          {raw.slice(1, -1)}
        </span>,
      );
    } else if (raw.startsWith("![")) {
      const split = raw.indexOf("](");
      const alt = raw.slice(2, split);
      const src = raw.slice(split + 2, -1);
      out.push(
        SAFE_IMG.test(src) ? (
          <Img
            key={key}
            src={src}
            alt={alt}
            // Every client caps the width of the body anyway, and most block
            // images until the reader asks for them, so alt text is the thing
            // most likely to actually be read.
            style={{ maxWidth: "100%", height: "auto", display: "block", borderRadius: "4px" }}
          />
        ) : (
          raw
        ),
      );
    } else if (raw.startsWith("[")) {
      const split = raw.indexOf("](");
      const label = raw.slice(1, split);
      const href = raw.slice(split + 2, -1);
      out.push(
        SAFE.test(href) ? (
          <Link key={key} href={href} style={{ color: accent, textDecoration: "underline" }}>
            {label}
          </Link>
        ) : (
          // Not a scheme worth following. Shown as written rather than dropped,
          // so nothing silently disappears from a message someone wrote.
          raw
        ),
      );
    } else if (raw.startsWith("**")) {
      out.push(
        <strong key={key} style={{ color: c.strong, fontWeight: 700 }}>
          {raw.slice(2, -2)}
        </strong>,
      );
    } else if (raw.startsWith("__")) {
      out.push(
        <span key={key} style={{ textDecoration: "underline" }}>
          {raw.slice(2, -2)}
        </span>,
      );
    } else {
      out.push(<em key={key}>{raw.slice(1, -1)}</em>);
    }
    last = match.index + raw.length;
  }

  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Splits on blank lines, then reads each block's own leading marker. */
export function renderMarkdown(message: string, ctx: Ctx): ReactNode[] {
  const { c, accent, font, px } = ctx;

  const body: CSSProperties = {
    fontFamily: font.body,
    color: c.text,
    fontSize: px(16.5),
    lineHeight: 1.68,
    margin: `0 0 ${px(16)}`,
  };

  return message
    .split(/\n{2,}/)
    .map((block) => block.trimEnd())
    .filter((block) => block.trim())
    .map((block, b) => {
      const lines = block.split("\n");

      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
        return (
          <ul key={b} style={{ ...body, paddingLeft: "22px" }}>
            {lines.map((line, i) => {
              // Indentation renders as padding on the item rather than as a
              // nested <ul>. Nesting is where mail clients disagree most, and
              // the result on screen is the same.
              const depth = Math.min(3, Math.floor((/^\s*/.exec(line)?.[0].length ?? 0) / 2));
              return (
                <li
                  key={i}
                  style={{ marginBottom: px(6), paddingLeft: depth ? `${depth * 20}px` : undefined }}
                >
                  {inline(line.replace(/^\s*[-*]\s+/, ""), ctx, `${b}-${i}`)}
                </li>
              );
            })}
          </ul>
        );
      }

      if (lines.every((l) => /^\s*>\s?/.test(l))) {
        return (
          <Text
            key={b}
            style={{
              ...body,
              // A left rule rather than an indent: the border is the one thing
              // every client renders the same way.
              borderLeft: `3px solid ${accent}`,
              paddingLeft: px(14),
              color: c.muted,
              // The lines are joined with newlines, which HTML collapses to
              // spaces without this, the same as the paragraph branch below.
              whiteSpace: "pre-wrap",
            }}
          >
            {inline(lines.map((l) => l.replace(/^\s*>\s?/, "")).join("\n"), ctx, `q${b}`)}
          </Text>
        );
      }

      const heading = /^(#{1,3})\s+(.*)$/.exec(lines[0]);
      if (heading && lines.length === 1) {
        const sizes = [22, 18.5, 16.5];
        return (
          <Text
            key={b}
            style={{
              fontFamily: font.display,
              color: c.strong,
              fontSize: px(sizes[heading[1].length - 1]),
              fontWeight: 700,
              letterSpacing: "-0.015em",
              lineHeight: 1.3,
              margin: `${px(22)} 0 ${px(10)}`,
            }}
          >
            {inline(heading[2], ctx, `h${b}`)}
          </Text>
        );
      }

      return (
        <Text key={b} style={{ ...body, whiteSpace: "pre-wrap" }}>
          {inline(block, ctx, `p${b}`)}
        </Text>
      );
    });
}
