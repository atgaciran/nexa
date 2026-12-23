"""Opt-in HTTP/SQL tests against the configured DB; fixture changes are rolled back.

From backend: $env:NEXA_TEST_DB='1'; python -m unittest discover -s tests -v
"""
import os
import tempfile
import unittest
from contextlib import asynccontextmanager
from uuid import uuid4
from unittest.mock import MagicMock, patch

import httpx
import jwt
import pymupdf
from pydantic import SecretStr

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
        transaction = self.conn.transaction(isolation='serializable')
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
                self.assertEqual(result['ocrResult']['modelVersion'], 'PyMuPDF')
                self.assertTrue(os.path.isfile(result['filePath']))
                download = await self.client.get(f'/api/v1/ocr/download-cv/{self.applicant_id}', headers=self.headers())
                self.assertEqual(download.status_code, 200)
                self.assertEqual(download.content, content)
                with pymupdf.open() as oversized_pdf:
                    for _ in range(11):
                        oversized_pdf.new_page()
                    too_many_pages = oversized_pdf.tobytes()
                for rejected, expected in (
                    (too_many_pages, 413),
                    (b'x' * (10 * 1024 * 1024 + 1), 413),
                    (b'not a PDF', 422),
                ):
                    await self.request('POST', f'/ocr/upload-cv/{self.applicant_id}', expected=expected,
                                       files={'file': ('resume.pdf', rejected, 'application/pdf')})
                preserved = await self.client.get(f'/api/v1/ocr/download-cv/{self.applicant_id}', headers=self.headers())
                self.assertEqual(preserved.content, content)
                await self.request('GET', f'/ocr/download-cv/{self.applicant_id}', role='ADAY', expected=403)
                await self.conn.execute('UPDATE resumes_ocr SET created_at=created_at - interval \'1 day\' WHERE id=$1', result['ocrResult']['id'])
                newer = await self.request('POST', f'/ocr/upload-cv/{self.applicant_id}', files={'file': ('resume.pdf', content, 'application/pdf')})
                latest = await self.request('GET', f'/ocr/results/{self.applicant_id}')
                self.assertNotEqual(newer['ocrResult']['id'], result['ocrResult']['id'])
                self.assertEqual(latest['id'], newer['ocrResult']['id'])
                await self.request('POST', f'/ocr/upload-cv/{self.applicant_id}', expected=415, files={'file': ('bad.txt', b'test', 'text/plain')})
        await self.request('GET', f'/ocr/results/{uuid4()}', expected=404)

    async def test_ocr_timeout_falls_back_for_text_and_preserves_cv_on_scan_failure(self):
        import requests

        with pymupdf.open() as pdf:
            pdf.new_page().insert_text((72, 72), 'Python text CV')
            text_pdf = pdf.tobytes()
        with pymupdf.open() as pdf:
            page = pdf.new_page()
            page.insert_image(page.rect, pixmap=pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 20, 20), False))
            scanned_pdf = pdf.tobytes()
        path = f'/ocr/upload-cv/{self.applicant_id}'
        with tempfile.TemporaryDirectory(prefix='nexa-ocr-timeout-') as directory:
            with patch.object(settings, 'UPLOAD_DIR', directory), patch.object(ocr_engine, 'mode', 'auto'), patch(
                'app.ocr.unlimited_ocr_engine.requests.post', side_effect=requests.Timeout,
            ) as remote:
                result = await self.request('POST', path, files={'file': ('text.pdf', text_pdf, 'application/pdf')})
                self.assertIn('Python', result['ocrResult']['rawText'])
                self.assertEqual(result['ocrResult']['modelVersion'], 'PyMuPDF')
                self.assertEqual(remote.call_args.kwargs['timeout'], (
                    settings.OCR_CONNECT_TIMEOUT_SEC, settings.OCR_READ_TIMEOUT_SEC,
                ))
                await self.request('POST', path, expected=504,
                                   files={'file': ('scan.pdf', scanned_pdf, 'application/pdf')})
                remote.side_effect = requests.ConnectionError
                await self.request('POST', path, expected=503,
                                   files={'file': ('scan.pdf', scanned_pdf, 'application/pdf')})
                latest = await self.request('GET', f'/ocr/results/{self.applicant_id}')
                self.assertEqual(latest['id'], result['ocrResult']['id'])
                download = await self.client.get(f'/api/v1/ocr/download-cv/{self.applicant_id}', headers=self.headers())
                self.assertEqual(download.content, text_pdf)

    async def test_deepseek_upload_uses_original_file_and_handles_provider_timeout(self):
        with pymupdf.open() as pdf:
            page = pdf.new_page()
            page.insert_text((50, 35), "Cankaya / Ankara")
            page.insert_text((50, 70), "Skills")
            page.insert_text((290, 90), "C#, Python")
            page.insert_text((50, 90), "Project Management")
            page.insert_text((50, 130), "Education")
            page.insert_text((50, 155), "Example Polytechnic")
            page.insert_text((50, 200), "Work Experience")
            page.insert_text((50, 225), "Intern, August 2024 - September 2024")
            content = pdf.tobytes()
        response = MagicMock()
        response.__enter__.return_value = response
        response.status_code = 200
        response.json.return_value = {"pages": [{
            "text": "<｜ref｜>Python<｜/ref｜><｜box｜>[[1, 2, 3, 4]]<｜/box｜>\nExample Polytechnic",
        }]}
        path = f'/ocr/upload-cv/{self.applicant_id}'
        with tempfile.TemporaryDirectory() as directory, patch.multiple(
            settings, UPLOAD_DIR=directory, DEEPSEEK_API_KEY=SecretStr("test-key"),
        ), patch.object(ocr_engine, 'mode', 'deepseek'), patch(
            'app.ocr.unlimited_ocr_engine.requests.post', return_value=response,
        ) as post, patch(
            'app.ocr.preprocessor.DocumentPreprocessor.prepare_document_pages',
            side_effect=AssertionError('DeepSeek should receive the original document'),
        ):
            result = await self.request('POST', path, files={'file': ('scan.pdf', content, 'application/pdf')})
            record = result['ocrResult']
            self.assertEqual(record['modelVersion'], 'DeepSeek OCR')
            self.assertEqual(record['parsedData']['location'], 'Ankara')
            self.assertEqual(record['parsedData']['skills'], ['C#', 'Project Management', 'Python'])
            self.assertEqual(record['parsedData']['education'], ['Example Polytechnic'])
            self.assertEqual(record['parsedData']['experience_months'], 1)
            filters = {'location': 'Ankara', 'min_experience': 1 / 12, 'search': 'fixture-'}
            found = await self.request('GET', '/applicants/', params=filters)
            self.assertIn(str(self.applicant_id), {row['id'] for row in found})
            too_short = await self.request('GET', '/applicants/', params={**filters, 'min_experience': 2 / 12})
            self.assertNotIn(str(self.applicant_id), {row['id'] for row in too_short})
            self.assertNotIn('[[', record['rawText'])
            self.assertEqual(post.call_args.args[0], 'https://api.deepseek.com/v1/tools/ocr')
            self.assertEqual(post.call_args.kwargs['data'], {'purpose': 'text_recognition'})
            self.assertEqual(post.call_args.kwargs['files']['file'][0], 'resume.pdf')
            response.json.return_value = {'error': {'code': 'gateway_timeout_error'}}
            await self.request('POST', path, expected=504, files={'file': ('scan.pdf', content, 'application/pdf')})
            latest = await self.request('GET', f'/ocr/results/{self.applicant_id}')
            self.assertEqual(latest['id'], record['id'])
            with patch.object(settings, 'DEEPSEEK_API_KEY', SecretStr("")):
                await self.request('POST', path, expected=503, files={'file': ('scan.pdf', content, 'application/pdf')})
            self.assertEqual(post.call_count, 2)

    async def test_cv_filters_use_latest_result_before_pagination(self):
        candidate = await self.candidate_fixture()
        insert = sql_registry.get('insert_ocr_result')
        await self.conn.fetchrow(insert, candidate['id'], 'Cloud AWS certification', {
            'location': 'İstanbul, Türkiye', 'skills': ['Python', 'Docker', 'Takım Çalışması', 'C#'],
            'experience_years': 5, 'education': ['Örnek Üniversitesi'],
        }, 1, 'Test OCR', 1)
        older = await self.conn.fetchrow(insert, self.applicant_id, 'Cloud AWS certification', {
            'location': 'İstanbul', 'skills': ['Python', 'Docker'], 'experience_years': 5,
            'education': ['Example University'],
        }, 1, 'Test OCR', 1)
        await self.conn.execute(
            "UPDATE resumes_ocr SET created_at = created_at - interval '1 day' WHERE id=$1", older['id'],
        )
        await self.conn.fetchrow(insert, self.applicant_id, 'Cloud AWS certification', {
            'location': 'Ankara', 'skills': ['Python'], 'experience_years': 2,
        }, 1, 'Test OCR', 1)
        filters = {'location': 'istanbul', 'skills': 'python, Docker, takim calismasi, C#', 'min_experience': 3,
                   'education': 'ornek universitesi', 'cv_text': 'AWS certification', 'limit': 1}
        rows = await self.request('GET', '/applicants/', params=filters)
        self.assertEqual([row['id'] for row in rows], [candidate['id']])
        self.assertEqual(await self.request('GET', '/applicants/', params={**filters, 'offset': 1}), [])
        await self.request('GET', '/applicants/', params=filters, role='ADAY', expected=403)
        excluded = await self.request('GET', '/applicants/', params={**filters, 'min_experience': 6})
        self.assertEqual(excluded, [])
        self.assertEqual([row['id'] for row in await self.request('GET', '/applicants/', params={**filters, 'skills': 'C'})], [candidate['id']])
        self.assertEqual(await self.request('GET', '/applicants/', params={**filters, 'skills': 'Rust'}), [])

    async def test_seed_is_idempotent(self):
        from app.db import seed_db
        users = tuple((role, f'seed-{uuid4().hex}@example.com', role) for role in ('ADMIN', 'TEKNIK_SORUMLU', 'ADAY'))
        with patch.object(seed_db, 'DEMO_USERS', users):
            first = await seed_db.seed(self.conn, 'SeedTest2026!')
            second = await seed_db.seed(self.conn, 'Different2026!')
            self.assertEqual(first['users'], 3)
            self.assertEqual(second, {'users': 0, 'applicants': 0, 'criteria': 0})
            record = await self.conn.fetchrow(sql_registry.get('get_user_by_email'), users[0][1])
            from app.core.security import verify_password
            self.assertTrue(verify_password('SeedTest2026!', record['password_hash']))

    async def test_prepare_owned_queries_and_trigger(self):
        names = []
        from pathlib import Path
        import re
        for filename in ('auth.sql', 'ocr.sql', 'evaluations.sql', 'applicants.sql', 'tests.sql', 'interviews.sql'):
            content = (Path(__file__).resolve().parents[2] / 'database' / 'queries' / filename).read_text(encoding='utf-8')
            names.extend(re.findall(r'^--\s*name:\s*(\w+)\s*$', content, re.MULTILINE))
        self.assertEqual(len(names), 51)
        self.assertEqual(len(set(names)), len(names))
        for name in names:
            await self.conn.prepare(sql_registry.get(name))
        await self.conn.execute("UPDATE applicants SET status='KABUL_EDILDI' WHERE id=$1", self.applicant_id)
        email = await self.conn.fetchval('SELECT email FROM applicants WHERE id=$1', self.applicant_id)
        self.assertEqual(await self.conn.fetchval('SELECT count(*) FROM users WHERE email=$1', email), 1)
        await self.conn.execute("UPDATE applicants SET status='KABUL_EDILDI' WHERE id=$1", self.applicant_id)
        self.assertEqual(await self.conn.fetchval('SELECT count(*) FROM users WHERE email=$1', email), 1)

    async def candidate_fixture(self):
        return await self.request('POST', '/applicants/', expected=201, json={
            'firstName': 'Candidate', 'lastName': 'Test', 'email': self.users['ADAY']['email'],
            'phone': '5551234567', 'appliedPosition': 'Backend',
        })

    async def test_applicant_crud_filters_consent(self):
        applicant = await self.candidate_fixture()
        key = applicant['id']
        found = await self.request('GET', '/applicants/', params={'search': applicant['email'], 'status': 'YENI_BASVURU', 'position': 'Backend'})
        self.assertEqual([item['id'] for item in found], [key])
        await self.request('PATCH', f'/applicants/{key}', json={'address': 'Istanbul'})
        await self.request('PATCH', f'/applicants/{key}/notes', json={'preInterviewNotes': 'Test notes'})
        await self.request('POST', f'/applicants/{key}/kvkk', role='ADAY')
        own = await self.request('GET', '/my-status', role='ADAY')
        self.assertTrue(own['kvkkApproved'])
        await self.request('GET', f'/applicants/{key}')
        await self.request('PATCH', f'/applicants/{key}/status', json={'status': 'ON_GORUSME'})
        await self.request('DELETE', f'/applicants/{key}', expected=204)
        await self.request('GET', f'/applicants/{key}', expected=404)

    async def test_exam_assignment_solving_and_scoring(self):
        applicant = await self.candidate_fixture()
        question = {'questionText': '2+2?', 'options': ['3', '4'], 'correctOptionIndex': 1, 'points': 10}
        exam = await self.request('POST', '/exams/', expected=201, json={'title': 'Integration exam', 'type': 'TEKNIK', 'questions': [question]})
        key = exam['id']
        await self.request('GET', '/exams/')
        detail = await self.request('GET', f'/exams/{key}')
        self.assertEqual(detail['questions'][0]['correctOptionIndex'], 1)
        await self.request('GET', f'/exams/{key}', role='TEKNIK_SORUMLU')
        await self.request('GET', f'/exams/{key}', role='ADAY', expected=403)
        changed = await self.request('PATCH', f'/exams/{key}', json={'questions': [question, question]})
        self.assertEqual(changed['questionCount'], 2)
        self.assertEqual(len(changed['questions']), 2)
        assignment = await self.request('POST', '/exams/assign', expected=201, json={'examId': key, 'applicantId': applicant['id']})
        await self.request('GET', '/exams/assignments')
        await self.request('GET', '/my-exams', role='ADAY')
        solved = await self.request('GET', f'/my-exams/{assignment["id"]}/solve', role='ADAY')
        self.assertEqual(len(solved['questions']), 2)
        self.assertTrue(all('correctOptionIndex' not in item for item in solved['questions']))
        answers = {item['id']: 1 for item in solved['questions']}
        submitted = await self.request('POST', f'/my-exams/{assignment["id"]}/submit', role='ADAY', json={'answers': answers})
        self.assertEqual(submitted['score'], 100)
        review_path = f'/exams/assignments/{assignment["id"]}/review'
        review = await self.request('GET', review_path, role='TEKNIK_SORUMLU')
        self.assertEqual((review['correctCount'], review['wrongCount'], review['totalQuestions']), (2, 0, 2))
        self.assertEqual({item['id']: item['selectedOptionIndex'] for item in review['questions']}, answers)
        await self.request('GET', review_path, role='ADAY', expected=403)
        await self.request('POST', f'/my-exams/{assignment["id"]}/submit', role='ADAY', expected=409, json={'answers': answers})
        await self.request('GET', f'/my-exams/{assignment["id"]}/solve', role='ADAY', expected=409)
        payload = {'examId': key, 'applicantId': applicant['id']}
        await self.request('POST', '/exams/assign', expected=409, json=payload)
        await self.request('POST', '/exams/reassign', role='TEKNIK_SORUMLU', expected=403, json=payload)
        await self.request('POST', '/exams/reassign', role='ADAY', expected=403, json=payload)
        retry = await self.request('POST', '/exams/reassign', expected=201, json=payload)
        self.assertNotEqual(retry['id'], assignment['id'])
        await self.request('POST', '/exams/reassign', expected=409, json=payload)
        await self.request('GET', f'/my-exams/{retry["id"]}/solve', role='ADAY')
        await self.request('DELETE', f'/exams/{key}/assignments/{applicant["id"]}', expected=204)
        await self.request('GET', f'/my-exams/{retry["id"]}/solve', role='ADAY', expected=404)
        await self.request('DELETE', f'/exams/{key}/assignments/{applicant["id"]}', expected=404)
        original = await self.request('GET', review_path)
        self.assertEqual(original['correctCount'], 2)
        self.assertEqual(original['score'], 100)
        current = await self.request('GET', f'/applicants/{applicant["id"]}')
        self.assertEqual((current['assignedExamsCount'], current['completedExamsCount']), (1, 1))
        await self.request('DELETE', f'/exams/{key}', expected=204)

    async def test_candidate_invite_preview_accept_and_reuse(self):
        from app.core.security import create_invite_token

        path = f'/applicants/{self.applicant_id}/invite'
        await self.request('POST', path, role='TEKNIK_SORUMLU', expected=403)
        invite = await self.request('POST', path)
        token = invite['inviteToken']
        preview = await self.client.get('/api/v1/auth/invite', params={'token': token})
        self.assertEqual(preview.status_code, 200, preview.text)
        self.assertEqual(preview.json()['applicantId'], str(self.applicant_id))
        expired = create_invite_token(str(self.applicant_id), invite['email'], expires_days=-1)
        response = await self.client.get('/api/v1/auth/invite', params={'token': expired})
        self.assertEqual(response.status_code, 400)
        payload = {'token': token, 'password': 'InviteTest2026!'}
        accepted = await self.client.post('/api/v1/auth/invite/accept', json=payload)
        self.assertEqual(accepted.status_code, 201, accepted.text)
        self.assertEqual(accepted.json()['user']['role'], 'ADAY')
        candidate = await self.client.get('/api/v1/my-status', headers={
            'Authorization': f'Bearer {accepted.json()["accessToken"]}',
        })
        self.assertEqual(candidate.status_code, 200, candidate.text)
        self.assertFalse(candidate.json()['kvkkApproved'])
        reused = await self.client.post('/api/v1/auth/invite/accept', json=payload)
        self.assertEqual(reused.status_code, 409, reused.text)

    async def test_applicant_comments_access_and_persistence(self):
        path = f'/applicants/{self.applicant_id}/comments'
        for role in ('ADMIN', 'TEKNIK_SORUMLU'):
            added = await self.request('POST', path, expected=201, role=role, json={'comment': f'Comment by {role}'})
            self.assertEqual(added['authorRole'], role)
        listed = await self.request('GET', path, role='TEKNIK_SORUMLU')
        self.assertEqual({item['authorRole'] for item in listed}, {'ADMIN', 'TEKNIK_SORUMLU'})
        await self.request('GET', path, expected=403, role='ADAY')
        await self.request('POST', path, expected=403, role='ADAY', json={'comment': 'Forbidden'})

    async def test_livekit_token_roles_and_closed_rooms(self):
        applicant = await self.candidate_fixture()
        payload = {'applicantId': applicant['id'], 'scheduledDate': '2027-01-15',
                   'scheduledTime': '10:30:00', 'meetingLink': 'https://example.com/room'}
        meeting = await self.request('POST', '/interviews/', expected=201, json=payload)
        other = await self.request('POST', '/interviews/', expected=201,
                                   json={**payload, 'applicantId': str(self.applicant_id)})
        path = f'/interviews/{meeting["id"]}/token'
        secret = 'local-test-key-only-with-at-least-32-characters'
        with patch.multiple(settings, LIVEKIT_URL='', LIVEKIT_API_KEY='', LIVEKIT_API_SECRET=''):
            await self.request('POST', path, expected=503)
        with patch.multiple(settings, LIVEKIT_URL='wss://example.com', LIVEKIT_API_KEY='test-key',
                            LIVEKIT_API_SECRET=secret):
            for role in ('ADMIN', 'TEKNIK_SORUMLU', 'ADAY'):
                result = await self.request('POST', path, role=role)
                claims = jwt.decode(result['token'], secret, algorithms=['HS256'], issuer='test-key')
                self.assertEqual(claims['video']['room'], f'nexa-interview-{meeting["id"]}')
                self.assertEqual(claims['video']['roomAdmin'], role != 'ADAY')
            await self.request('POST', f'/interviews/{other["id"]}/token', role='ADAY', expected=404)
            for closed_status in ('TAMAMLANDI', 'IPTAL'):
                await self.request('PATCH', f'/interviews/{meeting["id"]}/status', json={'status': closed_status})
                for role in ('ADMIN', 'TEKNIK_SORUMLU', 'ADAY'):
                    await self.request('POST', path, role=role, expected=400)

    async def test_interviews_schedule_filter_and_status(self):
        applicant = await self.candidate_fixture()
        meeting = await self.request('POST', '/interviews/', expected=201, role='TEKNIK_SORUMLU', json={
            'applicantId': applicant['id'], 'scheduledDate': '2027-01-15', 'scheduledTime': '10:30:00',
            'meetingLink': 'https://example.com/integration-room',
        })
        await self.request('GET', '/interviews/')
        own = await self.request('GET', '/my-meetings', role='ADAY')
        self.assertEqual([item['id'] for item in own], [meeting['id']])
        updated = await self.request('PATCH', f'/interviews/{meeting["id"]}/status', json={'status': 'TAMAMLANDI', 'notes': 'Done'})
        self.assertEqual(updated['status'], 'TAMAMLANDI')

    async def test_interview_video_recording_lifecycle(self):
        import tempfile
        applicant = await self.candidate_fixture()
        meeting = await self.request('POST', '/interviews/', expected=201, role='ADMIN', json={
            'applicantId': applicant['id'], 'scheduledDate': '2027-01-16', 'scheduledTime': '14:00:00',
            'meetingLink': 'https://example.com/recording-room',
        })
        sample_bytes = b'\x1a\x45\xdf\xa3mock-webm-video-payload'
        with tempfile.TemporaryDirectory() as tmp_dir, patch.object(settings, 'RECORDINGS_DIR', tmp_dir):
            # Aday kayıt yükleyemez
            await self.request(
                'POST', f'/interviews/{meeting["id"]}/recordings', role='ADAY', expected=403,
                files={'file': ('meeting.webm', sample_bytes, 'video/webm')},
                data={'duration_seconds': '42'},
            )
            created = await self.request(
                'POST', f'/interviews/{meeting["id"]}/recordings', role='ADMIN', expected=201,
                files={'file': ('meeting.webm', sample_bytes, 'video/webm')},
                data={'duration_seconds': '42'},
            )
            self.assertEqual(created['interviewId'], meeting['id'])
            self.assertEqual(created['durationSeconds'], 42)
            self.assertEqual(created['fileSizeBytes'], len(sample_bytes))

            listed = await self.request('GET', f'/interviews/{meeting["id"]}/recordings', role='TEKNIK_SORUMLU')
            self.assertEqual([item['id'] for item in listed], [created['id']])

            file_resp = await self.client.get(
                f'/api/v1/interviews/recordings/{created["id"]}/file',
                headers=self.headers('TEKNIK_SORUMLU'),
            )
            self.assertEqual(file_resp.status_code, 200)
            self.assertEqual(file_resp.content, sample_bytes)
            download = await self.client.get(
                f'/api/v1/interviews/recordings/{created["id"]}/file',
                params={'download': 'true'}, headers=self.headers('TEKNIK_SORUMLU'),
            )
            self.assertEqual(download.status_code, 200)
            self.assertTrue(download.headers['content-disposition'].startswith('attachment;'))
            self.assertEqual(download.content, sample_bytes)

            await self.request('DELETE', f'/interviews/recordings/{created["id"]}', role='ADMIN', expected=204)
            after_delete = await self.request('GET', f'/interviews/{meeting["id"]}/recordings', role='ADMIN')
            self.assertEqual(after_delete, [])

    async def test_unassign_open_first_attempt(self):
        applicant = await self.candidate_fixture()
        exam = await self.request('POST', '/exams/', expected=201, json={'title': 'Pending', 'type': 'TEKNIK'})
        payload = {'examId': exam['id'], 'applicantId': applicant['id']}
        await self.request('POST', '/exams/reassign', expected=409, json=payload)
        await self.request('POST', '/exams/assign', expected=201, json=payload)
        await self.request('POST', '/exams/assign', expected=409, json=payload)
        from asyncpg import UniqueViolationError
        with self.assertRaises(UniqueViolationError):
            async with self.conn.transaction():
                await self.conn.fetchrow(sql_registry.get('assign_exam_to_applicant'), exam['id'], applicant['id'])
        await self.request('DELETE', f'/exams/{exam["id"]}/assignments/{applicant["id"]}', expected=204)
        current = await self.request('GET', f'/applicants/{applicant["id"]}')
        self.assertEqual((current['assignedExamsCount'], current['completedExamsCount']), (0, 0))

    async def test_delete_exam_updates_counters_and_preserves_other_exams(self):
        applicant = await self.candidate_fixture()
        question = {'questionText': '2+2?', 'options': ['3', '4'], 'correctOptionIndex': 1}
        exams = []
        for title in ('Delete this exam', 'Keep this exam'):
            exams.append(await self.request('POST', '/exams/', expected=201, json={
                'title': title, 'type': 'TEKNIK', 'questions': [question],
            }))
        assignments = []
        for exam in exams:
            assignments.append(await self.request('POST', '/exams/assign', expected=201, json={
                'examId': exam['id'], 'applicantId': applicant['id'],
            }))
        await self.request('POST', '/exams/assign', expected=201, json={
            'examId': exams[0]['id'], 'applicantId': str(self.applicant_id),
        })
        solved = await self.request('GET', f'/my-exams/{assignments[0]["id"]}/solve', role='ADAY')
        await self.request('POST', f'/my-exams/{assignments[0]["id"]}/submit', role='ADAY', json={
            'answers': {solved['questions'][0]['id']: 1},
        })
        await self.request('DELETE', f'/exams/{exams[0]["id"]}', expected=204)
        for applicant_id, expected in ((applicant['id'], (1, 0)), (self.applicant_id, (0, 0))):
            counts = await self.conn.fetchrow(
                'SELECT assigned_exams_count,completed_exams_count FROM applicants WHERE id=$1',
                applicant_id,
            )
            self.assertEqual(tuple(counts), expected)
        remaining = await self.request('GET', '/my-exams', role='ADAY')
        self.assertEqual([item['examId'] for item in remaining], [exams[1]['id']])
        deleted_questions = await self.conn.fetchval('SELECT count(*) FROM exam_questions WHERE exam_id=$1', exams[0]['id'])
        self.assertEqual(deleted_questions, 0)
        await self.request('DELETE', f'/exams/{exams[0]["id"]}', expected=404)

    async def test_exam_writes_roll_back_when_questions_fail(self):
        import asyncpg
        original_get = sql_registry.get
        title = f'Rollback-{uuid4().hex}'
        question = {'questionText': 'Test', 'options': ['A', 'B'], 'correctOptionIndex': 0}

        def fail_query(query_name):
            if query_name == 'insert_question':
                return 'SELECT $1::uuid, $2::text, $3::jsonb, $4::int, $5::int, $6::int, 1 / 0'
            if query_name == 'replace_exam_questions':
                return 'SELECT $1::uuid, $2::jsonb, 1 / 0'
            return original_get(query_name)

        with patch.object(sql_registry, 'get', side_effect=fail_query):
            with self.assertRaises(asyncpg.DivisionByZeroError):
                await self.request('POST', '/exams/', expected=201, json={
                    'title': title, 'type': 'TEKNIK', 'questions': [question],
                })
        self.assertEqual(await self.conn.fetchval('SELECT count(*) FROM exams WHERE title=$1', title), 0)
        exam = await self.request('POST', '/exams/', expected=201, json={
            'title': title, 'type': 'TEKNIK', 'questions': [question],
        })
        with patch.object(sql_registry, 'get', side_effect=fail_query):
            with self.assertRaises(asyncpg.DivisionByZeroError):
                await self.request('PATCH', f'/exams/{exam["id"]}', json={'title': 'Must roll back', 'questions': []})
        detail = await self.request('GET', f'/exams/{exam["id"]}')
        self.assertEqual(detail['title'], title)
        self.assertEqual(len(detail['questions']), 1)
