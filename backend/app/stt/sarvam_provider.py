import os
import re
import logging
import requests
from typing import Tuple

logger = logging.getLogger(__name__)

def detect_language_from_script(text: str) -> str:
    """
    Detects language code (hi, ta, bn) based on Unicode script ranges.
    """
    if not text:
        return "hi"
        
    # Devanagari range: U+0900 - U+097F
    devanagari_count = len(re.findall(r'[\u0900-\u097F]', text))
    # Tamil range: U+0B80 - U+0BFF
    tamil_count = len(re.findall(r'[\u0B80-\u0BFF]', text))
    # Bengali range: U+0980 - U+09FF
    bengali_count = len(re.findall(r'[\u0980-\u09FF]', text))
    
    counts = {
        "hi": devanagari_count,
        "ta": tamil_count,
        "bn": bengali_count
    }
    
    max_lang = max(counts, key=counts.get)
    if counts[max_lang] > 0:
        return max_lang
        
    # Check for English / Latin script
    latin_count = len(re.findall(r'[a-zA-Z]', text))
    if latin_count > 3:
        return "en"
        
    return "hi"  # Default fallback

class SarvamSTTProvider:
    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.getenv("SARVAM_API_KEY", "")
        self.api_url = "https://api.sarvam.ai/speech-to-text"
        
    def transcribe(self, file_content: bytes, filename: str = "audio.wav") -> Tuple[str, str]:
        """
        Transcribes audio content using the Sarvam speech-to-text API.
        
        Args:
            file_content (bytes): Binary audio data.
            filename (str): Name of the file, used to determine MIME type extension.
            
        Returns:
            Tuple[str, str]: (transcribed_text, detected_language_code)
        """
        if not self.api_key or "your_" in self.api_key or not self.api_key.strip():
            logger.warning("SARVAM_API_KEY is not set or is placeholder. Using STT Mock Fallback.")
            sample_text = "नमस्ते, सूर्य क्या है और यह कैसे काम करता है?"
            return sample_text, detect_language_from_script(sample_text)

        headers = {
            "api-subscription-key": self.api_key
        }
        
        files = {
            "file": (filename, file_content, "audio/webm" if filename.endswith(".webm") else "audio/wav")
        }
        
        data = {
            "model": "saaras:v3",
            "mode": "transcribe"
        }
        
        try:
            logger.info(f"Sending STT request to Sarvam API, file size: {len(file_content)} bytes")
            response = requests.post(self.api_url, headers=headers, files=files, data=data, timeout=15)
            
            if response.status_code == 200:
                result = response.json()
                transcript = result.get("transcript", "")
                raw_lang = result.get("language_code", "")
                
                lang_code = ""
                if raw_lang:
                    lang_code = raw_lang.lower().split("-")[0].strip()
                    
                if not lang_code or lang_code not in ["hi", "ta", "bn", "en"]:
                    lang_code = detect_language_from_script(transcript)
                    
                logger.info(f"Successfully transcribed audio: '{transcript}', language: '{lang_code}'")
                return transcript, lang_code
            else:
                logger.error(f"Sarvam STT failed with status code {response.status_code}: {response.text}")
                raise Exception(f"Sarvam STT API error: {response.text}")
                
        except Exception as e:
            logger.exception("Error during Sarvam STT transcription")
            raise e

