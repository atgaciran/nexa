from fastapi import APIRouter
from app.api.v1 import auth, applicants, ocr, tests, interviews

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication & Security"])
api_router.include_router(applicants.router, prefix="/applicants", tags=["Applicants Management"])
api_router.include_router(ocr.router, prefix="/ocr", tags=["AI Unlimited-OCR CV Processing"])
api_router.include_router(tests.router, prefix="/tests", tags=["Tests & Technical Assessments"])
api_router.include_router(interviews.router, prefix="/interviews", tags=["Interviews & Video Conferences"])

