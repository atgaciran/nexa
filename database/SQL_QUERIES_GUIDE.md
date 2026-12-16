# NEXA HR Management System - Raw SQL Specification & Guide
> **ARŞİV / ESKİ TASLAK:** Bu dosyadaki SERIAL kimlikler, enum değerleri ve sorgu adları güncel uygulamayla uyumlu değildir. Güncel kaynaklar: `database/schema/01_init_schema.sql`, `database/queries/*.sql`, `backend/app/services/` ve `backend/app/schemas/`. Yeni sorguları bu eski örneklerden kopyalamayın.

**For Yakup Karataş (Backend, AI Integration, & Structural SQL) & Tolga Seymen (Frontend, UI/UX, & Interface-Driven SQL)**

---

## 📌 Architectural Overview & Rules
1. **Raw SQL Constraint:** As mandated by the project specifications, **no ORMs or query builders** (no SQLAlchemy ORM, no Tortoise, no Prisma) are used. All database communication is executed using parameterized raw SQL queries via PostgreSQL's high-performance asynchronous driver (`asyncpg`).
2. **File Organization:** 
   - All DDL statements are placed in `database/schema/01_init_schema.sql`.
   - All modular DML/DQL queries are placed under `database/queries/*.sql`.
   - Each query in `database/queries/*.sql` is prefixed with a comment tag `-- name: query_name` which our backend's `SqlLoader` loads dynamically into the query registry.
3. **Parameter Syntax:** We use standard PostgreSQL positional parameters: `$1, $2, $3, ...`.

---

## 1. DDL Queries: `database/schema/01_init_schema.sql`
> **Assigned to: Yakup Karataş**  
> Paste the following SQL statements into `database/schema/01_init_schema.sql`:

```sql
-- Create Custom Enum Types
CREATE TYPE user_role AS ENUM ('admin', 'hr', 'interviewer');
CREATE TYPE applicant_status AS ENUM ('applied', 'screening', 'test_assigned', 'interview_scheduled', 'offered', 'rejected', 'hired');
CREATE TYPE test_status AS ENUM ('pending', 'completed', 'graded', 'expired');
CREATE TYPE interview_status AS ENUM ('scheduled', 'completed', 'cancelled', 'rescheduled');

-- 1. Users Table (HR Personnel & Administrators secured by Passlib)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role user_role DEFAULT 'hr' NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 2. Applicants Table (Candidate information and application status)
CREATE TABLE IF NOT EXISTS applicants (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    location VARCHAR(150),
    applied_position VARCHAR(150),
    status applicant_status DEFAULT 'applied' NOT NULL,
    cv_file_path VARCHAR(500),
    extracted_skills TEXT[],
    experience_years NUMERIC(4, 1),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 3. Resumes OCR Table (Baidu Unlimited-OCR extracted text and structured JSON data)
CREATE TABLE IF NOT EXISTS resumes_ocr (
    id SERIAL PRIMARY KEY,
    applicant_id INTEGER NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    raw_text TEXT NOT NULL,
    parsed_data JSONB DEFAULT '{}'::jsonb NOT NULL,
    page_count INTEGER DEFAULT 1,
    model_version VARCHAR(100) DEFAULT 'Unlimited-OCR-2',
    processing_time_sec NUMERIC(6, 2),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 4. Tests Table (Skill and technical assessment assignments)
CREATE TABLE IF NOT EXISTS tests (
    id SERIAL PRIMARY KEY,
    applicant_id INTEGER NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    assigned_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(200) NOT NULL,
    test_type VARCHAR(100) DEFAULT 'Technical Assessment',
    test_url VARCHAR(500),
    status test_status DEFAULT 'pending' NOT NULL,
    score NUMERIC(5, 2),
    max_score NUMERIC(5, 2) DEFAULT 100.0,
    feedback TEXT,
    assigned_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at TIMESTAMPTZ
);

-- 5. Interviews Table (Video conferences and scheduled interviews)
CREATE TABLE IF NOT EXISTS interviews (
    id SERIAL PRIMARY KEY,
    applicant_id INTEGER NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    interviewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(200) NOT NULL,
    scheduled_at TIMESTAMPTZ NOT NULL,
    meeting_link VARCHAR(500),
    status interview_status DEFAULT 'scheduled' NOT NULL,
    notes TEXT,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Indexes for Query Performance & Lookups
CREATE INDEX IF NOT EXISTS idx_applicants_email ON applicants(email);
CREATE INDEX IF NOT EXISTS idx_applicants_status ON applicants(status);
CREATE INDEX IF NOT EXISTS idx_resumes_ocr_applicant_id ON resumes_ocr(applicant_id);
CREATE INDEX IF NOT EXISTS idx_tests_applicant_id ON tests(applicant_id);
CREATE INDEX IF NOT EXISTS idx_interviews_applicant_id ON interviews(applicant_id);
CREATE INDEX IF NOT EXISTS idx_interviews_scheduled_at ON interviews(scheduled_at);
```

