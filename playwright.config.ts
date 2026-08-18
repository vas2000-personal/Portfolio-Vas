import { defineConfig, devices } from "@playwright/test";

/**
 * The suite boots the app itself, against a production build.
 *
 * It builds the static export and serves it exactly as the host will, so the
 * suite is testing the artifact that ships rather than a second rendering of
 * it. `next dev` would be wrong twice over: the dev overlay injects its own
 * fixed elements into screenshots, and it never produces the export at all.
 *
 * It runs on its own port, and the dev server keeps its build output in a
 * separate directory (see distDir in next.config.ts), so a test run and an open
 * dev server cannot tear down each other's chunks.
 */
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : [["list"]],

  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "on-first-retry",
  },

  // Chromium only. These are layout invariants and baseline images, and a
  // second engine would double the baselines without testing anything the
  // first one does not.
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  expect: {
    toHaveScreenshot: {
      // Text antialiasing differs by a hair between runs on the same machine.
      // Wide enough to absorb that, far too tight to hide a layout shift.
      maxDiffPixelRatio: 0.002,
      animations: "disabled",
    },
  },

  webServer: {
    command: "npx next build && node scripts/preview.mjs --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: "pipe",
  },
});
