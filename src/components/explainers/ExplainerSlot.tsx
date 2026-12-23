"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { System, SystemSlug } from "@/data/systems";
import type { ExplainerProps } from "./ExplainerFrame";

/**
 * The projects with something to try. This has to be a client component: from a
 * server component, dynamic() would bundle all of them into every project page.
 */
const explainers: Readonly<Partial<Record<SystemSlug, ComponentType<ExplainerProps>>>> = {
  "travel-buddy": dynamic(() =>
    import("./TravelBuddyExplainer").then((module) => module.TravelBuddyExplainer),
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
  if (!Explainer) return null;
  return (
    <section aria-labelledby="demo-heading" className="mt-20">
      <h2 id="demo-heading" className="mb-8 text-3xl md:text-4xl">
        Try it
      </h2>
      <Explainer system={system} />
    </section>
  );
}
