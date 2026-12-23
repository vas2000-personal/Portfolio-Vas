import { expect, test } from "@playwright/test";
import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { applyAction } from "../src/components/MarkdownBar";
import { renderMarkdown } from "../src/emails/markdown";
import { resolve, resolveStyle } from "../src/emails/theme";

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

// The renderer itself, to static markup. The email templates carry a
// `@jsxImportSource react` pragma, which is what makes this possible here.

const md = (text: string) =>
  renderToStaticMarkup(
    createElement(Fragment, null, ...renderMarkdown(text, resolve(resolveStyle(undefined)))),
  );

test("emphasis markers inside a word stay literal", () => {
  for (const text of [
    "write to first_last_name@example.com",
    "see https://x.dev/a_b_c",
    "my_var_name and 2*3*4",
  ]) {
    const html = md(text);
    expect(html, text).not.toContain("<em>");
    expect(html, text).toContain(text);
  }
});

test("single-asterisk italics still work at word edges", () => {
  expect(md("an *italic* word")).toContain("<em>italic</em>");
  expect(md("*whole line*")).toContain("<em>whole line</em>");
  expect(md("(*aside*)")).toContain("<em>aside</em>");
});

test("a multi-line quote keeps its line breaks", () => {
  const html = md("> line one\n> line two");
  expect(html).toContain("line one\nline two");
  expect(html).toMatch(/white-space:\s*pre-wrap/);
});
