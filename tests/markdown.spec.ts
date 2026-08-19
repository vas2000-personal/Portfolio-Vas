import { expect, test } from "@playwright/test";
import { applyAction } from "../src/components/MarkdownBar";

/**
 * The toolbar writes syntax; the email renders it. These check the pair agrees,
 * because a toolbar that emits something the template cannot read is worse than
 * no toolbar: the markers arrive literally and only the recipient finds out.
 */

const bold = { label: "B", hint: "Bold", wrap: ["**", "**"] as [string, string], placeholder: "bold", group: "text" as const };
const bullet = { label: "•", hint: "List", linePrefix: "- ", placeholder: "item", group: "block" as const };
const indent = { label: "→", hint: "Indent", indent: 1 as const, placeholder: "item", group: "block" as const };
const outdent = { label: "←", hint: "Outdent", indent: -1 as const, placeholder: "item", group: "block" as const };
const link = { label: "Link", hint: "Link", wrap: ["[", "]({})"] as [string, string], prompt: "x", placeholder: "text", group: "insert" as const };

test("wrapping selects the text, not the syntax", () => {
  // So typing immediately after replaces the word rather than eating the markers.
  const r = applyAction("hello world", 6, 11, bold);
  expect(r.value).toBe("hello **world**");
  expect(r.value.slice(r.start, r.end)).toBe("world");
});

test("wrapping an empty selection leaves a placeholder selected", () => {
  const r = applyAction("", 0, 0, bold);
  expect(r.value).toBe("**bold**");
  expect(r.value.slice(r.start, r.end)).toBe("bold");
});

test("a line marker expands to the whole line from anywhere in it", () => {
  // Applied mid-line, Markdown would not recognise the result.
  const r = applyAction("one\ntwo\nthree", 5, 5, bullet);
  expect(r.value).toBe("one\n- two\nthree");
});

test("a line marker covers every line of a multi-line selection", () => {
  const r = applyAction("one\ntwo", 0, 7, bullet);
  expect(r.value).toBe("- one\n- two");
});

test("applying a marker twice does not double it", () => {
  const once = applyAction("one", 0, 3, bullet);
  const twice = applyAction(once.value, once.start, once.end, bullet);
  expect(twice.value).toBe("- one");
});

test("indent and outdent are inverses, and outdent stops at the margin", () => {
  const inc = applyAction("- item", 0, 6, indent);
  expect(inc.value).toBe("  - item");
  const dec = applyAction(inc.value, inc.start, inc.end, outdent);
  expect(dec.value).toBe("- item");
  // Already flush: nothing to remove, and no characters eaten.
  expect(applyAction(dec.value, 0, 6, outdent).value).toBe("- item");
});

test("a link puts the address in the target and the label under the cursor", () => {
  const r = applyAction("see docs", 4, 8, link, "https://example.com");
  expect(r.value).toBe("see [docs](https://example.com)");
  expect(r.value.slice(r.start, r.end)).toBe("docs");
});
