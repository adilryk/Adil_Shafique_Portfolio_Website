"use client";

import { useState } from "react";
import { ExplainerFrame, optionClass, reveal, type ExplainerProps } from "./ExplainerFrame";
import { useStepPlayer } from "./useStepPlayer";

const FILE_NAME = "auth/routes.py";

const SOURCE: readonly string[] = [
  "from fastapi import APIRouter, HTTPException",
  "",
  "SESSION_HOURS = 12",
  "router = APIRouter()",
  "",
  '@router.post("/login")',
  "def login(form: LoginForm):",
  "    user = find_user(form.email)",
  "    if user is None:",
  "        raise HTTPException(status_code=401)",
  "",
  "    if not verify_password(form.password, user.hash):",
  "        raise HTTPException(status_code=401)",
  "",
  "    return create_session(user, SESSION_HOURS)",
];

interface Question {
  readonly text: string;
  readonly answer: string;
  /** Code the cited line has to contain for the answer to stand. */
  readonly evidence: string;
  readonly line: number;
}

const QUESTIONS: readonly Question[] = [
  {
    text: "Where is the password checked?",
    answer: "login() compares it with the stored hash before it creates a session.",
    evidence: "verify_password(",
    line: 12,
  },
  {
    text: "How long does a session last?",
    answer: "Twelve hours. The value is a constant at the top of the file.",
    evidence: "SESSION_HOURS = 12",
    line: 3,
  },
  {
    text: "How are unknown emails caught?",
    answer: "login() looks the user up first and stops if nobody is found.",
    evidence: "user is None",
    line: 9,
  },
];

const CHECK_STEP = 2;

/** The check itself: does the cited line really contain the evidence? */
const isSupported = (line: number, evidence: string) => SOURCE[line - 1].includes(evidence);

/** Question, three workflow nodes, fact-checker, cited line. */
function WorkflowGraph({ step }: { step: number }) {
  const edge = (isLit: boolean) =>
    `fill-none stroke-2 ${isLit ? "stroke-accent" : "stroke-white/20"}`;
  const node = (isLit: boolean) => (isLit ? "fill-accent" : "fill-white/25");

  return (
    <svg viewBox="0 0 400 96" aria-hidden="true" className="w-full max-w-md">
      <path d="M20 48H92" className={edge(step >= 1)} />
      <path d="M92 48C116 48 116 18 144 18S172 48 200 48" className={edge(step >= 1)} />
      <path d="M92 48C116 48 116 78 144 78S172 48 200 48" className={edge(step >= 1)} />
      <path d="M200 48H296" className={edge(step >= 2)} />
      <path d="M296 48H380" className={edge(step >= 3)} />
      <circle cx="20" cy="48" r="7" className={node(true)} />
      <circle cx="92" cy="48" r="7" className={node(step >= 1)} />
      <circle cx="144" cy="18" r="7" className={node(step >= 1)} />
      <circle cx="144" cy="78" r="7" className={node(step >= 1)} />
      <circle cx="200" cy="48" r="7" className={node(step >= 1)} />
      <path d="M296 34 310 48 296 62 282 48Z" className={node(step >= 2)} />
      <rect x="366" y="42" width="28" height="12" className={node(step >= 3)} />
    </svg>
  );
}

export function CodeAnatomyExplainer({ system }: ExplainerProps) {
  const player = useStepPlayer({ stepCount: system.flow.length });
  const { step, restart, goTo } = player;
  const [question, setQuestion] = useState(QUESTIONS[0]);
  /** A line the reader is trying out. Null means the real citation. */
  const [trialLine, setTrialLine] = useState<number | null>(null);

  const testedLine = trialLine ?? question.line;
  const passes = isSupported(testedLine, question.evidence);
  const [accuracy, questionCount] = system.metrics;

  const ask = (next: Question) => {
    setQuestion(next);
    setTrialLine(null);
    restart();
  };

  const tryLine = (line: number) => {
    setTrialLine(line === question.line ? null : line);
    goTo(CHECK_STEP);
  };

  // Any other step shows the real citation again.
  const framePlayer = {
    ...player,
    goTo: (next: number) => {
      setTrialLine(null);
      goTo(next);
    },
    toggle: () => {
      setTrialLine(null);
      player.toggle();
    },
  };

  return (
    <ExplainerFrame
      system={system}
      player={framePlayer}
      note="The file, questions and answers are samples. The check runs in your browser. The accuracy result comes from the real project."
    >
      <div role="group" aria-label="Sample questions" className="grid gap-2 md:grid-cols-3">
        {QUESTIONS.map((option) => (
          <button
            key={option.text}
            type="button"
            aria-pressed={option === question}
            onClick={() => ask(option)}
            className={optionClass(option === question)}
          >
            {option.text}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <WorkflowGraph step={step} />

          <div className={reveal(step >= 1)}>
            <p className="text-lg">{question.answer}</p>
            <p className="mt-2 font-mono text-sm text-accent">
              {FILE_NAME}:{testedLine}
            </p>
          </div>

          <div aria-live="polite" className={reveal(step >= CHECK_STEP)}>
            <p className={`font-semibold ${passes ? "text-accent" : "text-[#FCA5A5]"}`}>
              {passes ? "Citation verified" : "Citation rejected"}
            </p>
            <p className="mt-1 text-sm text-ink/80">
              Line {testedLine} {passes ? "contains" : "does not contain"}{" "}
              <code className="font-mono">{question.evidence}</code>
            </p>
          </div>

          <p className="telemetry mt-auto border-t border-hairline pt-4">
            {accuracy.value} verified / {questionCount.value} evals
          </p>
        </div>

        <div className="min-w-0">
          <div className="border border-hairline">
            <p className="border-b border-hairline px-3 py-2 font-mono text-sm text-muted">
              {FILE_NAME}
            </p>
            <ol className="overflow-x-auto py-2 font-mono text-[0.8125rem] leading-none">
              {SOURCE.map((code, index) => {
                const line = index + 1;
                const isTested = step >= CHECK_STEP && line === testedLine;
                const tone = !isTested
                  ? "border-transparent text-ink/70 hover:bg-white/6"
                  : passes
                    ? "border-accent bg-white/8 text-ink"
                    : "border-[#FCA5A5] bg-white/8 text-ink";
                // A blank line can never support an answer, so there is nothing to test.
                if (code === "") {
                  return (
                    <li key={line} className="flex h-7 items-center border-l-2 border-transparent pl-3">
                      <span className="w-5 text-right text-muted">{line}</span>
                    </li>
                  );
                }
                return (
                  <li key={line} className="w-max min-w-full">
                    <button
                      type="button"
                      aria-label={`Test line ${line} as the citation: ${code.trim()}`}
                      onClick={() => tryLine(line)}
                      className={`flex h-7 w-full max-md:h-11 items-center gap-4 border-l-2 pr-4 pl-3 text-left whitespace-pre -outline-offset-2 ${tone}`}
                    >
                      <span className={`w-5 text-right ${isTested ? "text-ink/80" : "text-muted"}`}>
                        {line}
                      </span>
                      <span>{code}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
          <p className="mt-3 text-sm text-muted">
            Click any line to test it as the citation instead.
          </p>
        </div>
      </div>
    </ExplainerFrame>
  );
}
