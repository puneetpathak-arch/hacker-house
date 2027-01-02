import os
import json
import sys
import logging
from tqdm import tqdm

from dotenv import load_dotenv
load_dotenv()

# Add backend directory to path so we can import modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.app.chunking.strategy_selector import chunk_text
from backend.app.retrieval.embed import EmbeddingGenerator
from backend.app.retrieval.vector_store import QdrantVectorStore, SUPPORTED_LANGS

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

INPUT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "msmarco_hi_subset.json")

import argparse

def build_index(strategy: str = "fixed", lang: str = "hi", vector_store: QdrantVectorStore = None):
    input_file = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", f"msmarco_{lang}_subset.json")
    
    if not os.path.exists(input_file):
        logger.error(f"Input dataset file not found at: {input_file}. Please run download_dataset.py --lang {lang} first.")
        sys.exit(1)
        
    logger.info(f"Loading dataset for '{lang}' from {input_file}...")
    with open(input_file, "r", encoding="utf-8") as f:
        dataset = json.load(f)
        
    logger.info(f"Loaded {len(dataset)} items for '{lang}'. Chunking with strategy: '{strategy}'...")
    
    all_chunks = []
    all_metadata = []
    
    for item in tqdm(dataset):
        query_text = item["query"]
        query_id = item["query_id"]
        
        for passage in item["passages"]:
            passage_text = passage["text"]
            passage_idx = passage["passage_idx"]
            is_selected = passage["is_selected"]
            
            meta = {
                "query": query_text,
                "query_id": query_id,
                "passage_idx": passage_idx,
                "is_selected": is_selected,
                "source": f"msmarco_{lang}"
            }
            
            chunks = chunk_text(
                text=passage_text,
                strategy=strategy,
                metadata=meta,
                chunk_size=400,
                overlap=50
            )
            
            for chunk in chunks:
                all_chunks.append(chunk)
                all_metadata.append(meta)
                
    logger.info(f"Total chunks generated for '{lang}': {len(all_chunks)}")
    
    # 2. Embed chunks
    logger.info("Initializing Embedding Generator...")
    embedder = EmbeddingGenerator()
    
    logger.info(f"Generating embeddings for {len(all_chunks)} chunks ({lang})...")
    embeddings = []
    batch_size = 64
    
    for i in range(0, len(all_chunks), batch_size):
        batch_chunks = all_chunks[i:i+batch_size]
        batch_embs = embedder.embed_passages(batch_chunks)
        embeddings.extend(batch_embs)
        
    logger.info(f"Generated {len(embeddings)} embeddings of dimension {len(embeddings[0]) if embeddings else 0}.")
    
    # 3. Store in Qdrant
    if vector_store is None:
        logger.info("Initializing Qdrant Vector Store...")
        vector_store = QdrantVectorStore()
    
    logger.info(f"Uploading points to Qdrant collection 'msmarco_{lang}'...")
    success = vector_store.upsert_chunks(
        chunks=all_chunks,
        embeddings=embeddings,
        metadata=all_metadata,
        lang=lang
    )
    
    if success:
        total_count = vector_store.get_collection_count(lang=lang)
        logger.info(f"Indexing completed for '{lang}'! Collection 'msmarco_{lang}' count: {total_count}")
    else:
        logger.error(f"Failed to upload indexed vectors for '{lang}' to Qdrant.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Index processed dataset into Qdrant per language.")
    parser.add_argument("strategy", type=str, nargs="?", default="metadata", help="Chunking strategy (fixed, semantic, metadata)")
    parser.add_argument("--lang", type=str, default="hi", choices=SUPPORTED_LANGS + ["all"], help="Language config to index")
    args = parser.parse_args()
    
    if args.lang == "all":
        for l in SUPPORTED_LANGS:
            build_index(strategy=args.strategy, lang=l)
    else:
        build_index(strategy=args.strategy, lang=args.lang)
