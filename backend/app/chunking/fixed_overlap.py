import logging
from typing import List

logger = logging.getLogger(__name__)

def split_fixed_overlap(text: str, chunk_size: int = 500, overlap: int = 100) -> List[str]:
    """
    Splits text into chunks of a fixed character size with a specified overlap.
    
    Args:
        text (str): The input text.
        chunk_size (int): Max character length of a chunk.
        overlap (int): Character overlap between successive chunks.
        
    Returns:
        List[str]: List of text chunks.
    """
    if not text:
        return []
        
    if chunk_size <= 0:
        raise ValueError("chunk_size must be greater than 0")
    if overlap < 0:
        raise ValueError("overlap cannot be negative")
    if overlap >= chunk_size:
        logger.warning("overlap is greater than or equal to chunk_size. Reducing overlap to chunk_size - 1.")
        overlap = chunk_size - 1

    chunks = []
    text_len = len(text)
    
    if text_len <= chunk_size:
        return [text]

    start = 0
    while start < text_len:
        end = start + chunk_size
        chunk = text[start:end]
        chunks.append(chunk)
        
        # Move forward by (chunk_size - overlap)
        start += (chunk_size - overlap)
        
        # Break if we've reached or passed the end of the text
        if start >= text_len:
            break
            
    return chunks