---

## 2. Authentication Queries: `database/queries/auth.sql`
> **Assigned to: Yakup Karataş**  
> Paste the following queries under their respective `-- name:` tags in `database/queries/auth.sql`:

```sql
-- name: create_user
INSERT INTO users (email, password_hash, full_name, role)
VALUES ($1, $2, $3, $4::user_role)
RETURNING id, email, full_name, role, is_active, created_at;

-- name: get_user_by_email
SELECT id, email, password_hash, full_name, role, is_active, last_login, created_at
FROM users
WHERE email = $1;

-- name: get_user_by_id
SELECT id, email, full_name, role, is_active, last_login, created_at
FROM users
WHERE id = $1;

-- name: update_last_login
UPDATE users
SET last_login = CURRENT_TIMESTAMP
WHERE id = $1;
```

---

## 3. OCR & CV Ingestion Queries: `database/queries/ocr.sql`
> **Assigned to: Yakup Karataş**  
> Paste the following queries under their respective `-- name:` tags in `database/queries/ocr.sql`:

```sql
-- name: insert_ocr_result
INSERT INTO resumes_ocr (applicant_id, raw_text, parsed_data, page_count, model_version, processing_time_sec)
VALUES ($1, $2, $3::jsonb, $4, $5, $6)
RETURNING id, applicant_id, page_count, model_version, processing_time_sec, created_at;

-- name: get_ocr_by_applicant_id
SELECT id, applicant_id, raw_text, parsed_data, page_count, model_version, processing_time_sec, created_at
FROM resumes_ocr
WHERE applicant_id = $1
ORDER BY created_at DESC
LIMIT 1;

-- name: get_ocr_by_id
SELECT id, applicant_id, raw_text, parsed_data, page_count, model_version, processing_time_sec, created_at
FROM resumes_ocr
WHERE id = $1;

-- name: update_applicant_from_ocr
UPDATE applicants
SET phone = COALESCE($2, phone),
    location = COALESCE($3, location),
    extracted_skills = COALESCE($4, extracted_skills),
    experience_years = COALESCE($5, experience_years),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id, first_name, last_name, email, phone, location, extracted_skills, experience_years;

-- name: list_pending_ocr_jobs
SELECT a.id, a.first_name, a.last_name, a.email, a.cv_file_path, a.status
FROM applicants a
LEFT JOIN resumes_ocr r ON a.id = r.applicant_id
WHERE r.id IS NULL AND a.cv_file_path IS NOT NULL;
```

---

## 4. Applicant Management Queries: `database/queries/applicants.sql`
> **Assigned to: Yakup Karataş & Tolga Seymen**  
> Paste the following queries under their respective `-- name:` tags in `database/queries/applicants.sql`:

```sql
-- name: get_all_applicants
SELECT a.id, a.first_name, a.last_name, a.email, a.phone, a.location,
       a.applied_position, a.status, a.cv_file_path, a.extracted_skills,
       a.experience_years, a.created_at,
       r.id AS ocr_id,
       COUNT(DISTINCT t.id) AS assigned_tests_count,
       COUNT(DISTINCT i.id) AS scheduled_interviews_count
FROM applicants a
LEFT JOIN resumes_ocr r ON a.id = r.applicant_id
LEFT JOIN tests t ON a.id = t.applicant_id
LEFT JOIN interviews i ON a.id = i.applicant_id
GROUP BY a.id, r.id
ORDER BY a.created_at DESC;

-- name: get_applicant_by_id
SELECT id, first_name, last_name, email, phone, location,
       applied_position, status, cv_file_path, extracted_skills,
       experience_years, created_at, updated_at
FROM applicants
WHERE id = $1;

-- name: insert_applicant
INSERT INTO applicants (first_name, last_name, email, phone, location, applied_position, cv_file_path, status)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8::applicant_status)
RETURNING id, first_name, last_name, email, phone, location, applied_position, status, cv_file_path, created_at;

-- name: update_applicant_status
UPDATE applicants
SET status = $2::applicant_status,
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id, first_name, last_name, email, status, updated_at;

-- name: search_applicants_by_skill
SELECT id, first_name, last_name, email, applied_position, status, extracted_skills, experience_years
FROM applicants
WHERE $1 = ANY(extracted_skills)
ORDER BY experience_years DESC NULLS LAST;

-- name: delete_applicant
DELETE FROM applicants
WHERE id = $1
RETURNING id;
```

