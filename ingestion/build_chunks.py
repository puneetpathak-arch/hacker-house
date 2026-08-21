"""
build_chunks.py — Runs chunking strategies over the downloaded dataset corpus.

This script loads the local dataset JSON file, applies the chosen chunking strategy,
and outputs the chunked data for inspection or downstream use by build_index.py.

Note: build_index.py already handles chunking internally during indexing.
This script exists as an independent utility for offline analysis of chunking behavior.
"""
import os
import json
import sys
import logging
from typing import List, Dict, Any

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.app.chunking.strategy_selector import chunk_text

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
INPUT_FILE = os.path.join(DATA_DIR, "msmarco_hi_subset.json")
OUTPUT_FILE = os.path.join(DATA_DIR, "chunked_passages.json")


def build_chunks(strategy: str = "fixed", chunk_size: int = 400, overlap: int = 50) -> List[Dict[str, Any]]:
    """
    Loads the dataset subset and applies the specified chunking strategy to all passages.
    """
    if not os.path.exists(INPUT_FILE):
        logger.error(f"Dataset file not found at: {INPUT_FILE}. Run download_dataset.py first.")
        sys.exit(1)

    with open(INPUT_FILE, "r", encoding="utf-8") as f:
        dataset = json.load(f)

    logger.info(f"Loaded {len(dataset)} query-passage items. Chunking with strategy: '{strategy}'...")

    all_chunked = []

    for item in dataset:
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
                "source": "msmarco_hi"
            }

            chunks = chunk_text(
                text=passage_text,
                strategy=strategy,
                metadata=meta,
                chunk_size=chunk_size,
                overlap=overlap
            )

            for chunk in chunks:
                all_chunked.append({
                    "query_id": query_id,
                    "passage_idx": passage_idx,
                    "is_selected": is_selected,
                    "strategy": strategy,
                    "chunk_text": chunk
                })

    logger.info(f"Total chunks generated: {len(all_chunked)}")

    # Save output
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(all_chunked, f, ensure_ascii=False, indent=2)

    logger.info(f"Chunked passages saved to: {OUTPUT_FILE}")
    return all_chunked


if __name__ == "__main__":
    strategy = "fixed"
    if len(sys.argv) > 1:
        strategy = sys.argv[1]
    build_chunks(strategy)
