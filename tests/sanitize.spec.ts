import { expect, test } from "@playwright/test";
import { render } from "@react-email/render";
import { ReplyEmail } from "../src/emails/ReplyEmail";
import { resolveStyle } from "../src/emails/theme";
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

test("a cleaned body still renders as paragraphs, a list, and a quote", async () => {
  // The regression this guards: with newlines stripped, all of this came out
  // as one flat paragraph with the Markdown markers showing.
  const message = cleanBody("Hello there.\r\n\r\n- first\r\n- second\r\n\r\n> quoted\r\n\r\nBye.");
  const html = await render(
    ReplyEmail({
      message,
      from: { name: "Test", role: "Role", site: "example.com" },
      replyTo: "me@example.com",
      sentAt: new Date(0),
      style: resolveStyle(undefined),
    }),
  );
  expect(html).toContain("<ul");
  expect((html.match(/<li/g) ?? []).length).toBe(2);
  expect(html).not.toContain("- first");
  expect(html).not.toContain("&gt; quoted");
});
