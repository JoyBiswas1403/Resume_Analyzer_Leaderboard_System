import os
from celery import Celery
from .agents.judge import get_judge_chain
from .models import ScoreBreakdown, Metrics
from .db import add_score, ScoreEntry, add_version, Version, assign_badge
import json
from datetime import datetime

# Configure Celery
celery = Celery(__name__)
celery.conf.broker_url = os.environ.get("CELERY_BROKER_URL", "redis://localhost:6379/0")
celery.conf.result_backend = os.environ.get("CELERY_RESULT_BACKEND", "redis://localhost:6379/0")

@celery.task(name="process_resume_task")
def process_resume_task(resume_id: str, raw_text: str, jd_text: str, alias: str, cohort: str, user_id: str = ""):
    """
    Background task to score resume using AI.
    """
    print(f"Processing resume {resume_id} for {alias}")
    
    try:
        # AI Scoring
        judge = get_judge_chain()
        result = judge.invoke({"resume_text": raw_text, "jd_text": jd_text})
        
        s_data = result.get("scores", {})
        scores = ScoreBreakdown(
            match=s_data.get("match", 0),
            impact=s_data.get("impact", 0),
            clarity=s_data.get("clarity", 0),
            structure=s_data.get("structure", 0),
            ats=70, 
            language=80,
            total=s_data.get("total", 0)
        )
        suggestions = result.get("suggestions", [])
        
        # Metrics
        metrics = Metrics(
            readability={"avgSentenceLen": 15, "grade": 10, "passivePct": 10},
            keywordDensity=0,
            ats={"tables": False, "columns": False, "fontsOk": True, "linksOk": True}
        )
        
        # Gamification: Assign Badges
        if user_id:
            assign_badge(user_id, "First Scan")
            if scores.total >= 90:
                assign_badge(user_id, "Resume Guru")

        # Save to DB
        v = Version(
            resume_id=resume_id, 
            total=scores.total, 
            payload=json.dumps({"scores":scores.model_dump(),"metrics":metrics.model_dump()}), 
            created_at=datetime.utcnow().isoformat()
        )
        add_version(v)
        add_score(ScoreEntry(alias=alias, user_id=user_id, role="General", cohort=cohort, total=scores.total, match=scores.match, resume_id=resume_id, created_at=datetime.utcnow().isoformat()))
        
        # Get earned badges
        from .db import get_user_badges
        badges = []
        if user_id:
            badges = [b.name for b in get_user_badges(user_id)]

        return {
            "status": "completed",
            "scores": scores.model_dump(),
            "metrics": metrics.model_dump(),
            "suggestions": suggestions,
            "badges": badges
        }
        
    except Exception as e:
        print(f"Task failed: {e}")
        return {"status": "failed", "error": str(e)}
