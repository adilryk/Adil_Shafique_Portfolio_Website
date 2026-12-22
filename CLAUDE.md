# CLAUDE.md — Adil Shafique // Applied AI Systems Portfolio

## Agent Operating Rules (Opus 5.6)
1. **Plan First:** Before calling tools on a new phase, state your concrete plan in 2–3 sentences. Give a brief update alongside tool calls whenever starting a new subsystem, changing approach, or running a slow build/verification step.
2. **Finish Without Unnecessary Check-Ins:** Treat minor lint/type warnings or prior notes as things to inspect and fix—not reasons to halt. Complete the requested phase cleanly and report minor side effects at the end. Only pause if a step risks data loss or requires missing credentials/URLs.
3. **Strict Scope Discipline:** Modify only files required for the active phase. Do not refactor unrelated components without being asked.
4. **No Stubs or Abbreviations:** Write complete, production-ready shader math, TypeScript types, and case study content. Never insert `// TODO` placeholders or dummy Lorem Ipsum copy.

---

## 1. Positioning & Real Candidate Data (Do Not Invent Metrics)
- **Name:** Adil Shafique
- **Role:** Applied AI Engineer — Evaluated LLM Systems, Multi-Agent Workflows & Full-Stack AI
- **Location:** Lahore, Pakistan
- **Education:** BS Artificial Intelligence (BS AI), COMSATS University Islamabad, Lahore Campus (Expected Jan 2027)
- **Contact:** `adilshafiqryk007@gmail.com` | `0325-0336184` | Placeholders for `GITHUB_URL` and `LINKEDIN_URL` centralized in `src/data/profile.ts`
- **Skills:**
  - *AI & ML:* LLMs, AI Agents, RAG (AI Search), Custom Model Fine-Tuning (QLoRA/PEFT/TRL), AI Testing & Evaluation, Prompt & Context Engineering
  - *Software Engineering:* Python, TypeScript, JavaScript, SQL, FastAPI, React, Next.js, Django REST, Flutter
  - *Infra & Deployment:* Docker, Git, PostgreSQL, Redis/Channels, Celery, Firebase, AWS, OpenAI/Claude/Gemini APIs, Automated Testing
- **Certifications:**
  - AI Engineer Core Track: LLM Engineering, RAG, QLoRA, Agents — Udemy (Oct 2026)
  - Introduction to LangChain – Python — LangChain Academy (Dec 2026)
  - Generative AI for Everyone — DeepLearning.AI (Jul 2025)
  - AI For Everyone — DeepLearning.AI (Jul 2025)

### Verified Systems (Exact Metrics Only)
1. **`SYS-01` Travel Buddy App (FYP, 2026–2027)**
   - AI-powered social travel platform for Pakistan.
   - Stack: Flutter, Django REST Framework, PostgreSQL, Channels/Redis, Celery, Firebase Push, React/TS Admin Portal, Sentence-BERT, OpenAI-compatible LLM API.
   - Highlights: RAG travel chatbot (Sentence-BERT embeddings + LLM) + deterministic trip-planner engine over curated Pakistan places dataset; JWT/Google/Facebook auth, real-time WebSocket chat, communities, XP/badge gamification via Celery, React/TS moderation portal.
2. **`SYS-02` CodeAnatomy (Jul 2026)**
   - AI codebase explainer & technical interview prep assistant.
   - Stack: FastAPI, LangGraph, Python, Citation Verification Harness.
   - Verified Metrics: **100% source-line citation accuracy** (automated fact-checking cites exact source lines rather than guessing), verified across **105 test questions** with near-instant response times; step-by-step function execution tracing & scored mock interview feedback.
3. **`SYS-03` Llama 3.2 3B QLoRA Price Predictor (Dec 2026)**
   - Quantized LLM fine-tuning for product price prediction.
   - Stack: PyTorch, PEFT, TRL, 4-bit QLoRA, Weights & Biases, Hugging Face Hub, Colab T4 GPU.
   - Verified Metrics: Trained on **20,000 product descriptions**, evaluated on **200 held-out test items** achieving **$67.07 average error**; adapter published to Hugging Face Hub.
4. **`SYS-04` Social AI Copilot (Nov 2026)**
   - Privacy-first LinkedIn Chrome Extension.
   - Stack: TypeScript, Chrome Extensions API, Web Crypto (browser-side encryption), Google Sheets/CSV Export.
   - Verified Metrics: **8 customizable comment/reply tones** with human-in-the-loop review before posting; lead capture, clean Sheets/CSV exports, browser-side encrypted API keys & user data.

---

## 2. Visual System & HUD Architecture
- **Aesthetic:** Instrumented dark aerospace / AI research lab hardware. Never generic SaaS purple-on-black slop.
- **Color Tokens (`globals.css` CSS variables):**
  - `--bg-void: #05070A`
  - `--bg-panel: rgba(12, 16, 23, 0.84)` (NO `backdrop-filter: blur()` on scrolling elements over WebGPU canvas)
  - `--border-hairline: rgba(255, 255, 255, 0.08)`
  - `--ink-primary: #EAECEF`
  - `--ink-muted: #7D8899`
  - `--accent` (user-switchable via HUD): Cyan-Ice `#38BDF8` (default) | Phosphor Acid `#A3E635` | Aerospace Amber `#F59E0B`