---

## 5. Test & Assessment Queries: `database/queries/tests.sql`
> **Assigned to: Tolga Seymen & Yakup Karataş**  
> Paste the following queries under their respective `-- name:` tags in `database/queries/tests.sql`:

```sql
-- name: assign_test
INSERT INTO tests (applicant_id, assigned_by, title, test_type, test_url, status, max_score)
VALUES ($1, $2, $3, $4, $5, $6::test_status, $7)
RETURNING id, applicant_id, assigned_by, title, test_type, test_url, status, max_score, assigned_at;

-- name: get_tests_by_applicant
SELECT t.id, t.applicant_id, t.assigned_by, t.title, t.test_type, t.test_url,
       t.status, t.score, t.max_score, t.feedback, t.assigned_at, t.completed_at,
       u.full_name AS assigned_by_name
FROM tests t
LEFT JOIN users u ON t.assigned_by = u.id
WHERE t.applicant_id = $1
ORDER BY t.assigned_at DESC;

-- name: get_test_by_id
SELECT id, applicant_id, assigned_by, title, test_type, test_url, status, score, max_score, feedback, assigned_at, completed_at
FROM tests
WHERE id = $1;

-- name: update_test_score
UPDATE tests
SET score = $2,
    status = $3::test_status,
    feedback = COALESCE($4, feedback),
    completed_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id, applicant_id, title, score, status, completed_at;

-- name: list_all_tests
SELECT t.id, t.applicant_id, a.first_name || ' ' || a.last_name AS applicant_name,
       t.title, t.test_type, t.status, t.score, t.max_score, t.assigned_at, t.completed_at
FROM tests t
JOIN applicants a ON t.applicant_id = a.id
ORDER BY t.assigned_at DESC;
```

---

## 6. Interview & Video Conference Queries: `database/queries/interviews.sql`
> **Assigned to: Tolga Seymen & Yakup Karataş**  
> Paste the following queries under their respective `-- name:` tags in `database/queries/interviews.sql`:

```sql
-- name: schedule_interview
INSERT INTO interviews (applicant_id, interviewer_id, title, scheduled_at, meeting_link, status, notes)
VALUES ($1, $2, $3, $4, $5, $6::interview_status, $7)
RETURNING id, applicant_id, interviewer_id, title, scheduled_at, meeting_link, status, notes, created_at;

-- name: get_interviews_by_applicant
SELECT i.id, i.applicant_id, i.interviewer_id, i.title, i.scheduled_at, i.meeting_link,
       i.status, i.notes, i.rating, i.created_at,
       u.full_name AS interviewer_name
FROM interviews i
LEFT JOIN users u ON i.interviewer_id = u.id
WHERE i.applicant_id = $1
ORDER BY i.scheduled_at ASC;

-- name: get_interview_by_id
SELECT id, applicant_id, interviewer_id, title, scheduled_at, meeting_link, status, notes, rating, created_at
FROM interviews
WHERE id = $1;

-- name: get_upcoming_interviews
SELECT i.id, i.applicant_id, a.first_name || ' ' || a.last_name AS applicant_name,
       a.applied_position, i.title, i.scheduled_at, i.meeting_link, i.status,
       u.full_name AS interviewer_name
FROM interviews i
JOIN applicants a ON i.applicant_id = a.id
LEFT JOIN users u ON i.interviewer_id = u.id
WHERE i.scheduled_at >= CURRENT_TIMESTAMP
ORDER BY i.scheduled_at ASC;

-- name: update_interview_status
UPDATE interviews
SET status = $2::interview_status,
    notes = COALESCE($3, notes),
    rating = COALESCE($4, rating),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id, applicant_id, title, status, notes, rating, updated_at;
```

