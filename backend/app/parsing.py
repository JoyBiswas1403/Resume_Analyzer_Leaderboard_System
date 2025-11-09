import fitz  # PyMuPDF
from docx import Document
import io
from typing import Dict, Any
from .models import ParsedResume, ParsedSection

def _pdf_to_text(data: bytes) -> str:
    with fitz.open(stream=data, filetype='pdf') as doc:
        return "\n".join(page.get_text("text") for page in doc)

def _docx_to_text(data: bytes) -> str:
    bio = io.BytesIO(data)
    d = Document(bio)
    return "\n".join(p.text for p in d.paragraphs)

def parse_resume(filename: str, data: bytes) -> ParsedResume:
    text = ""
    if filename.lower().endswith(".pdf"):
        text = _pdf_to_text(data)
    elif filename.lower().endswith(".docx"):
        text = _docx_to_text(data)
    else:
        # fallback: treat as plain text
        text = data.decode("utf-8", errors="replace")

    # naive section extraction (MVP)
    def grab(section_name: str):
        lines = [l.strip() for l in text.splitlines() if l.strip()]
        # pick top 5 lines containing the section keyword as placeholder
        bullets = [l for l in lines if section_name.lower() in l.lower()][:5] or lines[:5]
        return ParsedSection(title=section_name, bullets=bullets, bars=[], issues=[])

    sections = {
        "experience": grab("experience"),
        "skills": grab("skills"),
        "education": grab("education"),
        "summary": grab("summary")
    }

    return ParsedResume(sections=sections, rawText=text)
