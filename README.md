# IndicVoice RAG — Voice-Enabled Hindi Retrieval-Augmented Generation System

Welcome to the **Voice-Enabled RAG System** built for the **Hacker House Goa 2026 (Task 2)**. 

This repository implements a full-featured voice pipeline:
`Voice query (Hindi/Hinglish WebM) ➔ Speech-to-Text ➔ Advanced Chunking & Qdrant Vector Retrieval ➔ Dual swappable LLM generation (Sarvam/Groq) ➔ Local Guardrail Verification`

---

## 🏗️ Architecture & Pipeline Flow

The system coordinates the voice pipeline inside a single orchestrated harness to track latency per stage and guarantee responses are grounded:

```mermaid
graph TD
    User([User Voice Input]) -->|Browser WebM Audio| API[FastAPI /query Endpoint]
    API -->|Raw Audio| STT[Sarvam STT Provider]
    STT -->|Transcribed Text| TopicFilter{Topic Filter Guard}
    
    TopicFilter -->|Off-topic/Gibberish| Block1[Guardrail Alert / Block]
    TopicFilter -->|On-topic| SafetyFilter{Safety Filter Guard}
    
    SafetyFilter -->|Violation/Profanity| Block2[Guardrail Alert / Block]
    SafetyFilter -->|Safe Query| Embed[FastEmbed multilingual-e5-small]
    
    Embed -->|Query Vector| VectorSearch[(Qdrant Vector DB)]
    VectorSearch -->|Top 3 Hindi Context Chunks| Generator[Answer Generator Interface]
    
    Generator -->|Route via Env| SarvamLLM[Sarvam LLM]
    Generator -->|Route via Env| GroqLLM[Groq Llama 3.3]
    
    SarvamLLM --> GeneratedAnswer[Generated Hindi Answer]
    GroqLLM --> GeneratedAnswer
    
    GeneratedAnswer --> GroundedCheck{Groundedness Check}
    GroundedCheck -->|Hallucination Detected| Block3[Groundedness Block]
    GroundedCheck -->|Grounded / Valid| Return[QueryResponse Schema to UI]
```

---

## 🛠️ Technology Stack

- **Frontend**: React (Vite), Tailwind CSS (v4), native MediaRecorder API.
- **Backend API**: FastAPI, Uvicorn, Pydantic.
- **Embeddings**: `FastEmbed` on CPU (`sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`).
- **Vector Index**: `Qdrant` (Qdrant Local persistent DB for dev, Qdrant Cloud for production).
- **Speech-to-Text**: Sarvam AI API (`saaras:v3` model optimized for Indic languages).
- **Generative Backends**: Sarvam-2b Indic LLM & Groq Llama 3.3.

---

## ⚙️ Configuration (.env)

Create a `.env` file in the root directory:

```env
# Sarvam AI API Key (required for speech-to-text and Sarvam LLM generation)
SARVAM_API_KEY=your_sarvam_api_key_here

# Groq API Key (required for Llama generation backend)
GROQ_API_KEY=your_groq_api_key_here

# Qdrant Vector DB Configuration
# To use local DB, leave QDRANT_URL empty. For production, set Qdrant Cloud URL and API key
QDRANT_URL=
QDRANT_API_KEY=

# Generation Backend Selection: 'sarvam' or 'groq' (defaults to 'sarvam')
GENERATION_BACKEND=sarvam

# Port & Host configuration
PORT=8000
HOST=0.0.0.0
```

> **Note:** If no API keys are provided (or if placeholder keys like `your_` are used), the backend automatically triggers Mock/Fallback mode, allowing full functionality tests offline.

---

## 🚀 Running the Project

### 1. Ingestion & Vector DB Indexing
To download the MSMARCO Hindi dataset split and populate the Qdrant database:

```bash
# 1. Download the dataset split (will fallback to mock dataset if HF has proxy/network limits)
python ingestion/download_dataset.py

# 2. Chunk text and index into Qdrant (options: fixed, semantic, metadata)
python ingestion/build_index.py metadata
```

### 2. Backend FastAPI Server
Run the FastAPI uvicorn daemon from the workspace root:

```bash
python -m backend.app.main
```
The API will be available at `http://localhost:8000`. You can inspect documentation at `http://localhost:8000/docs`.

### 3. Frontend React App
Run the Vite development server:

```bash
cd frontend
npm install
npm run dev
```
The React UI will run at `http://localhost:5173`.

### 4. Running Latency Suite Benchmarks
*(Shut down the backend FastAPI server first so the benchmark script can lock the local Qdrant database folder)*:

```bash
python benchmarks/run_latency_suite.py
```
This runs a test set of queries, records timing statistics, and outputs a complete performance analysis to `benchmarks/LATENCY_REPORT.md`.

---

## 📦 Deployment Configuration

- **Frontend Deployment**: Connect `frontend/` to **Vercel** as a static Vite application. Routing configuration is handled by `frontend/vercel.json`.
- **Backend Deployment**: Build and run the Docker container in `backend/Dockerfile` on **Render** or **Railway**. Configure the required environment variables in the project dashboard settings.
