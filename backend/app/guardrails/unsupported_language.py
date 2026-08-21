import logging
from typing import Tuple

logger = logging.getLogger(__name__)

SUPPORTED_LANGUAGES = {"hi", "ta", "bn"}

def check_language_supported(lang_code: str) -> Tuple[bool, str]:
    """
    Checks if the detected language is supported (hi, ta, or bn).
    
    Args:
        lang_code (str): Two-letter ISO language code or locale (e.g. 'hi', 'hi-IN', 'ta', 'bn', 'en').
        
    Returns:
        (bool, str): (is_supported, error_message)
    """
    if not lang_code:
        logger.warning("No language code provided for guardrail check.")
        return True, ""
        
    clean_lang = lang_code.lower().split("-")[0].strip()
    
    if clean_lang in SUPPORTED_LANGUAGES:
        logger.info(f"Language '{clean_lang}' is supported.")
        return True, ""
    else:
        logger.warning(f"Unsupported language detected: '{clean_lang}'.")
        return (
            False,
            f"केवल हिंदी (hi), तमिल (ta) और बंगाली (bn) भाषाएं समर्थित हैं। (Language '{clean_lang}' is not supported. Only Hindi, Tamil, and Bengali are supported.)"
        )
