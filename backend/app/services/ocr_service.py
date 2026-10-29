import os
import shutil
import json
from typing import Dict, Any, Optional
from fastapi import UploadFile, HTTPException, status

from app.core.config import settings
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.ocr.preprocessor import DocumentPreprocessor
from app.ocr.unlimited_ocr_engine import ocr_engine
from app.ocr.cv_parser import CVParser

DEFAULT_INSERT_OCR = """
INSERT INTO resumes_ocr (applicant_id, raw_text, parsed_data, page_count, model_version, processing_time_sec)
VALUES ($1, $2, $3::jsonb, $4, $5, $6)
RETURNING id, applicant_id, raw_text, parsed_data, page_count, model_version, processing_time_sec, created_at;
"""

DEFAULT_GET_OCR_BY_APPLICANT = """
SELECT id, applicant_id, raw_text, parsed_data, page_count, model_version, processing_time_sec, created_at
FROM resumes_ocr
WHERE applicant_id = $1
ORDER BY created_at DESC
LIMIT 1;
"""

DEFAULT_UPDATE_APPLICANT_FROM_OCR = """
UPDATE applicants
SET phone = COALESCE($2, phone),
    location = COALESCE($3, location),
    extracted_skills = COALESCE($4, extracted_skills),
    experience_years = COALESCE($5, experience_years),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id, first_name, last_name, email, phone, location, extracted_skills, experience_years;
"""

DEFAULT_UPDATE_APPLICANT_CV_PATH = """
UPDATE applicants
SET cv_file_path = $2,
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id;
"""


class OCRService:
    @staticmethod
    async def process_applicant_cv(applicant_id: int, file: UploadFile) -> Dict[str, Any]:
        """
        Receives an uploaded resume, saves it to disk, runs Unlimited-OCR multi-page
        parsing, extracts structured attributes, and persists to PostgreSQL using raw SQL.
        """
        # 1. Ensure upload directory exists
        applicant_upload_dir = os.path.join(settings.UPLOAD_DIR, f"applicant_{applicant_id}")
        os.makedirs(applicant_upload_dir, exist_ok=True)

        original_ext = os.path.splitext(file.filename)[1]
        saved_file_path = os.path.join(applicant_upload_dir, f"resume{original_ext}")

        # 2. Save uploaded file to disk
        with open(saved_file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Update candidate's CV file path
        update_cv_sql = sql_registry.get("update_applicant_cv_path", DEFAULT_UPDATE_APPLICANT_CV_PATH)
        await db.execute(update_cv_sql, applicant_id, saved_file_path)

        # 3. Preprocess document into individual page images
        pages_output_dir = os.path.join(applicant_upload_dir, "pages")
        page_image_paths = DocumentPreprocessor.prepare_document_pages(
            saved_file_path, pages_output_dir
        )

        # 4. Invoke Unlimited-OCR engine
        raw_text, duration = ocr_engine.parse_document(
            page_image_paths, original_file=saved_file_path
        )

        # 5. Extract structured candidate entities
        parsed_data = CVParser.parse_cv_text(raw_text)

        # 6. Ingest OCR result into PostgreSQL (resumes_ocr table)
        insert_ocr_sql = sql_registry.get("insert_ocr_result", DEFAULT_INSERT_OCR)
        ocr_record = await db.fetch_one(
            insert_ocr_sql,
            applicant_id,
            raw_text,
            json.dumps(parsed_data),
            len(page_image_paths),
            settings.OCR_MODEL_NAME,
            duration,
        )

        # 7. Update candidate profile with extracted attributes
        update_applicant_sql = sql_registry.get(
            "update_applicant_from_ocr", DEFAULT_UPDATE_APPLICANT_FROM_OCR
        )
        updated_applicant = await db.fetch_one(
            update_applicant_sql,
            applicant_id,
            parsed_data.get("phone"),
            parsed_data.get("location"),
            parsed_data.get("skills"),
            parsed_data.get("experience_years"),
        )

        return {
            "applicant_id": applicant_id,
            "file_path": saved_file_path,
            "ocr_result": ocr_record,
            "updated_applicant": updated_applicant,
        }

    @staticmethod
    async def get_ocr_result_by_applicant(applicant_id: int) -> Optional[Dict[str, Any]]:
        sql = sql_registry.get("get_ocr_by_applicant_id", DEFAULT_GET_OCR_BY_APPLICANT)
        record = await db.fetch_one(sql, applicant_id)
        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No OCR parsing results found for applicant {applicant_id}.",
            )
        # Parse JSON if needed
        if isinstance(record.get("parsed_data"), str):
            record["parsed_data"] = json.loads(record["parsed_data"])
        return record

