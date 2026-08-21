import logging
from typing import List, Dict, Any
from backend.app.chunking.fixed_overlap import split_fixed_overlap

logger = logging.getLogger(__name__)

def split_metadata_aware(text: str, metadata: Dict[str, Any], chunk_size: int = 400, overlap: int = 50) -> List[str]:
    """
    Applies fixed overlap chunking, but prepends structured metadata context 
    (like the original question/query or source name) to each chunk to enhance semantic retrieval.
    
    Args:
        text (str): Input text.
        metadata (dict): Metadata key-values (e.g. 'query', 'source').
        chunk_size (int): Character size of content in each chunk.
        overlap (int): Overlap character size.
        
    Returns:
        List[str]: List of formatted metadata-aware text chunks.
    """
    if not text:
        return []

    # 1. Split raw text using fixed overlap
    raw_chunks = split_fixed_overlap(text, chunk_size=chunk_size, overlap=overlap)
    
    # 2. Build metadata header
    header_parts = []
    
    # If the original query is provided in the metadata, prepend it
    if "query" in metadata and metadata["query"]:
        header_parts.append(f"प्रश्न: {metadata['query']}")
    if "source" in metadata and metadata["source"]:
        header_parts.append(f"स्रोत: {metadata['source']}")
        
    if not header_parts:
        return raw_chunks
        
    # Example header: "[प्रश्न: सूर्य क्या है? | स्रोत: msmarco_hi]"
    header = f"[{' | '.join(header_parts)}] "
    
    # 3. Prepend header to each chunk
    metadata_chunks = [f"{header}{chunk}" for chunk in raw_chunks]
    
    return metadata_chunks
