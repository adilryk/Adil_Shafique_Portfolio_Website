import {
  ACCENTS,
  type AccentId,
  type MotionMode,
} from "@/components/providers/theme";
import {
  certifications,
  CV_FILENAME,
  profile,
  routes,
  skillGroups,
  socialLinks,
} from "@/data/profile";
import { formatMetric, systems, type System } from "@/data/systems";

export interface OutputLine {
  readonly text: string;
  /** Left column, for lines that define something. */
  readonly term?: string;
  readonly tone?: "normal" | "muted" | "accent" | "error";
  readonly href?: string;
}

export type TerminalEffect =
  | { readonly type: "clear" }
  | { readonly type: "navigate"; readonly href: string }
  | { readonly type: "email" }
  | { readonly type: "download-cv" }
  | { readonly type: "accent"; readonly accent: AccentId }
  | { readonly type: "motion"; readonly motion: MotionMode };

export interface CommandResult {
  readonly lines: readonly OutputLine[];
  readonly effect?: TerminalEffect;
}

interface CommandSpec {
  readonly usage: string;
  readonly help: string;
  readonly args?: readonly string[];
  readonly run: (argument: string) => CommandResult;
}

const line = (text: string, tone?: OutputLine["tone"]): OutputLine => ({ text, tone });
const say = (...lines: OutputLine[]): CommandResult => ({ lines });
const fail = (...text: string[]): CommandResult => ({
  lines: text.map((entry) => line(entry, "error")),
});

const systemIds = systems.map((system) => system.id.toLowerCase());
const pageNames = routes.map((route) => route.label.toLowerCase());

/** Accepts "sys-02", "2", "02", a slug, or part of the name. */
function findSystem(argument: string): System | undefined {
  const query = argument.toLowerCase();
  if (query === "") return undefined;
  if (/^\d+$/.test(query)) {
    return systems.find((system) => Number(system.id.slice(-2)) === Number(query));
  }
  return (
    systems.find((system) => system.id.toLowerCase() === query || system.slug === query) ??
    systems.find((system) => system.name.toLowerCase().includes(query))
  );
}

const saveCv = (): CommandResult => ({
  lines: [line(`[OK] Downloading ${CV_FILENAME}...`, "accent")],
  effect: { type: "download-cv" },
});

function describeMetrics(system: System): string {
  return system.metrics.length > 0
    ? system.metrics.map(formatMetric).join(", ")
    : "no benchmark figures claimed";
}

