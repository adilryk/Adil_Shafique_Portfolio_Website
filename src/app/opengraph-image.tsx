import { CARD_SIZE, CARD_TYPE, COLOR, renderShareCard, Telemetry } from "@/components/share/ShareCard";
import { profile } from "@/data/profile";

export const alt = `${profile.name}, ${profile.role} in ${profile.location}. LLMs, agents and RAG.`;
export const size = CARD_SIZE;
export const contentType = CARD_TYPE;

const HIGHLIGHTS = ["100% cited RAG", "Llama 3.2 3B QLoRA", "FastAPI & LangGraph"];

export default function Image() {
  return renderShareCard({
    topLeft: "SYS.ONLINE // Lahore PK",
    children: (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 136, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1, marginLeft: -2 }}>
          {profile.name.toUpperCase()}
        </div>
        <div style={{ marginTop: 28, fontSize: 36 }}>
          {`${profile.role.toUpperCase()} — LLMs • AGENTS • RAG`}
        </div>
      </div>
    ),
    footer: (
      <div style={{ display: "flex", borderTop: `1px solid ${COLOR.hairline}`, paddingTop: 30 }}>
        {HIGHLIGHTS.map((highlight, index) => (
          <div
            key={highlight}
            style={{
              display: "flex",
              paddingLeft: index === 0 ? 0 : 36,
              marginLeft: index === 0 ? 0 : 36,
              borderLeft: index === 0 ? "none" : `1px solid ${COLOR.hairline}`,
            }}
          >
            <Telemetry color={COLOR.ink}>{highlight}</Telemetry>
          </div>
        ))}
      </div>
    ),
  });
}
