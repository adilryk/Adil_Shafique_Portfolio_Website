"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { System, SystemSlug } from "@/data/systems";
import type { ExplainerProps } from "./ExplainerFrame";

/**
 * One explainer per project. This has to be a client component: from a server
 * component, dynamic() would bundle all four into every project page.
 */
const explainers: Readonly<Record<SystemSlug, ComponentType<ExplainerProps>>> = {
  "travel-buddy": dynamic(() =>
    import("./TravelBuddyExplainer").then((module) => module.TravelBuddyExplainer),
  ),
  codeanatomy: dynamic(() =>
    import("./CodeAnatomyExplainer").then((module) => module.CodeAnatomyExplainer),
  ),
  "qlora-price-predictor": dynamic(() =>
    import("./QLoRAExplainer").then((module) => module.QLoRAExplainer),
  ),
  "social-ai-copilot": dynamic(() =>
    import("./SocialCopilotExplainer").then((module) => module.SocialCopilotExplainer),
  ),
};

export function ExplainerSlot({ system }: { system: System }) {
  const Explainer = explainers[system.slug];
  return <Explainer system={system} />;
}
