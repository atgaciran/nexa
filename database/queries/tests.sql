-- =============================================================================
-- NEXA HR MANAGEMENT SYSTEM - EXAM & ASSIGNMENT QUERIES (13 Sorgu)
-- Responsible: Tolga Seymen
-- Referans: database/schema/01_init_schema.sql & backend/app/services/test_service.py
-- =============================================================================

-- Parametreler: Yok
-- name: list_exams

SELECT 
    id,
    title,
    type,
    description,
    duration_minutes,
    question_count,
    passing_score,
    created_at
FROM exams
ORDER BY created_at DESC;

-- Parametreler: $1=title, $2=type, $3=description, $4=duration_minutes, $5=question_count, $6=passing_score, $7=created_by
-- name: insert_exam

INSERT INTO exams (
    title,
    type,
    description,
    duration_minutes,
    question_count,
    passing_score,
    created_by
) VALUES (
    $1,
    $2::exam_type,
    $3,
    $4,
    $5,
    $6,
    $7
)
RETURNING 
    id,
    title,
    type,
    description,
    duration_minutes,
    question_count,
    passing_score,
    created_at;

-- Parametreler: $1=exam_id, $2=question_text, $3=options (JSONB), $4=correct_option_index, $5=points, $6=sort_order
-- name: insert_question

INSERT INTO exam_questions (
    exam_id,
    question_text,
    options,
    correct_option_index,
    points,
    sort_order
) VALUES (
    $1,
    $2,
    $3::jsonb,
    $4,
    $5,
    $6
);


-- Parametreler: $1=exam_id
-- name: get_exam_by_id

SELECT
    e.id,
    e.title,
    e.type,
    e.description,
    e.duration_minutes,
    e.question_count,
    e.passing_score,
    e.created_at,
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id', q.id,
                    'question_text', q.question_text,
                    'options', q.options,
                    'correct_option_index', q.correct_option_index,
                    'points', q.points,
                    'sort_order', q.sort_order
                )
                ORDER BY q.sort_order, q.id
            )
            FROM exam_questions AS q
            WHERE q.exam_id = e.id
        ),
        '[]'::jsonb
    ) AS questions
FROM exams AS e
WHERE e.id = $1;

-- Parametreler: $1=exam_id, $2=title, $3=type, $4=description, $5=duration_minutes, $6=passing_score
-- name: update_exam

UPDATE exams
SET
    title = COALESCE($2, title),
    type = COALESCE($3::exam_type, type),
    description = COALESCE($4, description),
    duration_minutes = COALESCE($5, duration_minutes),
    passing_score = COALESCE($6, passing_score)
WHERE id = $1
RETURNING 
    id,
    title,
    type,
    description,
    duration_minutes,
    question_count,
    passing_score,
    created_at;

-- Parametreler: $1=exam_id, $2=questions (JSONB dizi)
-- name: replace_exam_questions

WITH deleted AS (
    DELETE FROM exam_questions
    WHERE exam_id = $1
),    
    inserted AS (
        INSERT INTO exam_questions (
            exam_id,
            question_text,
            options,
            correct_option_index,
            points,
            sort_order
        ) SELECT 
            $1,
            q->>'question_text',
            q->'options',
            (q->>'correct_option_index')::int,
            COALESCE((q->>'points')::int, 10),
            COALESCE((q->>'sort_order')::int, 0)
            FROM jsonb_array_elements($2::jsonb) AS q
            RETURNING id
        )
    UPDATE exams 
    SET question_count = (
     SELECT COUNT(*) FROM inserted   
    )
    WHERE id = $1;
   
-- Parametreler: $1=exam_id
-- name: delete_exam

WITH assignment_counts AS (
    SELECT
        applicant_id,
        COUNT(*)::int AS assigned_count,
        COUNT(*) FILTER (
            WHERE status = 'TAMAMLANDI'
        )::int AS completed_count
    FROM exam_assignments
    WHERE exam_id = $1
    GROUP BY applicant_id
),
updated_applicants AS (
    UPDATE applicants AS a
    SET
        assigned_exams_count = GREATEST(
            a.assigned_exams_count - c.assigned_count,
            0
        ),
        completed_exams_count = GREATEST(
            a.completed_exams_count - c.completed_count,
            0
        ),
        updated_at = CURRENT_TIMESTAMP
    FROM assignment_counts AS c
    WHERE a.id = c.applicant_id
)
DELETE FROM exams
WHERE id = $1
RETURNING id;


-- Parametreler: $1=exam_id, $2=applicant_id
-- name: assign_exam_to_applicant

WITH inserted AS (
    INSERT INTO exam_assignments (exam_id, applicant_id)
    VALUES ($1, $2)
    RETURNING id, exam_id, applicant_id, status, score, assigned_at, completed_at
),
updated_applicant AS (
    UPDATE applicants
    SET assigned_exams_count = assigned_exams_count + 1
    WHERE id = $2
)
SELECT
    ins.id,
    ins.exam_id,
    e.title AS exam_title,
    e.type AS exam_type,
    ins.applicant_id,
    a.first_name || ' ' || a.last_name AS applicant_name,
    ins.status,
    ins.score,
    ins.assigned_at,
    ins.completed_at
FROM inserted ins
JOIN exams e ON e.id = ins.exam_id
JOIN applicants a ON a.id = ins.applicant_id;

-- Parametreler: Yok
-- name: list_exam_assignments

