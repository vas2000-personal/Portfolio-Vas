import { defineConfig, devices } from "@playwright/test";
import { STUDIO_TOKEN } from "./tests/token";

/**
 * The suite boots the app itself, against a production build.
 *
 * It builds and serves the app the way the host runs it, so the suite tests
 * what ships. `next dev` would be wrong: the dev overlay injects its own fixed
 * elements into screenshots, and an on-demand compile makes the first
 * navigation of a spec arbitrarily slow.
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
    // PW_REUSE_BUILD skips the build when one was just made (CI builds first
    // for the link check, and compiling twice doubles the slowest step).
    command: process.env.PW_REUSE_BUILD
      ? "npx next start --port 3100"
      : "npx next build && npx next start --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: "pipe",
    // /studio is gated on a grant signed with this, and answers 404 without a
    // valid one. Unset, every studio spec would pass against a 404 page and
    // prove nothing. The Resend variables stay unset on purpose: no test should
    // be able to send mail, and the routes are built to say so rather than to
    // half-work.
    env: { PORTFOLIO_ADMIN_TOKEN: STUDIO_TOKEN },
  },
});
