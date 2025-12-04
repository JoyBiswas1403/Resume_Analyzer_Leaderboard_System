import pytest
from app.rag import calculate_similarity, add_resume_to_vector_db, query_similar_resumes

def test_rag_flow():
    # 1. Add a resume
    resume_id = "test_resume_123"
    text = "Experienced Python developer with 5 years of experience in Django and FastAPI."
    metadata = {"alias": "Test User", "cohort": "global"}
    
    add_resume_to_vector_db(resume_id, text, metadata)
    
    # 2. Query similar resumes
    jd = "Looking for a Python backend engineer with FastAPI skills."
    results = query_similar_resumes(jd, n_results=1)
    
    assert len(results['ids'][0]) > 0
    assert results['ids'][0][0] == resume_id
    
    # 3. Calculate similarity
    score = calculate_similarity(text, jd)
    assert score > 50 # Should be high match
    assert score <= 100
