import chromadb
from sentence_transformers import SentenceTransformer
import os

# Initialize ChromaDB (Persistent)
chroma_client = chromadb.PersistentClient(path="/app/data/chroma_db")
collection = chroma_client.get_or_create_collection(name="resumes")

# Initialize Embedding Model (Small & Fast)
model = SentenceTransformer('all-MiniLM-L6-v2')

def add_resume_to_vector_db(resume_id: str, text: str, metadata: dict):
    """
    Embeds and stores resume text in ChromaDB.
    """
    embedding = model.encode(text).tolist()
    collection.add(
        documents=[text],
        metadatas=[metadata],
        ids=[resume_id],
        embeddings=[embedding]
    )

def query_similar_resumes(jd_text: str, n_results: int = 5):
    """
    Finds resumes matching the JD.
    """
    query_embedding = model.encode(jd_text).tolist()
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=n_results
    )
    return results

def calculate_similarity(resume_text: str, jd_text: str) -> float:
    """
    Calculates semantic similarity between resume and JD (0-100).
    """
    emb1 = model.encode(resume_text)
    emb2 = model.encode(jd_text)
    
    # Cosine Similarity
    from sklearn.metrics.pairwise import cosine_similarity
    similarity = cosine_similarity([emb1], [emb2])[0][0]
    return float(similarity * 100)
