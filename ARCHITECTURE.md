# ARCHITECTURE.md — How to Build It (Fixed Structure)

> This layout is locked. Add files inside these folders freely. Do not rename top-level
> folders, move functionality across the frontend/backend boundary, or flatten this
> structure "for simplicity." If a change here seems necessary, propose it in this file
> first (edit + short rationale) before moving code.

## Repo layout

```
.
├── PROMPT.md                 # master build prompt (reference only, don't edit during build)
├── PROJECT_SPEC.md           # what to build + live progress checklist
├── ARCHITECTURE.md           # this file
├── README.md                 # setup/run/demo instructions for submission
├── .env.example               # documents required env vars, no real secrets
├── .gitignore
│
├── frontend/                  # React app (Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── MicRecorder.jsx        # mic capture + push-to-talk UI
│   │   │   ├── PipelineStatus.jsx     # live per-stage status (STT/retrieval/gen)
│   │   │   ├── AnswerCard.jsx         # final answer + cited chunks
│   │   │   └── GuardrailNotice.jsx    # shown when a query is declined
│   │   ├── hooks/
│   │   │   └── useVoiceQuery.js       # orchestrates record -> upload -> poll/stream
│   │   ├── api/
│   │   │   └── client.js              # backend API wrapper, one function per endpoint
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
│
├── backend/                   # API + orchestration layer
│   ├── app/
│   │   ├── main.py                    # app entrypoint, route registration only
│   │   ├── routes/
│   │   │   └── query.py               # POST /query (audio in, answer out)
│   │   ├── harness/
│   │   │   └── orchestrator.py        # the harness: sequences stages, retries, error handling
│   │   ├── stt/
│   │   │   └── sarvam_provider.py     # Sarvam STT client, single interface
│   │   ├── chunking/
│   │   │   ├── fixed_overlap.py
│   │   │   ├── semantic.py
│   │   │   ├── metadata_aware.py
│   │   │   └── strategy_selector.py   # picks/combines strategies
│   │   ├── retrieval/
│   │   │   ├── embed.py
│   │   │   ├── vector_store.py        # Qdrant client wrapper (Chroma swappable for local dev)
│   │   │   └── retriever.py
│   │   ├── generation/
│   │   │   ├── answer_generator.py    # public interface, picks backend via config/env
│   │   │   └── backends/
│   │   │       ├── sarvam_backend.py  # Sarvam-M generation client
│   │   │       └── groq_backend.py    # Groq (Llama 3.1/3.3) generation client
│   │   │       # backend selected at runtime via GENERATION_BACKEND=sarvam|groq env var
│   │   ├── guardrails/
│   │   │   ├── topic_filter.py
│   │   │   ├── safety_filter.py
│   │   │   └── groundedness_check.py
│   │   └── schemas.py                 # shared request/response/data models
│   └── requirements.txt
│
├── ingestion/                  # one-time / offline dataset prep, run outside request path
│   ├── download_dataset.py            # pulls ai4bharat/MSMARCO-XI
│   ├── build_chunks.py                # runs chunking strategies over the corpus
│   └── build_index.py                 # embeds + writes to Qdrant
│
├── benchmarks/                 # latency analytics live here
│   ├── run_latency_suite.py           # runs N sample queries end to end
│   ├── results/                       # raw timing data (csv/json), one file per run
│   └── LATENCY_REPORT.md              # human-readable P50/P70/P100 summary, kept current
│
└── docs/
    └── design-notes.md                # short notes on chunking strategy choices, tradeoffs
```

## Boundaries (do not cross)

- **frontend/** only talks to **backend/** over the HTTP API defined in `backend/app/routes`.
  It never calls STT providers, the vector DB, or the LLM directly.
- **ingestion/** is offline/batch code. It must not be imported by the live request path in
  `backend/app/`. The live path only *reads* the index ingestion built.
- **harness/orchestrator.py** is the only place that sequences STT → chunking/retrieval →
  generation → guardrails. Route handlers in `routes/` stay thin and just call the
  orchestrator.
- **guardrails/** run inside the orchestrator, not bolted on in the frontend. The frontend
  only renders whatever the backend returns (including "declined to answer").

## Conventions

- One responsibility per file; keep files under ~200 lines where reasonable — split rather
  than let a file grow into a second responsibility.
- All external API keys read from environment variables only; document each one in
  `.env.example`. Required keys: `SARVAM_API_KEY` (STT + Sarvam-M generation),
  `GROQ_API_KEY` (Groq generation backend), `QDRANT_URL` / `QDRANT_API_KEY` (Qdrant Cloud),
  `GENERATION_BACKEND` (`sarvam` or `groq`, defaults to whichever wins the benchmark in
  `PROJECT_SPEC.md` §2.1a).
- Every function in `harness/`, `stt/`, `retrieval/`, and `generation/` should have a typed
  input/output (Pydantic models in `schemas.py`) so the harness can validate and retry
  reliably.
- Timing: each stage in the orchestrator records `start`/`end` and writes to a shared
  timing context object returned alongside the answer — this feeds both the UI's live
  status and the `benchmarks/` scripts.

## Deployment targets

- **Frontend** → Vercel (deploy `frontend/` as a Vite app).
- **Backend** → Render (or Railway). Expose the single `/query` route plus a health-check
  route; set all required env vars (see Conventions above) in the host's dashboard, never
  commit them.
- **Vector DB** → Qdrant Cloud free tier for the deployed/live version, so retrieval
  latency numbers in `benchmarks/LATENCY_REPORT.md` are reproducible by judges hitting the
  live link. Local Chroma is fine only for offline dev iteration.

## When adding something new

- New chunking strategy → new file in `backend/app/chunking/`, registered in
  `strategy_selector.py`. Never edit `strategy_selector.py`'s public interface without
  updating every caller.
- New guardrail → new file in `backend/app/guardrails/`, wired into the orchestrator's
  guardrail step, not scattered into route handlers.
- New frontend view/state → new component in `frontend/src/components/`, state via hooks
  in `frontend/src/hooks/`, not inline in `App.jsx`.
