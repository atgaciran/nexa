from typing import Any, Dict, List

from fastapi import HTTPException, status
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.interview import InterviewCreate, InterviewUpdateStatus


class InterviewService:
    @staticmethod
    async def list_interviews(applicant_id: str | None = None) -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_interviews"), applicant_id)

    @staticmethod
    async def schedule_interview(interview: InterviewCreate, user: Dict[str, Any]) -> Dict[str, Any]:
        interviewer_id = interview.interviewer_id or user["id"]
        interviewer_name = interview.interviewer_name or user["name"]
        interviewer_role = interview.interviewer_role or user["role"]
        return await db.fetch_one(sql_registry.get("insert_interview"), interview.applicant_id, interviewer_id, interviewer_name, interviewer_role, interview.scheduled_date, interview.scheduled_time, interview.meeting_link, interview.notes)

    @staticmethod
    async def update_status(interview_id: str, update: InterviewUpdateStatus) -> Dict[str, Any]:
        record = await db.fetch_one(sql_registry.get("update_interview_status"), interview_id, update.status, update.notes)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview not found.")
        return record
