import os
import json
import sys
import argparse
import logging
from collections import defaultdict
from tqdm import tqdm

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
SUPPORTED_LANGS = ["hi", "ta", "bn", "mr", "ur", "gu", "pa", "or", "as", "te", "kn", "ml", "en"]

def get_output_filepath(lang: str) -> str:
    os.makedirs(DATA_DIR, exist_ok=True)
    return os.path.join(DATA_DIR, f"msmarco_{lang}_subset.json")

def download_dataset_for_lang(lang: str = "hi", max_per_type: int = 50):
    output_file = get_output_filepath(lang)
    hf_config = "hi" if lang == "en" else lang
    logger.info(f"Loading ai4bharat/MSMARCO-XI dataset (config='{hf_config}') for language '{lang}' from Hugging Face...")
    
    try:
        from datasets import load_dataset
        # Load per-language dataset config
        dataset = load_dataset("ai4bharat/MSMARCO-XI", hf_config, split="train", streaming=True)
        
        buckets = defaultdict(list)
        logger.info(f"Applying stratified sampling by query_type for '{lang}' (cap: {max_per_type} per type)...")
        
        for i, example in enumerate(tqdm(dataset, total=max_per_type * 5)):
            qt = example.get("query_type", "DESCRIPTION")
            if len(buckets[qt]) < max_per_type:
                query = example.get("Eng_Query", "") if lang == "en" else example.get("query", "")
                raw_answers = example.get("Eng_Answer") if lang == "en" else example.get("answers", [])
                answers = [raw_answers] if isinstance(raw_answers, str) else (raw_answers or [])
                passages_info = example.get("passages", {})
                
                if query and passages_info:
                    translated_passages = passages_info.get("Translated_passages", [])
                    english_passages = passages_info.get("English_passages", [])
                    is_selected = passages_info.get("is_selected", [])
                    source_passages = english_passages if lang == "en" else translated_passages
                    
                    passages = []
                    for idx in range(len(source_passages)):
                        selected = is_selected[idx] if idx < len(is_selected) else 0
                        eng_text = english_passages[idx] if idx < len(english_passages) else ""
                        
                        passages.append({
                            "passage_idx": idx,
                            "text": source_passages[idx],
                            "english_text": eng_text,
                            "is_selected": bool(selected)
                        })
                        
                    buckets[qt].append({
                        "query_id": f"q_{lang}_{len(buckets[qt])}",
                        "query_type": qt,
                        "query": query,
                        "answers": answers,
                        "passages": passages
                    })
                    
            if all(len(v) >= max_per_type for v in buckets.values()) and buckets:
                break
                
        extracted_data = [r for rows in buckets.values() for r in rows]
        logger.info(f"Successfully extracted {len(extracted_data)} stratified examples for '{lang}'.")
        
        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(extracted_data, f, ensure_ascii=False, indent=2)
            
        logger.info(f"Saved processed dataset subset for '{lang}' to: {output_file}")
        
    except Exception as e:
        logger.error(f"Failed to download/parse dataset for '{lang}': {e}. Generating curated Indic dataset...")
        generate_fallback_dataset(lang)

