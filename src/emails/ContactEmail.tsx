import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import { resolve, schemeOf, type EmailStyle } from "./theme";

/**
 * The notification for a contact form submission, themed the way the sender
 * had the site set when they wrote it.
 *
 * Built with react.email rather than hand-written tables. The components emit
 * the Outlook conditional markup that plain markup omits, so the button and the
 * radii degrade properly there instead of squaring off, and React escapes the
 * interpolated values, which is the part that matters most: the name and the
 * message are written by a stranger, and an unescaped one could close a tag and
 * write its own markup into an email that looks like it came from the site.
 */

export type ContactEmailProps = {
  name: string;
  email: string;
  message: string;
  /** Passed in rather than read here, so it renders identically in a test. */
  receivedAt: Date;
  style: EmailStyle;
  /**
   * Opens the composer with this sender, a subject, and a grant to answer them
   * already in place. Absent when the deployment has no signing key, in which
   * case the mail client button is the only one and becomes the primary.
   */
  studioUrl?: string;
};

export function ContactEmail({
  name,
  email,
  message,
  receivedAt,
  style,
  studioUrl,
}: ContactEmailProps) {
  const { c, accent, onAccent, font, mono, px } = resolve(style);
  const who = name || email;
  const when = receivedAt.toUTCString().replace("GMT", "UTC");
  const scheme = schemeOf(style);
  const site = "vas-anbu.dev";

  const label = {
    fontFamily: mono,
    fontSize: "11px",
    letterSpacing: "0.16em",
    textTransform: "uppercase" as const,
    margin: "0",
  };

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content={scheme} />
        <meta name="supported-color-schemes" content={scheme} />
        {/* Motion, where there is any to be had.

            Almost none of the site's movement can come along. The scramble and
            the point network are JavaScript, which every mail client blocks
            outright, and an animated GIF only plays once images have been
            loaded, which Gmail and Outlook default to off. Keyframes in a head
            style block are the one thing that costs nothing to try: Apple Mail
            and iOS Mail run them, everything else ignores the rule and keeps
            the static state.

            So both of these are written to be correct while stopped. The caret
            is solid and the dot is lit; the animation only ever takes something
            away for part of a cycle. Nothing here is load-bearing. */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
@keyframes pv-blink { 0%, 55% { opacity: 1 } 55.01%, 100% { opacity: 0 } }
@keyframes pv-pulse { 0%, 100% { opacity: 1 } 50% { opacity: 0.4 } }
.pv-caret { animation: pv-blink 1.1s step-end infinite; }
.pv-dot { animation: pv-pulse 2.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .pv-caret, .pv-dot { animation: none }
}
`,
          }}
        />
      </Head>
      {/* The line shown beside the subject in the list. Without one the client
          picks the first text it finds, which would be the domain. */}
      <Preview>{`${who}: ${message.slice(0, 110)}`}</Preview>

      <Body style={{ margin: 0, padding: "32px 16px", backgroundColor: c.bg }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Row style={{ marginBottom: "20px" }}>
            <Column>
              {/* The wordmark, and the only link in the masthead. Set in the
                  preset's display face at a size that reads as a logo rather
                  than as a label, which is what the mono line here used to be.
                  It is the one place in the email that says where this came
                  from, so it should look like a signature and be clickable. */}
              <Link
                href={`https://${site}`}
                style={{
                  fontFamily: font.display,
                  fontSize: px(20),
                  fontWeight: 700,
                  letterSpacing: "-0.025em",
                  color: c.strong,
                  textDecoration: "none",
                }}
              >
                <span className="pv-dot" style={{ color: accent }}>
                  &#9679;
                </span>{" "}
                {site}
              </Link>
            </Column>
            <Column align="right" style={{ ...label, color: c.faint, letterSpacing: "0.1em" }}>
              contact form
            </Column>
          </Row>

          <Section
            style={{
              backgroundColor: c.surface,
              border: `${c.borderWidth}px solid ${c.border}`,
              borderRadius: `${c.radius}px`,
            }}
          >
            <Section style={{ padding: `${px(26)} ${px(26)} ${px(20)}` }}>
              <Text
                style={{
                  ...label,
                  fontSize: "10.5px",
                  letterSpacing: "0.14em",
                  color: accent,
                  marginBottom: "12px",
                }}
              >
                New message
              </Text>
              <Heading
                as="h1"
                style={{
                  fontFamily: font.display,
                  fontSize: px(25),
                  lineHeight: 1.25,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  color: c.strong,
                  margin: 0,
                }}
              >
                {who}
                {/* The site's caret, which is also what the name resolves into
                    there once the scramble finishes. */}
                <span
                  className="pv-caret"
                  style={{
                    display: "inline-block",
                    width: "0.26em",
                    height: "0.17em",
                    marginLeft: "0.14em",
                    backgroundColor: accent,
                  }}
                />
              </Heading>
              <Text style={{ fontFamily: mono, fontSize: "13px", color: c.muted, margin: "7px 0 0" }}>
                <Link href={`mailto:${email}`} style={{ color: accent, textDecoration: "none" }}>
                  {email}
                </Link>
              </Text>
            </Section>

            <Hr style={{ border: "none", borderTop: `${c.borderWidth}px solid ${c.border}`, margin: 0 }} />

            <Section style={{ padding: `${px(22)} ${px(26)} ${px(8)}`, fontFamily: font.body }}>
              {message.split(/\n{2,}/).map((block, i) => (
                <Text
                  key={i}
                  style={{
                    color: c.text,
                    fontSize: px(16.5),
                    lineHeight: 1.68,
                    margin: `0 0 ${px(14)}`,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {block}
                </Text>
              ))}
            </Section>

            <Section style={{ padding: `0 ${px(26)} ${px(26)}` }}>
              <Row>
                {studioUrl ? (
                  <Column style={{ width: "auto", paddingRight: "10px" }}>
                    {/* Opens the composer with the recipient, the subject, and
                        a grant for this one address already in place, so
                        answering is a click rather than a sign-in. */}
                    <Button
                      href={studioUrl}
                      style={{
                        backgroundColor: accent,
                        color: onAccent,
                        fontFamily: font.body,
                        fontSize: "14px",
                        fontWeight: 700,
                        padding: "12px 22px",
                        borderRadius: `${Math.min(c.radius, 8)}px`,
                        textDecoration: "none",
                      }}
                    >
                      Reply from the site
                    </Button>
                  </Column>
                ) : null}
                <Column style={{ width: "auto" }}>
                  {/* Always here, and the primary one when there is no studio
                      link: a mail client needs nothing configured to work. */}
                  <Button
                    href={`mailto:${email}`}
                    style={
                      studioUrl
                        ? {
                            backgroundColor: "transparent",
                            color: c.text,
                            border: `${c.borderWidth}px solid ${c.border}`,
                            fontFamily: font.body,
                            fontSize: "14px",
                            fontWeight: 600,
                            padding: "11px 20px",
                            borderRadius: `${Math.min(c.radius, 8)}px`,
                            textDecoration: "none",
                          }
                        : {
                            backgroundColor: accent,
                            color: onAccent,
                            fontFamily: font.body,
                            fontSize: "14px",
                            fontWeight: 700,
                            padding: "12px 22px",
                            borderRadius: `${Math.min(c.radius, 8)}px`,
                            textDecoration: "none",
                          }
                    }
                  >
                    {studioUrl ? "Reply by mail" : `Reply to ${who}`}
                  </Button>
                </Column>
              </Row>
            </Section>

            <Hr style={{ border: "none", borderTop: `${c.borderWidth}px solid ${c.border}`, margin: 0 }} />

            <Section
              style={{
                padding: `16px ${px(26)} 18px`,
                backgroundColor: c.raised,
                borderRadius: `0 0 ${Math.max(0, c.radius - c.borderWidth)}px ${Math.max(0, c.radius - c.borderWidth)}px`,
                fontFamily: mono,
                fontSize: "11.5px",
                lineHeight: 1.7,
                color: c.faint,
              }}
            >
              <Text style={{ margin: 0, fontSize: "11.5px", lineHeight: 1.7, color: c.faint }}>
                <span style={{ color: c.muted }}>received</span> {when}
                <br />
                <span style={{ color: c.muted }}>reply-to</span> {email}
                <br />
                <span style={{ color: c.muted }}>their look</span> {style.preset} &middot;{" "}
                {style.accent} &middot; {style.type} &middot; {style.density}
              </Text>
            </Section>
          </Section>

          <Text
            style={{
              fontFamily: mono,
              fontSize: "11px",
              lineHeight: 1.6,
              color: c.faint,
              margin: "16px 4px 0",
            }}
          >
            Sent by the contact form on vas-anbu.dev, styled the way the sender had the site set.
            Replying goes to them, not to this address.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default ContactEmail;
