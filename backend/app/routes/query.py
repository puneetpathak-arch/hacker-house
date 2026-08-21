import logging
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException

from backend.app.schemas import QueryResponse
from backend.app.harness.orchestrator import Orchestrator

logger = logging.getLogger(__name__)
router = APIRouter()

# Single orchestrator instance shared across requests
orchestrator = Orchestrator()

@router.post("/query", response_model=QueryResponse)
async def process_voice_query(
    file: UploadFile = File(..., description="The voice query audio file (WAV or WebM)."),
    backend: Optional[str] = Form(None, description="Generation backend to use (sarvam or groq).")
):
    """
    Ingests audio, transcribes it, retrieves context, and generates a grounded response.
    """
    logger.info(f"Received query request. Filename: '{file.filename}', content-type: '{file.content_type}'")
    
    if not file:
        raise HTTPException(status_code=400, detail="No audio file uploaded.")
        
    try:
        # Read uploaded audio bytes
        audio_content = await file.read()
        
        if not audio_content or len(audio_content) == 0:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
            
        # Run orchestrator pipeline
        response = orchestrator.run_query_pipeline(
            audio_content=audio_content,
            filename=file.filename,
            generation_backend=backend
        )
        
        return response
        
    except Exception as e:
        logger.exception("Failed to process voice query endpoint")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")
