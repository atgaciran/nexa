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
│   │   └── 01_init_schema.sql  # Complete PostgreSQL DDL (6 ENUMs, 11 tables, 1 trigger, 9 indexes)
│   ├── queries/                # 51 parameterized Raw SQL queries (zero ORM)
│   │   ├── auth.sql
│   │   ├── ocr.sql
│   │   ├── evaluations.sql
│   │   ├── applicants.sql
│   │   ├── tests.sql
│   │   └── interviews.sql
│   └── SQL_QUERIES_GUIDE.md    # Historical SQL specification archive
└── frontend/                   # Next.js 16, React, Tailwind CSS, LiveKit & TR/EN UI
```

---

## 🚀 Getting Started

### 1. Database Setup (PostgreSQL)
1. Ensure PostgreSQL is running locally on port `5432`.
2. Create a new database named `nexa_db`:
   ```sql
   CREATE DATABASE nexa_db;
   ```
3. Run the schema initialization script (`database/schema/01_init_schema.sql`):
   ```bash
   cd backend
   python -m app.db.init_db
   ```
4. *(Optional)* Seed initial demo accounts (`admin@nexa.com`, `teknik@nexa.com`, `aday@nexa.com`):
   ```bash
   python -m app.db.seed_db
   ```

### 2. Backend Setup (FastAPI)
1. Navigate to the `backend/` directory and create/activate a virtual environment:
   ```bash
   cd backend
   python -m venv .venv
   # Windows PowerShell:
   .\.venv\Scripts\Activate.ps1
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy environment configuration and update your PostgreSQL, OCR, and LiveKit credentials:
   ```bash
   cp .env.example .env
   ```
4. Start the FastAPI development server:
   ```bash
   python run.py
   # or
   uvicorn app.main:app --reload --port 8000
   ```
5. Verify health and interactive API docs:
   - Health: `http://localhost:8000/health`
   - Swagger UI: `http://localhost:8000/api/v1/docs`
   - ReDoc: `http://localhost:8000/api/v1/redoc`

### 3. Frontend Setup (Next.js)
1. Open a second terminal and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install Node.js dependencies (Node.js 20+ recommended):
   ```bash
   npm install
   ```
3. *(Optional)* Create `frontend/.env.local` if your FastAPI backend runs on a custom host/port (defaults to `http://localhost:8000` via `src/proxy.ts`):
   ```env
   BACKEND_API_URL=http://localhost:8000
   ```
4. Start the Next.js development server:
   ```bash
   npm run dev
   ```
   *(For a production build, run `npm run build` followed by `npm start`.)*
5. Open the application in your browser at:
   - `http://localhost:3000`

### 4. AI OCR & LiveKit Configuration
The system supports multiple OCR backends via `OCR_ENGINE` in `backend/.env`:
- **`deepseek`**: DeepSeek Cloud OCR (`DEEPSEEK_API_KEY` required — fast & accurate)
- **`transformers`**: Local GPU PyTorch execution (`baidu/Unlimited-OCR-2`, CUDA)
- **`sglang`**: Remote/local SGLang OCR server (`SGLANG_OCR_URL`)
- **`auto`**: Tries SGLang first, falls back to local `PyMuPDF` extraction for text-layer PDFs

For real-time online interviews and video recording, configure `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` in `backend/.env`.
