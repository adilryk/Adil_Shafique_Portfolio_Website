"use client";

import { useEffect, useState } from "react";
import { encryptSample } from "./encryptSample";
import { ExplainerFrame, optionClass, reveal, type ExplainerProps } from "./ExplainerFrame";
import { useStepPlayer } from "./useStepPlayer";

interface Tone {
  readonly name: string;
  readonly draft: string;
}

const SAMPLE_POST =
  "We stopped releasing on Fridays. Nobody misses it, and our weekends are ours again.";

const TONES: readonly Tone[] = [
  {
    name: "Professional",
    draft:
      "A sensible policy. Moving releases earlier in the week also leaves the whole team on hand if something needs a fix.",
  },
  {
    name: "Friendly",
    draft: "Love this! A quiet weekend is the best release note there is. Glad it’s working for you all.",
  },
  {
    name: "Supportive",
    draft:
      "Good on you for protecting your team’s time. Changes like this are harder to make than they look.",
  },
  {
    name: "Curious",
    draft:
      "Did anything change in how you plan the week? I’d like to know what happens to work that’s ready on a Friday.",
  },
  {
    name: "Insightful",
    draft:
      "The rule matters less than what it shows: if a Friday release feels risky, the release process is the thing to improve.",
  },
  {
    name: "Witty",
    draft: "Friday deploys: a great way to find out who still has their laptop open at dinner.",
  },
  {
    name: "Concise",
    draft: "Smart move. Calm weekends beat fast Fridays.",
  },
  {
    name: "Persuasive",
    draft:
      "More teams should try this. Pick one month, skip Friday releases, and ask everyone whether they want to go back.",
  },
];

const SAMPLE_KEY = "sample-key-not-real";
const KEY_DOTS = 12;

/** The pattern has fewer squares than the encrypted key has bytes. */
const PATTERN_COLUMNS = 8;
const PATTERN_ROWS = 4;
const SQUARE = 16;

const DRAFT_STEP = 2;
const REVIEW_STEP = 3;
const POSTED_STEP = 4;

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 fill-none stroke-accent stroke-[1.5]">
      <path d="M3.5 7.25h9v6h-9zM5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}

/** One square per encrypted byte, brighter for a higher value. */
function EncryptedPattern({ bytes }: { bytes: Uint8Array | null }) {
  return (
    <svg
      viewBox={`0 0 ${PATTERN_COLUMNS * SQUARE - 2} ${PATTERN_ROWS * SQUARE - 2}`}
      role="img"
      aria-label="The encrypted key, drawn as a random pattern of squares."
      className="w-full max-w-52 fill-accent"
    >
      {Array.from({ length: PATTERN_COLUMNS * PATTERN_ROWS }, (_, index) => (
        <rect
          key={index}
          x={(index % PATTERN_COLUMNS) * SQUARE}
          y={Math.floor(index / PATTERN_COLUMNS) * SQUARE}
          width={SQUARE - 2}
          height={SQUARE - 2}
          className="transition-opacity duration-300 ease-out"
          style={{ opacity: 0.1 + 0.9 * ((bytes?.[index] ?? 0) / 255) }}
        />
      ))}
    </svg>
  );
}

/** Encrypts a sample key for real, so the badge describes something that happened. */
function EncryptionBadge() {
  const [run, setRun] = useState(0);
  const [encrypted, setEncrypted] = useState<Uint8Array | null>(null);
  const [isUnavailable, setIsUnavailable] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    void encryptSample(SAMPLE_KEY).then((result) => {
      if (!isCurrent) return;
      setEncrypted(result);
      setIsUnavailable(result === null);
    });
    return () => {
      isCurrent = false;
    };
  }, [run]);

  return (
    <div className="border border-hairline p-4">
      <p className="flex items-center gap-2 font-semibold">
        <LockIcon />
        Encrypted in your browser
      </p>
      <dl className="mt-3 text-sm">
        <dt className="text-muted">A sample API key</dt>
        <dd className="mt-2 flex h-3 items-center gap-1.5">
          <span className="sr-only">Hidden</span>
          {Array.from({ length: KEY_DOTS }, (_, index) => (
            <span key={index} aria-hidden="true" className="size-1.5 rounded-full bg-ink" />
          ))}
        </dd>
        <dt className="mt-4 text-muted">What gets stored</dt>
        <dd className="mt-2">
          {isUnavailable ? (
            "Encryption needs a secure (HTTPS) page."
          ) : (
            <EncryptedPattern bytes={encrypted} />
          )}
        </dd>
      </dl>
      <p className="mt-3 text-sm text-ink/80">The same key gives a new pattern every time.</p>
      <button
        type="button"
        disabled={isUnavailable}
        onClick={() => setRun(run + 1)}
        className="mt-4 min-h-11 border border-white/25 px-4 text-sm font-semibold enabled:hover:border-accent disabled:opacity-40"
      >
        Encrypt again
      </button>
    </div>
  );
}

