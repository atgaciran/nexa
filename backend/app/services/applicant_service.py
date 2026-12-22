from typing import Any, Dict, List, Optional

from fastapi import HTTPException, status
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.applicant import ApplicantCreate, ApplicantUpdate


class ApplicantService:
    @staticmethod
    async def list_applicants(
        search: Optional[str], applicant_status: Optional[str], position: Optional[str], limit: int, offset: int,
        *, location: Optional[str] = None, skills: Optional[str] = None, min_experience: Optional[float] = None,
        education: Optional[str] = None, cv_text: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        return await db.fetch_all(
            sql_registry.get("list_applicants"), search, applicant_status, position, limit, offset,
            (location or "").strip() or None,
            [skill.strip() for skill in (skills or "").split(",") if skill.strip()] or None,
            min_experience, (education or "").strip() or None, (cv_text or "").strip() or None,
        )

    @staticmethod
    async def get_applicant_by_id(applicant_id: str) -> Dict[str, Any]:
        applicant = await db.fetch_one(sql_registry.get("get_applicant_by_id"), applicant_id)
        if not applicant:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Applicant not found.")
        return applicant

    @staticmethod
    async def create_applicant(applicant: ApplicantCreate) -> Dict[str, Any]:
        return await db.fetch_one(sql_registry.get("insert_applicant"), applicant.first_name, applicant.last_name, applicant.email, applicant.phone, applicant.address, applicant.applied_position, applicant.status)

    @staticmethod
    async def update_applicant(applicant_id: str, applicant: ApplicantUpdate) -> Dict[str, Any]:
        result = await db.fetch_one(
            sql_registry.get("update_applicant"), applicant_id, applicant.first_name,
            applicant.last_name, applicant.email, applicant.phone, applicant.address,
            applicant.applied_position,
        )
        if not result:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Applicant not found.")
        return result

    @staticmethod
    async def delete_applicant(applicant_id: str) -> None:
        result = await db.fetch_one(sql_registry.get("delete_applicant"), applicant_id)
        if not result:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Applicant not found.")

    @staticmethod
    async def update_status(applicant_id: str, new_status: str) -> Dict[str, Any]:
        result = await db.fetch_one(sql_registry.get("update_applicant_status"), applicant_id, new_status)
        if not result:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Applicant not found.")
        return result

    @staticmethod
    async def update_notes(applicant_id: str, notes: Optional[str]) -> Dict[str, Any]:
        result = await db.fetch_one(sql_registry.get("update_pre_interview_notes"), applicant_id, notes)
        if not result:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Applicant not found.")
        return result

    @staticmethod
    async def approve_kvkk(applicant_id: str) -> Dict[str, Any]:
        result = await db.fetch_one(sql_registry.get("approve_applicant_kvkk"), applicant_id)
        if not result:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Applicant not found.")
        return result

    @staticmethod
    async def get_applicant_for_user(email: str) -> Dict[str, Any]:
        applicant = await db.fetch_one(sql_registry.get("get_applicant_by_email"), email)
        if not applicant:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Candidate profile not found.")
        return applicant

    @staticmethod
    async def list_comments(applicant_id: str) -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_applicant_comments"), applicant_id)

    @staticmethod
    async def add_comment(applicant_id: str, comment: str, user: Dict[str, Any]) -> Dict[str, Any]:
        await ApplicantService.get_applicant_by_id(applicant_id)
        return await db.fetch_one(
            sql_registry.get("insert_applicant_comment"),
            applicant_id,
            str(user["id"]),
            user["name"],
            user["role"],
            comment.strip(),
        )
