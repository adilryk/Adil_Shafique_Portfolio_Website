"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  ACCENTS,
  ACCENT_STORAGE_KEY,
  MOTION_STORAGE_KEY,
  type AccentId,
  type MotionMode,
} from "./theme";

interface ThemeContextValue {
  readonly accent: AccentId;
  readonly motion: MotionMode;
  readonly setAccent: (accent: AccentId) => void;
  readonly setMotion: (motion: MotionMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/*
 * The <html> data attributes are the source of truth. The inline script in the
 * root layout sets them before first paint, and React subscribes to them here.
 */
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked. The choice still applies to this visit.
  }
}

/**
 * Pinned layouts exist only while motion is on, so switching changes the page's
 * height. This keeps the text nearest the middle of the screen where it was.
 */
function applyMotion(next: MotionMode) {
  const middle = window.innerHeight / 2;
  const distance = (element: Element) => {
    const box = element.getBoundingClientRect();
    return Math.abs(box.top + box.height / 2 - middle);
  };
  const anchor = Array.from(document.querySelectorAll("main :is(h1, h2, h3, p)"))
    .map((element) => ({ element, distance: distance(element) }))
    .reduce<{ element: Element; distance: number } | null>(
      (best, entry) => (best === null || entry.distance < best.distance ? entry : best),
      null,
    )?.element;
  const top = anchor?.getBoundingClientRect().top ?? 0;

  document.documentElement.dataset.motion = next;
  if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - top);
  notify();
}

function subscribe(listener: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onSystemChange = () => {
    if (readStored(MOTION_STORAGE_KEY) !== null) return;
    applyMotion(query.matches ? "reduced" : "full");
  };

  listeners.add(listener);
  query.addEventListener("change", onSystemChange);
  return () => {
    listeners.delete(listener);
    query.removeEventListener("change", onSystemChange);
  };
}

function getAccent(): AccentId {
  const value = document.documentElement.dataset.accent;
  return ACCENTS.find((accent) => accent.id === value)?.id ?? "cyan";
}

function getMotion(): MotionMode {
  return document.documentElement.dataset.motion === "reduced" ? "reduced" : "full";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const accent = useSyncExternalStore<AccentId>(subscribe, getAccent, () => "cyan");
  const motion = useSyncExternalStore<MotionMode>(subscribe, getMotion, () => "full");

  const setAccent = useCallback((next: AccentId) => {
    document.documentElement.dataset.accent = next;
    writeStored(ACCENT_STORAGE_KEY, next);
    notify();
  }, []);

  const setMotion = useCallback((next: MotionMode) => {
    writeStored(MOTION_STORAGE_KEY, next);
    applyMotion(next);
  }, []);

  const value = useMemo(
    () => ({ accent, motion, setAccent, setMotion }),
    [accent, motion, setAccent, setMotion],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (value === null) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return value;
}
