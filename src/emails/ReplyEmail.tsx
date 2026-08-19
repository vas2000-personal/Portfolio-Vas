import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { resolve, schemeOf, type EmailStyle } from "./theme";

/**
 * A reply sent from the studio, in the same visual language as the site.
 *
 * Deliberately quieter than the notification. That one is a record of
 * something that arrived and is read by one person who already knows the
 * context; this one is a letter to a stranger, so it drops the metadata block,
 * the status labels, and the call-to-action button, and keeps the signature
 * and a line saying where it came from.
 */

export type ReplyEmailProps = {
  message: string;
  /** Shown under the signature; the site's own name and role. */
  from: { name: string; role: string; site: string };
  style: EmailStyle;
};

export function ReplyEmail({ message, from, style }: ReplyEmailProps) {
  const { c, accent, font, mono, px } = resolve(style);
  const scheme = schemeOf(style);
  const blocks = message.split(/\n{2,}/);

  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content={scheme} />
        <meta name="supported-color-schemes" content={scheme} />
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
          <Section
            style={{
              backgroundColor: c.surface,
              border: `${c.borderWidth}px solid ${c.border}`,
              borderRadius: `${c.radius}px`,
              padding: `${px(30)} ${px(30)} ${px(24)}`,
            }}
          >
            {blocks.map((block, i) => (
              <Text
                key={i}
                style={{
                  fontFamily: font.body,
                  color: c.text,
                  fontSize: px(15.5),
                  lineHeight: 1.65,
                  margin: `0 0 ${px(15)}`,
                  whiteSpace: "pre-wrap",
                }}
              >
                {block}
              </Text>
            ))}

            <Hr
              style={{
                border: "none",
                borderTop: `${c.borderWidth}px solid ${c.border}`,
                margin: `${px(24)} 0 ${px(18)}`,
              }}
            />

            <Text
              style={{
                fontFamily: font.display,
                fontSize: px(15),
                fontWeight: 700,
                color: c.strong,
                margin: 0,
                letterSpacing: "-0.01em",
              }}
            >
              {from.name}
            </Text>
            <Text style={{ fontFamily: mono, fontSize: "12px", color: c.muted, margin: "4px 0 0" }}>
              {from.role}
            </Text>
            <Text style={{ fontFamily: mono, fontSize: "12px", margin: "9px 0 0" }}>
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
        </Container>
      </Body>
    </Html>
  );
}

export default ReplyEmail;
