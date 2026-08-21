import os
import re
import logging
import requests
from typing import List

logger = logging.getLogger(__name__)

class GroqBackend:
    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.getenv("GROQ_API_KEY", "")
        self.api_url = "https://api.groq.com/openai/v1/chat/completions"
        self.model = os.getenv("GROQ_MODEL", "qwen/qwen3.6-27b")
        
    def generate_answer(self, query: str, context_chunks: List[str], language: str = "hi") -> str:
        """
        Generates an answer using the Groq API in the target language.
        """
        logger.info(f"Generating answer with Groq model: {self.model} (lang: {language})")
        
        lang_map = {"hi": "Hindi", "ta": "Tamil", "bn": "Bengali"}
        target_lang_name = lang_map.get(language.lower().split("-")[0], "Hindi")
        
        denial_map = {
            "hi": "मुझे खेद है, लेकिन मैं इस प्रश्न का उत्तर देने में असमर्थ हूँ क्योंकि यह उपलब्ध जानकारी में नहीं है।",
            "ta": "மன்னிக்கவும், வழங்கப்பட்ட தகவலில் இந்த கேள்விக்கான பதில் இல்லை.",
            "bn": "দুঃখিত, প্রদান করা তথ্যে এই প্রশ্নের উত্তর পাওয়া যায়নি।"
        }
        denial_phrase = denial_map.get(language.lower().split("-")[0], denial_map["hi"])
        
        system_prompt = (
            f"You are a helpful AI assistant. You must answer the user's question ONLY using the provided retrieved context chunks.\n"
            f"If the answer is not supported by the context, you must state exactly: '{denial_phrase}'\n"
            f"Generate the answer ONLY in {target_lang_name}. Do not extrapolate, guess, or reference any external knowledge. Stay strictly grounded in the context."
        )
        
        context_text = "\n\n".join([f"Context Chunk {i+1}:\n{chunk}" for i, chunk in enumerate(context_chunks)])
        user_prompt = f"Context:\n{context_text}\n\nQuestion: {query}\n\nAnswer (in {target_lang_name}):"
        
        if not self.api_key or "your_" in self.api_key or not self.api_key.strip():
            logger.warning("GROQ_API_KEY is not set or is placeholder. Using Groq LLM Mock Fallback.")
            if context_chunks:
                return f"[Mock Groq LLM Response ({target_lang_name})]: {context_chunks[0][:150]}..."
            return f"[Mock Groq LLM Response] {denial_phrase}"

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.0,
            "max_tokens": 512
        }
        
        try:
            response = requests.post(self.api_url, headers=headers, json=payload, timeout=15)
            if response.status_code == 200:
                result = response.json()
                answer = result["choices"][0]["message"]["content"].strip()
                # Strip out internal reasoning/thinking blocks if present (e.g. <think>...</think>)
                answer = re.sub(r'<think>.*?</think>', '', answer, flags=re.DOTALL).strip()
                logger.info("Successfully generated answer from Groq.")
                return answer
            else:
                logger.error(f"Groq LLM failed with status {response.status_code}: {response.text}")
                raise Exception(f"Groq API error: {response.text}")
                
        except Exception as e:
            logger.exception("Error during Groq LLM generation")
            raise e

