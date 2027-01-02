import os
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Load env variables from .env
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Voice-Enabled RAG System API",
    description="Indic RAG Backend using Sarvam & Groq",
    version="1.0.0"
)

# Enable CORS for frontend API calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from fastapi.staticfiles import StaticFiles

# Import routes
from backend.app.routes.query import router as query_router, orchestrator
from backend.app.retrieval.vector_store import SUPPORTED_LANGS

# Register API routes
app.include_router(query_router)

def seed_qdrant_if_empty():
    """
    Idempotent startup check: seeds configured collections (default hi,ta,bn,en) if empty.
    Will NEVER re-embed if collections are already populated.
    """
    try:
        store = orchestrator.retriever.vector_store
        from ingestion.download_dataset import download_dataset_for_lang
        from ingestion.build_index import build_index

        seed_env = os.getenv("STARTUP_SEED_LANGS", "hi,ta,bn,en")
        seed_langs = [l.strip() for l in seed_env.split(",") if l.strip() in SUPPORTED_LANGS]

        for lang in seed_langs:
            count = store.get_collection_count(lang=lang)
            logger.info(f"Startup check: Collection 'msmarco_{lang}' count = {count}")
            if count == 0:
                logger.info(f"Collection 'msmarco_{lang}' is empty. Seeding dataset and building index...")
                download_dataset_for_lang(lang)
                build_index(strategy="metadata", lang=lang, vector_store=store)
    except Exception as e:
        logger.error(f"Startup Qdrant seed check failed: {e}")

import threading

@app.on_event("startup")
def on_startup():
    logger.info("Executing background startup checks...")
    threading.Thread(target=seed_qdrant_if_empty, daemon=True).start()

@app.get("/health")
def health_check():
    """
    Health check endpoint.
    """
    return {"status": "healthy"}

# Serve production frontend static files if dist directory exists
dist_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "frontend", "dist")
if os.path.exists(dist_dir):
    logger.info(f"Mounting static frontend from: {dist_dir}")
    app.mount("/", StaticFiles(directory=dist_dir, html=True), name="static")
else:
    @app.get("/")
    def read_root():
        return {"message": "Voice-Enabled RAG API is running!"}

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", "8000"))
    host = os.getenv("HOST", "0.0.0.0")
    logger.info(f"Starting server on {host}:{port}")
    uvicorn.run("backend.app.main:app", host=host, port=port, reload=True)
