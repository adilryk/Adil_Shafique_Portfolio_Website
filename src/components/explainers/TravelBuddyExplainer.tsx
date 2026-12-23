"use client";

import { useMemo, useState } from "react";
import { ExplainerFrame, optionClass, reveal, type ExplainerProps } from "./ExplainerFrame";
import { useStepPlayer } from "./useStepPlayer";

interface Point {
  readonly x: number;
  readonly y: number;
}

interface Place {
  readonly name: string;
  readonly region: string;
  /** Position on the meaning map, 0 to 100. Similar places sit close together. */
  readonly meaning: Point;
  readonly latitude: number;
  readonly longitude: number;
}

interface Question {
  readonly text: string;
  readonly meaning: Point;
}

const PLACES: readonly Place[] = [
  { name: "Attabad Lake", region: "Gilgit-Baltistan", meaning: { x: 72, y: 20 }, latitude: 36.34, longitude: 74.87 },
  { name: "Naltar Valley", region: "Gilgit-Baltistan", meaning: { x: 84, y: 42 }, latitude: 36.16, longitude: 74.18 },
  { name: "Saif ul Malook", region: "Khyber Pakhtunkhwa", meaning: { x: 66, y: 36 }, latitude: 34.88, longitude: 73.69 },
  { name: "Fairy Meadows", region: "Gilgit-Baltistan", meaning: { x: 88, y: 62 }, latitude: 35.39, longitude: 74.58 },
  { name: "Skardu", region: "Gilgit-Baltistan", meaning: { x: 93, y: 10 }, latitude: 35.3, longitude: 75.63 },
  { name: "Lahore Fort", region: "Punjab", meaning: { x: 13, y: 30 }, latitude: 31.588, longitude: 74.315 },
  { name: "Badshahi Mosque", region: "Punjab", meaning: { x: 26, y: 14 }, latitude: 31.588, longitude: 74.31 },
  { name: "Rohtas Fort", region: "Punjab", meaning: { x: 38, y: 36 }, latitude: 32.97, longitude: 73.57 },
  { name: "Taxila", region: "Punjab", meaning: { x: 10, y: 50 }, latitude: 33.75, longitude: 72.8 },
  { name: "Mohenjo-daro", region: "Sindh", meaning: { x: 22, y: 64 }, latitude: 27.33, longitude: 68.14 },
  { name: "Kund Malir", region: "Balochistan", meaning: { x: 68, y: 80 }, latitude: 25.39, longitude: 65.46 },
  { name: "Hingol National Park", region: "Balochistan", meaning: { x: 52, y: 62 }, latitude: 25.45, longitude: 65.5 },
  { name: "Derawar Fort", region: "Punjab", meaning: { x: 38, y: 84 }, latitude: 28.77, longitude: 71.33 },
];

const QUESTIONS: readonly Question[] = [
  { text: "Somewhere quiet with mountain lakes?", meaning: { x: 76, y: 33 } },
  { text: "Which old forts and mosques should I see?", meaning: { x: 27, y: 26 } },
  { text: "Can we drive through desert and coast?", meaning: { x: 53, y: 78 } },
];

const MATCH_COUNT = 3;

/** Question, search, matches, planner, plan on the phone. */
const STEP_COUNT = 5;

function findNearest(question: Question): readonly Place[] {
  const distance = ({ meaning }: Place) =>
    (meaning.x - question.meaning.x) ** 2 + (meaning.y - question.meaning.y) ** 2;
  return [...PLACES].sort((a, b) => distance(a) - distance(b)).slice(0, MATCH_COUNT);
}

/** Starts at the best match, then always goes to the closest place left. */
function planTrip(matches: readonly Place[]): readonly Place[] {
  const remaining = [...matches];
  const route = remaining.splice(0, 1);
  while (remaining.length > 0) {
    const here = route[route.length - 1];
    const distance = (place: Place) =>
      (place.latitude - here.latitude) ** 2 + (place.longitude - here.longitude) ** 2;
    remaining.sort((a, b) => distance(a) - distance(b));
    route.push(...remaining.splice(0, 1));
  }
  return route;
}

const routeKey = (route: readonly Place[]) => route.map((place) => place.name).join(" > ");

