import logging
import re
from typing import List
import numpy as np

logger = logging.getLogger(__name__)

def split_into_sentences(text: str) -> List[str]:
    """
    Splits text into sentences, handling both English (., ?, !) and Hindi (।) punctuation.
    """
    # Regex splits by ., ?, !, and Hindi purna viram (।) followed by spaces or end of line.
    sentence_endings = re.compile(r'([.?!।])\s*')
    parts = sentence_endings.split(text)
    
    sentences = []
    # Reassemble sentence text with its punctuation marks
    for i in range(0, len(parts) - 1, 2):
        sentence = parts[i].strip() + parts[i+1]
        if sentence:
            sentences.append(sentence)
            
    # Add any remaining part at the end
    if len(parts) % 2 == 1:
        last_part = parts[-1].strip()
        if last_part:
            sentences.append(last_part)
            
    return sentences

def cosine_similarity(v1: List[float], v2: List[float]) -> float:
    a = np.array(v1)
    b = np.array(v2)
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(np.dot(a, b) / (norm_a * norm_b))

def split_semantic(text: str, similarity_threshold: float = 0.65, max_chunk_len: int = 800) -> List[str]:
    """
    Splits text semantically using sentence embeddings.
    
    Args:
        text (str): Input text.
        similarity_threshold (float): Similarity threshold below which we split.
        max_chunk_len (int): Upper bound on chunk character size to avoid oversized chunks.
        
    Returns:
        List[str]: List of semantically coherent chunks.
    """
    if not text:
        return []
        
    sentences = split_into_sentences(text)
    if len(sentences) <= 1:
        return [text]

    # Lazy-load embedding generator to avoid circular dependencies
    try:
        from backend.app.retrieval.embed import EmbeddingGenerator
        embedder = EmbeddingGenerator()
        # Embed all sentences
        sentence_embeddings = [embedder.embed_query(s) for s in sentences]
    except Exception as e:
        logger.error(f"Failed to embed sentences for semantic chunking: {e}. Falling back to sentence grouping.")
        # Fallback to simple sentence grouping (group every 3 sentences)
        return group_sentences_fallback(sentences, max_chunk_len)

    chunks = []
    current_sentences = [sentences[0]]
    current_len = len(sentences[0])
    
    for i in range(1, len(sentences)):
        sim = cosine_similarity(sentence_embeddings[i-1], sentence_embeddings[i])
        sentence_text = sentences[i]
        sentence_len = len(sentence_text)
        
        # Split conditions:
        # 1. Similarity is below threshold
        # 2. Adding the next sentence exceeds the max chunk length
        if sim < similarity_threshold or current_len + sentence_len > max_chunk_len:
            chunks.append(" ".join(current_sentences))
            current_sentences = [sentence_text]
            current_len = sentence_len
        else:
            current_sentences.append(sentence_text)
            current_len += sentence_len + 1  # add space

    if current_sentences:
        chunks.append(" ".join(current_sentences))
        
    return chunks

def group_sentences_fallback(sentences: List[str], max_chunk_len: int) -> List[str]:
    """
    Fallback grouping method if embeddings cannot be computed.
    """
    chunks = []
    current_chunk = []
    current_len = 0
    
    for s in sentences:
        s_len = len(s)
        if current_chunk and current_len + s_len > max_chunk_len:
            chunks.append(" ".join(current_chunk))
            current_chunk = [s]
            current_len = s_len
        else:
            current_chunk.append(s)
            current_len += s_len + 1
            
    if current_chunk:
        chunks.append(" ".join(current_chunk))
        
    return chunks