export const commands: Readonly<Record<string, CommandSpec>> = {
  help: {
    usage: "help",
    help: "List the commands",
    run: () => ({
      lines: [
        ...Object.values(commands).map((command) => ({
          term: command.usage,
          text: command.help,
        })),
        line("Tab completes a command. Up and Down recall earlier ones.", "muted"),
      ],
    }),
  },
  whoami: {
    usage: "whoami",
    help: "Who Adil is",
    run: () =>
      say(
        line(profile.name, "accent"),
        line(`${profile.role}: ${profile.focus}`),
        line(profile.location),
        line(
          `${profile.education.degree}, ${profile.education.school} (expected ${profile.education.expected})`,
        ),
      ),
  },
  projects: {
    usage: "projects",
    help: "List the four projects",
    run: () => ({
      lines: [
        ...systems.map((system) => ({
          text: `${system.id}  ${system.name} (${system.period})`,
          href: `/systems/${system.slug}`,
        })),
        line("Type show 2 for a summary, or open 2 for the full page.", "muted"),
      ],
    }),
  },
  show: {
    usage: "show <project>",
    help: "Summarize one project",
    args: systemIds,
    run: (argument) => {
      const system = findSystem(argument);
      if (!system) {
        return fail(
          argument ? `No project matches "${argument}".` : "Which project?",
          "Try show 1, 2, 3 or 4.",
        );
      }
      return {
        lines: [
          line(`${system.id}  ${system.name}`, "accent"),
          line(system.summary),
          line(`Results: ${describeMetrics(system)}`),
          line(`Stack: ${system.stack.join(", ")}`, "muted"),
          { text: "Read the full page", href: `/systems/${system.slug}` },
          ...(system.repoUrl ? [{ text: "Source code", href: system.repoUrl }] : []),
        ],
      };
    },
  },
  metrics: {
    usage: "metrics",
    help: "Show every measured result",
    run: () => ({
      lines: systems.map((system) => line(`${system.id}  ${describeMetrics(system)}`)),
    }),
  },
  skills: {
    usage: "skills",
    help: "List tools and languages",
    run: () => ({
      lines: skillGroups.flatMap((group) => [
        line(group.name, "accent"),
        line(group.skills.join(", ")),
      ]),
    }),
  },
  certs: {
    usage: "certs",
    help: "List certifications",
    run: () => ({
      lines: certifications.map((cert) => ({
        text: `${cert.date}  ${cert.title} (${cert.issuer})`,
        href: cert.url || undefined,
      })),
    }),
  },
  contact: {
    usage: "contact",
    help: "Show contact details",
    run: () => ({
      lines: [
        { text: profile.email, href: `mailto:${profile.email}` },
        ...socialLinks.map((link) => ({ text: `${link.label}: ${link.href}`, href: link.href })),
        line(profile.location),
      ],
    }),
  },
  email: {
    usage: "email",
    help: "Write to Adil in your mail app",
    run: () => ({
      lines: [line(`Opening your mail app for ${profile.email}`, "muted")],
      effect: { type: "email" },
    }),
  },
  cv: {
    usage: "cv",
    help: "Download the CV as a PDF",
    run: saveCv,
  },
  download: {
    usage: "download cv",
    help: "Same as cv",
    args: ["cv"],
    run: (argument) =>
      argument.toLowerCase() === "cv" ? saveCv() : fail("Try download cv."),
  },
  open: {
    usage: "open <page or project>",
    help: "Go to a page",
    args: [...pageNames, ...systemIds],
    run: (argument) => {
      const query = argument.toLowerCase().replace(/^\//, "");
      const route = routes.find(
        (entry) =>
          entry.label.toLowerCase() === query ||
          (argument !== "" && entry.href === `/${query}`),
      );
      const system = route ? undefined : findSystem(query);
      const href = route?.href ?? (system ? `/systems/${system.slug}` : undefined);
      if (!href) {
        return fail(
          argument ? `No page matches "${argument}".` : "Which page?",
          `Try open ${pageNames.join(", ")}, or a project number.`,
        );
      }
      return {
        lines: [line(`Opening ${route?.label ?? system?.name}`, "muted")],
        effect: { type: "navigate", href },
      };
    },
  },
  accent: {
    usage: "accent <color>",
    help: "Change the accent color",
    args: ACCENTS.map((accent) => accent.id),
    run: (argument) => {
      const accent = ACCENTS.find((entry) => entry.id === argument.toLowerCase());
      if (!accent) return fail("Try accent cyan, acid or amber.");
      return {
        lines: [line(`Accent set to ${accent.name}`, "accent")],
        effect: { type: "accent", accent: accent.id },
      };
    },
  },
  motion: {
    usage: "motion <full|reduced>",
    help: "Change the motion setting",
    args: ["full", "reduced"],
    run: (argument) => {
      const motion = argument.toLowerCase();
      if (motion !== "full" && motion !== "reduced") {
        return fail("Try motion full or motion reduced.");
      }
      return {
        lines: [line(`Motion set to ${motion}`)],
        effect: { type: "motion", motion },
      };
    },
  },
  clear: {
    usage: "clear",
    help: "Empty the screen",
    run: () => ({ lines: [], effect: { type: "clear" } }),
  },
};

export function runCommand(input: string): CommandResult {
  const [name = "", ...rest] = input.trim().split(/\s+/);
  const key = name.toLowerCase();
  if (!Object.hasOwn(commands, key)) {
    return fail(`"${name}" is not a command.`, "Type help to see what works.");
  }
  return commands[key].run(rest.join(" "));
}

/** Longest unambiguous completion, or null when there is nothing to add. */
export function completeCommand(input: string): string | null {
  const parts = input.trimStart().split(/\s+/);
  const isArgument = parts.length > 1;
  const partial = (isArgument ? parts.slice(1).join(" ") : parts[0]).toLowerCase();
  const name = parts[0].toLowerCase();
  if (partial === "") return null;

  const pool = isArgument
    ? Object.hasOwn(commands, name)
      ? (commands[name].args ?? [])
      : []
    : Object.keys(commands);
  const candidates = pool.filter((entry) => entry.startsWith(partial));
  if (candidates.length === 0) return null;

  let shared = candidates[0];
  for (const candidate of candidates) {
    while (!candidate.startsWith(shared)) shared = shared.slice(0, -1);
  }
  const completed = isArgument ? `${name} ${shared}` : shared;
  const withSpace =
    !isArgument && candidates.length === 1 && commands[shared].args
      ? `${completed} `
      : completed;
  return withSpace === input ? null : withSpace;
}
