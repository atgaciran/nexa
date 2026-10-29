# Nexa - Human Resources Management System

A modern, high-performance Human Resources Management System featuring AI-powered CV/Resume OCR parsing, candidate evaluation, technical test assignments, and video interview scheduling.

---

## 🛠️ Tech Stack & Architecture

- **Database:** PostgreSQL (Strictly **Raw SQL**; zero query builders or ORMs)
- **Backend:** FastAPI (Python 3.10+)
- **Security & Hashing:** Passlib with `bcrypt` cryptographic hashing & JWT (JSON Web Tokens)
- **AI OCR Engine:** [Baidu Unlimited-OCR / Unlimited-OCR-2](https://github.com/baidu/Unlimited-OCR.git) integrated under `backend/third_party/Unlimited-OCR`
- **Frontend:** Next.js (React) & Tailwind CSS

---

## 👥 Task Distribution

### 1. Yakup Karataş (Backend, AI Integration, & Structural SQL)
- **Backend Architecture:** Core FastAPI application, security, routing, and raw PostgreSQL connection pooling.
- **AI/OCR Module:** Ingestion, document preprocessing, integration with Baidu Unlimited-OCR, and CV parsing pipeline.
- **SQL Responsibilities (DDL & Complex Backend Logic):**
  - All DDL queries to create the PostgreSQL database schema (`database/schema/01_init_schema.sql`).
  - DML/DQL queries for OCR data ingestion (`database/queries/ocr.sql`).
  - DML/DQL queries for user authentication & access validation (`database/queries/auth.sql`).
  - Backend-heavy data processing & join queries.

### 2. Tolga Seymen (Frontend, UI/UX, & Interface-Driven SQL)
- **Frontend Architecture:** Next.js pages, Tailwind CSS responsive styling, forms, task boards, and interview calendars.
- **API Consumption & State:** Connecting client dashboards to FastAPI backend endpoints.
- **SQL Responsibilities (DML & DQL for UI):**
  - DQL queries powering frontend dashboards (complex candidate filtering, statistics).
  - User-triggered DML queries for task assignments (`database/queries/tests.sql`), interview scheduling (`database/queries/interviews.sql`), and applicant status tracking (`database/queries/applicants.sql`).

---

## 📂 Project Directory Structure

```
nexa/
├── backend/
│   ├── app/
│   │   ├── api/             # FastAPI routers & security dependencies
│   │   │   ├── deps.py
│   │   │   └── v1/          # Modular endpoints (auth, applicants, ocr, tests, interviews)
│   │   ├── core/            # Config, settings, and Passlib bcrypt security
│   │   ├── db/              # PostgreSQL asyncpg connection pool & raw SQL query loader
│   │   ├── ocr/             # Unlimited-OCR engine integration, preprocessor & CV parser
│   │   ├── schemas/         # Pydantic validation schemas
│   │   ├── services/        # Business logic interacting with database via raw SQL
│   │   └── main.py          # FastAPI application entry point
│   ├── third_party/
│   │   └── Unlimited-OCR/   # Cloned Baidu Unlimited-OCR repository
│   ├── uploads/cvs/         # Candidate uploaded resume documents & rendered pages
│   ├── requirements.txt     # Python backend dependencies
│   ├── .env.example         # Environment template
│   └── run.py               # Development server startup script
├── database/
│   ├── schema/
│   │   └── 01_init_schema.sql  # (Left blank for Yakup's DDL schema queries)
│   ├── queries/                # (Left blank for manual SQL query implementation)
│   │   ├── auth.sql
│   │   ├── ocr.sql
│   │   ├── applicants.sql
│   │   ├── tests.sql
│   │   └── interviews.sql
│   └── SQL_QUERIES_GUIDE.md    # Master specification detailing exact queries to write!
└── frontend/                   # Next.js & Tailwind CSS UI
```

---

## 🚀 Getting Started

### 1. Database Setup (PostgreSQL)
1. Ensure PostgreSQL is running locally on your computer.
2. Create a new database named `nexa_db`:
   ```sql
   CREATE DATABASE nexa_db;
   ```
3. Open [`database/SQL_QUERIES_GUIDE.md`](database/SQL_QUERIES_GUIDE.md) and copy the DDL queries into [`database/schema/01_init_schema.sql`](database/schema/01_init_schema.sql).
4. Run the schema initialization script:
   ```bash
   cd backend
   python -m app.db.init_db
   ```
5. Fill in the required raw queries in [`database/queries/*.sql`](database/queries/) according to the guide.

### 2. Backend Setup
1. Navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy environment configuration:
   ```bash
   cp .env.example .env
   # Edit .env with your PostgreSQL credentials if different from default
   ```
4. Start the FastAPI development server:
   ```bash
   python run.py
   # or
   uvicorn app.main:app --reload --port 8000
   ```
5. Explore interactive API documentation at:
   - Swagger UI: `http://localhost:8000/api/v1/docs`
   - ReDoc: `http://localhost:8000/api/v1/redoc`

### 3. Unlimited-OCR Integration
The system integrates [Baidu Unlimited-OCR](https://github.com/baidu/Unlimited-OCR.git) located under `backend/third_party/Unlimited-OCR`.
- **Modes Supported:**
  - `sglang` (default in production with high-throughput SGLang cluster serving `baidu/Unlimited-OCR-2`)
  - `transformers` (direct PyTorch / Hugging Face execution on local GPU)
  - `auto` / `fallback` (instant local parsing fallback allowing local development and testing even prior to downloading large model weights)
