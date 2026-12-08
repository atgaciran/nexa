"""Run from backend: python -m unittest discover -s tests -v."""
import unittest
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from fastapi import HTTPException

from app.api.deps import require_roles
from app.core.security import create_access_token, decode_access_token, get_password_hash, verify_password
from app.db.session import init_connection
from app.db.sql_loader import sql_registry
from app.schemas.evaluation import EvaluationCreate
from app.services.auth_service import AuthService
from app.services.evaluation_service import EvaluationService


class CoreContracts(unittest.IsolatedAsyncioTestCase):
    async def test_jsonb_round_trip(self):
        connection = AsyncMock()
        await init_connection(connection)
        codec = connection.set_type_codec.call_args.kwargs
        for value in ({"skills": ["Python"], "location": "İstanbul"}, ["A", "B"]):
            self.assertEqual(codec["decoder"](codec["encoder"](value)), value)

    async def test_roles_and_missing_user(self):
        guard = require_roles("ADMIN")
        self.assertEqual(await guard({"role": "ADMIN"}), {"role": "ADMIN"})
        with self.assertRaises(HTTPException) as error:
            await guard({"role": "ADAY"})
        self.assertEqual(error.exception.status_code, 403)
        with patch("app.services.auth_service.db.fetch_one", new=AsyncMock(return_value=None)):
            with self.assertRaises(HTTPException) as error:
                await AuthService.get_user(str(uuid4()))
            self.assertEqual(error.exception.status_code, 404)

    async def test_evaluation_rejects_excess_score_before_database(self):
        evaluation = EvaluationCreate(applicant_id=uuid4(), criteria_title="Technical", score=101)
        with patch("app.services.evaluation_service.db.fetch_one", new=AsyncMock()) as fetch:
            with self.assertRaises(HTTPException) as error:
                await EvaluationService.create_evaluation(evaluation, {})
            self.assertEqual(error.exception.status_code, 422)
            fetch.assert_not_awaited()

    def test_password_and_token(self):
        hashed = get_password_hash("ContractTest2026!")
        self.assertTrue(verify_password("ContractTest2026!", hashed))
        self.assertFalse(verify_password("wrong", hashed))
        subject = str(uuid4())
        self.assertEqual(decode_access_token(create_access_token(subject))["sub"], subject)
        self.assertIsNone(decode_access_token("invalid.token"))

    def test_owned_queries_load(self):
        expected = (
            "create_user get_user_by_email get_user_by_id update_user_profile "
            "update_user_password list_users update_user delete_user "
            "update_applicant_cv_path insert_ocr_result update_applicant_from_ocr get_ocr_by_applicant_id "
            "list_criteria insert_criteria get_criteria_by_id update_criteria delete_criteria "
            "insert_evaluation calculate_applicant_overall_score"
        ).split()
        for name in expected:
            with self.subTest(query=name):
                self.assertTrue(sql_registry.get(name).strip())


if __name__ == "__main__":
    unittest.main()
