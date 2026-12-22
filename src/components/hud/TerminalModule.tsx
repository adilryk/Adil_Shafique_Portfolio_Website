"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { profile } from "@/data/profile";
import { downloadCv } from "./downloadCv";
import {
  completeCommand,
  runCommand,
  type OutputLine,
  type TerminalEffect,
} from "./terminalCommands";

interface Entry {
  readonly id: number;
  readonly input: string | null;
  readonly lines: readonly OutputLine[];
}

const WELCOME: Entry = {
  id: 0,
  input: null,
  lines: [{ text: "Type help to see the commands, or pick one below.", tone: "muted" }],
};

const SHORTCUTS = ["help", "whoami", "projects", "metrics", "contact"] as const;

const TONE_CLASS: Record<NonNullable<OutputLine["tone"]>, string> = {
  normal: "",
  muted: "text-muted",
  accent: "text-accent",
  error: "text-[#FCA5A5]",
};

function Output({ line }: { line: OutputLine }) {
  if (line.href) {
    const isInternal = line.href.startsWith("/");
    return (
      <p>
        {isInternal ? (
          <Link href={line.href} className="text-link tap-target">
            {line.text}
          </Link>
        ) : (
          <a href={line.href} className="text-link tap-target">
            {line.text}
          </a>
        )}
      </p>
    );
  }
  if (line.term) {
    return (
      <p className="mb-2 sm:mb-0 sm:flex">
        <span className="block text-accent sm:w-[24ch] sm:shrink-0">{line.term} </span>
        <span>{line.text}</span>
      </p>
    );
  }
  return <p className={TONE_CLASS[line.tone ?? "normal"]}>{line.text}</p>;
}

export function TerminalModule() {
  const router = useRouter();
  const { setAccent, setMotion } = useTheme();
  const [entries, setEntries] = useState<readonly Entry[]>([WELCOME]);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<readonly string[]>([]);
  /** Position in history while recalling. Equal to history.length when typing. */
  const [cursor, setCursor] = useState(0);
  const nextId = useRef(1);
  const screenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const screen = screenRef.current;
    if (screen) screen.scrollTop = screen.scrollHeight;
  }, [entries]);

  const apply = (effect: TerminalEffect) => {
    switch (effect.type) {
      case "clear":
        setEntries([]);
        break;
      case "navigate":
        router.push(effect.href);
        break;
      case "email":
        window.location.assign(`mailto:${profile.email}`);
        break;
      case "download-cv":
        downloadCv();
        break;
      case "accent":
        setAccent(effect.accent);
        break;
      case "motion":
        setMotion(effect.motion);
        break;
    }
  };

  const submit = (raw: string) => {
    const input = raw.trim();
    setValue("");
    if (input === "") return;

    const nextHistory = history.at(-1) === input ? history : [...history, input];
    setHistory(nextHistory);
    setCursor(nextHistory.length);

    const result = runCommand(input);
    const id = nextId.current++;
    setEntries((current) => [...current, { id, input, lines: result.lines }]);
    if (result.effect) apply(result.effect);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit(value);
  };

  const recall = (position: number) => {
    const next = Math.min(history.length, Math.max(0, position));
    setCursor(next);
    setValue(history[next] ?? "");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      recall(cursor - 1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      recall(cursor + 1);
    } else if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      setEntries([]);
    } else if (event.key === "Tab" && !event.shiftKey) {
      // With nothing to complete, Tab moves focus on as usual.
      const completed = completeCommand(value);
      if (completed !== null) {
        event.preventDefault();
        setValue(completed);
      }
    }
  };

  return (
    <section aria-label="Terminal" className="border border-hairline bg-panel">
      <div
        ref={screenRef}
        role="log"
        aria-label="Terminal output"
        tabIndex={0}
        className="h-[22rem] space-y-4 overflow-y-auto overscroll-contain p-5 font-mono text-sm leading-relaxed wrap-break-word whitespace-pre-wrap"
      >
        {entries.map((entry) => (
          <div key={entry.id}>
            {entry.input !== null && (
              <p>
                <span className="text-accent" aria-hidden="true">
                  &gt;{" "}
                </span>
                {entry.input}
              </p>
            )}
            {entry.lines.map((line, index) => (
              <Output key={index} line={line} />
            ))}
          </div>
        ))}
      </div>

      <form
        onSubmit={onSubmit}
        className="flex items-center border-t border-hairline font-mono has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-2 has-[input:focus-visible]:outline-accent"
      >
        <label htmlFor="terminal-input" className="pl-5 text-accent">
          <span aria-hidden="true">&gt;</span>
          <span className="sr-only">Terminal command</span>
        </label>
        <input
          id="terminal-input"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setCursor(history.length);
          }}
          onKeyDown={onKeyDown}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          className="h-14 min-w-0 flex-1 bg-transparent px-3 text-base caret-accent outline-none"
        />
        <button type="submit" data-scramble="" className="telemetry h-14 px-5 text-muted hover:text-ink">
          Run
        </button>
      </form>

      <div role="group" aria-label="Example commands" className="flex flex-wrap gap-x-1 border-t border-hairline px-2">
        {SHORTCUTS.map((command) => (
          <button
            key={command}
            type="button"
            onClick={() => submit(command)}
            data-scramble=""
            className="min-h-11 px-3 font-mono text-sm text-muted hover:text-accent"
          >
            {command}
          </button>
        ))}
      </div>
    </section>
  );
}
