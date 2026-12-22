import base64
import logging
import re
from pathlib import Path
from typing import List, NamedTuple
import requests
import pymupdf  # PyMuPDF for fallback text extraction

from app.core.config import settings

logger = logging.getLogger("nexa.ocr.unlimited_ocr")


class OCRUnavailableError(RuntimeError):
    pass


class OCRTimeoutError(OCRUnavailableError):
    pass


DEEPSEEK_OCR_URL = "https://api.deepseek.com/v1/tools/ocr"
DEEPSEEK_LAYOUT_TAG = re.compile(r"<[｜|]box[｜|]>\s*\[\[[^\]]+\]\]\s*<[｜|]/box[｜|]>")
DEEPSEEK_REF_TAG = re.compile(r"<[｜|]/?ref[｜|]>")


class OCRExtraction(NamedTuple):
    text: str
    model_version: str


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

    def _call_sglang_server(self, image_paths: List[str]) -> OCRExtraction:
        """Sends document page images to SGLang server as per Unlimited-OCR specification."""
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
            timeout=(settings.OCR_CONNECT_TIMEOUT_SEC, settings.OCR_READ_TIMEOUT_SEC),
        )
        resp.raise_for_status()
        data = resp.json()
        raw_text = data["choices"][0]["message"]["content"]
        if not isinstance(raw_text, str) or not raw_text.strip():
            raise OCRUnavailableError("The OCR model returned no text.")
        return OCRExtraction(raw_text, self.model_name)

    def _call_deepseek(self, original_file: str) -> OCRExtraction:
        key = settings.DEEPSEEK_API_KEY.get_secret_value().strip()
        if not key:
            raise OCRUnavailableError("DeepSeek OCR API key is missing.")
        path = Path(original_file)
        try:
            with path.open("rb") as document, requests.post(
                DEEPSEEK_OCR_URL,
                headers={"Authorization": f"Bearer {key}"},
                data={"purpose": "text_recognition"},
                files={"file": (path.name, document)},
                timeout=(settings.OCR_CONNECT_TIMEOUT_SEC, 185),
                allow_redirects=False,
            ) as response:
                if response.status_code in (408, 504):
                    raise OCRTimeoutError("DeepSeek OCR timed out.")
                if response.status_code == 402:
                    raise OCRUnavailableError("DeepSeek OCR account balance is insufficient.")
                if response.status_code != 200:
                    raise OCRUnavailableError(f"DeepSeek OCR returned HTTP {response.status_code}.")
                payload = response.json()
        except requests.Timeout:
            raise OCRTimeoutError("DeepSeek OCR timed out.") from None
        except requests.RequestException:
            raise OCRUnavailableError("DeepSeek OCR could not be reached or returned invalid data.") from None

        if not isinstance(payload, dict):
            raise OCRUnavailableError("DeepSeek OCR returned an invalid response.")
        if "error" in payload:
            error = payload["error"]
            if isinstance(error, dict) and error.get("code") == "gateway_timeout_error":
                raise OCRTimeoutError("DeepSeek OCR timed out.")
            raise OCRUnavailableError("DeepSeek OCR could not process this document.")
        pages = payload.get("pages")
        if not isinstance(pages, list) or not pages or any(
            not isinstance(page, dict) or not isinstance(page.get("text"), str) for page in pages
        ):
            raise OCRUnavailableError("DeepSeek OCR returned no readable pages.")
        text = "\n\n".join(
            DEEPSEEK_REF_TAG.sub("", DEEPSEEK_LAYOUT_TAG.sub("", page["text"])).strip()
            for page in pages
        ).strip()
        if not text:
            raise OCRUnavailableError("DeepSeek OCR returned no text.")
        return OCRExtraction(text, "DeepSeek OCR")

    def _call_fallback_extractor(self, image_paths: List[str], original_file: str = "") -> OCRExtraction:
        """
        Fast fallback parser using PyMuPDF text & structure extraction
        when SGLang server or heavy model is not running.
        """
        extracted_pages = []

        if not original_file or not original_file.lower().endswith(".pdf"):
            raise OCRUnavailableError("Image CVs require an available OCR model.")
        with pymupdf.open(original_file) as doc:
            for i, page in enumerate(doc):
                page_text = page.get_text(sort=True).strip()
                if page_text:
                    extracted_pages.append(f"<PAGE>\n# Page {i + 1}\n\n{page_text}")
        if not extracted_pages:
            raise OCRUnavailableError("Scanned CVs require an available OCR model.")

        return OCRExtraction("\n\n".join(extracted_pages), "PyMuPDF")

    def parse_document(self, image_paths: List[str], original_file: str = "") -> OCRExtraction:
        """
        Main entry point to perform OCR parsing on prepared document page images.
        """
        if self.mode == "deepseek":
            return self._call_deepseek(original_file)

        if not image_paths:
            raise ValueError("No images provided for OCR parsing.")

        if self.mode != "transformers":
            try:
                return self._call_sglang_server(image_paths)
            except (requests.RequestException, OCRUnavailableError, KeyError, IndexError, TypeError) as exc:
                logger.warning("SGLang unavailable (%s). Trying PDF text extraction.", type(exc).__name__)
                try:
                    return self._call_fallback_extractor(image_paths, original_file)
                except OCRUnavailableError:
                    if isinstance(exc, requests.Timeout):
                        raise OCRTimeoutError("The OCR model did not respond in time.") from exc
                    raise

        else:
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

                text, _ = self._local_model.infer_multi(
                    self._local_tokenizer, image_files=image_paths
                )
                if not isinstance(text, str) or not text.strip():
                    raise OCRUnavailableError("The OCR model returned no text.")
                return OCRExtraction(text, self.model_name)
            except Exception as e:
                logger.warning(f"Transformers local inference failed: {e}. Falling back to local extractor.")
                return self._call_fallback_extractor(image_paths, original_file)

ocr_engine = UnlimitedOCREngine()
