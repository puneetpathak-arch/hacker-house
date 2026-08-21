# Implementation Plan — Voice-Enabled RAG System

This document outlines the design and implementation steps for building the Voice-Enabled RAG System based on the `ai4bharat/MSMARCO-XI` dataset.

## User Review Required

> [!IMPORTANT]
> - **Dataset Selection**: We will load the Hindi configuration (`hi`) of the `ai4bharat/MSMARCO-XI` dataset. This matches the Sarvam STT and Sarvam LLM's Indic optimization.
> - **Vector Database**: We will use Qdrant for vector indexing. By utilizing the `fastembed` library (an ONNX-based lightweight runtime from Qdrant), we can generate text embeddings locally on the CPU (using `intfloat/multilingual-e5-small`) with minimal latency and zero PyTorch overhead, making sub-200ms retrieval feasible.
> - **STT File Format**: Browsers record audio natively in WebM (Opus codec). Since Sarvam's Speech-to-Text API natively supports WebM, the frontend will stream/upload WebM files directly to the backend, avoiding heavy server-side transcoding dependencies.

## Open Questions

- None at the moment; the locked backend choices and implementation flow are specified clearly.

---

## Proposed Changes

### Component 1: Ingestion & Vector Indexing (`ingestion/`, `backend/app/retrieval/`)

This component handles downloading the dataset, splitting passages using different chunking strategies, embedding the text, and storing the embeddings in Qdrant.

#### [NEW] [download_dataset.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/ingestion/download_dataset.py)
Downloads a subset of the Hindi split (`hi`) of `ai4bharat/MSMARCO-XI` from Hugging Face and saves it to a local JSON file (`ingestion/data/msmarco_hi_subset.json`) for quick and offline access during indexing. We will extract queries, answers, and the translated passages list.

#### [NEW] [build_chunks.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/ingestion/build_chunks.py)
Contains logic to parse the downloaded dataset and run our chunking strategies over the passages.

#### [NEW] [build_index.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/ingestion/build_index.py)
Iterates through all chunked items, embeds them using `fastembed` (`intfloat/multilingual-e5-small`), and uploads them to Qdrant (either local in-memory/persistent store for dev, or Qdrant Cloud for production).

---

### Component 2: Chunking Strategies (`backend/app/chunking/`)

We will implement three distinct chunking strategies to satisfy the requirement of "vast" chunking strategies:

#### [NEW] [fixed_overlap.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/chunking/fixed_overlap.py)
Implements fixed-character size splitting with configurable overlap.

#### [NEW] [semantic.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/chunking/semantic.py)
Splits text based on semantic distance. It parses sentences, computes their embeddings, calculates cosine distance between adjacent sentences, and splits where semantic transitions occur.

#### [NEW] [metadata_aware.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/chunking/metadata_aware.py)
Pre-pends key metadata (like parent query or category) to the text chunk prior to embedding, which helps align chunk embeddings with user questions during vector search.

#### [NEW] [strategy_selector.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/chunking/strategy_selector.py)
Exposes a unified interface to route chunking tasks to the desired strategy.

---

### Component 3: Backend RAG Core (`backend/app/stt/`, `backend/app/retrieval/`, `backend/app/generation/`, `backend/app/guardrails/`)

#### [NEW] [schemas.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/schemas.py)
Defines shared Pydantic request and response models:
- `QueryResponse` containing the final answer, timing information per stage, list of cited chunks, and guardrail block status.

#### [NEW] [sarvam_provider.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/stt/sarvam_provider.py)
Provides transcription by calling Sarvam's REST API `POST https://api.sarvam.ai/speech-to-text` with the `api-subscription-key` header.

#### [NEW] [embed.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/retrieval/embed.py)
Initializes `fastembed.TextEmbedding` using the `intfloat/multilingual-e5-small` model and automatically handles prepending the required `query: ` and `passage: ` prefixes.

#### [NEW] [vector_store.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/retrieval/vector_store.py)
Wraps `QdrantClient`. Translates configuration variables to initialize either a local persistent DB or Qdrant Cloud transparently.

#### [NEW] [retriever.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/retrieval/retriever.py)
Handles query embedding and similarity retrieval from the Qdrant vector store.

#### [NEW] [sarvam_backend.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/generation/backends/sarvam_backend.py)
Implements Sarvam-105b LLM chat completions using the OpenAI-compatible endpoint `https://api.sarvam.ai/v2/chat/completions`.

#### [NEW] [groq_backend.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/generation/backends/groq_backend.py)
Implements Groq (Llama 3.3/3.1) chat completions using the endpoint `https://api.groq.com/openai/v1/chat/completions`.

