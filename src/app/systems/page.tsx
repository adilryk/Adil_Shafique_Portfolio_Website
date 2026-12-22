import type { Metadata } from "next";
import { SystemList } from "@/components/SystemList";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "CodeAnatomy, a QLoRA price predictor, Travel Buddy and Social AI Copilot: what each one does and what was measured.",
};

export default function SystemsPage() {
  return (
    <div className="over-field page-gutter pt-16 md:pt-24">
      <h1 className="text-5xl md:text-7xl">Projects</h1>
      <p className="mt-6 mb-14 max-w-[58ch] text-lg text-ink/80">
        A codebase explainer, a fine-tuned model, a travel platform and a browser extension.
        Each page explains how the project works and what its figures do and don’t show.
      </p>
      <SystemList headingLevel="h2" showStack />
    </div>
  );
}
