import { expect, test } from "@playwright/test";
import { DRAFT_LIMITS, parseDraft, serializeDraft } from "../src/lib/draft";

/**
 * The contact draft's codec. Storage is untrusted input, so what comes back
 * out of it must be a well-formed, capped draft or nothing at all.
 */

test("a draft survives a round trip", () => {
  const draft = { name: "Dana", email: "dana@example.com", message: "one\n\ntwo" };
  expect(parseDraft(serializeDraft(draft))).toEqual(draft);
});

test("an empty or whitespace-only draft is removed rather than stored", () => {
  expect(serializeDraft({ name: "", email: "", message: "" })).toBeNull();
  expect(serializeDraft({ name: " ", email: "\n", message: "\t " })).toBeNull();
});

test("anything that is not a draft reads back as none", () => {
  for (const raw of [null, "", "not json", "null", "42", '"text"', "[]", "{}", '{"name":1,"message":{}}']) {
    expect(parseDraft(raw), String(raw)).toBeNull();
  }
});

test("missing or mistyped fields become empty, the rest survive", () => {
  expect(parseDraft('{"message":"hi","email":7}')).toEqual({ name: "", email: "", message: "hi" });
});

test("stored values are capped to the form's own limits", () => {
  const long = "x".repeat(10_000);
  const parsed = parseDraft(JSON.stringify({ name: long, email: long, message: long }));
  expect(parsed?.name).toHaveLength(DRAFT_LIMITS.name);
  expect(parsed?.email).toHaveLength(DRAFT_LIMITS.email);
  expect(parsed?.message).toHaveLength(DRAFT_LIMITS.message);
});
