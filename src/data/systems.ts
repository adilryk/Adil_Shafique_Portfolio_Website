import type { ExternalUrl } from "./profile";

/** Morph states of the 3D stage. Each pipeline stage maps to one. */
export type StageState = "LATTICE" | "CLUSTERS" | "CORE";

export type SystemId = "SYS-01" | "SYS-02" | "SYS-03" | "SYS-04";

export type SystemSlug =
  | "travel-buddy"
  | "codeanatomy"
  | "qlora-price-predictor"
  | "social-ai-copilot";

export interface Metric {
  readonly value: string;
  readonly label: string;
  /** Goes between the two when they share a line. A space unless set. */
  readonly separator?: string;
}

export interface FlowStep {
  readonly name: string;
  readonly detail: string;
}

export interface CaseSection {
  readonly title: string;
  readonly body: string;
}

export interface System {
  readonly id: SystemId;
  readonly slug: SystemSlug;
  readonly name: string;
  readonly kind: string;
  readonly period: string;
  readonly summary: string;
  readonly stack: readonly string[];
  /** The few that fit on one line of a share card. */
  readonly coreStack: readonly string[];
  /** Measured or counted figures only. Empty when nothing is claimed. */
  readonly metrics: readonly Metric[];
  /** Leads the project's card in place of the first metric. */
  readonly highlight?: Metric;
  /** What the figures do and do not show. */
  readonly evidence: string;
  readonly sections: readonly CaseSection[];
  /** The path a request or a training run takes, in order. */
  readonly flow: readonly FlowStep[];
  /** Shown as private, available on request, while it is empty. */
  readonly repoUrl: ExternalUrl;
  readonly demoUrl: ExternalUrl;
  /** The public model or adapter on Hugging Face. */
  readonly hfUrl: ExternalUrl;
  /** What Hugging Face holds. Shown as private while hfUrl is empty. */
  readonly hfItem?: string;
  readonly stage: StageState;
}

export interface PipelineStage {
  readonly state: StageState;
  readonly name: string;
  /** What the particle shape looks like, in plain words. */
  readonly shape: string;
  readonly summary: string;
  readonly body: string;
  readonly tools: readonly string[];
}

/**
 * The price predictor's adapter. Paste its address here once the repository is
 * public: the link appears, and the wording below changes to match.
 */
const ADAPTER_URL: ExternalUrl = null;

