from typing import List, Optional, Dict, Any
from fastapi import HTTPException, status
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.applicant import ApplicantCreate

DEFAULT_GET_ALL = """
SELECT a.id, a.first_name, a.last_name, a.email, a.phone, a.location,
       a.applied_position, a.status, a.cv_file_path, a.extracted_skills,
       a.experience_years, a.created_at,
       r.id AS ocr_id,
       COUNT(DISTINCT t.id) AS assigned_tests_count,
       COUNT(DISTINCT i.id) AS scheduled_interviews_count
FROM applicants a
LEFT JOIN resumes_ocr r ON a.id = r.applicant_id
LEFT JOIN tests t ON a.id = t.applicant_id
LEFT JOIN interviews i ON a.id = i.applicant_id
GROUP BY a.id, r.id
ORDER BY a.created_at DESC;
"""

DEFAULT_GET_BY_ID = """
SELECT id, first_name, last_name, email, phone, location,
       applied_position, status, cv_file_path, extracted_skills,
       experience_years, created_at, updated_at
FROM applicants
WHERE id = $1;
"""

DEFAULT_INSERT = """
INSERT INTO applicants (first_name, last_name, email, phone, location, applied_position, cv_file_path, status)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8::applicant_status)
RETURNING id, first_name, last_name, email, phone, location, applied_position, status, cv_file_path, created_at;
"""

DEFAULT_UPDATE_STATUS = """
UPDATE applicants
SET status = $2::applicant_status,
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id, first_name, last_name, email, status, updated_at;
"""

DEFAULT_DELETE = """
DELETE FROM applicants
WHERE id = $1
RETURNING id;
"""


class ApplicantService:
    @staticmethod
    async def get_all_applicants() -> List[Dict[str, Any]]:
        sql = sql_registry.get("get_all_applicants", DEFAULT_GET_ALL)
        return await db.fetch_all(sql)

    @staticmethod
    async def get_applicant_by_id(applicant_id: int) -> Dict[str, Any]:
        sql = sql_registry.get("get_applicant_by_id", DEFAULT_GET_BY_ID)
        applicant = await db.fetch_one(sql, applicant_id)
        if not applicant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Applicant with ID {applicant_id} not found.",
            )
        return applicant

    @staticmethod
    async def create_applicant(applicant_in: ApplicantCreate) -> Dict[str, Any]:
        sql = sql_registry.get("insert_applicant", DEFAULT_INSERT)
        created = await db.fetch_one(
            sql,
            applicant_in.first_name,
            applicant_in.last_name,
            applicant_in.email,
            applicant_in.phone,
            applicant_in.location,
            applicant_in.applied_position,
            applicant_in.cv_file_path,
            applicant_in.status or "applied",
        )
        return created

    @staticmethod
    async def update_applicant_status(applicant_id: int, new_status: str) -> Dict[str, Any]:
        sql = sql_registry.get("update_applicant_status", DEFAULT_UPDATE_STATUS)
        updated = await db.fetch_one(sql, applicant_id, new_status)
        if not updated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Applicant with ID {applicant_id} not found.",
            )
        return updated

    @staticmethod
    async def delete_applicant(applicant_id: int) -> Dict[str, Any]:
        sql = sql_registry.get("delete_applicant", DEFAULT_DELETE)
        deleted = await db.fetch_one(sql, applicant_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Applicant with ID {applicant_id} not found.",
            )
        return deleted

