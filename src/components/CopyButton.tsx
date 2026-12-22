"use client";

import { useEffect, useState } from "react";

const LABEL = { idle: "Copy email", copied: "Copied", failed: "Couldn’t copy" } as const;

/** Puts text on the clipboard and says whether that worked. */
export function CopyButton({ text, className }: { text: string; className: string }) {
  const [status, setStatus] = useState<keyof typeof LABEL>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      // Blocked, or the page is not on HTTPS. The address is still there to select.
      setStatus("failed");
    }
  };

  return (
    <button type="button" onClick={copy} data-magnetic="" className={className}>
      <span aria-live="polite">{LABEL[status]}</span>
    </button>
  );
}
