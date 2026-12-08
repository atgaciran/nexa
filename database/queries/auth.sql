-- =============================================================================
-- NEXA HR MANAGEMENT SYSTEM - AUTHENTICATION QUERIES (DQL & DML)
-- Responsible: Yakup Karataş (Backend, AI Integration, & Structural SQL)
-- 
-- NOTE: Left blank for manual SQL implementation by Yakup Karataş.
-- See `database/SQL_QUERIES_GUIDE.md` for exact query definitions:
--   -- name: create_user
--   -- name: get_user_by_email
--   -- name: get_user_by_id
--   -- name: update_user_profile
-- =============================================================================

-- name: create_user
INSERT INTO users (
    name,
    email,
    password_hash,
    role,
    title,
    phone,
    avatar_url,
    address,
    department,
    bio
)
VALUES (
    $1,
    $2,
    $3,
    $4::user_role,
    $5,
    $6,
    $7,
    $8,
    $9,
    $10
)
RETURNING
    id,
    name,
    email,
    role,
    title,
    phone,
    avatar_url,
    address,
    department,
    bio,
    is_active,
    created_at,
    updated_at;

-- name: get_user_by_email
SELECT
    id,
    name,
    email,
    password_hash,
    role,
    title,
    phone,
    avatar_url,
    address,
    department,
    bio,
    is_active,
    created_at,
    updated_at
FROM users
WHERE email = $1;


-- name: get_user_by_id
SELECT
    id,
    name,
    email,
    role,
    title,
    phone,
    avatar_url,
    address,
    department,
    bio,
    is_active,
    created_at,
    updated_at
FROM users
WHERE id = $1;

-- name: update_user_profile
UPDATE users
SET
    name = COALESCE($2, name),
    email = COALESCE($3, email),
    phone = COALESCE($4, phone),
    title = COALESCE($5, title),
    avatar_url = COALESCE($6, avatar_url),
    address = COALESCE($7, address),
    department = COALESCE($8, department),
    bio = COALESCE($9, bio),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING
    id,
    name,
    email,
    role,
    title,
    phone,
    avatar_url,
    address,
    department,
    bio,
    is_active,
    created_at,
    updated_at;


-- name: update_user_password
UPDATE users
SET
    password_hash = $2,
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1;

-- name: list_users
SELECT
    id,
    name,
    email,
    role,
    title,
    phone,
    avatar_url,
    address,
    department,
    bio,
    is_active,
    created_at,
    updated_at
FROM users
WHERE ($1::user_role IS NULL OR role = $1::user_role)
ORDER BY created_at DESC;

-- name: update_user
UPDATE users
SET
    name = COALESCE($2, name),
    email = COALESCE($3, email),
    phone = COALESCE($4, phone),
    title = COALESCE($5, title),
    avatar_url = COALESCE($6, avatar_url),
    address = COALESCE($7, address),
    department = COALESCE($8, department),
    bio = COALESCE($9, bio),
    role = COALESCE($10::user_role, role),
    is_active = COALESCE($11, is_active),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING
    id,
    name,
    email,
    role,
    title,
    phone,
    avatar_url,
    address,
    department,
    bio,
    is_active,
    created_at,
    updated_at;

-- name: delete_user
DELETE FROM users
WHERE id = $1
RETURNING id;


