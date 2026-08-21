import logging
from typing import List

logger = logging.getLogger(__name__)

# Dimension for sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2 is 384
EMBEDDING_DIM = 384
MODEL_NAME = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

class EmbeddingGenerator:
    _model = None

    def __init__(self):
        # Lazy load model to avoid loading overhead during module import
        self._init_model()

    @classmethod
    def _init_model(cls):
        if cls._model is None:
            try:
                from fastembed import TextEmbedding
                logger.info(f"Initializing FastEmbed model: {MODEL_NAME}")
                cls._model = TextEmbedding(model_name=MODEL_NAME)
                logger.info("FastEmbed model initialized successfully.")
            except Exception as e:
                logger.error(f"Failed to initialize FastEmbed: {e}")
                # We will fall back to a mock if import or load fails (useful for local troubleshooting)
                cls._model = "mock"

    def embed_query(self, query: str) -> List[float]:
        """
        Embeds a search query.
        """
        self._init_model()
        
        if self._model == "mock":
            logger.warning("Using mock embedding for query.")
            return [0.0] * EMBEDDING_DIM
            
        try:
            embeddings_generator = self._model.embed([query])
            embedding = list(embeddings_generator)[0]
            # Convert numpy array to list if necessary
            return embedding.tolist() if hasattr(embedding, "tolist") else list(embedding)
        except Exception as e:
            logger.error(f"Error generating query embedding: {e}")
            return [0.0] * EMBEDDING_DIM

    def embed_passages(self, passages: List[str]) -> List[List[float]]:
        """
        Embeds a list of passages.
        """
        if not passages:
            return []
            
        self._init_model()
        
        if self._model == "mock":
            logger.warning(f"Using mock embeddings for {len(passages)} passages.")
            return [[0.0] * EMBEDDING_DIM for _ in passages]
            
        try:
            embeddings_generator = self._model.embed(passages)
            embeddings = []
            for emb in embeddings_generator:
                embeddings.append(emb.tolist() if hasattr(emb, "tolist") else list(emb))
            return embeddings
        except Exception as e:
            logger.error(f"Error generating passage embeddings: {e}")
            return [[0.0] * EMBEDDING_DIM for _ in passages]
