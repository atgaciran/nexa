from fastapi import APIRouter
from app.api.v1 import applicants, auth, candidate, evaluations, events, interviews, ocr, tests, users

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication & Security"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(applicants.router, prefix="/applicants", tags=["Applicants Management"])
api_router.include_router(evaluations.router, prefix="/evaluations", tags=["Evaluations"])
api_router.include_router(ocr.router, prefix="/ocr", tags=["AI Unlimited-OCR CV Processing"])
api_router.include_router(tests.router, prefix="/exams", tags=["Tests & Technical Assessments"])
api_router.include_router(interviews.router, prefix="/interviews", tags=["Interviews & Video Conferences"])
api_router.include_router(events.router, prefix="/events", tags=["Real-Time Events"])
api_router.include_router(candidate.router, tags=["Candidate Exams"])

