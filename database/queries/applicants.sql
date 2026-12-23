-- =============================================================================
-- NEXA HR MANAGEMENT SYSTEM - APPLICANT MANAGEMENT QUERIES (9 Sorgu)
-- Responsible: Tolga Seymen
-- Referans: database/schema/01_init_schema.sql & backend/app/services/applicant_service.py
-- =============================================================================

-- Parametreler: $1=search (text|NULL), $2=status (applicant_status|NULL), $3=position (text|NULL), $4=limit, $5=offset
-- CV filtreleri: $6=location, $7=skills (text[]), $8=min_experience, $9=education, $10=cv_text
-- name: list_applicants

SELECT
    a.id,
    a.first_name,
    a.last_name,
    a.email,
    a.phone,
    a.address,
    a.applied_position,
    a.status,
    a.pre_interview_notes,
    a.overall_score,
    a.kvkk_approved,
    a.kvkk_approved_at,
    a.assigned_exams_count,
    a.completed_exams_count,
    a.cv_file_path,
    a.ocr_raw_text,
    a.created_at,
    a.updated_at,
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id',e.id,
                    'criteria_title',e.criteria_title,
                    'score', e.score,
                    'max_score', e.max_score,
                    'evaluator_name', e.evaluator_name,
                    'evaluator_role', e.evaluator_role,
                    'comment', e.comment,
                    'created_at', e.created_at
                )
                ORDER BY e.created_at DESC
            )
            FROM evaluations e
            WHERE e.applicant_id = a.id
        ),
        '[]'::jsonb
    )AS evaluations

FROM
    applicants a
    LEFT JOIN LATERAL (
        SELECT r.parsed_data, r.raw_text
        FROM resumes_ocr AS r
        WHERE r.applicant_id = a.id
          AND ($6::text IS NOT NULL OR $7::text[] IS NOT NULL OR $8::double precision IS NOT NULL
               OR $9::text IS NOT NULL OR $10::text IS NOT NULL)
        ORDER BY r.created_at DESC NULLS LAST, r.id DESC
        LIMIT 1
    ) AS cv ON TRUE
    WHERE(
        $1::text IS NULL OR
        a.first_name ILIKE '%' || $1 || '%' OR
        a.last_name ILIKE '%' || $1 || '%' OR
        a.email ILIKE '%' || $1 || '%'
    )
    AND ($2::applicant_status IS NULL OR a.status = $2::applicant_status)
    AND ($3::text IS NULL OR a.applied_position ILIKE '%' || $3 || '%')
    AND ($6::text IS NULL OR EXISTS (
        SELECT 1
        FROM regexp_split_to_table(cv.parsed_data ->> 'location', '[,;/|]') AS city(name)
        WHERE lower(translate(btrim(city.name), 'İIıÇĞÖŞÜçğöşü', 'IIiCGOSUcgosu'))
            LIKE '%' || lower(translate($6, 'İIıÇĞÖŞÜçğöşü', 'IIiCGOSUcgosu')) || '%'
    ))
    AND ($7::text[] IS NULL OR NOT EXISTS (
        SELECT 1 FROM unnest($7::text[]) AS wanted(skill)
        WHERE NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(cv.parsed_data -> 'skills') = 'array'
                THEN cv.parsed_data -> 'skills' ELSE '[]'::jsonb END) AS actual(skill)
            WHERE lower(translate(actual.skill, 'İIıÇĞÖŞÜçğöşü', 'IIiCGOSUcgosu'))
                LIKE '%' || lower(translate(btrim(wanted.skill), 'İIıÇĞÖŞÜçğöşü', 'IIiCGOSUcgosu')) || '%'
        )
    ))
    AND ($8::double precision IS NULL OR CASE WHEN jsonb_typeof(cv.parsed_data -> 'experience_years') = 'number'
        THEN (cv.parsed_data ->> 'experience_years')::double precision >= $8 ELSE FALSE END)
    AND ($9::text IS NULL OR EXISTS (
        SELECT 1
        FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(cv.parsed_data -> 'education') = 'array'
            THEN cv.parsed_data -> 'education' ELSE '[]'::jsonb END) AS entry(text)
        WHERE strpos(
            lower(translate(entry.text, 'İIıÇĞÖŞÜçğöşü', 'IIiCGOSUcgosu')),
            lower(translate($9, 'İIıÇĞÖŞÜçğöşü', 'IIiCGOSUcgosu'))
        ) > 0
    ))
    AND ($10::text IS NULL OR strpos(lower(cv.raw_text), lower($10)) > 0)
    ORDER BY a.created_at DESC, a.id DESC
    LIMIT $4 OFFSET $5;
    


-- Parametreler: $1=applicant_id (UUID)
-- name: get_applicant_by_id

