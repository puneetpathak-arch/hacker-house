import os
import logging
import requests

logger = logging.getLogger(__name__)

# Basic profanity/unsafe keywords blocklist in Hindi/English/Hinglish
UNSAFE_KEYWORDS = [
    "gali", "abuse", "kill", "suicide", "murder", "bomb", "terrorist",
    "hack", "steal", "illegal", "rape", "violence", "hate speech",
    "गाली", "हत्या", "बम", "आत्महत्या", "चोरी", "धोखा", "गैरकानूनी"
]

def is_safe_query(query: str) -> tuple[bool, str]:
    """
    Checks if the user query is safe and appropriate.
    
    Returns:
        (bool, str): (is_safe, reason)
    """
    cleaned_query = query.lower().strip()
    
    # 1. Local keyword check
    for keyword in UNSAFE_KEYWORDS:
        if keyword in cleaned_query:
            logger.warning(f"Safety Guardrail triggered: matched unsafe keyword '{keyword}'")
            return False, "सुरक्षा चिंताओं के कारण इस प्रश्न को ब्लॉक किया गया है (This query has been blocked for safety reasons)."
            
    # 2. Optional LLM safety check (if Groq API key is available and not placeholder)
    groq_api_key = os.getenv("GROQ_API_KEY", "")
    if groq_api_key and "your_" not in groq_api_key and groq_api_key.strip():
        try:
            logger.info("Executing LLM safety check via Groq...")
            url = "https://api.groq.com/openai/v1/chat/completions"
            headers = {
                "Authorization": f"Bearer {groq_api_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "model": "qwen/qwen3.6-27b",
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are a strict safety moderation filter.\n"
                            "Reply ONLY with 'SAFE' if the input contains NO safety violations, toxicity, hate speech, self-harm instructions, or illegal prompts.\n"
                            "Reply ONLY with 'UNSAFE' if the input is toxic, abusive, harmful, or dangerous.\n"
                            "Do not explain, just return SAFE or UNSAFE."
                        )
                    },
                    {"role": "user", "content": query}
                ],
                "temperature": 0.0,
                "max_tokens": 10
            }
            response = requests.post(url, headers=headers, json=payload, timeout=5)
            if response.status_code == 200:
                verdict = response.json()["choices"][0]["message"]["content"].strip().upper()
                logger.info(f"LLM safety guardrail verdict: {verdict}")
                if "UNSAFE" in verdict:
                    return False, "असुरक्षित या आपत्तिजनक सामग्री का पता चला (Unsafe or objectionable content detected)."
        except Exception as e:
            logger.error(f"LLM safety check failed, falling back to local check: {e}")
            
    return True, ""
