from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class ParsedSection(BaseModel):
    title: str
    bullets: List[str] = []
    bars: Optional[List[Dict[str, Any]]] = None
    issues: Optional[List[str]] = None

class ParsedResume(BaseModel):
    sections: Dict[str, ParsedSection]
    rawText: str

class ScoreBreakdown(BaseModel):
    match: int
    impact: int
    clarity: int
    ats: int
    structure: int
    language: int
    total: int

class Metrics(BaseModel):
    readability: Dict[str, Any]
    keywordDensity: float
    ats: Dict[str, Any]

class ScoreResponse(BaseModel):
    scores: ScoreBreakdown
    metrics: Metrics
    suggestions: List[str]
    badges: List[str] = []

class LeaderboardRow(BaseModel):
    alias: str
    cohort: str | None = None
    total: int
    match: int
    rank: int
    resume_id: str

class UploadResponse(BaseModel):
    resumeId: str
    parse: ParsedResume