export function SocialCopilotExplainer({ system }: ExplainerProps) {
  // Opens on a finished draft that waits for approval, since that is the point of
  // the project. Only a person can move past the review.
  const player = useStepPlayer({
    stepCount: POSTED_STEP + 1,
    stopAt: REVIEW_STEP,
    startAt: REVIEW_STEP,
  });
  const { step, goTo } = player;
  const [tone, setTone] = useState(TONES[0]);
  const [isApproved, setIsApproved] = useState(false);
  const isPosted = step === POSTED_STEP;

  const chooseTone = (next: Tone) => {
    setTone(next);
    // A new draft has not been read yet, so an earlier approval does not count.
    setIsApproved(false);
    goTo(REVIEW_STEP);
  };

  const framePlayer = {
    ...player,
    toggle: () => {
      setIsApproved(false);
      if (isPosted) player.restart();
      else player.toggle();
    },
  };

  return (
    <ExplainerFrame
      system={system}
      player={framePlayer}
      lastStep={REVIEW_STEP}
      note="The post, tone names and drafts are samples written in advance. Nothing here is sent to LinkedIn."
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div>
          <div className="border border-hairline p-4 md:p-5">
            <p className="text-sm text-muted">A post in your feed</p>
            <p className="mt-2 text-lg">{SAMPLE_POST}</p>
          </div>

          <div className={`mt-6 ${reveal(step >= 1)}`}>
            <p id="tone-label" className="text-sm font-semibold">
              Pick one of {TONES.length} tones
            </p>
            <div
              role="group"
              aria-labelledby="tone-label"
              className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {TONES.map((option) => (
                <button
                  key={option.name}
                  type="button"
                  aria-pressed={option === tone}
                  onClick={() => chooseTone(option)}
                  className={optionClass(option === tone)}
                >
                  {option.name}
                </button>
              ))}
            </div>
          </div>

          <div className={`mt-6 ${reveal(step >= DRAFT_STEP)}`}>
            <div className={`border p-4 md:p-5 ${isPosted ? "border-accent" : "border-white/25"}`}>
              <p aria-live="polite" className="text-sm text-muted">
                {isPosted ? "Your reply, posted" : `Draft reply, ${tone.name.toLowerCase()} tone`}
              </p>
              <div className="mt-2 grid text-lg">
                {/* Drafts share one grid cell, so the tallest one sets the height. */}
                {TONES.map((option) => (
                  <p key={option.name} className={`[grid-area:1/1] ${reveal(option === tone && step >= DRAFT_STEP)}`}>
                    {option.draft}
                  </p>
                ))}
              </div>
            </div>

            <div className={`mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 ${reveal(step >= REVIEW_STEP)}`}>
              <button
                type="button"
                role="switch"
                aria-checked={isApproved}
                disabled={isPosted}
                onClick={() => setIsApproved(!isApproved)}
                className="flex min-h-11 items-center gap-3 font-semibold"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-11 items-center border px-0.5 ${
                    isApproved ? "border-accent" : "border-white/35"
                  }`}
                >
                  <span
                    className={`size-4 transition-transform duration-200 ease-out ${
                      isApproved ? "translate-x-[1.375rem] bg-accent" : "translate-x-0 bg-muted"
                    }`}
                  />
                </span>
                I’ve read it and approve
              </button>
              <button
                type="button"
                disabled={!isApproved || isPosted}
                onClick={() => goTo(POSTED_STEP)}
                className="min-h-11 bg-accent px-5 font-semibold text-void enabled:hover:bg-ink disabled:bg-white/10 disabled:text-muted"
              >
                {isPosted ? "Posted" : "Post reply"}
              </button>
            </div>
          </div>
        </div>

        <EncryptionBadge />
      </div>
    </ExplainerFrame>
  );
}
