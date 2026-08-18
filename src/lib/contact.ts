/**
 * Where the contact form posts, if anywhere.
 *
 * The site is a static export with no backend, so until a send path exists
 * there is nothing a message form can do with what you type into it. A form
 * that silently goes nowhere is worse than no form: it collects a message,
 * looks like it sent, and loses it.
 *
 * So the section has two shapes, and this constant picks between them:
 *
 *   unset  the address, with a button that copies it. Always works, on any
 *          machine, with or without a mail client.
 *   set    the message form, posting here.
 *
 * A mailto: is deliberately not the fallback. A browser with no registered
 * mail client does nothing at all with one, without an error, so on webmail
 * the primary call to action on the page is a dead button.
 *
 * Read at build time. A static export has no server left to read it later, so
 * changing it means rebuilding.
 */
export const CONTACT_ENDPOINT = process.env.NEXT_PUBLIC_CONTACT_ENDPOINT ?? "";

export const CAN_SEND = CONTACT_ENDPOINT.length > 0;
