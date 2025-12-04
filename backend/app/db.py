from sqlmodel import SQLModel, Field, create_engine, Session, select
from typing import Optional
import os

DB_URL = os.getenv("DB_URL", "sqlite:///data/app.db")
connect_args = {"check_same_thread": False} if DB_URL.startswith("sqlite") else {}
engine = create_engine(DB_URL, echo=False, connect_args=connect_args)

class ScoreEntry(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True) # Clerk User ID
    alias: str
    role: str = "General"
    cohort: str = "global"
    total: int
    match: int
    resume_id: str
    created_at: str
    is_public: bool = False

class Comment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    resume_id: str = Field(index=True)
    user_id: str
    user_alias: str
    text: str
    created_at: str

class League(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str # e.g. "Gold", "Silver"
    min_score: int
    max_score: int

class Badge(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    description: str
    icon: str # emoji or url
    condition: str # e.g. "score > 90"

class UserBadge(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str
    badge_id: int
    earned_at: str

class Version(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    resume_id: str
    total: int
    payload: str  # JSON string
    created_at: str

def init_db():
    SQLModel.metadata.create_all(engine)
    # Seed Leagues and Badges if empty
    with Session(engine) as s:
        if not s.exec(select(League)).first():
            s.add(League(name="Bronze", min_score=0, max_score=60))
            s.add(League(name="Silver", min_score=61, max_score=85))
            s.add(League(name="Gold", min_score=86, max_score=100))
            s.commit()
        if not s.exec(select(Badge)).first():
            s.add(Badge(name="First Scan", description="Scanned your first resume", icon="🚀", condition="count > 0"))
            s.add(Badge(name="Resume Guru", description="Scored 90+", icon="🏆", condition="score >= 90"))
            s.commit()

def add_score(entry: ScoreEntry):
    with Session(engine) as s:
        s.add(entry); s.commit()

def get_leaderboard(limit: int = 20, min_score: int = 0, max_score: int = 100):
    with Session(engine) as s:
        statement = select(ScoreEntry).where(ScoreEntry.total >= min_score, ScoreEntry.total <= max_score).order_by(ScoreEntry.total.desc()).limit(limit)
        rows = s.exec(statement).all()
        return rows

def assign_badge(user_id: str, badge_name: str):
    with Session(engine) as s:
        badge = s.exec(select(Badge).where(Badge.name == badge_name)).first()
        if badge:
            # Check if already exists
            existing = s.exec(select(UserBadge).where(UserBadge.user_id == user_id, UserBadge.badge_id == badge.id)).first()
            if not existing:
                from datetime import datetime
                s.add(UserBadge(user_id=user_id, badge_id=badge.id, earned_at=datetime.utcnow().isoformat()))
                s.commit()

def get_user_badges(user_id: str):
    with Session(engine) as s:
        # Join UserBadge and Badge
        statement = select(Badge).join(UserBadge).where(UserBadge.user_id == user_id)
        return s.exec(statement).all()

def add_comment(c: Comment):
    with Session(engine) as s:
        s.add(c); s.commit()

def get_comments(resume_id: str):
    with Session(engine) as s:
        return s.exec(select(Comment).where(Comment.resume_id == resume_id).order_by(Comment.id.desc())).all()

def toggle_visibility(resume_id: str, public: bool):
    with Session(engine) as s:
        entry = s.exec(select(ScoreEntry).where(ScoreEntry.resume_id == resume_id)).first()
        if entry:
            entry.is_public = public
            s.add(entry); s.commit()

def get_user_resumes(user_id: str):
    with Session(engine) as s:
        return s.exec(select(ScoreEntry).where(ScoreEntry.user_id == user_id).order_by(ScoreEntry.created_at.desc())).all()

def add_version(v: Version):
    with Session(engine) as s:
        s.add(v); s.commit()

def get_history(resume_id: str):
    with Session(engine) as s:
        rows = s.exec(select(Version).where(Version.resume_id == resume_id).order_by(Version.id.desc())).all()
        return rows