SELECT
    ea.id,
    ea.exam_id,
    e.title AS exam_title,
    e.type AS exam_type,
    e.question_count,
    ea.applicant_id,
    a.first_name || ' ' || a.last_name AS applicant_name,
    ea.status,
    ea.score,
    ea.assigned_at,
    ea.completed_at
FROM exam_assignments ea
JOIN exams e ON e.id = ea.exam_id
JOIN applicants a ON a.id = ea.applicant_id
ORDER BY ea.assigned_at DESC;

-- Parametreler: $1=exam_id, $2=applicant_id
-- name: unassign_exam_from_applicant

WITH deleted AS (
    DELETE FROM exam_assignments
    WHERE exam_id = $1
      AND applicant_id = $2
      AND status <> 'TAMAMLANDI'
    RETURNING id
),
updated_applicant AS (
    UPDATE applicants
    SET
        assigned_exams_count = GREATEST(
            assigned_exams_count - (SELECT COUNT(*)::int FROM deleted),
            0
        ),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $2 AND EXISTS (SELECT 1 FROM deleted)
)
SELECT id FROM deleted;

-- Parametreler: $1=applicant_id
-- name: list_applicant_assignments

SELECT
    ea.id,
    ea.exam_id,
    e.title AS exam_title,
    e.type AS exam_type,
    e.question_count,
    ea.applicant_id,
    a.first_name || ' ' || a.last_name AS applicant_name,
    ea.status,
    ea.score,
    ea.assigned_at,
    ea.completed_at
FROM exam_assignments ea
JOIN exams e ON e.id = ea.exam_id
JOIN applicants a ON a.id = ea.applicant_id
WHERE ea.applicant_id = $1
ORDER BY ea.assigned_at DESC;

-- Parametreler: $1=assignment_id, $2=applicant_id
-- name: get_exam_with_questions

WITH started AS (
    UPDATE exam_assignments
    SET
        started_at = COALESCE(started_at, CURRENT_TIMESTAMP),
        status = CASE WHEN status = 'BEKLIYOR' THEN 'DEVAM_EDIYOR'::exam_assignment_status ELSE status END
    WHERE id = $1 AND applicant_id = $2
    RETURNING id, exam_id, applicant_id, status, started_at
)
SELECT
    ea.id AS assignment_id,
    ea.started_at,
    GREATEST(
        0,
        FLOOR(
            EXTRACT(
                EPOCH FROM (
                    (ea.started_at + (e.duration_minutes || ' minutes')::interval) - CURRENT_TIMESTAMP
                )
            )
        )
    )::INT AS remaining_seconds,
    jsonb_build_object(
        'id', e.id,
        'title', e.title,
        'type', e.type,
        'description', e.description,
        'duration_minutes', e.duration_minutes,
        'question_count', e.question_count,
        'passing_score', e.passing_score,
        'created_at', e.created_at
    ) AS exam,
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id', q.id,
                    'question_text', q.question_text,
                    'options', q.options,
                    'correct_option_index', q.correct_option_index,
                    'points', q.points,
                    'sort_order', q.sort_order
                )
                ORDER BY q.sort_order ASC
            )
            FROM exam_questions q
            WHERE q.exam_id = e.id
        ),
        '[]'::jsonb
    ) AS questions
FROM started ea
JOIN exams e ON e.id = ea.exam_id;

-- Parametreler: $1=assignment_id, $2=applicant_id, $3=score, $4=answers (JSONB)
-- name: submit_exam_score

WITH updated AS (
    UPDATE exam_assignments
    SET
        status = 'TAMAMLANDI',
        score = $3,
        answers = COALESCE($4::jsonb, '{}'::jsonb),
        completed_at = CURRENT_TIMESTAMP
    WHERE id = $1
      AND applicant_id = $2
      AND status <> 'TAMAMLANDI'
    RETURNING id, exam_id, applicant_id, status, score, assigned_at, completed_at
),
updated_applicant AS (
    UPDATE applicants
    SET completed_exams_count = completed_exams_count + 1
    WHERE id = $2 AND EXISTS (SELECT 1 FROM updated)
)
SELECT
    u.id,
    u.exam_id,
    e.title AS exam_title,
    e.type AS exam_type,
    e.question_count,
    u.applicant_id,
    a.first_name || ' ' || a.last_name AS applicant_name,
    u.status,
    u.score,
    u.assigned_at,
    u.completed_at
FROM updated u
JOIN exams e ON e.id = u.exam_id
JOIN applicants a ON a.id = u.applicant_id;

-- Parametreler: $1=assignment_id
-- name: get_assignment_review

SELECT
    ea.id AS assignment_id,
    ea.exam_id,
    e.title AS exam_title,
    e.type AS exam_type,
    ea.applicant_id,
    a.first_name || ' ' || a.last_name AS applicant_name,
    ea.status,
    ea.score,
    ea.completed_at,
    COALESCE(ea.answers, '{}'::jsonb) AS answers,
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id', q.id,
                    'question_text', q.question_text,
                    'options', q.options,
                    'correct_option_index', q.correct_option_index,
                    'points', q.points,
                    'sort_order', q.sort_order
                )
                ORDER BY q.sort_order ASC
            )
            FROM exam_questions q
            WHERE q.exam_id = e.id
        ),
        '[]'::jsonb
    ) AS questions
FROM exam_assignments ea
JOIN exams e ON e.id = ea.exam_id
JOIN applicants a ON a.id = ea.applicant_id
WHERE ea.id = $1;
