import logging
import os
import shutil
from tempfile import TemporaryDirectory
from time import perf_counter
from typing import Any, Dict, Optional

import pymupdf
from anyio import CapacityLimiter, to_thread
from fastapi import HTTPException, UploadFile, status
from PIL import Image

from app.core.config import settings
from app.core.events import event_hub
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.ocr.cv_parser import CVParser
from app.ocr.preprocessor import DocumentLimitError, DocumentPreprocessor
from app.ocr.unlimited_ocr_engine import OCRTimeoutError, OCRUnavailableError, ocr_engine

logger = logging.getLogger("nexa.ocr.service")


ocr_limiter = CapacityLimiter(1)


def process_document(source, extension: str, target_dir: str):
    started_at = perf_counter()
    page_count = DocumentPreprocessor.validate_upload(source, extension, 10 * 1024 * 1024, 10)
    os.makedirs(target_dir, exist_ok=True)
    filename = f"resume{extension}"
    file_path = os.path.join(target_dir, filename)
    with TemporaryDirectory(prefix="ocr-", dir=target_dir) as staging:
        staged_file = os.path.join(staging, filename)
        with open(staged_file, "wb") as buffer:
            shutil.copyfileobj(source, buffer)
        pages = [] if ocr_engine.mode == "deepseek" else DocumentPreprocessor.prepare_document_pages(
            staged_file, os.path.join(staging, "pages"),
        )
        extraction = ocr_engine.parse_document(pages, original_file=staged_file)
        layout_text = DocumentPreprocessor.extract_pdf_layout_text(staged_file) if extension == ".pdf" else ""
        parsed_data = CVParser.parse_cv_text(extraction.text, layout_text)
        os.replace(staged_file, file_path)
    return file_path, page_count, extraction, parsed_data, round(perf_counter() - started_at, 2)


