import logging
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException

from backend.app.schemas import QueryResponse, TextQueryRequest
from backend.app.languages import (
    INDEXED_COLLECTION_LANGS,
    LANGUAGE_NAMES,
    TINYASR_HELPERS,
    TINYASR_PACKS,
)
from backend.app.harness.orchestrator import Orchestrator

logger = logging.getLogger(__name__)
router = APIRouter()

# Single orchestrator instance shared across requests
orchestrator = Orchestrator()


@router.get("/stt/catalog")
async def get_stt_catalog():
    """Returns TinyASR Browser WASM pack catalog, helper URLs, and indexed RAG languages."""
    return {
        "helpers": TINYASR_HELPERS,
        "packs": TINYASR_PACKS,
        "language_names": LANGUAGE_NAMES,
        "indexed_collections": INDEXED_COLLECTION_LANGS,
    }


@router.post("/query", response_model=QueryResponse)
async def process_voice_query(
    file: UploadFile = File(..., description="The voice query audio file (WAV or WebM)."),
    backend: Optional[str] = Form(None, description="Generation backend to use (sarvam or groq).")
):
    """
    Ingests audio, transcribes via server-side Sarvam STT, retrieves context, and generates a grounded response.
    """
    logger.info(f"Received voice query request. Filename: '{file.filename}', content-type: '{file.content_type}'")

    if not file:
        raise HTTPException(status_code=400, detail="No audio file uploaded.")

    try:
        audio_content = await file.read()

        if not audio_content or len(audio_content) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")

        return orchestrator.run_query_pipeline(
            audio_content=audio_content,
            filename=file.filename,
            generation_backend=backend
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Failed to process voice query endpoint")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")


@router.post("/query/text", response_model=QueryResponse)
async def process_text_query(payload: TextQueryRequest):
    """
    Accepts client-transcribed text (e.g. from TinyASR Browser WASM) and runs guardrails, retrieval, and generation.
    """
    logger.info(
        f"Received text query request. Language: '{payload.language}', backend: '{payload.backend}', stt_ms: {payload.stt_ms}"
    )

    try:
        return orchestrator.run_text_pipeline(
            query_text=payload.query,
            language=payload.language,
            generation_backend=payload.backend,
            stt_ms=payload.stt_ms or 0.0,
        )
    except Exception as e:
        logger.exception("Failed to process text query endpoint")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")