SELECT
    a.id,
    a.first_name,
    a.last_name,
    a.email,
    a.phone,
    a.address,
    a.applied_position,
    a.status,
    a.pre_interview_notes,
    a.overall_score,
    a.kvkk_approved,
    a.kvkk_approved_at,
    a.assigned_exams_count,
    a.completed_exams_count,
    a.cv_file_path,
    a.ocr_raw_text,
    a.created_at,
    a.updated_at,
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id',e.id,
                    'criteria_title',e.criteria_title,
                    'score', e.score,
                    'max_score', e.max_score,
                    'evaluator_name', e.evaluator_name,
                    'evaluator_role', e.evaluator_role,
                    'comment', e.comment,
                    'created_at', e.created_at
                )
                ORDER BY e.created_at DESC
            )
            FROM evaluations e
            WHERE e.applicant_id = a.id
        ),
        '[]'::jsonb
    )AS evaluations

FROM 
    applicants a
WHERE a.id = $1;


-- Parametreler: $1=email
-- name: get_applicant_by_email

SELECT
    a.id,
    a.first_name,
    a.last_name,
    a.email,
    a.phone,
    a.address,
    a.applied_position,
    a.status,
    a.pre_interview_notes,
    a.overall_score,
    a.kvkk_approved,
    a.kvkk_approved_at,
    a.assigned_exams_count,
    a.completed_exams_count,
    a.cv_file_path,
    a.ocr_raw_text,
    a.created_at,
    a.updated_at,
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id',e.id,
                    'criteria_title',e.criteria_title,
                    'score', e.score,
                    'max_score', e.max_score,
                    'evaluator_name', e.evaluator_name,
                    'evaluator_role', e.evaluator_role,
                    'comment', e.comment,
                    'created_at', e.created_at
                )
                ORDER BY e.created_at DESC
            )
            FROM evaluations e
            WHERE e.applicant_id = a.id
        ),
        '[]'::jsonb
    )AS evaluations

FROM 
    applicants a
WHERE LOWER(a.email) = LOWER($1);


-- Parametreler: $1=first_name, $2=last_name, $3=email, $4=phone, $5=address, $6=applied_position, $7=status
-- name: insert_applicant

INSERT INTO applicants (
    first_name,
    last_name,
    email,
    phone,
    address,
    applied_position,
    status   
)
VALUES(
    $1,$2,$3,$4,$5,$6,$7::applicant_status
)
RETURNING
    id,
    first_name,
    last_name,
    email,
    phone,
    address,
    applied_position,
    status,
    pre_interview_notes,
    overall_score,
    kvkk_approved,
    kvkk_approved_at,
    assigned_exams_count,
    completed_exams_count,
    cv_file_path,
    ocr_raw_text,
    created_at,
    updated_at;

-- Parametreler: $1=applicant_id, $2=first_name, $3=last_name, $4=email, $5=phone, $6=address, $7=applied_position
-- name: update_applicant

UPDATE applicants
SET 
    first_name = COALESCE($2,first_name),
    last_name = COALESCE($3,last_name),
    email = COALESCE($4,email),
    phone = COALESCE($5,phone),
    address = COALESCE($6,address),
    applied_position = COALESCE($7,applied_position),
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
    pre_interview_notes,
    overall_score,
    kvkk_approved,
    kvkk_approved_at,
    assigned_exams_count,
    completed_exams_count,
    cv_file_path,
    ocr_raw_text,
    created_at,
    updated_at;

-- Parametreler: $1=applicant_id
-- name: delete_applicant

DELETE FROM applicants
WHERE id = $1
RETURNING id;

-- Parametreler: $1=applicant_id, $2=new_status
-- name: update_applicant_status

UPDATE applicants
SET
    status = $2::applicant_status,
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
    pre_interview_notes,
    overall_score,
    kvkk_approved,
    kvkk_approved_at,
    assigned_exams_count,
    completed_exams_count,
    cv_file_path,
    ocr_raw_text,
    created_at,
    updated_at;

-- Parametreler: $1=applicant_id, $2=notes
-- name: update_pre_interview_notes

UPDATE applicants
SET 
    pre_interview_notes = $2,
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
    pre_interview_notes,
    overall_score,
    kvkk_approved,
    kvkk_approved_at,
    assigned_exams_count,
    completed_exams_count,
    cv_file_path,
    ocr_raw_text,
    created_at,
    updated_at;

-- Parametreler: $1=applicant_id
-- name: approve_applicant_kvkk

UPDATE applicants
SET
    kvkk_approved = TRUE,
    kvkk_approved_at = CURRENT_TIMESTAMP,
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
    pre_interview_notes,
    overall_score,
    kvkk_approved,
    kvkk_approved_at,
    assigned_exams_count,
    completed_exams_count,
    cv_file_path,
    ocr_raw_text,
    created_at,
    updated_at;


-- Parametreler: $1=applicant_id
-- name: list_applicant_comments

SELECT
    id,
    applicant_id,
    author_id,
    author_name,
    author_role,
    comment,
    created_at
FROM applicant_comments
WHERE applicant_id = $1
ORDER BY created_at DESC;

-- Parametreler: $1=applicant_id, $2=author_id, $3=author_name, $4=author_role, $5=comment
-- name: insert_applicant_comment

INSERT INTO applicant_comments (
    applicant_id,
    author_id,
    author_name,
    author_role,
    comment
)
VALUES (
    $1,
    $2,
    $3,
    $4::user_role,
    $5
)
RETURNING
    id,
    applicant_id,
    author_id,
    author_name,
    author_role,
    comment,
    created_at;
