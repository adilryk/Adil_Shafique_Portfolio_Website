"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
} from "react";
import { ACCENTS } from "@/components/providers/theme";
import { useTheme } from "@/components/providers/ThemeProvider";
import { profile, routes, socialLinks } from "@/data/profile";
import { systems } from "@/data/systems";
import { downloadCv } from "./downloadCv";

interface Command {
  readonly id: string;
  readonly group: "Pages" | "Systems" | "Contact" | "Display";
  readonly label: string;
  readonly hint: string;
  /** Extra words that should match but are not shown. */
  readonly keywords?: string;
  readonly run: () => void;
}

export interface CommandPaletteHandle {
  readonly toggle: () => void;
}

const noSubscription = () => () => {};
const isApplePlatform = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

function matches(command: Command, query: string): boolean {
  const haystack =
    `${command.label} ${command.hint} ${command.group} ${command.keywords ?? ""}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

export function CommandPalette({ ref }: { ref?: Ref<CommandPaletteHandle> }) {
  const router = useRouter();
  const { accent, motion, setAccent, setMotion } = useTheme();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const baseId = useId();
  const isApple = useSyncExternalStore(noSubscription, isApplePlatform, () => false);

  const commands = useMemo<readonly Command[]>(
    () => [
      ...routes.map<Command>((route) => ({
        id: `page-${route.label}`,
        group: "Pages",
        label: route.label,
        hint: route.description,
        run: () => router.push(route.href),
      })),
      ...systems.map<Command>((system) => ({
        id: system.id,
        group: "Systems",
        label: system.name,
        hint: system.kind,
        keywords: `${system.id} ${system.stack.join(" ")}`,
        run: () => router.push(`/systems/${system.slug}`),
      })),
      {
        id: "email",
        group: "Contact",
        label: "Email Adil",
        hint: profile.email,
        run: () => window.location.assign(`mailto:${profile.email}`),
      },
      {
        id: "cv",
        group: "Contact",
        label: "Download CV (PDF)",
        hint: "Saves to your device",
        keywords: "resume résumé export",
        run: downloadCv,
      },
      ...socialLinks.map<Command>((link) => ({
        id: link.label,
        group: "Contact",
        label: link.label,
        hint: "Opens in a new tab",
        run: () => window.open(link.href, "_blank", "noopener,noreferrer"),
      })),
      ...ACCENTS.map<Command>((option) => ({
        id: `accent-${option.id}`,
        group: "Display",
        label: `Accent: ${option.name}`,
        hint: option.id === accent ? "Current" : option.hex,
        keywords: "color colour theme",
        run: () => setAccent(option.id),
      })),
      {
        id: "motion",
        group: "Display",
        label: motion === "reduced" ? "Turn motion on" : "Reduce motion",
        hint: motion === "reduced" ? "Motion is reduced" : "Motion is on",
        keywords: "animation accessibility",
        run: () => setMotion(motion === "reduced" ? "full" : "reduced"),
      },
    ],
    [router, accent, motion, setAccent, setMotion],
  );

  const results = useMemo(
    () => commands.filter((command) => matches(command, query.trim())),
    [commands, query],
  );

  const toggle = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialog.open) {
      dialog.close();
      return;
    }
    setQuery("");
    setActiveIndex(0);
    dialog.showModal();
  }, []);

  useImperativeHandle(ref, () => ({ toggle }), [toggle]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (!event.repeat) toggle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggle]);

  useEffect(() => {
    listRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, query]);

  const execute = (command: Command | undefined) => {
    if (!command) return;
    dialogRef.current?.close();
    command.run();
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const last = results.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((index) => (index >= last ? 0 : index + 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex((index) => (index <= 0 ? Math.max(0, last) : index - 1));
        break;
      case "Enter":
        event.preventDefault();
        execute(results[activeIndex]);
        break;
    }
  };

  const optionId = (command: Command) => `${baseId}-${command.id}`;
  const activeCommand = results[activeIndex];

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
        aria-label="Open menu and search"
        // Fixed width: a Mac changes the label after loading, which must not move the nav.
        className="telemetry hidden min-h-8 w-19 items-center justify-center border border-hairline text-ink hover:border-accent md:flex"
      >
        {isApple ? "CMD" : "CTRL"}+K
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Command palette"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="palette-motion mx-auto mt-[12svh] w-[min(38rem,calc(100vw-2rem))] border border-white/15 bg-void text-ink backdrop:bg-void/80"
      >
        <div className="flex items-center border-b border-hairline">
          <input
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={onInputKeyDown}
            role="combobox"
            aria-expanded="true"
            aria-controls={`${baseId}-list`}
            aria-activedescendant={activeCommand ? optionId(activeCommand) : undefined}
            aria-autocomplete="list"
            aria-label="Search the site"
            placeholder="Search the site"
            autoComplete="off"
            spellCheck={false}
            className="h-14 min-w-0 flex-1 bg-transparent px-5 text-base outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="telemetry h-14 px-5 text-muted hover:text-ink"
          >
            Close
          </button>
        </div>

        <ul
          ref={listRef}
          id={`${baseId}-list`}
          role="listbox"
          aria-label="Results"
          className="max-h-[min(26rem,60svh)] overflow-y-auto overscroll-contain py-2"
        >
          {results.map((command, index) => {
            const startsGroup = index === 0 || results[index - 1].group !== command.group;
            const isActive = index === activeIndex;
            return (
              <li key={command.id} role="presentation">
                {startsGroup && (
                  <p aria-hidden="true" className="px-5 pt-3 pb-1 text-sm text-muted">
                    {command.group}
                  </p>
                )}
                <div
                  id={optionId(command)}
                  role="option"
                  aria-selected={isActive}
                  onPointerMove={() => setActiveIndex(index)}
                  onClick={() => execute(command)}
                  className={`flex min-h-11 cursor-pointer items-center justify-between gap-6 border-l-2 px-5 py-2 ${
                    isActive ? "border-accent bg-white/6" : "border-transparent"
                  }`}
                >
                  <span>{command.label}</span>
                  <span className="truncate text-right text-sm text-muted">{command.hint}</span>
                </div>
              </li>
            );
          })}
        </ul>
        {results.length === 0 && (
          <p className="px-5 pb-6 text-muted">
            Nothing matches “{query}”. Try a page, a project or a tool such as LangGraph.
          </p>
        )}
      </dialog>
    </>
  );
}
