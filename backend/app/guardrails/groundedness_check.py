import os
import logging
import requests
from typing import List

logger = logging.getLogger(__name__)

def check_groundedness(query: str, answer: str, context_chunks: List[str]) -> tuple[bool, str]:
    """
    Checks if the generated answer is supported by the retrieved context.
    
    Returns:
        (bool, str): (is_grounded, reason)
    """
    if not answer:
        return False, "उत्तर खाली है (Answer is empty)."
        
    # If the generator returned a standard denial, it means it correctly determined that
    # the info was not in the context. This is grounded/valid behavior!
    denial_phrases = [
        "असमर्थ", "जानकारी नहीं", "उपलब्ध जानकारी में नहीं", "मुझे खेद है",
        "மன்னிக்கவும்", "பதில் இல்லை",
        "দুঃখিত", "পাওয়া যায়নি",
        "i am unable to", "i don't know", "cannot answer", "not available in the provided context"
    ]
    answer_lower = answer.lower()
    if any(phrase in answer_lower for phrase in denial_phrases):
        logger.info("Answer matches a standard denial phrase. Groundedness check passed.")
        return True, ""
        
    # If context is empty but the answer claims to know the facts, it is ungrounded (hallucinated)
    if not context_chunks:
        logger.warning("Groundedness check failed: No context chunks retrieved, but answer is not a denial.")
        return False, "जानकारी संदर्भ में उपलब्ध नहीं है (Answer is not supported by context)."

    # Clean answer of thinking tags if any present
    import re
    answer = re.sub(r'<think>.*?</think>', '', answer, flags=re.DOTALL).strip()
    
    groq_api_key = os.getenv("GROQ_API_KEY", "")
    if groq_api_key and "your_" not in groq_api_key and groq_api_key.strip():
        try:
            logger.info("Executing LLM-based groundedness check...")
            url = "https://api.groq.com/openai/v1/chat/completions"
            headers = {
                "Authorization": f"Bearer {groq_api_key}",
                "Content-Type": "application/json"
            }
            
            context_text = "\n\n".join([f"Chunk {i+1}:\n{chunk}" for i, chunk in enumerate(context_chunks)])
            model = os.getenv("GROQ_MODEL", "qwen/qwen3.6-27b")
            
            payload = {
                "model": model,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are a strict factual check system. Compare the generated answer (in any language) against the provided context chunks (which may be in the same language or English).\n"
                            "Reply ONLY with 'GROUNDED' if all facts mentioned in the answer are directly mentioned or clearly implied by the context chunks.\n"
                            "Reply ONLY with 'UNGROUNDED' if the answer contains any claims, names, dates, or details not found in the context chunks (hallucinations).\n"
                            "Do not justify, just reply GROUNDED or UNGROUNDED."
                        )
                    },
                    {
                        "role": "user",
                        "content": f"Context:\n{context_text}\n\nGenerated Answer:\n{answer}"
                    }
                ],
                "temperature": 0.0,
                "max_tokens": 10
            }
            
            response = requests.post(url, headers=headers, json=payload, timeout=6)
            if response.status_code == 200:
                raw_verdict = response.json()["choices"][0]["message"]["content"].strip()
                raw_verdict = re.sub(r'<think>.*?</think>', '', raw_verdict, flags=re.DOTALL).strip().upper()
                logger.info(f"LLM groundedness verdict: {raw_verdict}")
                if "UNGROUNDED" in raw_verdict:
                    return False, "उत्तर संदर्भ से मेल नहीं खाता (The generated answer is not grounded in the retrieved context)."
                return True, ""
        except Exception as e:
            logger.error(f"LLM groundedness check failed: {e}. Falling back to lexical overlap check.")

    # Fallback Lexical Check: Check if key nouns/words from the answer are in the context chunks
    # We strip out punctuation and do a simple intersection.
    logger.info("Performing fallback lexical groundedness check...")
    context_words = set(re_tokenize( " ".join(context_chunks).lower() ))
    answer_words = re_tokenize(answer.lower())
    
    # Ignore short stop-words
    meaningful_answer_words = [w for w in answer_words if len(w) > 3]
    
    if not meaningful_answer_words:
        return True, ""  # Too short to verify, let it pass
        
    matched_words = [w for w in meaningful_answer_words if w in context_words]
    overlap_ratio = len(matched_words) / len(meaningful_answer_words)
    logger.info(f"Lexical overlap word ratio: {overlap_ratio:.2f}")
    
    # If less than 20% of the significant words in the answer match the context, flag it
    if overlap_ratio < 0.2:
        return False, "उत्तर संदर्भ से मेल नहीं खाता (The generated answer lacks lexical overlap with the context)."

    return True, ""

def re_tokenize(text: str) -> List[str]:
    import re
    # Simple word tokenization splitting by whitespace and punctuation
    return re.findall(r'\b\w+\b', text)
