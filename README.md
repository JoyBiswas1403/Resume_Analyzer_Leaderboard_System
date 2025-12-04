# 🚀 Resume Analyzer with Leaderboard System

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.109-green)
![AI Powered](https://img.shields.io/badge/AI-Gemini%20%2F%20OpenAI-purple)

**Transform your resume into a job-winning document with instant AI-powered insights.**

Resume Analyzer is a modern, full-stack application that uses advanced LLMs (Gemini 1.5 Pro / OpenAI) to score resumes, provide actionable feedback, and even rewrite weak sections. It features a gamified leaderboard, battle mode, and a mock interview coach.

---

## ✨ Key Features

### 🧠 AI-Powered Analysis
- **Instant Scoring**: Get a 0-100 score based on Impact, Structure, and Skills match.
- **Magic Rewrite**: Select any bullet point and let AI rewrite it to be more impactful (STAR method).
- **ATS Simulator**: See exactly what Applicant Tracking Systems see.
- **Mock Interview**: Practice with an AI recruiter that asks questions based on *your* resume.

### 🎮 Gamification & Social
- **Leaderboard**: Compete with others in Global, Gold, Silver, and Bronze leagues.
- **Resume Battle**: Compare two versions of your resume side-by-side to see which wins.
- **Roast My Resume**: Share your resume publicly and get feedback from the community.
- **Badges**: Earn badges like "Top 1% Impact" or "ATS Friendly".

### ⚡ Modern Tech Stack
- **Frontend**: Next.js 14, TypeScript, Framer Motion, Clerk Auth.
- **Backend**: FastAPI, LangChain, ChromaDB (Vector Store), Celery + Redis.
- **Storage**: MinIO (S3 Compatible) / Local Storage.
- **Database**: PostgreSQL / SQLite (Local Dev).

---

## 🛠️ Getting Started (Local Development)

### Prerequisites
- Python 3.10+
- Node.js 18+
- Docker (Optional, for full stack)

### 1. Clone the Repository
```bash
git clone https://github.com/yourusername/resume-analyzer.git
cd resume-analyzer
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
# Windows
.\venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements-local.txt
```

**Environment Variables**:
Create a `.env` file in `backend/` (or pass inline):
```env
APP_ENV=dev
DB_URL=sqlite:///data/app.db
GEMINI_API_KEY=your_gemini_key
# or OPENAI_API_KEY=your_openai_key
USE_LOCAL_STORAGE=true
```

**Run Server**:
```bash
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup
```bash
cd web
npm install --legacy-peer-deps
```

**Environment Variables**:
Create `.env.local` in `web/`:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_key
CLERK_SECRET_KEY=your_clerk_secret
NEXT_PUBLIC_API_URL=http://localhost:8000
```

**Run Client**:
```bash
npm run dev
```

Visit `http://localhost:3000` to start analyzing!

---

## 🚀 Deployment

### Frontend (Vercel)
1. Push code to GitHub.
2. Import project into Vercel.
3. Set Environment Variables (`NEXT_PUBLIC_API_URL`, Clerk Keys).
4. Deploy!

### Backend (Render / Railway)
1. Use the provided `Dockerfile` in `backend/`.
2. Set `APP_ENV=production`.
3. Configure a managed PostgreSQL database.
4. Deploy!

---

## 🤝 Contributing
Contributions are welcome! Please open an issue or submit a pull request.

## 📄 License
MIT License.
