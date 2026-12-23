import { expect, test } from "@playwright/test";
import { cleanBody, cleanHeader } from "../src/lib/sanitize";

/**
 * The mail routes clean header fields and message bodies differently. A header
 * must never carry a line break; a body must, because the templates split on
 * blank lines for paragraphs, lists, and quotes.
 */

test("a header field loses every control character, newlines included", () => {
  expect(cleanHeader("Dana\r\nBcc: x@evil.com")).toBe("Dana  Bcc: x@evil.com");
  expect(cleanHeader("a\tb\u0000c\u007f")).toBe("a b c");
  expect(cleanHeader("  padded  ")).toBe("padded");
});

test("a body keeps its line breaks and tabs", () => {
  expect(cleanBody("one\n\ntwo\n- a\n\t- b")).toBe("one\n\ntwo\n- a\n\t- b");
});

test("a body folds CRLF and lone CR to LF", () => {
  expect(cleanBody("one\r\n\r\ntwo\rthree")).toBe("one\n\ntwo\nthree");
});

test("a body drops other control characters", () => {
  expect(cleanBody("a\u0000b\u0007c\u001bd\u007fe")).toBe("a b c d e");
});

test("a body keeps leading indentation but drops surrounding blank space", () => {
  // Indentation is how a nested list item is written.
  expect(cleanBody("\n\n  - nested\n\n  ")).toBe("  - nested");
  expect(cleanBody("   \n \t ")).toBe("");
});

test("non-strings become empty", () => {
  for (const v of [undefined, null, 42, {}, ["x"]]) {
    expect(cleanHeader(v)).toBe("");
    expect(cleanBody(v)).toBe("");
  }
});

test("a cleaned body still splits into the blocks the templates render", () => {
  // The regression this guards: with newlines stripped, all of this came out
  // as one flat paragraph with the Markdown markers showing. The templates
  // (src/emails/markdown.tsx, ContactEmail.tsx) split on blank lines and then
  // on single newlines, so that is what is asserted here. Rendering the
  // template itself is not possible from this runner: Playwright compiles TSX
  // for component testing, which React's server renderer rejects.
  const message = cleanBody("Hello there.\r\n\r\n- first\r\n- second\r\n\r\n> quoted\r\n\r\nBye.");
  const blocks = message.split(/\n{2,}/).map((b) => b.split("\n"));
  expect(blocks).toEqual([["Hello there."], ["- first", "- second"], ["> quoted"], ["Bye."]]);
});

test("trailing-whitespace removal stays linear on hostile input", () => {
  // A long run of whitespace that is not trailing, because one character
  // follows it, made a `\s+$` regex retry from every position: quadratic, and
  // seconds of CPU at a few hundred thousand characters.
  const hostile = " ".repeat(200_000) + "x";
  const started = Date.now();
  expect(cleanBody(hostile)).toBe(hostile);
  expect(cleanBody(" \t".repeat(100_000) + "x\n \t ")).toBe(" \t".repeat(100_000) + "x");
  expect(Date.now() - started).toBeLessThan(200);
});