/** Strongest evidence first. Every list on the site follows this order. */
export const systems: readonly System[] = [
  {
    id: "SYS-02",
    slug: "codeanatomy",
    name: "CodeAnatomy",
    kind: "Codebase explainer",
    period: "Jul 2026",
    summary:
      "An assistant that explains a codebase and prepares you for technical interviews, citing the exact source lines behind each answer.",
    stack: ["FastAPI", "LangGraph", "Python", "Citation Verification Harness"],
    coreStack: ["FastAPI", "LangGraph", "Python", "Citation Verification Harness"],
    metrics: [
      { value: "100%", label: "source-line citation accuracy" },
      { value: "105", label: "test questions" },
    ],
    evidence:
      "Citation accuracy shows that the cited source lines were correct across all 105 test questions. It does not score how well an explanation is written.",
    sections: [
      {
        title: "Every answer points to the code",
        body: "CodeAnatomy cites exact source lines rather than guessing, so you can open the file and check the explanation yourself.",
      },
      {
        title: "Citations are checked automatically",
        body: "A LangGraph workflow passes answers through a fact-checking step, and a verification harness tests the cited lines against the source.",
      },
      {
        title: "Functions are traced step by step",
        body: "You can follow a function's execution one step at a time instead of reading a single block of summary text.",
      },
      {
        title: "Mock interviews are scored",
        body: "The same understanding of the code powers practice interviews, with scored feedback on your answers.",
      },
    ],
    flow: [
      { name: "Question", detail: "You ask about a codebase" },
      { name: "LangGraph nodes", detail: "The workflow drafts an answer" },
      { name: "Fact-checker", detail: "Citations are tested against the source" },
      { name: "Cited lines", detail: "The answer links to exact lines" },
    ],
    repoUrl: "https://github.com/adilryk/CodeAnatomy",
    demoUrl: null,
    hfUrl: null,
    stage: "CLUSTERS",
  },
  {
    id: "SYS-03",
    slug: "qlora-price-predictor",
    name: "Llama 3.2 3B QLoRA Price Predictor",
    kind: "Fine-tuned model",
    period: "Dec 2026",
    summary:
      "A quantized Llama 3.2 3B model fine-tuned to predict a product's price from its written description.",
    stack: [
      "PyTorch",
      "PEFT",
      "TRL",
      "4-bit QLoRA",
      "Weights & Biases",
      "Hugging Face Hub",
      "Colab T4 GPU",
    ],
    coreStack: ["PyTorch", "PEFT", "TRL", "4-bit QLoRA", "Weights & Biases"],
    metrics: [
      { value: "$67.07", label: "average error" },
      { value: "200", label: "held-out test items" },
      { value: "20,000", label: "training descriptions" },
    ],
    evidence:
      "The $67.07 figure is the average error on 200 items kept out of training. It is one average over one test set, so it does not show how the error varies with price.",
    sections: [
      {
        title: "Four-bit weights fit the model on a T4",
        body: "The base model is loaded with 4-bit quantization, which cuts its memory use enough to fine-tune it on a single Colab T4 GPU.",
      },
      {
        title: "Only the adapter is trained",
        body: "QLoRA freezes the quantized base model and trains a small set of LoRA weights on top. PEFT and TRL handle the adapter and the training loop.",
      },
      {
        title: "Testing uses items the model has not seen",
        body: "Training used 20,000 product descriptions, with runs tracked in Weights & Biases. The error was then measured on 200 separate items.",
      },
      {
        title: ADAPTER_URL ? "The adapter is public" : "The adapter is saved, but private for now",
        body: ADAPTER_URL
          ? "The trained adapter is on Hugging Face Hub, separate from the base model it extends."
          : "The trained adapter is stored on Hugging Face Hub, separate from the base model it extends. The repository is private at the moment, so there is no public download.",
      },
    ],
    flow: [
      { name: "Descriptions", detail: "20,000 products for training" },
      { name: "4-bit base model", detail: "Llama 3.2 3B, quantized and frozen" },
      { name: "LoRA adapter", detail: "The only weights that train" },
      { name: "Held-out test", detail: "200 items, $67.07 average error" },
      { name: "Hugging Face Hub", detail: ADAPTER_URL ? "The adapter is public" : "The adapter is stored privately" },
    ],
    repoUrl: "https://github.com/adilryk/Price_Prediction_Llama_3_2_3B_QLora_FineTuned",
    demoUrl: null,
    hfUrl: ADAPTER_URL,
    hfItem: "Adapter",
    stage: "CORE",
  },
  {
    id: "SYS-01",
    slug: "travel-buddy",
    name: "Travel Buddy App",
    kind: "Final-year project",
    period: "2026–2027",
    summary:
      "An AI-powered social travel platform for Pakistan, with a chatbot that answers from retrieved places and a trip planner that follows fixed rules.",
    stack: [
      "Flutter",
      "Django REST Framework",
      "PostgreSQL",
      "Channels/Redis",
      "Celery",
      "Firebase Push",
      "React/TS Admin Portal",
      "Sentence-BERT",
      "OpenAI-compatible LLM API",
    ],
    coreStack: ["Flutter", "Django REST Framework", "PostgreSQL", "Sentence-BERT"],
    metrics: [],
    highlight: { value: "Full-stack AI app", label: "phone app, API, live chat and admin portal" },
    evidence:
      "This is a final-year project, and no benchmark figures are claimed for it here.",
    sections: [
      {
        title: "The chatbot retrieves before it answers",
        body: "Sentence-BERT turns a traveler's question into an embedding and finds the closest matches. The language model then writes its answer from that retrieved context.",
      },
      {
        title: "The trip planner is deterministic",
        body: "Itineraries come from a rule-based engine running over a curated dataset of places in Pakistan. The same request produces the same plan, so the language model is never asked to invent a route.",
      },
      {
        title: "Travelers talk in real time",
        body: "Chat runs over WebSockets with Django Channels and Redis. Communities sit alongside it, Celery handles XP and badges in the background, and Firebase delivers push notifications.",
      },
      {
        title: "Accounts and moderation are part of the product",
        body: "People sign in with JWT-backed accounts, Google or Facebook. Moderators work from a separate portal built in React and TypeScript.",
      },
    ],
    flow: [
      { name: "Question", detail: "A traveler asks in the Flutter app" },
      { name: "Embedding search", detail: "Sentence-BERT finds the closest matches" },
      { name: "Places dataset", detail: "Curated records for Pakistan" },
      { name: "Trip planner", detail: "Fixed rules build the itinerary" },
      { name: "Flutter app", detail: "The plan appears on the phone" },
    ],
    repoUrl: null,
    demoUrl: null,
    hfUrl: null,
    stage: "LATTICE",
  },
  {
    id: "SYS-04",
    slug: "social-ai-copilot",
    name: "Social AI Copilot",
    kind: "Chrome extension",
    period: "Nov 2026",
    summary:
      "A privacy-first Chrome extension that drafts LinkedIn comments and replies, then waits for you to approve them.",
    stack: [
      "TypeScript",
      "Chrome Extensions API",
      "Web Crypto",
      "Google Sheets/CSV Export",
    ],
    coreStack: ["TypeScript", "Chrome Extensions API", "Web Crypto", "Google Sheets/CSV Export"],
    metrics: [
      { value: "Human-in-the-loop", label: "nothing posts without approval", separator: ": " },
      { value: "8", label: "customizable comment and reply tones" },
    ],
    evidence:
      "The approval step and the eight tones are how the extension is built. Neither is a quality score for the replies it writes.",
    sections: [
      {
        title: "You choose the tone",
        body: "The extension drafts comments and replies in eight tones, and each one can be customized.",
      },
      {
        title: "Nothing posts without your review",
        body: "Every draft stops for human approval. You read it and decide whether it goes on LinkedIn.",
      },
      {
        title: "Keys and data are encrypted in the browser",
        body: "API keys and user data are encrypted on your side with the Web Crypto API.",
      },
      {
        title: "Leads leave in a usable format",
        body: "The extension captures leads and exports them cleanly to Google Sheets or CSV.",
      },
    ],
    flow: [
      { name: "LinkedIn post", detail: "You pick something to answer" },
      { name: "Tone", detail: "One of eight, customizable" },
      { name: "Draft", detail: "The model writes a reply" },
      { name: "Your review", detail: "You approve it or leave it" },
      { name: "Reply", detail: "Only approved text is posted" },
    ],
    repoUrl: "https://github.com/adilryk/Social-AI-Copilot",
    demoUrl: null,
    hfUrl: null,
    stage: "CORE",
  },
];

