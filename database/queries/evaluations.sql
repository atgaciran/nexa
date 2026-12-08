-- name: list_criteria
SELECT
    id,
    title,
    category,
    max_score,
    description,
    created_at
FROM evaluation_criteria
ORDER BY created_at DESC;

-- name: insert_criteria
INSERT INTO evaluation_criteria (
    title,
    category,
    max_score,
    description,
    created_by
)
VALUES (
    $1,
    $2::criteria_category,
    $3,
    $4,
    $5
)
RETURNING
    id,
    title,
    category,
    max_score,
    description,
    created_at;

-- name: get_criteria_by_id
SELECT
    id,
    title,
    category,
    max_score,
    description,
    created_at
FROM evaluation_criteria
WHERE id = $1;

-- name: update_criteria
UPDATE evaluation_criteria
SET
    title = COALESCE($2, title),
    category = COALESCE($3::criteria_category, category),
    max_score = COALESCE($4, max_score),
    description = COALESCE($5, description)
WHERE id = $1
RETURNING
    id,
    title,
    category,
    max_score,
    description,
    created_at;


-- name: delete_criteria
DELETE FROM evaluation_criteria
WHERE id = $1
RETURNING
    id;


-- name: insert_evaluation
INSERT INTO evaluations (
    applicant_id,
    criteria_id,
    criteria_title,
    score,
    max_score,
    evaluator_id,
    evaluator_name,
    evaluator_role,
    comment
)
VALUES (
    $1,
    $2,
    $3,
    $4,
    $5,
    $6,
    $7,
    $8::user_role,
    $9
)
RETURNING
    id,
    applicant_id,
    criteria_id,
    criteria_title,
    score,
    max_score,
    evaluator_id,
    evaluator_name,
    evaluator_role,
    comment,
    created_at;


-- name: calculate_applicant_overall_score
UPDATE applicants
SET
    overall_score = COALESCE(
        (
            SELECT ROUND(AVG(score),2)
            FROM evaluations
            WHERE applicant_id = $1
        ),
        0.00
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1;
