from typing import Any, Dict, List
from uuid import UUID

from asyncpg import ForeignKeyViolationError, SerializationError, UniqueViolationError
from fastapi import HTTPException, status
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.test import ExamAssignmentCreate, ExamCreate, ExamSubmission, ExamUpdate


class TestService:
    @staticmethod
    async def list_exams() -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_exams"))

    @staticmethod
    async def create_exam(exam: ExamCreate, user_id: str) -> Dict[str, Any]:
        async with db.transaction() as connection:
            created = await connection.fetchrow(sql_registry.get("insert_exam"), exam.title, exam.type, exam.description, exam.duration_minutes, len(exam.questions), exam.passing_score, user_id)
            if not created:
                raise HTTPException(status_code=500, detail="Exam could not be created.")
            for question in exam.questions:
                await connection.execute(sql_registry.get("insert_question"), created["id"], question.question_text, question.options, question.correct_option_index, question.points, question.sort_order)
            return dict(created)

    @staticmethod
    async def get_exam(exam_id: str) -> Dict[str, Any]:
        exam = await db.fetch_one(sql_registry.get("get_exam_by_id"), exam_id)
        if not exam:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found.")
        return exam

    @staticmethod
    async def update_exam(exam_id: str, exam: ExamUpdate) -> Dict[str, Any]:
        async with db.transaction() as connection:
            updated = await connection.fetchrow(
                sql_registry.get("update_exam"), exam_id, exam.title, exam.type,
                exam.description, exam.duration_minutes, exam.passing_score,
            )
            if not updated:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found.")
            if exam.questions is not None:
                questions = [question.model_dump() for question in exam.questions]
                await connection.execute(sql_registry.get("replace_exam_questions"), exam_id, questions)
            return dict(await connection.fetchrow(sql_registry.get("get_exam_by_id"), exam_id))

    @staticmethod
    async def delete_exam(exam_id: str) -> None:
        deleted = await db.fetch_one(sql_registry.get("delete_exam"), exam_id)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found.")

    @staticmethod
    async def assign_exam(assignment: ExamAssignmentCreate, *, retry: bool = False) -> Dict[str, Any]:
        try:
            async with db.transaction(isolation="serializable") as connection:
                attempts = await connection.fetch(
                    sql_registry.get("list_applicant_assignments"), assignment.applicant_id,
                )
                attempts = [row for row in attempts if row["exam_id"] == assignment.exam_id]
                if retry:
                    if not attempts or any(row["status"] != "TAMAMLANDI" for row in attempts):
                        raise HTTPException(status_code=409, detail="A retake requires a completed exam and no open attempt.")
                elif attempts:
                    raise HTTPException(status_code=409, detail="This exam has already been assigned. Use the retake action after completion.")
                assigned = await connection.fetchrow(
                    sql_registry.get("assign_exam_to_applicant"), assignment.exam_id, assignment.applicant_id,
                )
                return dict(assigned)
        except (SerializationError, UniqueViolationError) as exc:
            raise HTTPException(status_code=409, detail="The assignment changed. Refresh and try again.") from exc
        except ForeignKeyViolationError as exc:
            raise HTTPException(status_code=404, detail="Exam or applicant not found.") from exc

    @staticmethod
    async def list_assignments() -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_exam_assignments"))

    @staticmethod
    async def unassign_exam(exam_id: str, applicant_id: str) -> None:
        deleted = await db.fetch_one(sql_registry.get("unassign_exam_from_applicant"), exam_id, applicant_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="No open exam attempt found.")

    @staticmethod
    async def list_applicant_assignments(applicant_id: str) -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_applicant_assignments"), applicant_id)

    @staticmethod
    async def get_exam_for_solving(assignment_id: str, applicant_id: str) -> Dict[str, Any]:
        assignments = await TestService.list_applicant_assignments(applicant_id)
        if any(str(item["id"]) == assignment_id and item["status"] == "TAMAMLANDI" for item in assignments):
            raise HTTPException(status_code=409, detail="This exam attempt has already been completed.")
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
        earned = sum(question.get("points", 0) for question in questions if submission.answers.get(UUID(str(question["id"]))) == question.get("correct_option_index"))
        score = round((earned / possible) * 100, 2) if possible else 0
        answers_payload = {str(key): value for key, value in submission.answers.items()}
        result = await db.fetch_one(
            sql_registry.get("submit_exam_score"),
            assignment_id,
            applicant_id,
            score,
            answers_payload,
        )
        if not result:
            raise HTTPException(status_code=409, detail="Exam could not be submitted.")
        return result

    @staticmethod
    async def get_assignment_review(assignment_id: str) -> Dict[str, Any]:
        record = await db.fetch_one(sql_registry.get("get_assignment_review"), assignment_id)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam assignment not found.")
        raw_answers = record.get("answers") or {}
        answers = {str(k): v for k, v in raw_answers.items()} if isinstance(raw_answers, dict) else {}
        reviewed_questions = []
        correct_count = 0
        for q in record.get("questions") or []:
            qid = str(q["id"])
            selected = answers.get(qid)
            is_correct = selected is not None and int(selected) == int(q["correct_option_index"])
            if is_correct:
                correct_count += 1
            reviewed_questions.append({
                "id": q["id"],
                "question_text": q["question_text"],
                "options": q["options"],
                "correct_option_index": q["correct_option_index"],
                "selected_option_index": int(selected) if selected is not None else None,
                "is_correct": is_correct,
                "points": q.get("points", 10),
                "sort_order": q.get("sort_order", 0),
            })
        total = len(reviewed_questions)
        return {
            "assignment_id": record["assignment_id"],
            "exam_id": record["exam_id"],
            "exam_title": record["exam_title"],
            "exam_type": record["exam_type"],
            "applicant_id": record["applicant_id"],
            "applicant_name": record["applicant_name"],
            "status": record["status"],
            "score": record["score"],
            "completed_at": record["completed_at"],
            "correct_count": correct_count,
            "wrong_count": max(total - correct_count, 0),
            "total_questions": total,
            "questions": reviewed_questions,
        }
