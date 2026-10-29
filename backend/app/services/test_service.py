from typing import List, Dict, Any, Optional
from fastapi import HTTPException, status
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.test import TestCreate, TestUpdateScore

DEFAULT_ASSIGN_TEST = """
INSERT INTO tests (applicant_id, assigned_by, title, test_type, test_url, status, max_score)
VALUES ($1, $2, $3, $4, $5, $6::test_status, $7)
RETURNING id, applicant_id, assigned_by, title, test_type, test_url, status, max_score, assigned_at;
"""

DEFAULT_GET_TESTS_BY_APPLICANT = """
SELECT t.id, t.applicant_id, t.assigned_by, t.title, t.test_type, t.test_url,
       t.status, t.score, t.max_score, t.feedback, t.assigned_at, t.completed_at,
       u.full_name AS assigned_by_name
FROM tests t
LEFT JOIN users u ON t.assigned_by = u.id
WHERE t.applicant_id = $1
ORDER BY t.assigned_at DESC;
"""

DEFAULT_GET_TEST_BY_ID = """
SELECT id, applicant_id, assigned_by, title, test_type, test_url, status, score, max_score, feedback, assigned_at, completed_at
FROM tests
WHERE id = $1;
"""

DEFAULT_UPDATE_TEST_SCORE = """
UPDATE tests
SET score = $2,
    status = $3::test_status,
    feedback = COALESCE($4, feedback),
    completed_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id, applicant_id, title, score, status, completed_at;
"""

DEFAULT_LIST_ALL_TESTS = """
SELECT t.id, t.applicant_id, a.first_name || ' ' || a.last_name AS applicant_name,
       t.title, t.test_type, t.status, t.score, t.max_score, t.assigned_at, t.completed_at
FROM tests t
JOIN applicants a ON t.applicant_id = a.id
ORDER BY t.assigned_at DESC;
"""


class TestService:
    @staticmethod
    async def assign_test(test_in: TestCreate, assigned_by_id: Optional[int] = None) -> Dict[str, Any]:
        sql = sql_registry.get("assign_test", DEFAULT_ASSIGN_TEST)
        return await db.fetch_one(
            sql,
            test_in.applicant_id,
            assigned_by_id,
            test_in.title,
            test_in.test_type,
            test_in.test_url,
            "pending",
            test_in.max_score,
        )

    @staticmethod
    async def get_tests_by_applicant(applicant_id: int) -> List[Dict[str, Any]]:
        sql = sql_registry.get("get_tests_by_applicant", DEFAULT_GET_TESTS_BY_APPLICANT)
        return await db.fetch_all(sql, applicant_id)

    @staticmethod
    async def list_all_tests() -> List[Dict[str, Any]]:
        sql = sql_registry.get("list_all_tests", DEFAULT_LIST_ALL_TESTS)
        return await db.fetch_all(sql)

    @staticmethod
    async def update_test_score(test_id: int, score_in: TestUpdateScore) -> Dict[str, Any]:
        sql = sql_registry.get("update_test_score", DEFAULT_UPDATE_TEST_SCORE)
        record = await db.fetch_one(
            sql,
            test_id,
            score_in.score,
            score_in.status,
            score_in.feedback,
        )
        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Test assignment {test_id} not found.",
            )
        return record

