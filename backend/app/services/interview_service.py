import os
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from fastapi import HTTPException, UploadFile, status
from app.core.config import settings
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.schemas.interview import InterviewCreate, InterviewUpdateStatus

ALLOWED_VIDEO_EXTENSIONS = {".webm", ".mp4", ".mkv", ".mov"}
MAX_RECORDING_BYTES = 250 * 1024 * 1024  # 250 MiB


def _recordings_root() -> Path:
    root = Path(settings.RECORDINGS_DIR).resolve()
    root.mkdir(parents=True, exist_ok=True)
    return root


def _resolve_recording_path(stored_path: str) -> Path:
    root = _recordings_root()
    candidate = Path(stored_path).resolve()
    try:
        candidate.relative_to(root)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Kayıt dosya yolu geçersiz.",
        ) from exc
    return candidate


class InterviewService:
    @staticmethod
    async def list_interviews(applicant_id: str | None = None) -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_interviews"), applicant_id)

    @staticmethod
    async def schedule_interview(interview: InterviewCreate, user: Dict[str, Any]) -> Dict[str, Any]:
        interviewer_id = interview.interviewer_id or user["id"]
        interviewer_name = interview.interviewer_name or user["name"]
        interviewer_role = interview.interviewer_role or user["role"]
        return await db.fetch_one(sql_registry.get("insert_interview"), interview.applicant_id, interviewer_id, interviewer_name, interviewer_role, interview.scheduled_date, interview.scheduled_time, interview.meeting_link, interview.notes)

    @staticmethod
    async def update_status(interview_id: str, update: InterviewUpdateStatus) -> Dict[str, Any]:
        record = await db.fetch_one(sql_registry.get("update_interview_status"), interview_id, update.status, update.notes)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview not found.")
        return record

    @staticmethod
    async def list_recordings(interview_id: str) -> List[Dict[str, Any]]:
        return await db.fetch_all(sql_registry.get("list_interview_recordings"), interview_id)

    @staticmethod
    async def save_recording(
        interview_id: str,
        file: UploadFile,
        user: Dict[str, Any],
        duration_seconds: Optional[int] = None,
    ) -> Dict[str, Any]:
        interviews = await InterviewService.list_interviews(None)
        if not any(str(item["id"]) == str(interview_id) for item in interviews):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Görüşme bulunamadı.")

        original_name = os.path.basename(file.filename or "recording.webm")
        ext = os.path.splitext(original_name)[1].lower() or ".webm"
        if ext not in ALLOWED_VIDEO_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Desteklenmeyen video formatı. Lütfen .webm veya .mp4 yükleyin.",
            )

        root = _recordings_root()
        unique_name = f"interview_{interview_id}_{uuid.uuid4().hex[:10]}{ext}"
        dest_path = root / unique_name

        total_bytes = 0
        try:
            with dest_path.open("wb") as out:
                while True:
                    chunk = await file.read(1024 * 1024)
                    if not chunk:
                        break
                    total_bytes += len(chunk)
                    if total_bytes > MAX_RECORDING_BYTES:
                        raise HTTPException(
                            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                            detail="Video kaydı en fazla 250 MB olabilir.",
                        )
                    out.write(chunk)
        except HTTPException:
            if dest_path.exists():
                dest_path.unlink(missing_ok=True)
            raise

        if total_bytes == 0:
            dest_path.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Boş video dosyası kaydedilemez.",
            )

        mime_type = (file.content_type or "video/webm").split(";")[0].strip() or "video/webm"
        recorded_by_name = user.get("name") or user.get("email") or "Yönetici"
        safe_duration = duration_seconds if duration_seconds is not None and duration_seconds >= 0 else None

        try:
            record = await db.fetch_one(
                sql_registry.get("insert_interview_recording"),
                interview_id,
                user["id"],
                recorded_by_name,
                str(dest_path),
                original_name,
                mime_type,
                total_bytes,
                safe_duration,
            )
        except Exception:
            dest_path.unlink(missing_ok=True)
            raise
        return record

    @staticmethod
    async def get_recording_file(recording_id: str) -> Tuple[Path, Dict[str, Any]]:
        record = await db.fetch_one(sql_registry.get("get_interview_recording_by_id"), recording_id)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video kaydı bulunamadı.")
        file_path = _resolve_recording_path(record["file_path"])
        if not file_path.is_file():
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video dosyası diskte bulunamadı.")
        return file_path, record

    @staticmethod
    async def delete_recording(recording_id: str) -> None:
        deleted = await db.fetch_one(sql_registry.get("delete_interview_recording"), recording_id)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video kaydı bulunamadı.")
        try:
            file_path = _resolve_recording_path(deleted["file_path"])
            file_path.unlink(missing_ok=True)
        except HTTPException:
            pass
