import {
  Body,
  Column,
  Container,
  Head,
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
 * A reply sent from the studio, in the same visual language as the site.
 *
 * Same anatomy as the notification, and deliberately so: a masthead, a card, a
 * rule, and a provenance strip. What changes is the content, because the two
 * are read by different people. The notification is a record for someone who
 * already knows the context; this is a letter to a stranger, so the metadata
 * is the two things they might actually wonder about, which is when it was
 * sent and where a reply goes.
 */

export type ReplyEmailProps = {
  message: string;
  /** The signature block: the site's own name, role, and domain. */
  from: { name: string; role: string; site: string };
  /** The address a reply reaches, shown so it is never a guess. */
  replyTo: string;
  /** Passed in rather than read here, so it renders identically in a test. */
  sentAt: Date;
  style: EmailStyle;
};

export function ReplyEmail({ message, from, replyTo, sentAt, style }: ReplyEmailProps) {
  const { c, accent, font, mono, px } = resolve(style);
  const scheme = schemeOf(style);
  const blocks = message.split(/\n{2,}/);
  const sent = sentAt.toUTCString().replace("GMT", "UTC");

  const eyebrow = {
    fontFamily: mono,
    fontSize: "11px",
    letterSpacing: "0.16em",
    textTransform: "uppercase" as const,
    margin: 0,
  };

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content={scheme} />
        <meta name="supported-color-schemes" content={scheme} />
        {/* Apple Mail and iOS Mail run these; everything else ignores the rule
            and keeps the static state, which is why the dot is lit rather than
            dark to begin with. Nothing here is load-bearing. */}
        <style
          dangerouslySetInnerHTML={{
            __html: `
@keyframes pv-pulse { 0%, 100% { opacity: 1 } 50% { opacity: 0.4 } }
.pv-dot { animation: pv-pulse 2.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) { .pv-dot { animation: none } }
`,
          }}
        />
      </Head>
      <Preview>{message.slice(0, 110)}</Preview>

      <Body style={{ margin: 0, padding: "32px 16px", backgroundColor: c.bg }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Row style={{ marginBottom: "20px" }}>
            <Column>
              {/* The wordmark. Set in the preset's display face so it reads as
                  a logo rather than a label, and linked, because it is the one
                  place here that says where the message came from. */}
              <Link
                href={`https://${from.site}`}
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
                {from.site}
              </Link>
            </Column>
            <Column align="right" style={{ ...eyebrow, color: c.faint, letterSpacing: "0.1em" }}>
              reply
            </Column>
          </Row>

          <Section
            style={{
              backgroundColor: c.surface,
              border: `${c.borderWidth}px solid ${c.border}`,
              borderRadius: `${c.radius}px`,
            }}
          >
            <Section style={{ padding: `${px(30)} ${px(30)} ${px(6)}` }}>
              {blocks.map((block, i) => (
                <Text
                  key={i}
                  style={{
                    fontFamily: font.body,
                    color: c.text,
                    fontSize: px(16.5),
                    lineHeight: 1.68,
                    margin: `0 0 ${px(16)}`,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {block}
                </Text>
              ))}
            </Section>

            <Hr
              style={{
                border: "none",
                borderTop: `${c.borderWidth}px solid ${c.border}`,
                margin: `${px(12)} 0 0`,
              }}
            />

            <Section style={{ padding: `${px(22)} ${px(30)} ${px(24)}` }}>
              <Text
                style={{
                  fontFamily: font.display,
                  fontSize: px(17),
                  fontWeight: 700,
                  color: c.strong,
                  margin: 0,
                  letterSpacing: "-0.01em",
                }}
              >
                {from.name}
              </Text>
              <Text
                style={{ fontFamily: mono, fontSize: "13px", color: c.muted, margin: "5px 0 0" }}
              >
                {from.role}
              </Text>
              <Text style={{ fontFamily: mono, fontSize: "13px", margin: "10px 0 0" }}>
                <span className="pv-dot" style={{ color: accent }}>
                  &#9679;
                </span>{" "}
                <Link
                  href={`https://${from.site}`}
                  style={{ color: accent, textDecoration: "none" }}
                >
                  {from.site}
                </Link>
              </Text>
            </Section>

            <Hr
              style={{ border: "none", borderTop: `${c.borderWidth}px solid ${c.border}`, margin: 0 }}
            />

            <Section
              style={{
                padding: `16px ${px(30)} 18px`,
                backgroundColor: c.raised,
                borderRadius: `0 0 ${Math.max(0, c.radius - c.borderWidth)}px ${Math.max(0, c.radius - c.borderWidth)}px`,
              }}
            >
              <Text
                style={{
                  margin: 0,
                  fontFamily: mono,
                  fontSize: "12px",
                  lineHeight: 1.7,
                  color: c.faint,
                }}
              >
                <span style={{ color: c.muted }}>sent</span> {sent}
                <br />
                <span style={{ color: c.muted }}>reply-to</span> {replyTo}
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
            You are receiving this because you wrote to {from.site}. Replying reaches me directly.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default ReplyEmail;
