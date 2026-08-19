/**
 * Where the contact form posts.
 *
 * A route in this app rather than a third party, because the Resend key it
 * uses cannot be shipped to a browser. See src/app/api/contact/route.ts.
 *
 * The form is always rendered now that there is somewhere for it to go. The
 * address stays beside it regardless: sending can fail for reasons neither end
 * controls, and there should always be one route out of this section that does
 * not depend on anything working.
 *
 * A mailto: is deliberately not that fallback. A browser with no registered
 * mail client does nothing at all with one, and does it silently.
 */
export const CONTACT_ENDPOINT = "/api/contact";
