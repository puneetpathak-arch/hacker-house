# Chunking Strategies & Design Tradeoffs

This document details the chunking strategies implemented in this Voice-Enabled RAG system and explains the design decisions and choices behind them.

## 1. Strategies Implemented

### A. Fixed-Size with Overlap (`fixed_overlap.py`)
- **How it works**: Splits the source passage into segments of a fixed number of characters (default: 400 or 500 characters) with a defined overlapping slide (default: 50 or 100 characters).
- **Why chosen**: 
  - Guarantees strict upper boundaries on chunk size, preventing any downstream token overflow in the context injection.
  - Consistent retrieval latency due to deterministic sizes.
- **Overlap Handling**: We enforce a configurable overlap. Overlap ensures that facts split right at the boundary are preserved in context across at least one chunk (minimizing context fragmentation).

### B. Semantic Splitting (`semantic.py`)
- **How it works**: 
  1. Splits input text into sentences using standard English punctuation and Hindi *Purna Viram* (।).
  2. Embeds each sentence using `FastEmbed`.
  3. Calculates the cosine similarity between consecutive sentence vectors.
  4. Triggers a split whenever semantic similarity drops below a threshold (default: 0.65) or when accumulating a sentence would exceed a max length limit (default: 800 characters).
- **Why chosen**:
  - Rather than breaking sentences mid-thought, semantic splitting groups sentences together by coherence.
  - Dramatically improves retrieval precision because chunks represent singular, complete concepts or semantic units.

### C. Metadata-Aware Chunking (`metadata_aware.py`)
- **How it works**: Uses the fixed-size split strategy, but dynamically constructs and prepends a metadata context header (e.g. `[प्रश्न: <query_text> | स्रोत: msmarco_hi]`) to each individual chunk.
- **Why chosen**:
  - In vanilla chunking, when a passage is split, the context linking it back to the original topic is lost.
  - Pre-pending the parent query or category directly into the text chunk helps align passage embeddings closer to the query embedding space.
  - Extremely effective for short, query-focused datasets like MSMARCO.

---

## 2. Selection Tradeoffs & Routing

In the ingestion pipeline, the system selects strategies based on the processing stage and resource targets:

| Strategy | Speed / Cost | Retrieval Accuracy | Best Fit Scenario |
| :--- | :--- | :--- | :--- |
| **Fixed Overlap** | High Speed / Low CPU | Medium | Long articles, standard text where paragraph markers are clean. |
| **Semantic** | Medium Speed (requires embeddings) | High | Contexts with varied thoughts or complex grammatical structures. |
| **Metadata Aware**| High Speed / Low CPU | High (for Q&A) | QA pairs and short snippets where aligning text with query intent is critical. |

For this Indic QA implementation on MSMARCO-XI, **Fixed Overlap** is set as the default database builder to optimize ingestion throughput, while the **Metadata-Aware** strategy is preferred during production runs to align indic answers directly with their original questions.

---

## Migration — 2026-08-20

### 1. Multi-Lingual Architecture (`hi`, `ta`, `bn`)
- **Language Detection & Routing**: Automatic script-range detection in `SarvamSTTProvider` (`detect_language_from_script`) inspects transcribed Unicode characters (Devanagari $\rightarrow$ `hi`, Tamil $\rightarrow$ `ta`, Bengali $\rightarrow$ `bn`).
- **Vector Collections**: Dedicated Qdrant collections (`msmarco_hi`, `msmarco_ta`, `msmarco_bn`) isolate language vector spaces, preventing cross-lingual retrieval noise.
- **Language Guardrail**: `check_language_supported(lang)` blocks unsupported language codes (e.g. English, Telugu, Kannada) early in the pipeline before vector search.

### 2. Ingestion & Storage Strategy
- **Offline Stratified Ingestion**: Ingestion processing streams subsets offline per language with `query_type` stratified capping to avoid PyArrow memory crashes on large dataset files.
- **Two-Repo HF Deployment Pattern**: Processed JSON datasets are stored in companion HF dataset repositories, while vector index initialization happens idempotently via `seed_qdrant_if_empty()` on app startup.

### 3. Production Single-Space Deployment
- **Unified Docker Container**: Multi-stage build (`node:20-alpine` $\rightarrow$ `python:3.11-slim`) bundles Vite production static assets directly into FastAPI (`StaticFiles` mount at `/`) exposing port `7860`.

