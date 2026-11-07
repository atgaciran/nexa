from typing import Any, Dict, List

from fastapi import HTTPException, status
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.test import ExamAssignmentCreate, ExamCreate, ExamSubmission


class TestService:
    @staticmethod
    async def list_exams() -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_exams"))

    @staticmethod
    async def create_exam(exam: ExamCreate, user_id: str) -> Dict[str, Any]:
        created = await db.fetch_one(sql_registry.get("insert_exam"), exam.title, exam.type, exam.description, exam.duration_minutes, len(exam.questions), exam.passing_score, user_id)
        if not created:
            raise HTTPException(status_code=500, detail="Exam could not be created.")
        for question in exam.questions:
            await db.execute(sql_registry.get("insert_question"), created["id"], question.question_text, question.options, question.correct_option_index, question.points, question.sort_order)
        return created

    @staticmethod
    async def assign_exam(assignment: ExamAssignmentCreate) -> Dict[str, Any]:
        return await db.fetch_one(sql_registry.get("assign_exam_to_applicant"), assignment.exam_id, assignment.applicant_id)

    @staticmethod
    async def list_applicant_assignments(applicant_id: str) -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_applicant_assignments"), applicant_id)

    @staticmethod
    async def get_exam_for_solving(assignment_id: str, applicant_id: str) -> Dict[str, Any]:
        record = await db.fetch_one(sql_registry.get("get_exam_with_questions"), assignment_id, applicant_id)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam assignment not found.")
        # Correct answers must never cross the candidate API boundary.
        for question in record.get("questions", []):
            question.pop("correct_option_index", None)
        return record

    @staticmethod
    async def submit_exam(assignment_id: str, applicant_id: str, submission: ExamSubmission) -> Dict[str, Any]:
        scoring_data = await db.fetch_one(sql_registry.get("get_exam_with_questions"), assignment_id, applicant_id)
        if not scoring_data:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam assignment not found.")
        questions = scoring_data.get("questions", [])
        possible = sum(question.get("points", 0) for question in questions)
        earned = sum(question.get("points", 0) for question in questions if submission.answers.get(question["id"]) == question.get("correct_option_index"))
        score = round((earned / possible) * 100, 2) if possible else 0
        result = await db.fetch_one(sql_registry.get("submit_exam_score"), assignment_id, applicant_id, score)
        if not result:
            raise HTTPException(status_code=409, detail="Exam could not be submitted.")
        return result
