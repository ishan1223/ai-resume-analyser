# ResumeAI — AI Resume Analyzer

Production-ready AI resume analysis and job matching platform built with FastAPI, React, TypeScript, and modern AI models (OpenAI GPT-4o-mini & Google Gemini).

---

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, Axios |
| **Backend** | FastAPI, SQLAlchemy 2.0, Direct Bcrypt Hashing, Pytest |
| **Database** | PostgreSQL (Docker/Production) / SQLite (Local Dev) |
| **AI Providers** | OpenAI GPT-4o-mini & Google Gemini 1.5 Flash (with Mock AI Fallback) |
| **PDF Processing** | PyMuPDF (Extraction), ReportLab (Executive PDF Reports) |

---

## ✨ Features

- 🔑 **Secure Authentication & Automatic Token Refresh:**
  - Signup, Login, Password Reset via email tokens.
  - Dual JWT Access & Refresh Tokens (`/api/auth/refresh`).
  - Axios response interceptors transparently refresh expired tokens without interrupting user sessions.

- 📊 **Executive Dashboard & Eager Query Optimization:**
  - Total resumes tracked, average ATS scores, and recent activity.
  - Zero $N+1$ query overhead via SQLAlchemy `joinedload` optimizations.

- 📄 **Resume Upload & Validation:**
  - Drag-and-drop PDF upload with server-side mime-type and content validation.

- 🤖 **AI-Powered ATS Analysis:**
  - Overall ATS Score (0–100).
  - Grammar checks and bullet-point suggestions.
  - Keyword density breakdown and heatmap (Technical, Soft Skills, Action Verbs).
  - Missing skills, missing technologies, strengths, and weaknesses.

- 🎯 **Targeted Job Matching:**
  - Compare resumes against target job descriptions.
  - Percentage match calculation, missing keywords, and custom improvement steps.

- 📝 **Cover Letter & Rewrite Generator:**
  - AI-generated tailored cover letters.
  - Resume bullet point rewrites optimized for ATS keyword scanners.
  - Side-by-side version comparison metrics.

- 📥 **PDF Executive Summary Exports:**
  - Download polished ReportLab PDF report cards of your resume analysis and job match results.

---

## ⚡ Quick Start

### Prerequisites
- **Node.js:** v18+
- **Python:** v3.12+
- **Docker & Docker Compose** (Optional for containerized deployment)

---

### 1. Local Development (Zero-Config SQLite Mode)

#### Backend Setup
```bash
cd backend

# Create & activate virtual environment (optional)
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Launch FastAPI backend
python -m uvicorn app.main:app --reload --port 8000
```
*The backend automatically runs on `http://127.0.0.1:8000` with an embedded SQLite database (`dev.db`).*

#### Frontend Setup
```bash
cd frontend

# Install Node dependencies
npm install

# Start Vite development server
npm run dev
```
*Open **`http://localhost:5173`** (or `http://localhost:5175`) in your browser.*

---

### 2. Full Stack Docker Compose

```bash
# Set optional AI API Key
export OPENAI_API_KEY=your_key_here

# Build and start services (PostgreSQL + FastAPI + Vite Frontend)
docker compose up --build
```
- **Frontend App:** `http://localhost:5173`
- **Backend API:** `http://localhost:8000`
- **Interactive Swagger API Docs:** `http://localhost:8000/docs`

---

## 🧪 Automated Testing

The backend includes a pytest suite using SQLite in-memory databases and FastAPI `TestClient`:

```bash
cd backend
python -m pytest -v
```

---

## 📁 Project Structure

```
resume-analyzer/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app entrypoint & lifespan
│   │   ├── config.py            # Pydantic Settings
│   │   ├── database.py          # SQLAlchemy Session & Engine
│   │   ├── models/              # User, Resume, ResumeAnalysis, JobMatch
│   │   ├── schemas/             # Pydantic Request/Response models
│   │   ├── routers/             # Auth & Resume API endpoints
│   │   ├── services/            # AI (OpenAI/Gemini/Mock), PDF, & Email services
│   │   └── utils/               # Bcrypt auth & PyMuPDF extraction
│   ├── tests/                   # Pytest test suites (test_auth.py, test_resumes.py)
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/          # UI, layout, and resume visualizers
│   │   ├── context/             # Auth & Theme React contexts
│   │   ├── pages/               # Dashboard, Upload, Compare, & Detail pages
│   │   ├── services/            # Axios API client & token refresh interceptors
│   │   └── types/               # TypeScript interfaces
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml
```

---

## 🔌 API Endpoints Reference

| Method | Endpoint | Description | Auth Required |
|:---|:---|:---|:---:|
| `POST` | `/api/auth/signup` | Register new user account | ❌ |
| `POST` | `/api/auth/login` | Authenticate user & issue tokens | ❌ |
| `POST` | `/api/auth/refresh` | Issue fresh access & refresh tokens | ❌ |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | ✅ |
| `POST` | `/api/auth/forgot-password` | Request password reset token | ❌ |
| `POST` | `/api/auth/reset-password` | Reset password using token | ❌ |
| `GET` | `/api/resumes/dashboard` | Fetch user dashboard stats & resume history | ✅ |
| `POST` | `/api/resumes/upload` | Upload resume PDF file | ✅ |
| `GET` | `/api/resumes/{id}` | Fetch resume & latest analysis | ✅ |
| `POST` | `/api/resumes/{id}/analyze` | Trigger AI ATS resume analysis | ✅ |
| `POST` | `/api/resumes/{id}/job-match` | Compare resume against job description | ✅ |
| `POST` | `/api/resumes/{id}/cover-letter` | Generate AI cover letter | ✅ |
| `POST` | `/api/resumes/{id}/rewrite` | Generate AI resume rewrites | ✅ |
| `POST` | `/api/resumes/compare` | Side-by-side comparison of 2 resumes | ✅ |
| `GET` | `/api/resumes/{id}/report` | Download executive PDF report | ✅ |
| `DELETE` | `/api/resumes/{id}` | Delete resume & associated analyses | ✅ |

---

## ⚙️ Environment Configuration

| Variable | Description | Default |
|:---|:---|:---|
| `DATABASE_URL` | SQLAlchemy DB connection URI | `sqlite:///./dev.db` |
| `SECRET_KEY` | JWT token signing key | `dev-secret-key-change-in-production` |
| `AI_PROVIDER` | AI provider choice (`openai` or `gemini`) | `openai` |
| `OPENAI_API_KEY` | OpenAI API Key | `""` (Uses Mock AI fallback) |
| `GEMINI_API_KEY` | Google Gemini API Key | `""` (Uses Mock AI fallback) |
| `FRONTEND_URL` | Web app URL for email links | `http://localhost:5173` |

---

## 💡 AI Fallback Mode

If no `OPENAI_API_KEY` or `GEMINI_API_KEY` is specified, the application defaults to an intelligent **Mock AI Provider**. This allows developers and reviewers to test the entire user journey without needing paid API keys.

---

## 📄 License

MIT
