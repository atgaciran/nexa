from typing import List, Dict, Any, Optional
from fastapi import HTTPException, status
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.interview import InterviewCreate, InterviewUpdate

DEFAULT_SCHEDULE_INTERVIEW = """
INSERT INTO interviews (applicant_id, interviewer_id, title, scheduled_at, meeting_link, status, notes)
VALUES ($1, $2, $3, $4, $5, $6::interview_status, $7)
RETURNING id, applicant_id, interviewer_id, title, scheduled_at, meeting_link, status, notes, created_at;
"""

DEFAULT_GET_INTERVIEWS_BY_APPLICANT = """
SELECT i.id, i.applicant_id, i.interviewer_id, i.title, i.scheduled_at, i.meeting_link,
       i.status, i.notes, i.rating, i.created_at,
       u.full_name AS interviewer_name
FROM interviews i
LEFT JOIN users u ON i.interviewer_id = u.id
WHERE i.applicant_id = $1
ORDER BY i.scheduled_at ASC;
"""

DEFAULT_GET_UPCOMING_INTERVIEWS = """
SELECT i.id, i.applicant_id, a.first_name || ' ' || a.last_name AS applicant_name,
       a.applied_position, i.title, i.scheduled_at, i.meeting_link, i.status,
       u.full_name AS interviewer_name
FROM interviews i
JOIN applicants a ON i.applicant_id = a.id
LEFT JOIN users u ON i.interviewer_id = u.id
WHERE i.scheduled_at >= CURRENT_TIMESTAMP
ORDER BY i.scheduled_at ASC;
"""

DEFAULT_UPDATE_INTERVIEW_STATUS = """
UPDATE interviews
SET status = COALESCE($2::interview_status, status),
    notes = COALESCE($3, notes),
    rating = COALESCE($4, rating),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id, applicant_id, title, status, notes, rating, updated_at;
"""


class InterviewService:
    @staticmethod
    async def schedule_interview(interview_in: InterviewCreate, current_user_id: Optional[int] = None) -> Dict[str, Any]:
        interviewer_id = interview_in.interviewer_id or current_user_id
        sql = sql_registry.get("schedule_interview", DEFAULT_SCHEDULE_INTERVIEW)
        return await db.fetch_one(
            sql,
            interview_in.applicant_id,
            interviewer_id,
            interview_in.title,
            interview_in.scheduled_at,
            interview_in.meeting_link,
            "scheduled",
            interview_in.notes,
        )

    @staticmethod
    async def get_interviews_by_applicant(applicant_id: int) -> List[Dict[str, Any]]:
        sql = sql_registry.get("get_interviews_by_applicant", DEFAULT_GET_INTERVIEWS_BY_APPLICANT)
        return await db.fetch_all(sql, applicant_id)

    @staticmethod
    async def get_upcoming_interviews() -> List[Dict[str, Any]]:
        sql = sql_registry.get("get_upcoming_interviews", DEFAULT_GET_UPCOMING_INTERVIEWS)
        return await db.fetch_all(sql)

    @staticmethod
    async def update_interview(interview_id: int, update_in: InterviewUpdate) -> Dict[str, Any]:
        sql = sql_registry.get("update_interview_status", DEFAULT_UPDATE_INTERVIEW_STATUS)
        record = await db.fetch_one(
            sql,
            interview_id,
            update_in.status,
            update_in.notes,
            update_in.rating,
        )
        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Interview {interview_id} not found.",
            )
        return record

