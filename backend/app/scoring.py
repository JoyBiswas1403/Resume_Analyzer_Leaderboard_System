from .models import ScoreBreakdown, Metrics
import math, re
import textstat

def compute_keyword_density(text: str) -> float:
    words = re.findall(r"[A-Za-z0-9]+", text.lower())
    if not words: return 0.0
    counts = {}
    for w in words:
        counts[w] = counts.get(w,0)+1
    top = max(counts.values()) if counts else 0
    return round(100.0 * top / max(len(words),1), 2)

def score_resume(parsed_text: str) -> (ScoreBreakdown, Metrics, list):
    # Simple, deterministic rubric with weights (extend as needed)
    readability_grade = max(6, min(14, int(round(textstat.flesch_kincaid_grade(parsed_text) or 10))))
    avg_sentence_len = int(round(textstat.avg_sentence_length(parsed_text) or 12))
    passive_pct = int(round(100 - textstat.text_standard(parsed_text, float_output=True) if hasattr(textstat,'text_standard') else 20))

    match = 70 if re.search(r"(python|machine learning|sql|javascript)", parsed_text, re.I) else 50
    impact = 20 + min(30, parsed_text.count("%")*5 + parsed_text.count("$")*2 + len(re.findall(r"\b\d+\b", parsed_text)))
    clarity = 60 if avg_sentence_len < 22 else 45
    ats = 70  # optimistic default for MVP
    structure = 60  # MVP
    language = 65 if readability_grade <= 11 else 50

    # clamp
    subscores = [match, impact, clarity, ats, structure, language]
    subscores = [max(0, min(100, s)) for s in subscores]
    weights = [0.30, 0.25, 0.15, 0.15, 0.10, 0.05]
    total = int(round(sum(s*w for s,w in zip(subscores, weights))))

    metrics = Metrics(
        readability={"avgSentenceLen": avg_sentence_len, "grade": readability_grade, "passivePct": passive_pct},
        keywordDensity=compute_keyword_density(parsed_text),
        ats={"tables": False, "columns": False, "fontsOk": True, "linksOk": True}
    )

    suggestions = []
    if impact < 50: suggestions.append("Add quantifiable outcomes (%, #, $) to your bullets.")
    if clarity < 55: suggestions.append("Shorten sentences to improve clarity.")
    if language < 60: suggestions.append("Simplify wording to ~10–11th grade reading level.")
    return (
        ScoreBreakdown(match=subscores[0], impact=subscores[1], clarity=subscores[2],
                       ats=subscores[3], structure=subscores[4], language=subscores[5], total=total),
        metrics,
        suggestions
    )


def _bow(text: str):
    tokens = re.findall(r"[a-z0-9]+", (text or "").lower())
    d = {}
    for t in tokens:
        d[t] = d.get(t,0)+1
    return d

def _cosine(a: dict, b: dict):
    if not a or not b: return 0.0
    common = set(a.keys()) & set(b.keys())
    num = sum(a[k]*b[k] for k in common)
    na = math.sqrt(sum(v*v for v in a.values()))
    nb = math.sqrt(sum(v*v for v in b.values()))
    if na*nb == 0: return 0.0
    return num/(na*nb)

def jd_match(resume_text: str, jd_text: str) -> dict:
    # Simple BOW cosine + keyword coverage
    bow_r = _bow(resume_text)
    bow_j = _bow(jd_text)
    cos = _cosine(bow_r, bow_j)
    # keyword list: top 20 frequent JD tokens (>=3 chars)
    candidates = sorted([k for k,v in bow_j.items() if len(k) > 2], key=lambda k: -bow_j[k])[:20]
    covered = [k for k in candidates if k in bow_r]
    missing = [k for k in candidates if k not in bow_r]
    score = int(round(min(100, max(0, cos*100))))
    return {"score": score, "covered": covered, "missing": missing}


def anti_cheat(text: str) -> dict:
    t = (text or "").lower()
    tokens = re.findall(r"[a-z0-9]+", t)
    unique = len(set(tokens))
    total = max(len(tokens), 1)
    repetitiveness = 1.0 - unique/total  # 0..1
    long_text_penalty = 1 if total > 1200 else 0
    stuffing = 0
    for kw in ["python","java","c++","react","sql","aws","ai","ml","data"]:
        c = t.count(kw)
        if c > 20: stuffing += 1
    invisible = 1 if re.search(r"#ffffff|white-on-white|font-size: ?1px", t) else 0
    return {
        "repetitiveness": round(repetitiveness,3),
        "long_text_penalty": long_text_penalty,
        "stuffing_flags": stuffing,
        "invisible_text": invisible
    }
