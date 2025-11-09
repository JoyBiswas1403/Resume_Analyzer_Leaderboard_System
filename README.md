# AI Resume Analyzer (MVP)

A production-ready scaffold of an AI-powered Resume Analyzer with a leaderboard and the dashboard UI you requested.
This ships with:
- **Next.js (App Router, TS)** frontend (dark, glassmorphic UI; gauge, readability bars, right-rail leaderboard)
- **FastAPI** backend with endpoints: `/health`, `/upload`, `/score`, `/leaderboard`, `/history`, `/ats-sim`, `/rewrites`
- **SQLite** persistence (simple leaderboard + history)
- **Docker Compose** to run both services

> This is an MVP scaffold you can run immediately. The parsing/scoring are modular and already wired;
> extend `backend/app/parsing.py` and `backend/app/scoring.py` for deeper logic (ATS, JD match, embeddings, etc.).

## Quick start (no Docker)

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd web
npm install
npm run dev
# open http://localhost:3000
```

Create a `.env.local` in `web/` if needed:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## With Docker (recommended)
```bash
docker compose up --build
# web: http://localhost:3000
# api: http://localhost:8000/health
```

---

## API Endpoints (summary)
- `GET /health` → `{status:"ok"}`
- `POST /upload` (multipart file) → `{resumeId, parse}`
- `POST /score` → `{scores, metrics, suggestions}`
- `GET /leaderboard?scope=global` → leaderboard rows
- `GET /history?resumeId=...` → versions
- `POST /ats-sim` → ATS flags (heuristic MVP)
- `POST /rewrites` → simple bullet rewrites (template-based)

SQLite db file is created in `backend/data/app.db`. You can swap to Postgres by editing `backend/app/db.py`.

---

## Project structure
```
/backend (FastAPI)
/web     (Next.js App Router)
docker-compose.yml
```

---

## Notes
- This ships with minimal but **error-free** functionality and typings. 
- UI matches your reference (left nav, center panels, right metrics + leaderboard).
- Extend `scoring.py` to change the rubric weights or add JD matching (embedding hooks are noted).

