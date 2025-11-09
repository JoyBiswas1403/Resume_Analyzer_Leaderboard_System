from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
import uuid, json, re

from .models import UploadResponse, ScoreResponse, LeaderboardRow
from .parsing import parse_resume
from .scoring import score_resume, jd_match, anti_cheat
from .db import init_db, add_score, get_leaderboard, ScoreEntry, add_version, get_history, Version

app = FastAPI(title="Resume Analyzer API", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()

def _badges(total: int) -> list[str]:
    b = []
    if total >= 85: b.append("Gold")
    elif total >= 70: b.append("Silver")
    elif total >= 55: b.append("Bronze")
    return b

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/upload", response_model=UploadResponse)
async def upload_resume(file: UploadFile = File(...)):
    data = await file.read()
    resume_id = str(uuid.uuid4())
    parsed = parse_resume(file.filename, data)
    v = Version(resume_id=resume_id, total=0, payload=json.dumps(parsed.model_dump()), created_at=datetime.utcnow().isoformat())
    add_version(v)
    return UploadResponse(resumeId=resume_id, parse=parsed)

@app.post("/score", response_model=ScoreResponse)
async def score(resumeId: str = Form(...), rawText: str = Form(...), alias: str = Form("User"), jdText: str = Form(""), cohort: str = Form("global")):
    scores, metrics, suggestions = score_resume(rawText)
    if jdText:
        m = jd_match(rawText, jdText)
        scores.match = max(scores.match, m.get("score", 0))
        suggestions.append(f"JD match: {m.get('score',0)} — missing: {', '.join(m.get('missing', [])[:8])}")
    # Anti-cheat adjustments
    ac = anti_cheat(rawText)
    if ac['repetitiveness'] > 0.35: scores.total = max(0, scores.total-5); suggestions.append('Repetition detected — vary your phrasing.')
    if ac['stuffing_flags'] > 0: scores.total = max(0, scores.total-5); suggestions.append('Keyword stuffing suspected — reduce repeated tool names.')
    if ac['long_text_penalty']: scores.total = max(0, scores.total-3); suggestions.append('Resume is quite long — consider a single page for early roles.')
    if ac['invisible_text']: scores.total = max(0, scores.total-10); suggestions.append('Invisible/white text detected — remove it (ATS-safe).')
    v = Version(resume_id=resumeId, total=scores.total, payload=json.dumps({"scores":scores.model_dump(),"metrics":metrics.model_dump()}), created_at=datetime.utcnow().isoformat())
    add_version(v)
    add_score(ScoreEntry(alias=alias, role="General", cohort=cohort, total=scores.total, match=scores.match, resume_id=resumeId))
    return ScoreResponse(scores=scores, metrics=metrics, suggestions=suggestions, badges=_badges(scores.total))

@app.get("/leaderboard")
async def leaderboard(scope: str = "global", cohort: str = "global"):
    rows = get_leaderboard(100)
    out = []
    rank = 0
    for r in rows:
        if scope == "cohort" and r.cohort != cohort:
            continue
        rank += 1
        out.append(LeaderboardRow(alias=r.alias, cohort=r.cohort, total=r.total, match=r.match, rank=rank).model_dump())
        if len(out) >= 20: 
            break
    return {"scope": scope, "rows": out}

@app.get("/history")
async def history(resumeId: str):
    rows = get_history(resumeId)
    return {"resumeId": resumeId, "versions": [json.loads(r.payload) | {"total": r.total, "createdAt": r.created_at} for r in rows]}

@app.post("/ats-sim")
async def ats_sim(resumeId: str = Form(...), rawText: str = Form(...)):
    text = rawText.lower()
    flags = []
    if "table" in text or "|" in text: flags.append("table-like content")
    if re.search(r"\bsection\b.*\bcolumn\b", text): flags.append("multi-column risk")
    if re.search(r"http[s]?://", text): flags.append("hyperlinks present")
    email = re.findall(r"[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}", text)
    phone = re.findall(r"(?:\+\d{1,3}[ -]?)?\d{10}", text)
    fields = ["name","email","phone","skills"]
    return {"flags": flags, "fieldsExtracted": fields, "emails": email[:2], "phones": phone[:2]}

@app.post("/rewrites")
async def rewrites(resumeId: str = Form(...), bullet: str = Form(...)):
    improved = bullet
    if bullet and bullet[0].islower():
        improved = bullet[0].upper() + bullet[1:]
    if "%" not in improved:
        improved += " (achieved +15% improvement)"
    return {"original": bullet, "suggestion": improved}

@app.post("/match")
async def match(resumeText: str = Form(...), jdText: str = Form(...)):
    return jd_match(resumeText, jdText)


from io import BytesIO
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

@app.get("/export/pdf")
async def export_pdf(resumeId: str):
    # fetch latest history entry
    rows = get_history(resumeId)
    if not rows:
        return {"error":"no history for resumeId"}
    latest = rows[0]
    payload = json.loads(latest.payload)
    scores = payload.get("scores", {})
    metrics = payload.get("metrics", {})
    # build PDF
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    y = height - 50
    c.setFont("Helvetica-Bold", 16)
    c.drawString(40, y, "Resume Analyzer — Scorecard")
    y -= 26
    c.setFont("Helvetica", 12)
    c.drawString(40, y, f"Resume ID: {resumeId}")
    y -= 18
    c.drawString(40, y, f"Total Score: {scores.get('total',0)}")
    y -= 22
    for k in ["match","impact","clarity","ats","structure","language"]:
        c.drawString(60, y, f"{k.title()}: {scores.get(k,0)}")
        y -= 18
    y -= 8
    c.setFont("Helvetica-Bold", 12)
    c.drawString(40, y, "Readability")
    y -= 18
    c.setFont("Helvetica", 12)
    r = metrics.get("readability", {})
    c.drawString(60, y, f"Avg Sentence Len: {r.get('avgSentenceLen','-')}")
    y -= 18
    c.drawString(60, y, f"Grade: {r.get('grade','-')}")
    y -= 18
    c.drawString(60, y, f"Passive %: {r.get('passivePct','-')}")
    y -= 24
    c.drawString(40, y, "Keyword Density: " + str(metrics.get("keywordDensity","-")) + "%")
    c.showPage()
    c.save()
    buffer.seek(0)
    return StreamingResponse(buffer, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=scorecard_{resumeId}.pdf"})