export function TravelBuddyExplainer({ system }: ExplainerProps) {
  const player = useStepPlayer({ stepCount: STEP_COUNT });
  const { step, restart } = player;
  const [question, setQuestion] = useState(QUESTIONS[0]);
  /** The route from every planner run for this question, first run first. */
  const [reruns, setReruns] = useState<readonly string[]>([]);

  const matches = useMemo(() => findNearest(question), [question]);
  const route = useMemo(() => planTrip(matches), [matches]);
  const runCount = reruns.length + 1;
  const areIdentical = reruns.every((key) => key === routeKey(route));

  const ask = (next: Question) => {
    setQuestion(next);
    setReruns([]);
    restart();
  };

  return (
    <ExplainerFrame
      system={system}
      player={player}
      lastStep={STEP_COUNT - 1}
      note="A small working model with sample places. Its map has two dimensions, where real sentence embeddings have hundreds, and its planner uses one rule."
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

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div>
          <div
            role="img"
            aria-label={
              step >= 2
                ? `Map of meaning. Closest to the question: ${matches.map((place) => place.name).join(", ")}.`
                : "Map of meaning, where similar places sit close together."
            }
            className="relative h-72 overflow-hidden border border-hairline md:h-80"
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full stroke-accent"
            >
              {matches.map((place) => (
                <line
                  key={place.name}
                  x1={question.meaning.x}
                  y1={question.meaning.y}
                  x2={place.meaning.x}
                  y2={place.meaning.y}
                  vectorEffect="non-scaling-stroke"
                  className={`transition-opacity duration-500 ${step >= 2 ? "opacity-70" : "opacity-0"}`}
                />
              ))}
            </svg>

            {PLACES.map((place) => {
              const isMatch = step >= 2 && matches.includes(place);
              return (
                <div
                  key={place.name}
                  className="absolute"
                  style={{ left: `${place.meaning.x}%`, top: `${place.meaning.y}%` }}
                >
                  <span
                    className={`absolute -top-1 -left-1 size-2 rounded-full transition-transform duration-500 ${
                      isMatch ? "scale-150 bg-accent" : "bg-muted"
                    }`}
                  />
                  <span
                    className={`absolute top-2 -translate-x-1/2 bg-void px-1 text-xs whitespace-nowrap ${isMatch ? "text-ink" : "text-muted max-md:hidden"}`}
                  >
                    {place.name}
                  </span>
                </div>
              );
            })}

            <div
              className="absolute inset-0 transition-transform duration-1000 ease-out"
              style={{
                transform:
                  step >= 1
                    ? `translate(${question.meaning.x}%, ${question.meaning.y}%)`
                    : "translate(50%, 108%)",
              }}
            >
              <span className="absolute -top-2 -left-2 size-4 rotate-45 border-2 border-accent bg-void" />
            </div>
          </div>
          <p className="mt-3 text-sm text-muted">
            Places with similar meaning sit close together. The diamond is the question.
          </p>

          <div className={`mt-6 border-t border-hairline pt-5 ${reveal(step >= 3)}`}>
            <p>
              <span className="font-semibold">Rule:</span> start at the best match, then go to the
              closest place left.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                onClick={() => setReruns([...reruns, routeKey(planTrip(findNearest(question)))])}
                className="min-h-11 border border-white/25 px-4 text-sm font-semibold hover:border-accent"
              >
                Plan it again
              </button>
              <p aria-live="polite" className="text-sm text-ink/80">
                {runCount === 1
                  ? "Run it as often as you like."
                  : areIdentical
                    ? `${runCount} runs, the same plan every time.`
                    : "The plans differ."}
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[17rem] rounded-[1.75rem] border border-white/25 p-3">
          <div className="flex h-full min-h-[24rem] flex-col rounded-[1.1rem] bg-white/4 p-4">
            <p className="font-display font-medium tracking-[-0.02em]">Travel Buddy</p>
            <p className="mt-4 ml-6 self-end rounded-xl rounded-br-none bg-accent px-3 py-2 text-sm text-void">
              {question.text}
            </p>
            <div className={`mt-5 flex-1 ${reveal(step >= 4)}`}>
              <p className="text-sm font-semibold">Your three-day plan</p>
              <ol className="mt-2">
                {route.map((place, index) => (
                  <li key={place.name} className="border-t border-hairline py-2.5">
                    <span className="block text-xs text-muted">Day {index + 1}</span>
                    <span className="block text-sm">{place.name}</span>
                    <span className="block text-xs text-muted">{place.region}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </ExplainerFrame>
  );
}
