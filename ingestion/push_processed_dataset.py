import os
import json
import logging
import argparse

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")

def push_to_hf_repo(repo_id: str = None):
    repo_id = repo_id or os.getenv("HF_PROCESSED_DATASET_REPO", "")
    if not repo_id:
        logger.warning("HF_PROCESSED_DATASET_REPO is not set. Skipping push to Hugging Face Hub.")
        return
        
    try:
        from huggingface_hub import HfApi
        api = HfApi()
        logger.info(f"Pushing processed datasets from {DATA_DIR} to Hugging Face repository '{repo_id}'...")
        
        for lang in ["hi", "ta", "bn"]:
            filepath = os.path.join(DATA_DIR, f"msmarco_{lang}_subset.json")
            if os.path.exists(filepath):
                api.upload_file(
                    path_or_fileobj=filepath,
                    path_in_repo=f"data/msmarco_{lang}_subset.json",
                    repo_id=repo_id,
                    repo_type="dataset"
                )
                logger.info(f"Successfully uploaded msmarco_{lang}_subset.json to {repo_id}")
                
    except Exception as e:
        logger.error(f"Failed to push processed dataset to HF repo '{repo_id}': {e}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Push processed datasets to companion Hugging Face dataset repository.")
    parser.add_argument("--repo_id", type=str, default=None, help="Hugging Face dataset repository ID (e.g. user/msmarco-xi-processed)")
    args = parser.parse_args()
    push_to_hf_repo(args.repo_id)
