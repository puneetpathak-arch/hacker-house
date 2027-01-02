import logging
from typing import Tuple

from backend.app.languages import is_known_language, normalize_lang_code

logger = logging.getLogger(__name__)


def check_language_supported(lang_code: str) -> Tuple[bool, str]:
    """
    Checks if the detected or selected language is supported by the pipeline.

    Supports all TinyASR and MSMARCO-XI languages (with cross-lingual retrieval
    for languages outside the dedicated Qdrant collections).
    """
    if not lang_code:
        logger.warning("No language code provided for guardrail check.")
        return True, ""

    clean_lang = normalize_lang_code(lang_code)

    if is_known_language(lang_code):
        logger.info(f"Language '{clean_lang}' (raw: '{lang_code}') is supported.")
        return True, ""

    logger.warning(f"Unsupported language detected: '{lang_code}'.")
    return (
        False,
        f"Language '{clean_lang}' is not supported by the configured speech/RAG catalog.",
    )
