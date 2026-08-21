import logging
from typing import List, Dict, Any, Optional

from backend.app.chunking.fixed_overlap import split_fixed_overlap
from backend.app.chunking.semantic import split_semantic
from backend.app.chunking.metadata_aware import split_metadata_aware

logger = logging.getLogger(__name__)

def chunk_text(
    text: str,
    strategy: str = "fixed",
    metadata: Optional[Dict[str, Any]] = None,
    chunk_size: int = 500,
    overlap: int = 100,
    similarity_threshold: float = 0.65
) -> List[str]:
    """
    Applies the chosen chunking strategy to split text.
    
    Args:
        text (str): The document/passage text to chunk.
        strategy (str): 'fixed', 'semantic', or 'metadata'.
        metadata (dict): Metadata dictionary, required for 'metadata' strategy.
        chunk_size (int): Character size limit (used in fixed and metadata).
        overlap (int): Overlap character size (used in fixed and metadata).
        similarity_threshold (float): Threshold for semantic splitting.
        
    Returns:
        List[str]: List of chunks.
    """
    strategy = strategy.lower().strip()
    metadata = metadata or {}
    
    logger.info(f"Chunking text using strategy: {strategy}, text length: {len(text)}")
    
    if strategy == "fixed":
        return split_fixed_overlap(text, chunk_size=chunk_size, overlap=overlap)
        
    elif strategy == "semantic":
        return split_semantic(text, similarity_threshold=similarity_threshold, max_chunk_len=chunk_size)
        
    elif strategy == "metadata":
        return split_metadata_aware(text, metadata, chunk_size=chunk_size, overlap=overlap)
        
    else:
        logger.warning(f"Unknown chunking strategy '{strategy}'. Defaulting to fixed-overlap.")
        return split_fixed_overlap(text, chunk_size=chunk_size, overlap=overlap)
