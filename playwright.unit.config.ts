import { defineConfig } from "@playwright/test";

/**
 * The specs that never open a page: they import modules and route handlers
 * directly. Kept out of the main config's webServer so they run in seconds
 * instead of waiting on a full `next build` and a server boot first.
 *
 * The main config still runs them too, so `npm test` stays "everything".
 */
export const UNIT_SPECS = [
  "grant.spec.ts",
  "sanitize.spec.ts",
  "markdown.spec.ts",
  "routes.spec.ts",
  "draft.spec.ts",
];

export default defineConfig({
  testDir: "./tests",
  testMatch: UNIT_SPECS,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : [["list"]],
});