- **Typography (`next/font/google`):**
  - Display: `Space Grotesk` (`-0.03em` tracking)
  - Body: `Plus Jakarta Sans`
  - Telemetry / Specs / Indices: `JetBrains Mono` (`11px–12px`, uppercase, `+0.08em` tracking)
- **Fixed HUD Frame:**
  - `pointer-events-none` outer shell with subtle corner crosshairs, top-left status pill (`SYS.ONLINE // LAHORE PK`), top-right route nav + `CMD+K` trigger, left-edge scroll depth ruler, bottom-right live cursor XYZ readout + accent switcher + reduced-motion toggle.
  - Real semantic HTML rendered first via Next.js App Router for instant LCP (<1.5s) and full SEO/accessibility.

---

## 3. 3D WebGPU + TSL Shader Engine Rules
- Isolate inside `src/components/canvas/NeuralStage.tsx`, loaded via `next/dynamic(..., { ssr: false })`.
- Use Three.js `WebGPURenderer` (with `await renderer.init()` and automatic WebGL 2 fallback) + **TSL (`three/tsl`)** node materials—do not write fragile raw GLSL strings where TSL nodes work cleanly.
- **Signature Centerpiece:** One procedural GPU particle/field system with 3 morph states driven by a TSL `uniform` (`uMorph`):
  - State 0 (`LATTICE`): Ordered neural embedding grid (Hero / Retrieval).
  - State 1 (`CLUSTERS`): Multi-agent orbital nodes with subtle dynamic connection arcs (Orchestration / LangGraph).
  - State 2 (`CORE`): Dense quantized harmonic sphere with Fresnel glow & dispersion control (Fine-Tuning / Deployment).
- **Performance Guardrails (Mandatory):**
  - Cap DPR: `Math.min(window.devicePixelRatio, 1.5)` desktop, `1.25` mobile.
  - Particle budget: `~8,000` desktop, `~2,500` mobile.
  - Pause `requestAnimationFrame` when off-screen or `document.hidden === true`.
  - **3-Tier Fallback:** Desktop full WebGPU/TSL -> Mobile reduced count/no scroll-pin -> `prefers-reduced-motion` or missing GPU context renders pure CSS radial telemetry grid (zero Three.js mount).

---

## 4. Motion Choreography & Code-Generated Explainers
- **Single RAF Clock:** Mount Lenis with `autoRaf: false` inside `src/components/providers/SmoothScrollProvider.tsx` and tick it inside `gsap.ticker.add()` with `gsap.ticker.lagSmoothing(0)`.
- **Cleanup:** Wrap every GSAP animation and `ScrollTrigger` in `useGSAP(() => { ... }, { scope })` from `@gsap/react`. Wrap pinning/scrubbing in `gsap.matchMedia()` respecting `(prefers-reduced-motion: reduce)`.
- **Compositor-Only CSS:** Animate only `transform` and `opacity`.
- **Interactive Code-Generated Explainers (`src/components/explainers/`):**
  Build one lightweight, self-contained animated SVG/Canvas architecture explainer per project (no heavy MP4s):
  1. `TravelBuddyExplainer.tsx`: Interactive query flowing through Sentence-BERT embedding search -> Curated Pakistan Places DB -> Deterministic Trip Planner -> Flutter UI preview.
  2. `CodeAnatomyExplainer.tsx`: Clickable mock codebase question tracing through LangGraph nodes -> Fact-Checker -> highlighting exact cited source line (`100% verified / 105 evals`).
  3. `QLoRAExplainer.tsx`: Interactive scrubbable visual showing 4-bit quantization + LoRA adapter training across 20K items converging to `$67.07` avg test error on 200 items.
  4. `SocialCopilotExplainer.tsx`: Live interactive 8-tone switcher drafting a sample LinkedIn reply with visible browser-side encryption badge & human-in-the-loop approval toggle.

---

## 5. Folder Structure
- `src/app/` — App Router routes (`/`, `/systems`, `/systems/[slug]`, `/pipeline`, `/dossier`, `/comms`)
- `src/data/` — `profile.ts`, `systems.ts` (typed single source of truth)
- `src/components/hud/` — `HudFrame.tsx`, `CommandPalette.tsx`, `TelemetryBar.tsx`, `TerminalModule.tsx`
- `src/components/canvas/` — `NeuralStage.tsx`, `AdaptiveCanvasWrapper.tsx`, `tsl/neuralFieldShader.ts`
- `src/components/explainers/` — 4 interactive project architecture explainers
- `src/components/providers/` — `SmoothScrollProvider.tsx`, `ThemeProvider.tsx`
