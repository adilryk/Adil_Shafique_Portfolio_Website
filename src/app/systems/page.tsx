import type { Metadata } from "next";
import { SystemFilter } from "@/components/SystemFilter";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Travel Buddy, CodeAnatomy, a QLoRA price predictor and Social AI Copilot: what each one does and what was measured.",
};

export default function SystemsPage() {
  return (
    <div className="page-gutter pt-16 md:pt-24">
      <h1 className="text-5xl md:text-7xl">Projects</h1>
      <p className="mt-6 mb-14 max-w-[58ch] text-lg text-ink/80">
        A travel platform, a codebase explainer, a fine-tuned model and a browser extension.
        Each page explains how the project works and what its figures do and don’t show.
      </p>
      <SystemFilter />
    </div>
  );
}
