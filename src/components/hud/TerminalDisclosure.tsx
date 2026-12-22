"use client";

import { useState } from "react";
import { TerminalModule } from "./TerminalModule";

/** On a phone the terminal waits behind a button. From md up it is always open. */
export function TerminalDisclosure() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="terminal-panel"
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-12 w-full items-center justify-between border border-white/25 bg-void px-4 text-left font-semibold md:hidden"
      >
        {isOpen ? "Hide the terminal" : "Explore from a terminal"}
        <svg
          viewBox="0 0 12 12"
          aria-hidden="true"
          className={`size-3 fill-none stroke-accent stroke-2 transition-transform duration-200 ease-crisp ${
            isOpen ? "rotate-45" : ""
          }`}
        >
          <path d="M6 0v12M0 6h12" />
        </svg>
      </button>
      <div id="terminal-panel" className={isOpen ? "max-md:mt-4" : "max-md:hidden"}>
        <TerminalModule />
      </div>
    </div>
  );
}
