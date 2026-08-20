/**
 * The admin token the test server runs with.
 *
 * Shared by `playwright.config.ts`, which puts it in the server's environment,
 * and by the specs, which sign grants with it. One constant, because a grant
 * signed with a different secret than the server checks against is a 404 that
 * looks exactly like the gate working.
 *
 * Long enough to clear the 24-character floor the page and the route enforce.
 */
export const STUDIO_TOKEN = "playwright-studio-token-not-a-real-secret";
