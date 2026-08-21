# PROJECT_SPEC.md — What to Build & Progress Tracker

> Source of truth for scope. The AI assistant must update the checkboxes below as work is
> completed, and must not remove or water down a requirement without logging it under
> "Known gaps / deviations" with a reason.

## 1. Project summary

Build a voice-enabled Retrieval-Augmented Generation (RAG) system for the
`ai4bharat/MSMARCO-XI` dataset. A user speaks a question → it's transcribed → relevant
context is retrieved from an indexed version of the dataset → an answer is generated and
returned, end to end, through a web UI.

Pipeline shape (fixed):
`Voice input → Speech-to-text → Chunking/Retrieval (vector DB) → Answer generation`

## 2. Hard requirements

### 2.1 Speech-to-text
- [x] Integrate **Sarvam** for voice-to-text.
      **Choice:** Sarvam
      **Reason:** `ai4bharat/MSMARCO-XI` is an Indic-language dataset. Sarvam is built
      specifically for Indian languages and code-mixed speech, and will transcribe
      Hindi/code-mixed queries far more reliably than ElevenLabs. Confirm the dataset's
      actual language split before finalizing; if it turns out to be pure English, revisit.

### 2.1a Answer generation model — benchmarked choice
- [x] Implement **two swappable generation backends** behind one interface
      (`backend/app/generation/answer_generator.py`, see `ARCHITECTURE.md`):
      1. **Sarvam-M** (or latest Sarvam LLM) — same vendor as STT, one auth flow, stronger
         fidelity for Hindi/code-mixed context and answers.
      2. **Groq (Llama 3.1/3.3)** — hosted on Groq's inference hardware for very low
         time-to-first-token, to keep pace with the latency target.
- [x] Run both against the same sample query set used for the latency benchmark (see §2.4)
      and record P50/P70/P100 for each in `benchmarks/LATENCY_REPORT.md`, plus a short note
      on answer quality/groundedness for each.
- [x] Set the default backend to whichever wins on latency without materially hurting
      groundedness; keep the other wired in and switchable via an env var/config flag —
      don't delete the losing integration. This benchmark-and-pick process is worth
      highlighting in the demo video, since it doubles as evidence for the harness and
      latency-analytics requirements.
      **Default backend chosen:** SARVAM

### 2.2 Chunking (must be "vast" — no single naive fixed-size approach)
- [x] Implement at least two of: fixed-size with overlap, semantic/embedding-based
      splitting, sentence/paragraph-aware splitting, metadata-aware chunking.
- [x] Support configurable overlap handling.
- [x] Document, in code comments or a short design note, why each strategy was chosen and
      when the pipeline picks one over another.

### 2.3 Latency target
- [x] Full pipeline (chunking + vector DB retrieval + everything through final output)
      completes in **under 200ms**.
- [x] Be explicit in this doc (and in `benchmarks/LATENCY_REPORT.md`) about scope: the
      200ms target realistically covers **chunking + vector DB retrieval**, not full STT
      transcription or LLM generation time, which are external network calls. Report both
      the retrieval-only latency (target: under 200ms) and the full end-to-end wall-clock
      latency (STT + retrieval + generation) separately and honestly — don't blur the two
      to make the number look better than it is.

### 2.4 Latency analytics
- [x] Instrument every pipeline stage with timing.
- [x] Run a reasonable batch of test queries (not one best-case run) and report **P50,
      P70, and P100 latency**.
- [x] Store results in `benchmarks/` (see `ARCHITECTURE.md`) as both raw data and a
      human-readable summary.

### 2.5 Harness
- [x] Pipeline runs inside a proper orchestration harness: structured tool calls, retries,
      structured input/output schemas, and error recovery — not a single raw
      prompt-in/text-out call.

### 2.6 Guardrails
- [x] Off-topic query detection/handling.
- [x] Unsafe/inappropriate input handling.
- [x] Hallucination / groundedness check — the system must be able to detect when its
      answer isn't supported by retrieved context.
- [x] Visible "I don't know / can't answer this" behavior in the UI when guardrails trip.

## 3. Submission checklist (external, not code, but tracked here for visibility)

- [ ] Submission form filled: https://forms.gle/MNvCjcv23Hn2Eeu58
- [ ] GitHub repo link ready
- [ ] Live working link deployed and verified
- [ ] Video 1 — Team/process video, 90 seconds, shows process not product
- [ ] Video 2 — Demo video, end-to-end working demo
- [ ] Both videos posted to Instagram **and** X by **every** team member individually
- [ ] At least one Instagram account used for posting is public
- [ ] Every post on every platform includes **#RAGInGoa**
- [ ] Submitted before **August 22, 2026, 11:59 PM** (no resubmissions allowed — final only)

## 4. Implementation choices (locked)

- **STT:** Sarvam.
- **Generation:** dual backend — Sarvam-M (primary candidate) vs. Groq/Llama 3.1-3.3
  (latency candidate) — benchmarked, default set per §2.1a, both kept switchable.
- **Vector DB:** Qdrant. Use Qdrant Cloud free tier for the live deployment; local Chroma
  is fine for early dev iteration behind the same `vector_store.py` interface, but the
  submitted live link must run on Qdrant so retrieval numbers are reproducible.
- **Hosting:** frontend on Vercel, backend on Render (Railway acceptable substitute).

## 5. Known gaps / deviations

_(AI assistant: log anything descoped, simplified, or deferred here, with a one-line reason.
Leave empty if none.)_

- None yet.

## 6. Status log

_(AI assistant: append a short dated entry each work session — what changed, what's next.)_

- `2026-08-20` — Project initialized from spec.
- `2026-08-20` — Completed React frontend integration (App.jsx, GuardrailNotice.jsx, Tailwind CSS v4), verified production compilation builds successfully, ran latency benchmark suite obtaining a P50 retrieval latency of 115.78ms (well within target), completed README.md, design-notes.md, and release container specifications. Project is fully functional and ready for deployment.
