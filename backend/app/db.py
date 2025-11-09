from sqlmodel import SQLModel, Field, create_engine, Session, select
from typing import Optional
import os

DB_URL = os.getenv("DB_URL", "sqlite:///data/app.db")
connect_args = {"check_same_thread": False} if DB_URL.startswith("sqlite") else {}
engine = create_engine(DB_URL, echo=False, connect_args=connect_args)

class ScoreEntry(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    alias: str
    role: str = "General"
    cohort: str = "global"
    total: int
    match: int
    resume_id: str

class Version(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    resume_id: str
    total: int
    payload: str  # JSON string
    created_at: str

def init_db():
    SQLModel.metadata.create_all(engine)

def add_score(entry: ScoreEntry):
    with Session(engine) as s:
        s.add(entry); s.commit()

def get_leaderboard(limit: int = 20):
    with Session(engine) as s:
        rows = s.exec(select(ScoreEntry).order_by(ScoreEntry.total.desc()).limit(limit)).all()
        return rows

def add_version(v: Version):
    with Session(engine) as s:
        s.add(v); s.commit()

def get_history(resume_id: str):
    with Session(engine) as s:
        rows = s.exec(select(Version).where(Version.resume_id == resume_id).order_by(Version.id.desc())).all()
        return rows
