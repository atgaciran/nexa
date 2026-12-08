"""Opt-in HTTP/SQL tests against the configured DB; fixture changes are rolled back.

From backend: $env:NEXA_TEST_DB='1'; python -m unittest discover -s tests -v
"""
import os
import tempfile
import unittest
from contextlib import asynccontextmanager
from uuid import uuid4
from unittest.mock import patch

import httpx
import pymupdf

from app.core.config import settings
from app.core.security import create_access_token
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.main import app
from app.ocr.unlimited_ocr_engine import ocr_engine
from app.schemas.auth import UserCreate
from app.services.auth_service import AuthService


@unittest.skipUnless(os.getenv('NEXA_TEST_DB') == '1', 'Set NEXA_TEST_DB=1 for real DB tests')
class DatabaseFlows(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        await db.connect()
        self.assertIsNotNone(db.pool, 'PostgreSQL connection failed')
        pool = db.pool
        self.conn = await pool.acquire()
        transaction = self.conn.transaction()
        await transaction.start()

        @asynccontextmanager
        async def acquire():
            yield self.conn

        class TransactionPool:
            pass

        proxy = TransactionPool()
        proxy.acquire = acquire
        self.pool_patch = patch.object(db, 'pool', proxy)
        self.pool_patch.start()

        async def cleanup():
            self.pool_patch.stop()
            await transaction.rollback()
            await pool.release(self.conn)
            await db.disconnect()

        self.addAsyncCleanup(cleanup)
        self.client = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test')
        self.addAsyncCleanup(self.client.aclose)
        self.users = {}
        for role in ('ADMIN', 'TEKNIK_SORUMLU', 'ADAY'):
            self.users[role] = await AuthService.register_user(UserCreate(
                name='Integration Test', email=f'test-{uuid4().hex}@example.com',
                password='Integration2026!', role=role,
            ))
        # Test fixture only: no implementation of Tolga's applicant queries.
        self.applicant_id = await self.conn.fetchval(
            'INSERT INTO applicants (first_name,last_name,email,phone,applied_position) '
            'VALUES ($1,$2,$3,$4,$5) RETURNING id',
            'Integration', 'Fixture', f'fixture-{uuid4().hex}@example.com', '5551234567', 'Backend',
        )

    def headers(self, role='ADMIN'):
        return {'Authorization': f'Bearer {create_access_token(self.users[role]["id"])}'}

    async def request(self, method, path, expected=200, role='ADMIN', **kwargs):
        response = await self.client.request(method, '/api/v1' + path, headers=self.headers(role), **kwargs)
        self.assertEqual(response.status_code, expected, response.text)
        return response.json() if response.content else None

    async def test_auth_users_and_password(self):
        registration = {'name': 'HTTP Registration', 'email': f'http-{uuid4().hex}@example.com', 'password': 'Integration2026!'}
        await self.request('POST', '/auth/register', expected=201, json=registration)
        await self.request('POST', '/auth/register', expected=409, json=registration)
        user = self.users['ADAY']
        result = await self.client.post('/api/v1/auth/login', json={'email': user['email'], 'password': 'Integration2026!'})
        self.assertEqual(result.status_code, 200, result.text)
        self.assertNotIn('password_hash', result.text)
        await self.request('GET', '/auth/me', role='ADAY')
        await self.request('PUT', '/auth/profile', role='ADAY', json={'name': 'Changed', 'department': 'Engineering'})
        await self.request('PUT', '/auth/password', role='ADAY', expected=204, json={'currentPassword': 'Integration2026!', 'newPassword': 'Changed2026!'})
        for password, expected in [('Integration2026!', 401), ('Changed2026!', 200)]:
            response = await self.client.post('/api/v1/auth/login', json={'email': user['email'], 'password': password})
            self.assertEqual(response.status_code, expected, response.text)
        users = await self.request('GET', '/users/', params={'role': 'ADAY'})
        self.assertTrue(all(item['role'] == 'ADAY' for item in users))
        await self.request('GET', '/users/')
        await self.request('GET', f'/users/{user["id"]}')
        await self.request('PATCH', f'/users/{user["id"]}', json={'title': 'Updated', 'isActive': False})
        await self.request('GET', '/auth/me', role='ADAY', expected=401)
        await self.request('DELETE', f'/users/{user["id"]}', expected=204)
        await self.request('GET', f'/users/{user["id"]}', expected=404)

    async def test_criteria_evaluation_and_delete_history(self):
        criteria = await self.request('POST', '/evaluations/criteria', expected=201, json={'title': 'Technical', 'category': 'TEKNIK', 'maxScore': 100})
        key = criteria['id']
        await self.request('GET', '/evaluations/criteria')
        await self.request('GET', f'/evaluations/criteria/{key}')
        await self.request('PATCH', f'/evaluations/criteria/{key}', json={'title': 'Updated'})
        for score in (80, 90):
            await self.request('POST', '/evaluations/', role='TEKNIK_SORUMLU', expected=201, json={
                'applicantId': str(self.applicant_id), 'criteriaId': key,
                'criteriaTitle': 'Updated', 'score': score, 'maxScore': 100,
            })
        score = await self.conn.fetchval('SELECT overall_score FROM applicants WHERE id=$1', self.applicant_id)
        self.assertEqual(float(score), 85)
        await self.request('DELETE', f'/evaluations/criteria/{key}', expected=204)
        rows = await self.conn.fetch('SELECT criteria_id,criteria_title FROM evaluations WHERE applicant_id=$1', self.applicant_id)
        self.assertEqual(len(rows), 2)
        self.assertTrue(all(row['criteria_id'] is None and row['criteria_title'] == 'Updated' for row in rows))

    async def test_permissions_and_validation(self):
        self.assertEqual((await self.client.get('/api/v1/auth/me')).status_code, 401)
        await self.request('GET', '/users/', role='ADAY', expected=403)
        await self.request('GET', '/evaluations/criteria', role='ADAY', expected=403)
        await self.request('DELETE', f'/users/{self.users["ADMIN"]["id"]}', expected=400)
        await self.request('GET', f'/users/{uuid4()}', expected=404)
        await self.request('POST', '/evaluations/', expected=422, json={'applicantId': str(self.applicant_id), 'criteriaTitle': 'Technical', 'score': 101, 'maxScore': 100})

    async def test_ocr_pdf_upload_and_latest_result(self):
        doc = pymupdf.open()
        page = doc.new_page()
        page.insert_text((72,72), 'Integration Candidate\nPython PostgreSQL\n5 years of experience\n+90 555 123 4567')
        content = doc.tobytes()
        doc.close()
        with tempfile.TemporaryDirectory(prefix='nexa-ocr-test-') as directory:
            with patch.object(settings, 'UPLOAD_DIR', directory), patch.object(
                ocr_engine, 'parse_document', side_effect=ocr_engine._call_fallback_extractor,
            ):
                result = await self.request('POST', f'/ocr/upload-cv/{self.applicant_id}', files={'file': ('resume.pdf', content, 'application/pdf')})
                self.assertIn('Python', result['ocrResult']['parsedData']['skills'])
                self.assertEqual(result['ocrResult']['pageCount'], 1)
                self.assertIn('Python', result['ocrResult']['rawText'])
                self.assertTrue(os.path.isfile(result['filePath']))
                await self.conn.execute('UPDATE resumes_ocr SET created_at=created_at - interval \'1 day\' WHERE id=$1', result['ocrResult']['id'])
                newer = await self.request('POST', f'/ocr/upload-cv/{self.applicant_id}', files={'file': ('resume.pdf', content, 'application/pdf')})
                latest = await self.request('GET', f'/ocr/results/{self.applicant_id}')
                self.assertNotEqual(newer['ocrResult']['id'], result['ocrResult']['id'])
                self.assertEqual(latest['id'], newer['ocrResult']['id'])
                await self.request('POST', f'/ocr/upload-cv/{self.applicant_id}', expected=415, files={'file': ('bad.txt', b'test', 'text/plain')})
        await self.request('GET', f'/ocr/results/{uuid4()}', expected=404)

    async def test_prepare_owned_queries_and_trigger(self):
        names = []
        from pathlib import Path
        import re
        for filename in ('auth.sql', 'ocr.sql', 'evaluations.sql'):
            content = (Path(__file__).resolve().parents[2] / 'database' / 'queries' / filename).read_text(encoding='utf-8')
            names.extend(re.findall(r'^--\s*name:\s*(\w+)\s*$', content, re.MULTILINE))
        self.assertEqual(len(names), 19)
        for name in names:
            await self.conn.prepare(sql_registry.get(name))
        await self.conn.execute("UPDATE applicants SET status='KABUL_EDILDI' WHERE id=$1", self.applicant_id)
        email = await self.conn.fetchval('SELECT email FROM applicants WHERE id=$1', self.applicant_id)
        self.assertEqual(await self.conn.fetchval('SELECT count(*) FROM users WHERE email=$1', email), 1)
        await self.conn.execute("UPDATE applicants SET status='KABUL_EDILDI' WHERE id=$1", self.applicant_id)
        self.assertEqual(await self.conn.fetchval('SELECT count(*) FROM users WHERE email=$1', email), 1)
