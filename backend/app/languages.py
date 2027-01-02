"""Shared language catalog, normalization, and TinyASR pack metadata."""

from typing import Dict, List, Optional

# 12 Indic languages in ai4bharat/MSMARCO-XI that overlap with TinyASR packs
MSMARCO_INDIC_LANGS: List[str] = [
    "hi", "ta", "bn", "mr", "ur", "gu", "pa", "or", "as", "te", "kn", "ml"
]

# Qdrant collections maintained for native-language retrieval (+ English fallback)
INDEXED_COLLECTION_LANGS: List[str] = MSMARCO_INDIC_LANGS + ["en"]

# Canonical ISO base language -> human-readable English name (covers all TinyASR packs + MSMARCO-XI)
LANGUAGE_NAMES: Dict[str, str] = {
    "af": "Afrikaans",
    "am": "Amharic",
    "ar": "Arabic",
    "as": "Assamese",
    "az": "Azerbaijani",
    "ba": "Bashkir",
    "be": "Belarusian",
    "bg": "Bulgarian",
    "bn": "Bengali",
    "bs": "Bosnian",
    "cs": "Czech",
    "da": "Danish",
    "de": "German",
    "el": "Greek",
    "en": "English",
    "es": "Spanish",
    "et": "Estonian",
    "fa": "Persian",
    "fi": "Finnish",
    "fr": "French",
    "gu": "Gujarati",
    "he": "Hebrew",
    "hi": "Hindi",
    "hr": "Croatian",
    "hu": "Hungarian",
    "hy": "Armenian",
    "id": "Indonesian",
    "is": "Icelandic",
    "it": "Italian",
    "ja": "Japanese",
    "ka": "Georgian",
    "kk": "Kazakh",
    "km": "Khmer",
    "kn": "Kannada",
    "ko": "Korean",
    "ku": "Kurdish",
    "ky": "Kyrgyz",
    "lo": "Lao",
    "lt": "Lithuanian",
    "lv": "Latvian",
    "mk": "Macedonian",
    "ml": "Malayalam",
    "mn": "Mongolian",
    "mr": "Marathi",
    "ms": "Malay",
    "my": "Burmese",
    "nb": "Norwegian Bokmål",
    "nl": "Dutch",
    "nn": "Norwegian Nynorsk",
    "no": "Norwegian",
    "or": "Odia",
    "pa": "Punjabi",
    "pl": "Polish",
    "pt": "Portuguese",
    "ro": "Romanian",
    "ru": "Russian",
    "si": "Sinhala",
    "sk": "Slovak",
    "sl": "Slovenian",
    "sq": "Albanian",
    "sr": "Serbian",
    "sv": "Swedish",
    "ta": "Tamil",
    "te": "Telugu",
    "tg": "Tajik",
    "th": "Thai",
    "tk": "Turkmen",
    "tr": "Turkish",
    "tt": "Tatar",
    "uk": "Ukrainian",
    "ur": "Urdu",
    "uz": "Uzbek",
    "vi": "Vietnamese",
    "yue": "Cantonese",
    "zh": "Chinese",
}

DENIAL_PHRASES: Dict[str, str] = {
    "hi": "मुझे खेद है, लेकिन मैं इस प्रश्न का उत्तर देने में असमर्थ हूँ क्योंकि यह उपलब्ध जानकारी में नहीं है।",
    "ta": "மன்னிக்கவும், வழங்கப்பட்ட தகவலில் இந்த கேள்விக்கான பதில் இல்லை.",
    "bn": "দুঃখিত, প্রদান করা তথ্যে এই প্রশ্নের উত্তর পাওয়া যায়নি।",
    "en": "I am sorry, but I cannot answer this question because the information is not available in the provided context.",
}

TINYASR_BASE_URL = "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models"

TINYASR_HELPERS = {
    "silero_vad": f"{TINYASR_BASE_URL}/silero_vad.onnx.gz",
    "tinylid": f"{TINYASR_BASE_URL}/tinylid.bin.gz",
    "tinypar": f"{TINYASR_BASE_URL}/tinypar.tpar.gz",
}