#### [NEW] [answer_generator.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/generation/answer_generator.py)
Exposes a single interface that routes queries to either the Sarvam or Groq generator based on the `GENERATION_BACKEND` environment variable.

#### [NEW] [topic_filter.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/guardrails/topic_filter.py)
Checks if the transcribed query is on-topic (e.g. not a random string, meaningless noise, or prompt injection).

#### [NEW] [safety_filter.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/guardrails/safety_filter.py)
Applies a keyword blocklist and a fast safety filter check.

#### [NEW] [groundedness_check.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/guardrails/groundedness_check.py)
Compares the generated answer against retrieved context passages to detect hallucinations.

---

### Component 4: Orchestration, Timing, & Server (`backend/app/harness/`, `backend/app/routes/`, `backend/app/main.py`)

#### [NEW] [orchestrator.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/harness/orchestrator.py)
Sequences the steps (STT -> Topic Guardrail -> Retrieval -> Generation -> Groundedness Guardrail) and performs error retries/recovery. It instruments timing on each stage to output stage-by-stage millisecond timing data.

#### [NEW] [query.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/routes/query.py)
Defines the `POST /query` endpoint (accepting an audio file upload) and wires it directly to the orchestrator.

#### [NEW] [main.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/app/main.py)
FastAPI application entrypoint that configures CORS and registers the `/query` route.

#### [NEW] [requirements.txt](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/backend/requirements.txt)
Specifies python packages needed: `fastapi`, `uvicorn`, `python-multipart`, `python-dotenv`, `requests`, `httpx`, `pydantic`, `qdrant-client[fastembed]`, `datasets`, `tqdm`.

---

### Component 5: Latency Benchmarking (`benchmarks/`)

#### [NEW] [run_latency_suite.py](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/benchmarks/run_latency_suite.py)
Orchestrates runs of N sample queries (from a testing set) against both Sarvam and Groq backends. Saves raw timing JSONs into `benchmarks/results/` and calculates P50/P70/P100 latencies.

#### [NEW] [LATENCY_REPORT.md](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/benchmarks/LATENCY_REPORT.md)
Human-readable Markdown document summarizing the benchmarks, comparing retrieval-only latency against end-to-end latency for both backends, and defining the chosen default generation model.

---

### Component 6: Frontend Interface (`frontend/`)

We will scaffold a React frontend using Vite. It will feature:
- A modern UI styling (dark mode, glassmorphism, pulse micro-animations during listening/processing).
- Audio recording with push-to-talk or click-to-talk.
- Real-time pipeline progress indicators that update as STT, Retrieval, and Generation complete.
- Citation expansion showing the exact text chunks matched.
- Clean notification rendering when guardrails reject a query.

#### [NEW] [MicRecorder.jsx](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/frontend/src/components/MicRecorder.jsx)
Handles browser mic capture, audio buffering, visualizer animations, and upload triggers.

#### [NEW] [PipelineStatus.jsx](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/frontend/src/components/PipelineStatus.jsx)
Visualizes stage completion and active state with timing numbers.

#### [NEW] [AnswerCard.jsx](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/frontend/src/components/AnswerCard.jsx)
Renders the generated text answer and the cited source chunks in a responsive card.

#### [NEW] [GuardrailNotice.jsx](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/frontend/src/components/GuardrailNotice.jsx)
Render warnings if the query was blocked (off-topic/unsafe/hallucinated).

#### [NEW] [useVoiceQuery.js](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/frontend/src/hooks/useVoiceQuery.js)
Coordinates the audio recording lifecycle and query execution, updating UI state.

#### [NEW] [client.js](file:///c:/Users/pp4ju/OneDrive/Desktop/hacker%20house/frontend/src/api/client.js)
Simple fetch client connecting frontend to backend `/query`.

---

## Verification Plan

### Automated Tests
- Run offline dataset ingestion and indexing to confirm data parsing, chunking, and embedding creation:
  `python ingestion/download_dataset.py`
  `python ingestion/build_index.py`
- Execute the latency benchmark script:
  `python benchmarks/run_latency_suite.py`
- Verify that `benchmarks/LATENCY_REPORT.md` is populated with valid P50, P70, and P100 values.

### Manual Verification
- Deploy the backend locally, make test API calls via POST requests using curl or a Python client, verifying that:
  * Uploading a short WAV/WebM returns a valid JSON matching `QueryResponse`.
  * Timings are properly logged and returned.
- Launch the React frontend locally, record voice queries in Hindi (e.g. "नमस्ते, सूर्य क्या है?") and verify:
  * STT correctly transcribes the question.
  * Correct matching chunks are retrieved.
  * The selected default LLM returns an answer.
  * Cited text chunks can be toggled/viewed.
  * Blocking off-topic or unsafe queries triggers the `GuardrailNotice` element.
