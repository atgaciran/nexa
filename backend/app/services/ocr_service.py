import json
import os
import shutil
from typing import Any, Dict, Optional

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.ocr.cv_parser import CVParser
from app.ocr.preprocessor import DocumentPreprocessor
from app.ocr.unlimited_ocr_engine import ocr_engine


class OCRService:
    @staticmethod
    async def process_applicant_cv(applicant_id: str, file: UploadFile) -> Dict[str, Any]:
        filename = file.filename or "resume"
        extension = os.path.splitext(filename)[1].lower()
        if extension not in {".pdf", ".png", ".jpg", ".jpeg", ".webp"}:
            raise HTTPException(status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, detail="Upload a PDF or image CV.")

        target_dir = os.path.join(settings.UPLOAD_DIR, f"applicant_{applicant_id}")
        os.makedirs(target_dir, exist_ok=True)
        file_path = os.path.join(target_dir, f"resume{extension}")
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        await db.execute(sql_registry.get("update_applicant_cv_path"), applicant_id, file_path)
        pages = DocumentPreprocessor.prepare_document_pages(file_path, os.path.join(target_dir, "pages"))
        raw_text, duration = ocr_engine.parse_document(pages, original_file=file_path)
        parsed_data = CVParser.parse_cv_text(raw_text)
        ocr_result = await db.fetch_one(sql_registry.get("insert_ocr_result"), applicant_id, raw_text, json.dumps(parsed_data), len(pages), settings.OCR_MODEL_NAME, duration)
        applicant = await db.fetch_one(sql_registry.get("update_applicant_from_ocr"), applicant_id, parsed_data.get("phone"), parsed_data.get("location"), parsed_data.get("skills"), parsed_data.get("experience_years"))
        return {"applicant_id": applicant_id, "file_path": file_path, "ocr_result": ocr_result, "updated_applicant": applicant}

    @staticmethod
    async def get_ocr_result_by_applicant(applicant_id: str) -> Optional[Dict[str, Any]]:
        record = await db.fetch_one(sql_registry.get("get_ocr_by_applicant_id"), applicant_id)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No OCR result found for this applicant.")
        if isinstance(record.get("parsed_data"), str):
            record["parsed_data"] = json.loads(record["parsed_data"])
        return record