# All 38 ASR language packs from TelegramMessenger/TinyASR models.json
TINYASR_PACKS = [
    {"file": "hi-mr-ur.tzf.gz", "mb": 30.4, "version": 10, "languages": ["hi", "hi-Deva", "mr", "mr-Deva", "ur"]},
    {"file": "bn.tzf.gz", "mb": 34.2, "version": 10, "languages": ["bn"]},
    {"file": "ta-te-kn-ml.tzf.gz", "mb": 37.0, "version": 10, "languages": ["ta", "te", "kn", "ml"]},
    {"file": "gu-bn-pa-si-or-as.tzf.gz", "mb": 36.5, "version": 10, "languages": ["gu", "pa", "si", "or", "as"]},
    {"file": "en.tzf.gz", "mb": 35.4, "version": 11, "languages": ["en-US", "en-CA", "en-GB", "en-AU"]},
    {"file": "en-ru-uk.tzf.gz", "mb": 31.9, "version": 10, "languages": ["en", "ru", "uk"]},
    {"file": "en-es-it-pt.tzf.gz", "mb": 30.7, "version": 10, "languages": ["es", "it", "pt"]},
    {"file": "fr-de.tzf.gz", "mb": 30.8, "version": 10, "languages": ["fr", "de"]},
    {"file": "pl-cs-sk.tzf.gz", "mb": 30.3, "version": 10, "languages": ["pl", "cs", "sk"]},
    {"file": "nl-sv-no-da-is-af.tzf.gz", "mb": 36.5, "version": 10, "languages": ["nl", "sv", "no-Bokmål", "no-Nynorsk", "da", "is", "af"]},
    {"file": "ro-sq.tzf.gz", "mb": 35.1, "version": 10, "languages": ["ro", "sq"]},
    {"file": "hu-fi-et.tzf.gz", "mb": 36.0, "version": 10, "languages": ["hu", "fi", "et"]},
    {"file": "el.tzf.gz", "mb": 34.2, "version": 10, "languages": ["el"]},
    {"file": "bg-sr-hr-bs-sl-mk.tzf.gz", "mb": 35.1, "version": 10, "languages": ["bg", "sr", "sr-Latn", "hr", "bs", "sl", "mk"]},
    {"file": "be.tzf.gz", "mb": 35.1, "version": 10, "languages": ["be"]},
    {"file": "lt-lv.tzf.gz", "mb": 35.1, "version": 10, "languages": ["lt", "lv"]},
    {"file": "zh.tzf.gz", "mb": 35.5, "version": 10, "languages": ["zh-Hans", "zh-Hant"]},
    {"file": "ja.tzf.gz", "mb": 37.0, "version": 10, "languages": ["ja", "ja-Hira", "ja-Kana"]},
    {"file": "yue.tzf.gz", "mb": 37.9, "version": 10, "languages": ["yue"]},
    {"file": "ko.tzf.gz", "mb": 36.0, "version": 10, "languages": ["ko"]},
    {"file": "ar.tzf.gz", "mb": 29.8, "version": 10, "languages": ["ar", "ar-EG", "ar-Levantine", "ar-Gulf", "ar-IQ", "ar-MA", "ar-DZ", "ar-TN", "ar-LY", "ar-SD", "ar-YE", "ar-MR"]},
    {"file": "fa.tzf.gz", "mb": 34.2, "version": 10, "languages": ["fa"]},
    {"file": "am.tzf.gz", "mb": 35.0, "version": 10, "languages": ["am"]},
    {"file": "ku.tzf.gz", "mb": 35.1, "version": 10, "languages": ["ku-Kurmanji", "ku-Sorani"]},
    {"file": "he.tzf.gz", "mb": 36.0, "version": 10, "languages": ["he"]},
    {"file": "id-ms.tzf.gz", "mb": 29.9, "version": 10, "languages": ["id", "ms"]},
    {"file": "vi.tzf.gz", "mb": 35.1, "version": 10, "languages": ["vi"]},
    {"file": "th-lo.tzf.gz", "mb": 35.1, "version": 10, "languages": ["th", "lo"]},
    {"file": "my.tzf.gz", "mb": 34.2, "version": 10, "languages": ["my"]},
    {"file": "en-km.tzf.gz", "mb": 28.7, "version": 10, "languages": ["km"]},
    {"file": "tr-az.tzf.gz", "mb": 29.9, "version": 10, "languages": ["tr", "az"]},
    {"file": "uz.tzf.gz", "mb": 32.6, "version": 10, "languages": ["uz-Latn", "uz-Latin-Russian", "uz-Cyrl"]},
    {"file": "kk-ky.tzf.gz", "mb": 36.0, "version": 10, "languages": ["kk", "ky"]},
    {"file": "tg.tzf.gz", "mb": 35.0, "version": 10, "languages": ["tg"]},
    {"file": "tk.tzf.gz", "mb": 35.1, "version": 10, "languages": ["tk"]},
    {"file": "mn.tzf.gz", "mb": 35.0, "version": 10, "languages": ["mn"]},
    {"file": "tt-ba.tzf.gz", "mb": 36.0, "version": 10, "languages": ["tt", "ba"]},
    {"file": "ka-hy.tzf.gz", "mb": 35.1, "version": 10, "languages": ["ka", "hy"]},
]


def normalize_lang_code(lang_code: Optional[str]) -> str:
    """Normalizes a BCP-47 / TinyASR language tag (e.g. 'hi-Deva', 'sr_latn') to its base ISO code."""
    if not lang_code:
        return "hi"
    cleaned = lang_code.strip().replace("_", "-").lower()
    base = cleaned.split("-")[0].strip()
    if base in ("nb", "nn"):
        return base
    return base or "hi"


def is_known_language(lang_code: Optional[str]) -> bool:
    """Returns True if the normalized language code is supported by TinyASR or MSMARCO-XI."""
    if not lang_code:
        return True
    base = normalize_lang_code(lang_code)
    return base in LANGUAGE_NAMES


def get_language_name(lang_code: Optional[str]) -> str:
    """Returns the human-readable language name for LLM prompting."""
    base = normalize_lang_code(lang_code)
    return LANGUAGE_NAMES.get(base, base.upper())


def get_denial_message(lang_code: Optional[str]) -> str:
    """Returns a localized groundedness denial message, falling back to English."""
    base = normalize_lang_code(lang_code)
    return DENIAL_PHRASES.get(base, DENIAL_PHRASES["en"])


def resolve_collection_lang(lang_code: Optional[str]) -> str:
    """Maps any spoken language to a native MSMARCO collection or English cross-lingual fallback."""
    base = normalize_lang_code(lang_code)
    if base in INDEXED_COLLECTION_LANGS:
        return base
    return "en"