class OCRService:
    @staticmethod
    async def process_applicant_cv(applicant_id: str, file: UploadFile) -> Dict[str, Any]:
        filename = file.filename or "resume"
        extension = os.path.splitext(filename)[1].lower()
        if extension not in {".pdf", ".png", ".jpg", ".jpeg", ".webp"}:
            raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Upload a PDF or image CV.")

        target_dir = os.path.join(settings.UPLOAD_DIR, f"applicant_{applicant_id}")
        try:
            file_path, page_count, extraction, parsed_data, duration = await to_thread.run_sync(
                process_document, file.file, extension, target_dir, limiter=ocr_limiter,
            )
        except (DocumentLimitError, Image.DecompressionBombError) as exc:
            raise HTTPException(status_code=413, detail=str(exc)) from exc
        except (ValueError, OSError, pymupdf.FileDataError) as exc:
            raise HTTPException(status_code=422, detail="CV file could not be read.") from exc
        except OCRTimeoutError as exc:
            raise HTTPException(status_code=504, detail=str(exc)) from exc
        except OCRUnavailableError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

        await db.execute(sql_registry.get("update_applicant_cv_path"), applicant_id, file_path)
        ocr_result = await db.fetch_one(
            sql_registry.get("insert_ocr_result"),
            applicant_id,
            extraction.text,
            parsed_data,
            page_count,
            extraction.model_version,
            duration,
        )
        applicant = await db.fetch_one(
            sql_registry.get("update_applicant_from_ocr"),
            applicant_id,
            parsed_data.get("phone"),
            None,  # A CV location (for example, a city) is not a postal address.
        )
        return {"applicant_id": applicant_id, "file_path": file_path, "ocr_result": ocr_result, "updated_applicant": applicant}

    @staticmethod
    async def save_uploaded_cv_only(applicant_id: str, file: UploadFile) -> Dict[str, Any]:
        """Validate & save CV file to disk immediately so the candidate gets instant upload feedback."""
        filename = file.filename or "resume"
        extension = os.path.splitext(filename)[1].lower()
        if extension not in {".pdf", ".png", ".jpg", ".jpeg", ".webp"}:
            raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Upload a PDF or image CV.")

        target_dir = os.path.join(settings.UPLOAD_DIR, f"applicant_{applicant_id}")

        def _validate_and_store():
            DocumentPreprocessor.validate_upload(file.file, extension, 10 * 1024 * 1024, 10)
            os.makedirs(target_dir, exist_ok=True)
            dest = os.path.join(target_dir, f"resume{extension}")
            with open(dest, "wb") as out:
                shutil.copyfileobj(file.file, out)
            return dest

        try:
            file_path = await to_thread.run_sync(_validate_and_store)
        except (DocumentLimitError, Image.DecompressionBombError) as exc:
            raise HTTPException(status_code=413, detail=str(exc)) from exc
        except (ValueError, OSError, pymupdf.FileDataError) as exc:
            raise HTTPException(status_code=422, detail="CV file could not be read.") from exc

        await db.execute(sql_registry.get("update_applicant_cv_path"), applicant_id, file_path)
        applicant = await db.fetch_one(sql_registry.get("get_applicant_by_id"), applicant_id)
        return {
            "applicant_id": applicant_id,
            "file_path": file_path,
            "ocr_result": None,
            "updated_applicant": applicant or {"id": applicant_id, "cv_file_path": file_path},
        }

    @staticmethod
    async def run_background_ocr(applicant_id: str, stored_path: str) -> None:
        """Run OCR & CVParser asynchronously after upload response has already been returned."""
        try:
            await OCRService.reanalyze_applicant_cv(applicant_id, stored_path)
            event_hub.publish("ocr")
        except Exception as exc:
            logger.warning("Background OCR failed for applicant %s: %s", applicant_id, exc)

    @staticmethod
    async def reanalyze_applicant_cv(applicant_id: str, stored_path: str) -> Dict[str, Any]:
        from pathlib import Path

        path = Path(stored_path).resolve()
        root = Path(settings.UPLOAD_DIR).resolve()
        if not path.is_relative_to(root) or not path.is_file():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="CV file not found.")

        extension = path.suffix.lower()
        if extension not in {".pdf", ".png", ".jpg", ".jpeg", ".webp"}:
            raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Unsupported CV file type.")

        target_dir = os.path.join(settings.UPLOAD_DIR, f"applicant_{applicant_id}")

        def _run_from_disk():
            import io
            # Read bytes and close handle BEFORE process_document calls os.replace() on Windows
            raw_bytes = path.read_bytes()
            return process_document(io.BytesIO(raw_bytes), extension, target_dir)

        try:
            file_path, page_count, extraction, parsed_data, duration = await to_thread.run_sync(
                _run_from_disk, limiter=ocr_limiter,
            )
        except (DocumentLimitError, Image.DecompressionBombError) as exc:
            raise HTTPException(status_code=413, detail=str(exc)) from exc
        except (ValueError, OSError, pymupdf.FileDataError) as exc:
            raise HTTPException(status_code=422, detail="CV file could not be read.") from exc
        except OCRTimeoutError as exc:
            raise HTTPException(status_code=504, detail=str(exc)) from exc
        except OCRUnavailableError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

        await db.execute(sql_registry.get("update_applicant_cv_path"), applicant_id, file_path)
        ocr_result = await db.fetch_one(
            sql_registry.get("insert_ocr_result"),
            applicant_id,
            extraction.text,
            parsed_data,
            page_count,
            extraction.model_version,
            duration,
        )
        await db.fetch_one(
            sql_registry.get("update_applicant_from_ocr"),
            applicant_id,
            parsed_data.get("phone"),
            None,
        )
        return ocr_result

    @staticmethod
    async def get_ocr_result_by_applicant(applicant_id: str) -> Optional[Dict[str, Any]]:
        record = await db.fetch_one(sql_registry.get("get_ocr_by_applicant_id"), applicant_id)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No OCR result found for this applicant.")
        return record
