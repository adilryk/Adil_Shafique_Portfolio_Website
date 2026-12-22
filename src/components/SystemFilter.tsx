"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP } from "@/components/providers/gsap";
import { useTheme } from "@/components/providers/ThemeProvider";
import { SystemRow } from "@/components/SystemList";
import { pipelineStages, systems, type StageState } from "@/data/systems";

type Filter = StageState | "ALL";

const FILTERS: readonly { readonly id: Filter; readonly label: string }[] = [
  { id: "ALL", label: "All" },
  ...pipelineStages.map((stage) => ({ id: stage.state, label: stage.name })),
];

const isShown = (stage: StageState, filter: Filter) => filter === "ALL" || stage === filter;

/** The project list, narrowed by pipeline stage. Rows glide to their new places. */
export function SystemFilter() {
  const { motion } = useTheme();
  const [filter, setFilter] = useState<Filter>("ALL");
  const listRef = useRef<HTMLUListElement>(null);
  /** Where each visible row was on screen just before the filter changed. */
  const previousTops = useRef(new Map<Element, number>());
  const shownCount = systems.filter((system) => isShown(system.stage, filter)).length;

  const choose = (next: Filter) => {
    const rows = listRef.current?.querySelectorAll("li:not([hidden])") ?? [];
    previousTops.current = new Map(
      Array.from(rows, (row) => [row, row.getBoundingClientRect().top]),
    );
    setFilter(next);
  };

  useGSAP(
    () => {
      const tops = previousTops.current;
      if (motion === "reduced" || tops.size === 0) return;
      for (const row of gsap.utils.toArray<HTMLElement>("li:not([hidden])")) {
        const oldTop = tops.get(row);
        if (oldTop === undefined) {
          gsap.from(row, { opacity: 0, y: 8, duration: 0.24, ease: "power3.out" });
          continue;
        }
        const offset = oldTop - row.getBoundingClientRect().top;
        if (offset !== 0) gsap.from(row, { y: offset, duration: 0.3, ease: "power3.out" });
      }
      tops.clear();
    },
    // Reverting first clears a glide in progress, so new places measure true.
    { scope: listRef, dependencies: [filter], revertOnUpdate: true },
  );

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <div role="group" aria-label="Filter projects by stage" className="flex flex-wrap gap-2">
          {FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={option.id === filter}
              onClick={() => choose(option.id)}
              className={`min-h-11 border px-4 text-sm font-semibold transition-transform duration-150 ease-crisp active:scale-[0.97] ${
                option.id === filter
                  ? "border-accent text-ink"
                  : "border-hairline text-ink/80 hover:border-white/35 hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="text-sm text-muted tabular-nums">
          {shownCount} of {systems.length} projects
        </p>
      </div>

      <ul ref={listRef} className="border-b border-hairline">
        {systems.map((system) => (
          <SystemRow
            key={system.id}
            system={system}
            headingLevel="h2"
            showStack
            isHidden={!isShown(system.stage, filter)}
          />
        ))}
      </ul>
    </>
  );
}
