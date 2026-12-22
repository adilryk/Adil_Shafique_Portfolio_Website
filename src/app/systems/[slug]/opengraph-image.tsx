import { notFound } from "next/navigation";
import { CARD_SIZE, CARD_TYPE, COLOR, renderShareCard, Telemetry } from "@/components/share/ShareCard";
import { profile } from "@/data/profile";
import { getSystem, systems } from "@/data/systems";

export const alt = `A project by ${profile.name}, with its main result and stack.`;
export const size = CARD_SIZE;
export const contentType = CARD_TYPE;

export const dynamicParams = false;

export function generateStaticParams() {
  return systems.map((system) => ({ slug: system.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const system = getSystem((await params).slug);
  if (!system) notFound();
  const [headline] = system.metrics;
  /** Words are too wide to share a line with their label at the size of a figure. */
  const isPhrase = (headline?.value.length ?? 0) > 8;

  return renderShareCard({
    topLeft: system.id,
    topRight: profile.name,
    children: (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: system.name.length > 20 ? 68 : 96,
            fontWeight: 700,
            letterSpacing: "-0.03em",
            lineHeight: 1.05,
            marginLeft: -3,
            textWrap: "balance",
          }}
        >
          {system.name}
        </div>
        {/* A project with no measured result says what it is instead. */}
        {headline ? (
          <div
            style={{
              display: "flex",
              flexDirection: isPhrase ? "column" : "row",
              alignItems: isPhrase ? "flex-start" : "flex-end",
              marginTop: 28,
            }}
          >
            <div style={{ fontSize: isPhrase ? 60 : 84, letterSpacing: "-0.03em", lineHeight: 1, color: COLOR.accent }}>
              {headline.value}
            </div>
            {/* Satori lines up boxes, not baselines. The margin makes up the difference. */}
            <div
              style={{
                marginTop: isPhrase ? 18 : 0,
                marginLeft: isPhrase ? 0 : 24,
                marginBottom: isPhrase ? 0 : 8,
                fontSize: 34,
                lineHeight: 1,
              }}
            >
              {headline.label}
            </div>
          </div>
        ) : (
          <div style={{ marginTop: 24, maxWidth: 940, fontSize: 32, lineHeight: 1.35 }}>
            {system.summary}
          </div>
        )}
      </div>
    ),
    footer: (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {system.coreStack.map((tool) => (
          <div
            key={tool}
            style={{ display: "flex", border: `1px solid ${COLOR.hairline}`, padding: "8px 12px" }}
          >
            <Telemetry color={COLOR.ink} size={20}>{tool}</Telemetry>
          </div>
        ))}
      </div>
    ),
  });
}
