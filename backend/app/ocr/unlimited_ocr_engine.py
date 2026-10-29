import base64
import os
import time
import logging
from typing import List, Tuple
import requests
import pymupdf  # PyMuPDF for fallback text extraction

from app.core.config import settings

logger = logging.getLogger("nexa.ocr.unlimited_ocr")


class UnlimitedOCREngine:
    """
    Integration wrapper for Baidu Unlimited-OCR / Unlimited-OCR-2.
    Supports:
    1. Remote SGLang serving endpoint (production mode)
    2. Local Transformers execution (GPU workstation mode)
    3. High-speed local extraction fallback (development mode)
    """

    def __init__(self):
        self.mode = settings.OCR_ENGINE.lower()
        self.sglang_url = settings.SGLANG_OCR_URL.rstrip("/")
        self.model_name = settings.OCR_MODEL_NAME
        self._local_model = None
        self._local_tokenizer = None

    def _call_sglang_server(self, image_paths: List[str]) -> Tuple[str, float]:
        """Sends document page images to SGLang server as per Unlimited-OCR specification."""
        t0 = time.time()
        url = f"{self.sglang_url}/v1/chat/completions"
        content = []

        for p in image_paths:
            with open(p, "rb") as fp:
                b64 = base64.b64encode(fp.read()).decode("utf-8")
            content.append({
                "type": "image_url",
                "image_url": {"url": f"data:image/jpeg;base64,{b64}"}
            })

        content.append({
            "type": "text",
            "text": "<PAGE><image>" * len(image_paths) + "Multi page parsing."
        })

        payload = {
            "model": self.model_name,
            "messages": [{"role": "user", "content": content}],
            "max_tokens": 8192,
            "temperature": 0.0,
            "images_config": {"crop_mode": True},
        }

        resp = requests.post(
            url,
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=120
        )
        resp.raise_for_status()
        data = resp.json()
        raw_text = data["choices"][0]["message"]["content"]
        duration = round(time.time() - t0, 2)
        return raw_text, duration

    def _call_fallback_extractor(self, image_paths: List[str], original_file: str = "") -> Tuple[str, float]:
        """
        Fast fallback parser using PyMuPDF text & structure extraction
        when SGLang server or heavy model is not running.
        """
        t0 = time.time()
        extracted_pages = []

        if original_file and os.path.exists(original_file) and original_file.lower().endswith(".pdf"):
            doc = pymupdf.open(original_file)
            for i, page in enumerate(doc):
                page_text = page.get_text()
                extracted_pages.append(f"<PAGE>\n# Page {i + 1}\n\n{page_text}")
            doc.close()
        else:
            for i, p in enumerate(image_paths):
                extracted_pages.append(f"<PAGE>\n# Page {i + 1} (Processed from image: {os.path.basename(p)})")

        raw_text = "\n\n".join(extracted_pages)
        duration = round(time.time() - t0, 2)
        return raw_text, duration

    def parse_document(self, image_paths: List[str], original_file: str = "") -> Tuple[str, float]:
        """
        Main entry point to perform OCR parsing on prepared document page images.
        """
        if not image_paths:
            raise ValueError("No images provided for OCR parsing.")

        if self.mode == "sglang":
            try:
                logger.info(f"Invoking Unlimited-OCR via SGLang server at {self.sglang_url}...")
                return self._call_sglang_server(image_paths)
            except Exception as e:
                logger.warning(f"SGLang server call failed: {e}. Falling back to local extractor.")
                return self._call_fallback_extractor(image_paths, original_file)

        elif self.mode == "transformers":
            try:
                import torch
                from transformers import AutoModel, AutoTokenizer

                if self._local_model is None:
                    logger.info(f"Loading {self.model_name} via Transformers...")
                    self._local_tokenizer = AutoTokenizer.from_pretrained(
                        self.model_name, trust_remote_code=True
                    )
                    self._local_model = AutoModel.from_pretrained(
                        self.model_name,
                        trust_remote_code=True,
                        torch_dtype=torch.bfloat16 if torch.cuda.is_available() else torch.float32,
                    ).eval()
                    if torch.cuda.is_available():
                        self._local_model = self._local_model.cuda()

                t0 = time.time()
                text, _ = self._local_model.infer_multi(
                    self._local_tokenizer, image_files=image_paths
                )
                duration = round(time.time() - t0, 2)
                return text, duration
            except Exception as e:
                logger.warning(f"Transformers local inference failed: {e}. Falling back to local extractor.")
                return self._call_fallback_extractor(image_paths, original_file)

        else:
            # Auto or development mode
            logger.info("Using automated OCR pipeline (testing SGLang or fallback)...")
            try:
                return self._call_sglang_server(image_paths)
            except Exception:
                return self._call_fallback_extractor(image_paths, original_file)


ocr_engine = UnlimitedOCREngine()
