-- =============================================================================
-- NEXA HR MANAGEMENT SYSTEM - OCR & CV INGESTION QUERIES (DML & DQL)
-- Responsible: Yakup Karataş (Backend, AI Integration, & Structural SQL)
-- 
-- NOTE: Left blank for manual SQL implementation by Yakup Karataş.
-- See `database/SQL_QUERIES_GUIDE.md` for exact query definitions:
--   -- name: insert_ocr_result
--   -- name: get_ocr_by_applicant_id
--   -- name: get_ocr_by_id
--   -- name: update_applicant_from_ocr
--   -- name: list_pending_ocr_jobs
-- =============================================================================

-- name: update_applicant_cv_path
UPDATE applicants
SET
    cv_file_path = $2,
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1;

-- name: insert_ocr_result
INSERT INTO resumes_ocr (
    applicant_id,
    raw_text,
    parsed_data,
    page_count,
    model_version,
    processing_time_sec
)
VALUES (
    $1,
    $2,
    $3::jsonb,
    $4,
    $5,
    $6
)
RETURNING
    id,
    applicant_id,
    raw_text,
    parsed_data,
    page_count,
    model_version,
    processing_time_sec,
    created_at;

-- name: update_applicant_from_ocr
UPDATE applicants
SET
    phone = COALESCE($2, phone),
    address = COALESCE($3, address),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING
    id,
    first_name,
    last_name,
    email,
    phone,
    address,
    applied_position,
    status,
    cv_file_path,
    ocr_raw_text,
    created_at,
    updated_at;

-- name: get_ocr_by_applicant_id
SELECT
    id,
    applicant_id,
    raw_text,
    parsed_data,
    page_count,
    model_version,
    processing_time_sec,
    created_at
FROM resumes_ocr
WHERE applicant_id = $1
ORDER BY created_at DESC NULLS LAST, id DESC
LIMIT 1;