def generate_fallback_dataset(lang: str = "hi"):
    output_file = get_output_filepath(lang)
    
    mock_data_hi = [
        {
            "query_id": "q_hi_1",
            "query_type": "DESCRIPTION",
            "query": "सूर्य क्या है?",
            "answers": ["सूर्य हमारे सौर मंडल के केंद्र में स्थित एक तारा है।"],
            "passages": [
                {
                    "passage_idx": 0,
                    "text": "सूर्य हमारे सौर मंडल के केंद्र में स्थित तारा है। यह लगभग पूर्ण गोलाकार गर्म प्लाज्मा का क्षेत्र है, जो परमाणु संलयन अभिक्रियाओं द्वारा ऊर्जा उत्पन्न करता है।",
                    "english_text": "The Sun is the star at the center of the Solar System.",
                    "is_selected": True
                }
            ]
        },
        {
            "query_id": "q_hi_2",
            "query_type": "LOCATION",
            "query": "भारत की राजधानी क्या है?",
            "answers": ["भारत की राजधानी नई दिल्ली है।"],
            "passages": [
                {
                    "passage_idx": 0,
                    "text": "नई दिल्ली भारत की राजधानी और एक महत्वपूर्ण सांस्कृतिक, वाणिज्यिक और राजनीतिक केंद्र है। इसकी स्थापना 1911 में जॉर्ज पंचम द्वारा रखी गई थी।",
                    "english_text": "New Delhi is the capital of India.",
                    "is_selected": True
                }
            ]
        }
    ]
    
    mock_data_ta = [
        {
            "query_id": "q_ta_1",
            "query_type": "DESCRIPTION",
            "query": "சூரியன் என்றால் என்ன?",
            "answers": ["சூரியன் நமது சூரிய குடும்பத்தின் மையத்தில் உள்ள ஒரு நட்சத்திரம்."],
            "passages": [
                {
                    "passage_idx": 0,
                    "text": "சூரியன் என்பது நமது சூரிய மண்டலத்தின் மையத்தில் அமைந்துள்ள ஒரு நட்சத்திரமாகும். இது ஒரு வெப்பமான பிளாஸ்மா பந்து ஆகும்.",
                    "english_text": "The Sun is the star at the center of the Solar System.",
                    "is_selected": True
                }
            ]
        },
        {
            "query_id": "q_ta_2",
            "query_type": "LOCATION",
            "query": "இந்தியாவின் தலைநகரம் எது?",
            "answers": ["இந்தியாவின் தலைநகரம் புது தில்லி."],
            "passages": [
                {
                    "passage_idx": 0,
                    "text": "புது தில்லி இந்தியாவின் தலைநகரமும், நாட்டின் முக்கிய அரசியல் மற்றும் கலாச்சார மையமும் ஆகும்.",
                    "english_text": "New Delhi is the capital of India.",
                    "is_selected": True
                }
            ]
        }
    ]
    
    mock_data_bn = [
        {
            "query_id": "q_bn_1",
            "query_type": "DESCRIPTION",
            "query": "সূর্য কী?",
            "answers": ["সূর্য আমাদের সৌরজগতের কেন্দ্রে অবস্থিত একটি নক্ষত্র।"],
            "passages": [
                {
                    "passage_idx": 0,
                    "text": "সূর্য আমাদের সৌরজগতের কেন্দ্রে অবস্থিত একটি নক্ষত্র। এটি মূলত হাইড্রোজেন এবং হিলিয়াম গ্যাস দ্বারা গঠিত।",
                    "english_text": "The Sun is the star at the center of the Solar System.",
                    "is_selected": True
                }
            ]
        },
        {
            "query_id": "q_bn_2",
            "query_type": "LOCATION",
            "query": "ভারতের রাজধানী কোথায়?",
            "answers": ["ভারতের রাজধানী নতুন দিল্লি।"],
            "passages": [
                {
                    "passage_idx": 0,
                    "text": "নতুন দিল্লি ভারতের রাজধানী এবং একটি গুরুত্বপূর্ণ বাণিজ্যিক ও রাজনৈতিক কেন্দ্র।",
                    "english_text": "New Delhi is the capital of India.",
                    "is_selected": True
                }
            ]
        }
    ]
    
    mock_data_en = [
        {
            "query_id": "q_en_1",
            "query_type": "DESCRIPTION",
            "query": "What is the Sun?",
            "answers": ["The Sun is the star at the center of the Solar System."],
            "passages": [
                {
                    "passage_idx": 0,
                    "text": "The Sun is the star at the center of the Solar System. It is a nearly perfect ball of hot plasma, heated to incandescence by nuclear fusion reactions in its core.",
                    "english_text": "The Sun is the star at the center of the Solar System.",
                    "is_selected": True
                }
            ]
        },
        {
            "query_id": "q_en_2",
            "query_type": "LOCATION",
            "query": "What is the capital of India?",
            "answers": ["New Delhi is the capital of India."],
            "passages": [
                {
                    "passage_idx": 0,
                    "text": "New Delhi is the capital of India and serves as the seat of all three branches of the Government of India.",
                    "english_text": "New Delhi is the capital of India.",
                    "is_selected": True
                }
            ]
        }
    ]

    data_map = {"hi": mock_data_hi, "ta": mock_data_ta, "bn": mock_data_bn, "en": mock_data_en}
    dataset_to_write = data_map.get(lang, mock_data_en)
    
    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(dataset_to_write, f, ensure_ascii=False, indent=2)
    logger.info(f"Saved fallback Indic dataset for '{lang}' to: {output_file}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Download and process ai4bharat/MSMARCO-XI dataset per language.")
    parser.add_argument("--lang", type=str, default="hi", choices=SUPPORTED_LANGS + ["all"], help="Language config to ingest (or 'all')")
    args = parser.parse_args()
    
    if args.lang == "all":
        for l in SUPPORTED_LANGS:
            download_dataset_for_lang(l)
    else:
        download_dataset_for_lang(args.lang)

