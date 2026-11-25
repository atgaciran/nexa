from typing import Any, Dict, List

from fastapi import HTTPException, status
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.evaluation import CriteriaCreate, CriteriaUpdate, EvaluationCreate


class EvaluationService:
    @staticmethod
    async def list_criteria() -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_criteria"))

    @staticmethod
    async def create_criteria(criteria: CriteriaCreate, user_id: str) -> Dict[str, Any]:
        return await db.fetch_one(sql_registry.get("insert_criteria"), criteria.title, criteria.category, criteria.max_score, criteria.description, user_id)

    @staticmethod
    async def get_criteria(criteria_id: str) -> Dict[str, Any]:
        criteria = await db.fetch_one(sql_registry.get("get_criteria_by_id"), criteria_id)
        if not criteria:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evaluation criteria not found.")
        return criteria

    @staticmethod
    async def update_criteria(criteria_id: str, criteria: CriteriaUpdate) -> Dict[str, Any]:
        updated = await db.fetch_one(sql_registry.get("update_criteria"), criteria_id, criteria.title, criteria.category, criteria.max_score, criteria.description)
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evaluation criteria not found.")
        return updated

    @staticmethod
    async def delete_criteria(criteria_id: str) -> None:
        deleted = await db.fetch_one(sql_registry.get("delete_criteria"), criteria_id)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evaluation criteria not found.")

    @staticmethod
    async def create_evaluation(evaluation: EvaluationCreate, evaluator: Dict[str, Any]) -> Dict[str, Any]:
        if evaluation.score > evaluation.max_score:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Score cannot exceed max_score.")
        result = await db.fetch_one(sql_registry.get("insert_evaluation"), evaluation.applicant_id, evaluation.criteria_id, evaluation.criteria_title, evaluation.score, evaluation.max_score, evaluator["id"], evaluator["name"], evaluator["role"], evaluation.comment)
        await db.execute(sql_registry.get("calculate_applicant_overall_score"), evaluation.applicant_id)
        return result
