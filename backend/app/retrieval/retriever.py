import logging
from typing import List

from backend.app.schemas import Citation
from backend.app.retrieval.embed import EmbeddingGenerator
from backend.app.retrieval.vector_store import QdrantVectorStore

logger = logging.getLogger(__name__)

class Retriever:
    def __init__(self):
        self.embedding_gen = EmbeddingGenerator()
        self.vector_store = QdrantVectorStore()
        
    def retrieve_context(self, query: str, language: str = "hi", limit: int = 3) -> List[Citation]:
        """
        Embeds the query and retrieves the top-k most similar text chunks from the corresponding language collection.
        
        Args:
            query (str): The search query.
            language (str): Target language code ('hi', 'ta', 'bn').
            limit (int): Number of citations to return.
            
        Returns:
            List[Citation]: List of Pydantic Citation schemas.
        """
        logger.info(f"Retrieving context for query: '{query}' in language: '{language}'")
        
        # 1. Embed query
        query_emb = self.embedding_gen.embed_query(query)
        
        # 2. Search similarity in language-specific Qdrant collection
        results = self.vector_store.search_similar(query_emb, lang=language, limit=limit)
        
        # 3. Parse into Citation schema objects
        citations = []
        for res in results:
            citations.append(Citation(
                text=res["text"],
                passage_idx=res.get("passage_idx"),
                query_id=res.get("query_id"),
                score=res["score"],
                source=res.get("source"),
                is_selected=res.get("is_selected")
            ))
            
        logger.info(f"Retrieved {len(citations)} citations from Qdrant for '{language}'.")
        return citations
