-- =============================================================================
-- NEXA HR MANAGEMENT SYSTEM - INTERVIEW & VIDEO CONFERENCE QUERIES (7 Sorgu)
-- Responsible: Tolga Seymen
-- Referans: database/schema/01_init_schema.sql & backend/app/services/interview_service.py
-- =============================================================================

-- Parametreler: $1=applicant_id (UUID|NULL)
-- name: list_interviews

SELECT
    i.id,
    i.applicant_id,
    a.first_name || ' ' || a.last_name AS applicant_name,
    a.email AS applicant_email,
    i.interviewer_id,
    i.interviewer_name,
    i.interviewer_role,
    i.scheduled_date,
    i.scheduled_time,
    i.meeting_link,
    i.status,
    i.notes,
    i.created_at
FROM interviews i
JOIN applicants a ON a.id = i.applicant_id
WHERE ($1::uuid IS NULL OR i.applicant_id = $1::uuid)
ORDER BY i.scheduled_date ASC, i.scheduled_time ASC;    

-- Parametreler: $1=applicant_id, $2=interviewer_id, $3=interviewer_name, $4=interviewer_role, $5=scheduled_date, $6=scheduled_time, $7=meeting_link, $8=notes
-- name: insert_interview

WITH inserted AS(
    INSERT INTO interviews (
        applicant_id,
        interviewer_id,
        interviewer_name,
        interviewer_role,
        scheduled_date,
        scheduled_time,
        meeting_link,
        notes
    )
    VALUES (
        $1,
        $2,
        $3,
        $4::user_role,
        $5,
        $6,
        $7,
        $8
    )
    RETURNING
        id,
        applicant_id,
        interviewer_id,
        interviewer_name,
        interviewer_role,
        scheduled_date,
        scheduled_time,
        meeting_link,
        status,
        notes,
        created_at
)
SELECT
    ins.id,
    ins.applicant_id,
    a.first_name || ' ' || a.last_name AS applicant_name,
    a.email AS applicant_email,
    ins.interviewer_id,
    ins.interviewer_name,
    ins.interviewer_role,
    ins.scheduled_date,
    ins.scheduled_time,
    ins.meeting_link,
    ins.status,
    ins.notes,
    ins.created_at
FROM inserted ins
JOIN applicants a ON a.id = ins.applicant_id;

-- Parametreler: $1=interview_id, $2=status, $3=notes
-- name: update_interview_status

WITH updated AS (
    UPDATE interviews
    SET
        status = $2::interview_status,
        notes = COALESCE($3, notes)
    WHERE id = $1
    RETURNING
        id,
        applicant_id,
        interviewer_id,
        interviewer_name,
        interviewer_role,
        scheduled_date,
        scheduled_time,
        meeting_link,
        status,
        notes,
        created_at
)
SELECT
    u.id,
    u.applicant_id,
    a.first_name || ' ' || a.last_name AS applicant_name,
    a.email AS applicant_email,
    u.interviewer_id,
    u.interviewer_name,
    u.interviewer_role,
    u.scheduled_date,
    u.scheduled_time,
    u.meeting_link,
    u.status,
    u.notes,
    u.created_at
FROM updated u
JOIN applicants a ON a.id = u.applicant_id;

-- Parametreler: $1=interview_id, $2=recorded_by_id, $3=recorded_by_name, $4=file_path, $5=file_name, $6=mime_type, $7=file_size_bytes, $8=duration_seconds
-- name: insert_interview_recording

INSERT INTO interview_recordings (
    interview_id,
    recorded_by_id,
    recorded_by_name,
    file_path,
    file_name,
    mime_type,
    file_size_bytes,
    duration_seconds
)
VALUES (
    $1,
    $2,
    $3,
    $4,
    $5,
    $6,
    $7,
    $8
)
RETURNING
    id,
    interview_id,
    recorded_by_id,
    recorded_by_name,
    file_path,
    file_name,
    mime_type,
    file_size_bytes,
    duration_seconds,
    created_at;

-- Parametreler: $1=interview_id
-- name: list_interview_recordings

SELECT
    id,
    interview_id,
    recorded_by_id,
    recorded_by_name,
    file_path,
    file_name,
    mime_type,
    file_size_bytes,
    duration_seconds,
    created_at
FROM interview_recordings
WHERE interview_id = $1
ORDER BY created_at DESC;

-- Parametreler: $1=recording_id
-- name: get_interview_recording_by_id

SELECT
    id,
    interview_id,
    recorded_by_id,
    recorded_by_name,
    file_path,
    file_name,
    mime_type,
    file_size_bytes,
    duration_seconds,
    created_at
FROM interview_recordings
WHERE id = $1;

-- Parametreler: $1=recording_id
-- name: delete_interview_recording

DELETE FROM interview_recordings
WHERE id = $1
RETURNING
    id,
    interview_id,
    file_path;
