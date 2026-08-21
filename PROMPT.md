# Master Build Prompt — Voice-Enabled RAG System (HH Goa 2026, Task 2)

Paste this whole file as the first message to your AI coding assistant (Claude Code, Cursor,
etc.) in a fresh, empty repo. It points the assistant at the two companion docs and locks in
ground rules so it doesn't wander off-spec or restructure the project mid-build.

---

## Instructions to the AI assistant

You are building a voice-enabled RAG (Retrieval-Augmented Generation) web app for a
hackathon submission. Before writing any code, read these two files in this exact order:

1. `PROJECT_SPEC.md` — the full requirements, scope, and a progress checklist you must
   keep updated as you go. This is the source of truth for **what** to build and **how much
   of it is done**.
2. `ARCHITECTURE.md` — the fixed folder/file layout and coding conventions. This is the
   source of truth for **how** to build it.

### Non-negotiable rules

- Do **not** invent a different folder structure, rename top-level folders, or move files
  between the frontend/backend/pipeline boundaries defined in `ARCHITECTURE.md`. If you
  believe the structure is wrong, propose the change in `ARCHITECTURE.md` first and get
  confirmation before touching code.
- Every time you complete a checklist item in `PROJECT_SPEC.md`, check it off in that file
  in the same turn you finish the work — don't batch it for later.
- Do not silently drop or simplify a requirement (e.g. skipping guardrails, using a single
  fixed-size chunker, or hand-waving the latency benchmark). If something is genuinely
  out of scope for now, say so explicitly and log it under "Known gaps" in
  `PROJECT_SPEC.md` instead of quietly omitting it.
- Keep secrets (API keys for Sarvam/ElevenLabs, vector DB, LLM provider) in `.env`, never
  hardcoded, and make sure `.env` is git-ignored.
- After any significant change, re-read `ARCHITECTURE.md` to confirm you're still placing
  files correctly.

### Locked implementation choices (do not re-litigate these)

- **STT:** Sarvam.
- **Generation:** implement both Sarvam-M and Groq (Llama 3.1/3.3) behind one
  `answer_generator.py` interface, benchmark both, set the default to whichever wins on
  latency without materially hurting groundedness — keep both switchable via
  `GENERATION_BACKEND` env var. Do not delete the losing backend.
- **Vector DB:** Qdrant (Qdrant Cloud for the live deployment; local Chroma allowed only
  for dev iteration behind the same interface).
- **Hosting:** frontend on Vercel, backend on Render (Railway acceptable substitute).

These are recorded in `PROJECT_SPEC.md` §4 and `ARCHITECTURE.md`'s Conventions/Deployment
sections. Confirm dataset language (Hindi vs. English) early — it's the one assumption
behind the Sarvam-STT choice — and flag it in `PROJECT_SPEC.md` if it turns out wrong.

### Build order (follow this sequence)

1. Scaffold the repo exactly per `ARCHITECTURE.md` (empty folders + placeholder files ok).
2. Backend: audio ingestion endpoint → Sarvam STT integration → chunking module (multiple
   strategies) → embedding + Qdrant indexing → retrieval → dual-backend answer generation
   (Sarvam-M + Groq) → guardrail layer, all wired together through a single orchestration/
   harness layer (not raw prompt-in/text-out calls).
3. Latency instrumentation: wrap the pipeline so every request logs stage-by-stage timing;
   build a small script that runs N sample queries and reports P50/P70/P100 — separately
   for retrieval-only latency (target: under 200ms) and full end-to-end latency including
   STT and generation. Run this same benchmark once per generation backend to decide the
   default (§2.1a in `PROJECT_SPEC.md`).
4. Frontend (React): mic capture → upload/stream to backend → live status of each
   pipeline stage → final answer + cited source chunks → visible guardrail messaging when
   the system declines to answer.
5. Deploy: frontend to Vercel, backend to Render, vector DB to Qdrant Cloud. Confirm the
   live link works end to end, including the generation backend selected by the benchmark.
6. Write the README with setup, run, and demo instructions (needed for the GitHub repo
   submission).

### When you're unsure

The vendor/hosting choices above are locked — don't ask about those. Do ask before making a
call on anything not covered in `PROJECT_SPEC.md` or `ARCHITECTURE.md` (e.g. exact chunk
sizes, specific guardrail thresholds, UI visual design) rather than guessing silently.

---

## Reference: original task brief (do not modify, for grounding only)

Voice-enabled RAG system on the `ai4bharat/MSMARCO-XI` dataset. Pipeline: voice input →
speech-to-text (Sarvam or ElevenLabs) → chunking/retrieval (vector DB) → answer generation.
Requires varied chunking strategies, sub-200ms end-to-end latency with P50/P70/P100
numbers over multiple queries, a proper orchestration harness (not a single raw prompt
call), and guardrails for off-topic/unsafe input and ungrounded answers. Deadline
Aug 22, 2026, 11:59 PM. Submission needs a GitHub repo, live link, a 90s process video, and
a demo video, both cross-posted to Instagram and X by every team member with #RAGInGoa.
