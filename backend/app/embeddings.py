from typing import List, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Lightweight embeddings via TF-IDF (pluggable: swap with sentence-transformers + pgvector later)
_vectorizer = TfidfVectorizer(max_features=5000, ngram_range=(1,2))

def embed_and_sim(a: str, b: str) -> float:
    try:
        X = _vectorizer.fit_transform([a or "", b or ""])
        sim = cosine_similarity(X[0], X[1])[0,0]
        return float(sim)
    except Exception:
        return 0.0
