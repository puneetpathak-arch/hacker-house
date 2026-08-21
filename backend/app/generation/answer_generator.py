import os
import logging
from typing import List, Optional

from backend.app.generation.backends.sarvam_backend import SarvamBackend
from backend.app.generation.backends.groq_backend import GroqBackend

logger = logging.getLogger(__name__)

class AnswerGenerator:
    def __init__(self):
        # We lazy-initialize the backends as needed or initialize both.
        # Initializing both is fine since they just read API keys.
        self.sarvam_backend = SarvamBackend()
        self.groq_backend = GroqBackend()
        
    def generate(self, query: str, context_chunks: List[str], backend_override: Optional[str] = None, language: str = "hi") -> str:
        """
        Generates an answer using either Sarvam or Groq backend in the target language.
        
        Args:
            query (str): The user query.
            context_chunks (List[str]): List of retrieved context passages.
            backend_override (str): Dynamic override ('sarvam' or 'groq').
            language (str): Target language ('hi', 'ta', 'bn').
            
        Returns:
            str: Generated answer.
        """
        backend = backend_override or os.getenv("GENERATION_BACKEND", "groq")
        backend = backend.lower().strip()
        
        if not context_chunks:
            logger.warning("Empty context chunks passed to generator.")
            
        if backend == "sarvam":
            logger.info(f"Routing generation to Sarvam LLM Backend (lang: {language})")
            return self.sarvam_backend.generate_answer(query, context_chunks, language=language)
        elif backend == "groq":
            logger.info(f"Routing generation to Groq LLM Backend (lang: {language})")
            return self.groq_backend.generate_answer(query, context_chunks, language=language)
        else:
            logger.warning(f"Unknown generation backend '{backend}'. Defaulting to Groq.")
            return self.groq_backend.generate_answer(query, context_chunks, language=language)
        
    def get_active_backend(self) -> str:
        return os.getenv("GENERATION_BACKEND", "groq").lower().strip()
