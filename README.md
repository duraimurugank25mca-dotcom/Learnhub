# LearnHub — Multi-College Learning & Career Development Platform

**Tagline:** *Learn Skills. Build Your Future.*

LearnHub is a full-stack, multi-college Learning Management System (LMS) inspired by Udemy, featuring an integrated A4 Resume Builder with PDF export and a timed Online Assessment Platform.

## Architecture & Stack

- **Frontend (`learnhub-frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React
- **Backend (`learnhub-backend/`)**: Python 3.11, FastAPI, SQLAlchemy 2.0 ORM, Pydantic v2, PyJWT, Argon2 (`argon2-cffi`), ReportLab PDF, Alembic
- **Database**: PostgreSQL (`learnhub_db`)

## Key Features

1. **Multi-College Auth Workflow**:
   - Step 1: Select Institution (`KSR`, `JKKM`, `JKKN`, or newly added colleges)
   - Step 2: Choose Login Type (`Admin Login` for Central Super Admin or `Student Login`)
   - Step 3: Login via Email or College Roll ID with Argon2 verification, JWT auth, Remember Me, and Forgot Password reset flow
   - Strict college-level data isolation for students
2. **Central Super Admin Portal**:
   - Platform-wide and college-wise analytics dashboard
   - College Management (create, edit, deactivate/delete, logo upload)
   - Student Management (register, edit, deactivate/delete, search & filter by college)
   - Course, Category, Section & Lesson Management (thumbnail, video upload, study materials, ordering)
   - Online Test & Question Management (MCQ, Coding MCQ, Output Prediction, explanations)
   - Cross-college Test Results & Engagement Reports
3. **Student Portal**:
   - Personalized Dashboard with learning progress, resume status, certificates & category analytics
   - Udemy-style Course Marketplace, Course Details with video previews, My Courses & Video Learning Player
   - 9-Section Resume Builder with 3 A4 Templates (`Modern`, `Classic`, `Minimal`), live preview & PDF download
   - Timed Online Assessment System across `APTITUDE`, `LOGICAL REASONING`, `VERBAL ABILITY`, `TECHNICAL`, and `PROGRAMMING` with question palette, mark-for-review, auto-submit on expiry, and detailed solution review
   - Auto-issued Course Completion Certificates

## Setup & Running Locally

### 1. Database Setup (PostgreSQL)

Ensure PostgreSQL is running and create the database `learnhub_db`:

```sql
CREATE DATABASE learnhub_db;
```

Configure `learnhub-backend/.env` (copy from `.env.example`):

```env
DATABASE_URL=postgresql+psycopg2://postgres:YOUR_PASSWORD@localhost:54321/learnhub_db
```

### 2. Backend Setup

```powershell
cd learnhub-backend
.\.venv\Scripts\activate
alembic upgrade head
python -m app.utils.seed
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup

```powershell
cd learnhub-frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173`.

## Default Seeded Credentials (Development)

- **Central Super Admin** (can log in via Admin Login from any college card):
  - Email: `admin@learnhub.edu`
  - Password: `Admin@123`
- **Sample Students** (select the matching college first):
  - **KSR**: `arjun@ksr.edu` (or `KSR2026001`) / `Student@123`
  - **JKKM**: `priya@jkkm.edu` (or `JKKM2026001`) / `Student@123`
  - **JKKN**: `vikram@jkkn.edu` (or `JKKN2026001`) / `Student@123`

# Learnhub
