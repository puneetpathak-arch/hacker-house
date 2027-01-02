# IndicVoice RAG — On-Device Multilingual Voice RAG System

**IndicVoice RAG** is a voice-enabled Retrieval-Augmented Generation application featuring **client-side TinyASR WebAssembly** speech recognition across **75 languages and script variants** (with **Sarvam AI Cloud STT** as an optional fallback), **Qdrant** vector retrieval over `ai4bharat/MSMARCO-XI`, dual swappable LLM backends (**Groq** / **Sarvam**), and local/LLM guardrails inside a minimalist white-and-emerald glassmorphism UI.

---

## Architecture & Pipeline

```mermaid
graph TD
    User([User Voice Input]) -->|TinyASR Browser WASM<br/>16kHz PCM on-device| Transcript[Transcribed Text + Lang]
    User -->|Sarvam Cloud Fallback<br/>WebM Audio| AudioAPI[POST /query]
    AudioAPI -->|Sarvam saaras:v3| Transcript

    Transcript --> TextAPI[POST /query/text]
    TextAPI --> LangGuard{Language Guardrail}
    LangGuard --> TopicGuard{Topic & Safety Guardrails}

    TopicGuard -->|Pass| Embed[FastEmbed<br/>paraphrase-multilingual-MiniLM-L12-v2]
    Embed --> VectorSearch[(Qdrant Vector DB<br/>12 Indic + English Collections)]
    VectorSearch -->|Native or Cross-Lingual Fallback| Generator[Answer Generator]

    Generator -->|GENERATION_BACKEND| GroqLLM[Groq LLM]
    Generator -->|GENERATION_BACKEND| SarvamLLM[Sarvam LLM]

    GroqLLM --> GroundedCheck{Groundedness Check}
    SarvamLLM --> GroundedCheck
    GroundedCheck -->|Verified| Return[QueryResponse + Citations]
```

### Key Features
- **Zero-Server-RAM Speech Recognition (Primary):** Uses `TelegramMessenger/TinyASR` (`tinyasr-relaxed.wasm` / `tinyasr.wasm`) inside a Web Worker (`frontend/public/workers/tinyasrWorker.js`) with `AudioWorklet` 16 kHz resampling, `silero_vad.onnx.gz` VAD, gzipped `IndexedDB` LRU caching (`MAX_CACHED_PACKS = 2`), and optional immediate `tinyasr_free()` after each query (`0 MiB` idle RAM).
- **75 Languages & Script Variants:** Supports all 38 TinyASR language packs fetched on demand from Hugging Face CDN.
- **13 Qdrant Collections + Cross-Lingual Retrieval:** Dedicated collections for `hi`, `ta`, `bn`, `mr`, `ur`, `gu`, `pa`, `or`, `as`, `te`, `kn`, `ml`, and `en`, with automatic fallback to `msmarco_en` via multilingual embeddings (`paraphrase-multilingual-MiniLM-L12-v2`) for other languages or unseeded collections.
- **Sarvam Cloud Fallback:** Switchable in the UI `Options` drawer (`POST /query` via `backend/app/stt/sarvam_provider.py`, `saaras:v3`) for zero client-side download.
- **Multi-Strategy Chunking & Guardrails:** Fixed-overlap, semantic, and metadata-aware chunking (`docs/design-notes.md`), plus language, topic, safety, and groundedness checks (`backend/app/guardrails/`).

---

## Technology Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, Web Audio `AudioWorklet`, WebAssembly (`TinyASR` + `Silero VAD`), `IndexedDB`.
- **Backend:** FastAPI, Uvicorn, Pydantic.
- **Embeddings & Vector DB:** `FastEmbed` (`sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`), `Qdrant` (local persistent DB or Qdrant Cloud).
- **STT Engines:** `TinyASR` Browser WASM (primary, 75 languages) & Sarvam AI `saaras:v3` (cloud fallback).
- **LLM Backends:** Groq (`GROQ_MODEL`, default `qwen/qwen3.6-27b`) & Sarvam (`SARVAM_MODEL`, default `sarvam-105b-conversations`).

---

## Configuration (`.env`)

Create a `.env` file in the project root (see `.env.example`):

```env
# Optional: required only for Sarvam LLM generation and Sarvam Cloud STT fallback
SARVAM_API_KEY=your_sarvam_api_key_here

# Optional: required for Groq LLM generation and LLM-based guardrails
GROQ_API_KEY=your_groq_api_key_here

# Qdrant configuration (leave empty for local persistent DB; set both for Qdrant Cloud)
QDRANT_URL=
QDRANT_API_KEY=

# Generation backend: 'groq' or 'sarvam'
GENERATION_BACKEND=groq

# Startup seed languages (comma-separated, defaults to hi,ta,bn,en)
STARTUP_SEED_LANGS=hi,ta,bn,en

PORT=8000
HOST=0.0.0.0
```

> Without API keys (or with `your_` placeholders), the backend uses local fallback/mock responses for LLM generation and local heuristic guardrails, while TinyASR Browser WASM still transcribes live speech on-device.

---

## Running Locally

### 1. Install Backend Dependencies (Python 3.12 recommended)
```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
```

### 2. Optional: Pre-Ingest `ai4bharat/MSMARCO-XI` Datasets
By default, the backend seeds `hi,ta,bn,en` in the background on first startup. To pre-populate all 13 collections (`hi`, `ta`, `bn`, `mr`, `ur`, `gu`, `pa`, `or`, `as`, `te`, `kn`, `ml`, `en`):
```bash
python ingestion/download_dataset.py --lang all
python ingestion/build_index.py metadata --lang all
```

### 3. Start Backend & Frontend
```bash
# Terminal 1: FastAPI backend (port 8000)
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2: Vite React frontend (port 5173)
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173/** (or **http://localhost:8000/** if serving the built `frontend/dist` bundle directly from FastAPI). Interactive API docs are at **http://localhost:8000/docs**.

---

## API Endpoints

- `GET /health` — Service health check.
- `GET /stt/catalog` — TinyASR pack catalog, helper URLs, and indexed Qdrant collection codes.
- `POST /query/text` — Runs guardrails, Qdrant retrieval, LLM generation, and groundedness verification on client-transcribed text (`TinyASR WASM`).
- `POST /query` — Accepts `WAV`/`WebM` audio upload, transcribes via `SarvamSTTProvider`, and runs the RAG pipeline.

---

## Benchmarks & Design Notes

- Run latency benchmarks (stop the FastAPI server first when using local Qdrant storage):
  ```bash
  python benchmarks/run_latency_suite.py
  ```
- See `benchmarks/LATENCY_REPORT.md` for P50/P70/P100 latency metrics and `docs/design-notes.md` for chunking tradeoffs.

---

## Deployment

- **Single-Container (Hugging Face Spaces):** Uses the root `Dockerfile` to build `frontend/dist` and serve both UI and FastAPI on port `7860`. Set `QDRANT_URL` and `QDRANT_API_KEY` to persist collections across container restarts.
- **Split Hosting (Vercel + Cloud Backend):** Deploy `frontend/` to Vercel (`frontend/vercel.json`) with `VITE_API_URL` pointing to your FastAPI backend, and run the backend from the repository root with `--workers 1` if using local Qdrant storage (or multiple workers with Qdrant Cloud).
