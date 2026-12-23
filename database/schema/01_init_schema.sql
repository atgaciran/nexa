CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TYPE user_role AS ENUM ('ADMIN', 'TEKNIK_SORUMLU', 'ADAY');
CREATE TYPE applicant_status AS ENUM ('YENI_BASVURU','ON_GORUSME','SINAV_ASAMASINDA','MULAKAT_ASAMASINDA','KABUL_EDILDI','REDDEDILDI');
CREATE TYPE exam_type AS ENUM ('KARAKTER', 'TEKNIK', 'INGILIZCE');
CREATE TYPE exam_assignment_status AS ENUM ('BEKLIYOR', 'DEVAM_EDIYOR', 'TAMAMLANDI');
CREATE TYPE interview_status AS ENUM ('PLANLANDI', 'TAMAMLANDI', 'IPTAL');
CREATE TYPE criteria_category AS ENUM ('TEKNIK', 'GENEL', 'ILETISIM');

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'ADAY',
    title VARCHAR(150),
    phone VARCHAR(30),
    avatar_url TEXT,
    address TEXT,
    department VARCHAR(100),
    bio TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS applicants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(30) NOT NULL,
    address TEXT,
    applied_position VARCHAR(150) NOT NULL,
    status applicant_status NOT NULL DEFAULT 'YENI_BASVURU',
    pre_interview_notes TEXT,
    overall_score NUMERIC(5,2) DEFAULT 0.00,
    kvkk_approved BOOLEAN NOT NULL DEFAULT FALSE,
    kvkk_approved_at TIMESTAMP WITH TIME ZONE,
    assigned_exams_count INT DEFAULT 0,
    completed_exams_count INT DEFAULT 0,
    cv_file_path TEXT,
    ocr_raw_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS evaluation_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(150) NOT NULL,
    category criteria_category NOT NULL DEFAULT 'TEKNIK',
    max_score INT NOT NULL DEFAULT 100,
    description TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    applicant_id UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    criteria_id UUID REFERENCES evaluation_criteria(id) ON DELETE SET NULL,
    criteria_title VARCHAR(150) NOT NULL,
    score INT NOT NULL CHECK (score >= 0),
    max_score INT NOT NULL DEFAULT 100,
    evaluator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    evaluator_name VARCHAR(150) NOT NULL,
    evaluator_role user_role NOT NULL,
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    type exam_type NOT NULL,
    description TEXT,
    duration_minutes INT NOT NULL DEFAULT 30,
    question_count INT NOT NULL DEFAULT 0,
    passing_score INT NOT NULL DEFAULT 60,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exam_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    options JSONB NOT NULL,
    correct_option_index INT NOT NULL CHECK (correct_option_index >= 0),
    points INT NOT NULL DEFAULT 10,
    sort_order INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS exam_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    applicant_id UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    status exam_assignment_status NOT NULL DEFAULT 'BEKLIYOR',
    score NUMERIC(5,2),
    answers JSONB NOT NULL DEFAULT '{}'::JSONB,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE exam_assignments
    ADD COLUMN IF NOT EXISTS answers JSONB NOT NULL DEFAULT '{}'::JSONB;

CREATE TABLE IF NOT EXISTS interviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    applicant_id UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    interviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
    interviewer_name VARCHAR(150) NOT NULL,
    interviewer_role user_role NOT NULL,
    scheduled_date DATE NOT NULL,
    scheduled_time TIME NOT NULL,
    meeting_link TEXT NOT NULL,
    status interview_status NOT NULL DEFAULT 'PLANLANDI',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS resumes_ocr (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    applicant_id UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    raw_text TEXT NOT NULL,
    parsed_data JSONB NOT NULL DEFAULT '{}'::JSONB,
    page_count INT NOT NULL DEFAULT 1,
    model_version VARCHAR(100) NOT NULL DEFAULT 'Unlimited-OCR-2',
    processing_time_sec NUMERIC (6,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS applicant_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    applicant_id UUID NOT NULL REFERENCES applicants(id) ON DELETE CASCADE,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    author_name VARCHAR(150) NOT NULL,
    author_role user_role NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS interview_recordings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    interview_id UUID NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
    recorded_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
    recorded_by_name VARCHAR(150) NOT NULL,
    file_path TEXT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL DEFAULT 'video/webm',
    file_size_bytes BIGINT NOT NULL DEFAULT 0,
    duration_seconds INT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION trg_applicant_accepted_to_user()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'KABUL_EDILDI'
    AND (
        TG_OP = 'INSERT'
        OR OLD.status IS DISTINCT FROM 'KABUL_EDILDI'
    ) THEN

        IF NOT EXISTS (
        SELECT 1
        FROM users
        WHERE email = NEW.email
        ) THEN

        INSERT INTO users (
            name,
            email,
            password_hash,
            role,
            title,
            phone,
            address,
            department,
            bio
        )
        VALUES (
            NEW.first_name || ' ' || NEW.last_name,
            NEW.email,
            crypt('Nexa2026!', gen_salt('bf')),
            'ADAY',
            'Kabul Edilen Aday (' || NEW.applied_position || ')',
            NEW.phone,
            NEW.address,
            'Aday Havuzu',
            NEW.applied_position || ' pozisyonu için kabul edildi.'
        );
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_applicant_accepted ON applicants;

CREATE TRIGGER trigger_applicant_accepted
AFTER INSERT OR UPDATE OF status ON applicants
FOR EACH ROW
EXECUTE FUNCTION trg_applicant_accepted_to_user();

CREATE INDEX IF NOT EXISTS idx_applicants_status ON applicants(status);

CREATE INDEX IF NOT EXISTS idx_evaluations_applicant_id ON evaluations(applicant_id);

CREATE INDEX IF NOT EXISTS idx_exam_questions_exam_id ON exam_questions(exam_id);

CREATE INDEX IF NOT EXISTS idx_exam_assignments_applicant_id ON exam_assignments(applicant_id);

CREATE INDEX IF NOT EXISTS idx_exam_assignments_exam_id ON exam_assignments(exam_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_exam_assignments_open_attempt
    ON exam_assignments(exam_id, applicant_id)
    WHERE status <> 'TAMAMLANDI';

CREATE INDEX IF NOT EXISTS idx_interviews_applicant_id ON interviews(applicant_id);

CREATE INDEX IF NOT EXISTS idx_interviews_scheduled_datetime ON interviews(scheduled_date, scheduled_time);

CREATE INDEX IF NOT EXISTS idx_interview_recordings_interview_id ON interview_recordings(interview_id);

CREATE INDEX IF NOT EXISTS idx_resumes_ocr_applicant_id ON resumes_ocr(applicant_id);










