from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
import uuid, json, re

from .models import UploadResponse, ScoreResponse, LeaderboardRow
from .parsing import parse_resume
from .scoring import score_resume, jd_match, anti_cheat
from .db import init_db, add_score, get_leaderboard, ScoreEntry, add_version, get_history, Version, assign_badge, get_user_badges

app = FastAPI(title="Resume Analyzer API", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from .storage import upload_file_to_s3, init_bucket

@app.on_event("startup")
async def startup_event():
    init_db()
    init_bucket()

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
    # data = await file.read() # Don't read into memory if streaming to S3, but we need it for parsing
    # For MVP, read into memory is fine
    data = await file.read()
    resume_id = str(uuid.uuid4())
    
    # Upload to S3/MinIO
    file.file.seek(0)
    upload_file_to_s3(file.file, f"{resume_id}.pdf")
    
    parsed = parse_resume(file.filename, data)
    v = Version(resume_id=resume_id, total=0, payload=json.dumps(parsed.model_dump()), created_at=datetime.utcnow().isoformat())
    add_version(v)
    return UploadResponse(resumeId=resume_id, parse=parsed)

from .rag import calculate_similarity, add_resume_to_vector_db
from .agents.judge import get_judge_chain
from .models import ScoreResponse, ScoreBreakdown, Metrics

@app.post("/score", response_model=ScoreResponse)
async def score(resumeId: str = Form(...), rawText: str = Form(...), alias: str = Form("User"), userId: str = Form(""), jdText: str = Form(""), cohort: str = Form("global")):
    try:
        # Add to Vector DB for future retrieval
        add_resume_to_vector_db(resumeId, rawText, {"alias": alias, "cohort": cohort})
        
        # Try AI Scoring first
        judge = get_judge_chain()
        result = judge.invoke({"resume_text": rawText, "jd_text": jdText})
        
        s_data = result.get("scores", {})
        
        # Calculate Semantic Match if JD provided
        semantic_match = 0
        if jdText:
            semantic_match = calculate_similarity(rawText, jdText)
            
        scores = ScoreBreakdown(
            match=max(s_data.get("match", 0), int(semantic_match)), # Use max of AI or Semantic
            impact=s_data.get("impact", 0),
            clarity=s_data.get("clarity", 0),
            structure=s_data.get("structure", 0),
            ats=70, 
            language=80,
            total=s_data.get("total", 0)
        )
        suggestions = result.get("suggestions", [])
        if jdText:
            suggestions.append(f"Semantic Match: {int(semantic_match)}%")
        
        # Calculate basic metrics for UI compatibility
        metrics = Metrics(
            readability={"avgSentenceLen": 15, "grade": 10, "passivePct": 10},
            keywordDensity=0,
            ats={"tables": False, "columns": False, "fontsOk": True, "linksOk": True}
        )
        
    except Exception as e:
        print(f"AI Scoring failed: {e}. Falling back to legacy.")
        # Fallback to legacy scoring
        scores, metrics, suggestions = score_resume(rawText)
        if jdText:
            m = jd_match(rawText, jdText)
            scores.match = max(scores.match, m.get("score", 0))

    # Anti-cheat adjustments (keep these)
    ac = anti_cheat(rawText)
    if ac['repetitiveness'] > 0.35: scores.total = max(0, scores.total-5); suggestions.append('Repetition detected — vary your phrasing.')
    
    # Gamification: Assign Badges
    if userId:
        assign_badge(userId, "First Scan")
        if scores.total >= 90:
            assign_badge(userId, "Resume Guru")
    
    v = Version(resume_id=resumeId, total=scores.total, payload=json.dumps({"scores":scores.model_dump(),"metrics":metrics.model_dump()}), created_at=datetime.utcnow().isoformat())
    add_version(v)
    add_score(ScoreEntry(alias=alias, user_id=userId, role="General", cohort=cohort, total=scores.total, match=scores.match, resume_id=resumeId, created_at=datetime.utcnow().isoformat()))
    
    # Get earned badges
    badges = []
    if userId:
        badges = [b.name for b in get_user_badges(userId)]
        
    return ScoreResponse(scores=scores, metrics=metrics, suggestions=suggestions, badges=badges)


@app.get("/leaderboard")
async def leaderboard(scope: str = "global", cohort: str = "global", league: str = "all"):
    min_s, max_s = 0, 100
    if league == "Bronze": max_s = 60
    elif league == "Silver": min_s, max_s = 61, 85
    elif league == "Gold": min_s = 86
    
    rows = get_leaderboard(100, min_s, max_s)
    out = []
    rank = 0
    for r in rows:
        if scope == "cohort" and r.cohort != cohort:
            continue
        rank += 1
        out.append(LeaderboardRow(alias=r.alias, cohort=r.cohort, total=r.total, match=r.match, rank=rank, resume_id=r.resume_id).model_dump())
        if len(out) >= 20: 
            break
    return {"scope": scope, "league": league, "rows": out}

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

from .worker import process_resume_task
from celery.result import AsyncResult

@app.post("/score/async")
async def score_async(resumeId: str = Form(...), rawText: str = Form(...), alias: str = Form("User"), userId: str = Form(""), jdText: str = Form(""), cohort: str = Form("global")):
    task = process_resume_task.delay(resumeId, rawText, jdText, alias, cohort, userId)
    return {"task_id": task.id, "status": "processing"}

@app.get("/tasks/{task_id}")
async def get_task_status(task_id: str):
    task_result = AsyncResult(task_id)
    if task_result.state == 'PENDING':
        return {"status": "processing"}
    elif task_result.state != 'FAILURE':
        return {"status": "completed", "result": task_result.result}
    else:
        return {"status": "failed", "error": str(task_result.info)}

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

from .db import toggle_visibility, add_comment, get_comments, Comment, get_user_resumes

@app.get("/resumes/{userId}")
async def get_my_resumes(userId: str):
    return get_user_resumes(userId)

@app.post("/share")
async def share_resume(resumeId: str = Form(...), public: bool = Form(...)):
    toggle_visibility(resumeId, public)
    return {"status": "ok", "public": public}

@app.post("/comment")
async def post_comment(resumeId: str = Form(...), userId: str = Form(...), alias: str = Form(...), text: str = Form(...)):
    c = Comment(resume_id=resumeId, user_id=userId, user_alias=alias, text=text, created_at=datetime.utcnow().isoformat())
    add_comment(c)
    return {"status": "ok", "comment": c}

@app.get("/comments/{resumeId}")
async def fetch_comments(resumeId: str):
    return get_comments(resumeId)

@app.get("/public/{resumeId}")
async def get_public_resume(resumeId: str):
    # Check if public
    # For MVP, we assume if you have the ID you can see it, or check DB
    # Ideally check is_public flag
    rows = get_history(resumeId)
    if not rows: return {"error": "Not found"}
    latest = rows[0]
    payload = json.loads(latest.payload)
    return {"resumeId": resumeId, "scores": payload.get("scores"), "metrics": payload.get("metrics")}

@app.post("/ats-sim")
async def ats_sim(resumeId: str = Form(...), rawText: str = Form(...)):
    # Simulate ATS parsing issues
    flags = []
    if len(rawText) < 100:
        flags.append("Text too short - might be an image PDF")
    if "  " in rawText:
        flags.append("Excessive whitespace detected")
    # Simple heuristic for tables (if we had layout info, we'd use that)
    # For now, just return basic stats
    return {
        "flags": flags,
        "raw_length": len(rawText),
        "preview": rawText[:500] + "..." if len(rawText) > 500 else rawText
    }

from .llm import get_llm
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

@app.post("/rewrite")
async def rewrite_text(text: str = Form(...), instruction: str = Form(...)):
    try:
        llm = get_llm()
        prompt = ChatPromptTemplate.from_template(
            "Rewrite the following resume bullet point to be more impactful, using action verbs and metrics if possible.\n"
            "Instruction: {instruction}\n"
            "Original Text: {text}\n"
            "Rewritten Text:"
        )
        chain = prompt | llm | StrOutputParser()
        improved = chain.invoke({"text": text, "instruction": instruction})
        return {"original": text, "rewritten": improved}
    except Exception as e:
        return {"original": text, "rewritten": f"Error: {str(e)}", "error": True}

# Mock Interview State (In-memory for MVP, use DB/Redis for prod)
INTERVIEW_SESSIONS = {}

@app.post("/interview/start")
async def start_interview(resumeId: str = Form(...)):
    session_id = f"int_{len(INTERVIEW_SESSIONS)+1}"
    
    # Fetch resume text to context
    rows = get_history(resumeId)
    context = ""
    if rows:
        payload = json.loads(rows[0].payload)
        # We don't have raw text easily here unless we stored it or re-parse.
        # For MVP, let's assume we can get it or just use the parsed structure.
        # Actually, we stored rawText in VectorDB but maybe not easy to fetch here.
        # Let's just ask generic questions if text missing, or use scores.
        context = f"Resume Score: {rows[0].total}"

    q1 = "Hello! I've reviewed your resume. Tell me a bit about yourself and your background."
    INTERVIEW_SESSIONS[session_id] = {
        "resumeId": resumeId, 
        "history": [
            {"role": "system", "content": f"You are a strict but fair technical interviewer. You are interviewing a candidate based on their resume. Context: {context}. Keep questions short and focused."},
            {"role": "assistant", "content": q1}
        ]
    }
    return {"sessionId": session_id, "message": q1}

@app.post("/interview/chat")
async def chat_interview(sessionId: str = Form(...), message: str = Form(...)):
    if sessionId not in INTERVIEW_SESSIONS:
        return {"error": "Session not found"}
    
    session = INTERVIEW_SESSIONS[sessionId]
    session["history"].append({"role": "user", "content": message})
    
    try:
        llm = get_llm()
        # Convert history to LangChain format
        # System message is first
        from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
        messages = []
        for m in session["history"]:
            if m["role"] == "system": messages.append(SystemMessage(content=m["content"]))
            elif m["role"] == "user": messages.append(HumanMessage(content=m["content"]))
            elif m["role"] == "assistant": messages.append(AIMessage(content=m["content"]))
            
        response = llm.invoke(messages).content
        session["history"].append({"role": "assistant", "content": response})
        return {"message": response}
    except Exception as e:
        return {"message": "I'm having trouble connecting to the interview service right now. Let's move on.", "error": str(e)}