export const pipelineStages: readonly PipelineStage[] = [
  {
    state: "LATTICE",
    name: "Retrieve",
    shape: "ordered grid",
    summary: "Find the right facts first.",
    body: "Text becomes embeddings, and a question is matched to its nearest neighbors. The model then answers from what was found instead of from memory.",
    tools: ["Sentence-BERT", "RAG (AI Search)", "PostgreSQL"],
  },
  {
    state: "CLUSTERS",
    name: "Orchestrate and verify",
    shape: "linked groups",
    summary: "Give each step one job, then check the result.",
    body: "A graph of small steps handles the work, and one of those steps exists only to test the others. An answer that cites a source line has that line checked.",
    tools: ["LangGraph", "FastAPI", "Citation Verification Harness"],
  },
  {
    state: "CORE",
    name: "Fine-tune and deploy",
    shape: "dense sphere",
    summary: "Specialize the model and put it in someone's hands.",
    body: "When prompting is not enough, a small adapter teaches a quantized model one task, and a held-out test set shows how well it learned. The last step is a product with a person in control.",
    tools: ["PEFT", "TRL", "4-bit QLoRA", "Weights & Biases", "Chrome Extensions API"],
  },
];

/** One result as running text, such as "100% source-line citation accuracy". */
export function formatMetric({ value, label, separator = " " }: Metric): string {
  return `${value}${separator}${label}`;
}

export function getSystem(slug: string): System | undefined {
  return systems.find((system) => system.slug === slug);
}

export function getNextSystem(slug: SystemSlug): System {
  const index = systems.findIndex((system) => system.slug === slug);
  return systems[(index + 1) % systems.length];
}
