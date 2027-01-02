import os
import logging
from typing import List, Dict, Any, Optional
import uuid

from qdrant_client import QdrantClient
from qdrant_client.http.models import Distance, VectorParams, PointStruct

from backend.app.languages import INDEXED_COLLECTION_LANGS, resolve_collection_lang

logger = logging.getLogger(__name__)

SUPPORTED_LANGS = INDEXED_COLLECTION_LANGS
VECTOR_DIM = 384  # Dimension for paraphrase-multilingual-MiniLM-L12-v2


def get_collection_name(lang: str = "hi") -> str:
    return f"msmarco_{resolve_collection_lang(lang)}"

class QdrantVectorStore:
    def __init__(self):
        url = os.getenv("QDRANT_URL", "").strip()
        api_key = os.getenv("QDRANT_API_KEY", "").strip()
        
        if url:
            logger.info(f"Connecting to Qdrant Cloud at {url}")
            self.client = QdrantClient(url=url, api_key=api_key)
        else:
            # Local persistent directory inside workspace
            db_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "local_qdrant_db")
            logger.info(f"Connecting to local Qdrant persistent DB at {db_path}")
            self.client = QdrantClient(path=db_path)
            
        self.init_all_collections()
        
    def init_all_collections(self):
        """
        Ensures collections exist for hi, ta, and bn.
        """
        for lang in SUPPORTED_LANGS:
            self.init_collection(lang)
            
    def init_collection(self, lang: str = "hi"):
        """
        Creates the collection for a language if it doesn't already exist.
        """
        collection_name = get_collection_name(lang)
        try:
            collections = self.client.get_collections().collections
            exists = any(c.name == collection_name for c in collections)
            
            if not exists:
                logger.info(f"Creating Qdrant collection: {collection_name}")
                self.client.create_collection(
                    collection_name=collection_name,
                    vectors_config=VectorParams(size=VECTOR_DIM, distance=Distance.COSINE)
                )
                logger.info(f"Collection {collection_name} created successfully.")
            else:
                logger.info(f"Collection {collection_name} already exists.")
        except Exception as e:
            logger.error(f"Failed to initialize Qdrant collection '{collection_name}': {e}")
            
    def upsert_chunks(self, chunks: List[str], embeddings: List[List[float]], metadata: List[Dict[str, Any]], lang: str = "hi") -> bool:
        """
        Inserts chunks and their embeddings into the per-language Qdrant collection.
        """
        if not chunks or not embeddings:
            return False
            
        collection_name = get_collection_name(lang)
        points = []
        for i, (chunk, emb, meta) in enumerate(zip(chunks, embeddings, metadata)):
            point_id = str(uuid.uuid4())
            payload = {
                "text": chunk,
                "passage_idx": meta.get("passage_idx"),
                "query_id": meta.get("query_id"),
                "is_selected": meta.get("is_selected"),
                "source": meta.get("source", f"msmarco_{lang}")
            }
            points.append(PointStruct(id=point_id, vector=emb, payload=payload))
            
        try:
            logger.info(f"Upserting {len(points)} points into Qdrant collection '{collection_name}'")
            self.client.upsert(collection_name=collection_name, points=points)
            logger.info(f"Upsert into '{collection_name}' completed successfully.")
            return True
        except Exception as e:
            logger.error(f"Qdrant upsert failed for '{collection_name}': {e}")
            return False
            
    def search_similar(self, query_embedding: List[float], lang: str = "hi", limit: int = 3) -> List[Dict[str, Any]]:
        """
        Searches the corresponding per-language Qdrant collection for similar chunks.
        Falls back to msmarco_en (cross-lingual multilingual MiniLM embeddings) if the
        target collection is empty.
        """
        collection_name = get_collection_name(lang)
        try:
            if collection_name != "msmarco_en" and self.get_collection_count(lang) == 0:
                if self.get_collection_count("en") > 0:
                    logger.info(f"Collection '{collection_name}' is empty; falling back to 'msmarco_en'.")
                    collection_name = "msmarco_en"

            logger.info(f"Searching Qdrant collection '{collection_name}' for similarity, limit: {limit}")
            results = self.client.query_points(
                collection_name=collection_name,
                query=query_embedding,
                limit=limit
            )
            
            citations = []
            for hit in results.points:
                citations.append({
                    "text": hit.payload.get("text"),
                    "passage_idx": hit.payload.get("passage_idx"),
                    "query_id": hit.payload.get("query_id"),
                    "is_selected": hit.payload.get("is_selected"),
                    "source": hit.payload.get("source"),
                    "score": hit.score
                })
            return citations
        except Exception as e:
            logger.error(f"Qdrant search failed for '{collection_name}': {e}")
            return []
            
    def get_collection_count(self, lang: str = "hi") -> int:
        """
        Returns the number of elements in a language collection.
        """
        collection_name = get_collection_name(lang)
        try:
            res = self.client.count(collection_name=collection_name)
            return res.count
        except Exception as e:
            logger.error(f"Failed to count collection '{collection_name}': {e}")
            return 0

