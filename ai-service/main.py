from fastapi import FastAPI
from pydantic import BaseModel
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

MODEL = None

try:
    from sentence_transformers import SentenceTransformer
except ImportError:
    SentenceTransformer = None

app = FastAPI(title='AI Answer Evaluation Service')

class EvaluateRequest(BaseModel):
    student_answer: str
    model_answer: str

class EvaluateResponse(BaseModel):
    score: float
    feedback: str

@app.on_event('startup')
def startup_event():
    global MODEL
    if SentenceTransformer:
        try:
            MODEL = SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2')
            print('Loaded embedding model: sentence-transformers/all-MiniLM-L6-v2')
        except Exception as e:
            print('Failed to load transformer model:', e)
            MODEL = None
    else:
        print('Sentence-transformers not installed; using TF-IDF fallback')


def _semantic_score(student: str, model: str) -> float:
    student = student.strip()
    model = model.strip()
    if not student or not model:
        return 0.0

    if MODEL:
        try:
            embeddings = MODEL.encode([student, model])
            sim = cosine_similarity([embeddings[0]], [embeddings[1]])[0][0]
            return float(np.clip(sim, 0.0, 1.0))
        except Exception as e:
            print('Embedding evaluation failed:', e)

    # fallback TF-IDF semantic proxy
    vectorizer = TfidfVectorizer(stop_words='english')
    vectors = vectorizer.fit_transform([student, model])
    if vectors.shape[1] == 0:
        return 0.0
    sim = cosine_similarity(vectors[0], vectors[1])[0][0]
    return float(np.clip(sim, 0.0, 1.0))


def _generate_feedback(score: float) -> str:
    if score > 0.85:
        return 'Excellent answer: key concepts are aligned and explained clearly.'
    if score > 0.65:
        return 'Good attempt: include some missing concepts and improve structure.'
    if score > 0.45:
        return 'Partial match: add more relevant details and core points.'
    return 'Weak match: recheck key concepts and rewrite with concise structure.'


@app.post('/evaluate', response_model=EvaluateResponse)
def evaluate_answer(payload: EvaluateRequest):
    student = (payload.student_answer or '').strip()
    model = (payload.model_answer or '').strip()

    if not student or not model:
        return {'score': 0.0, 'feedback': 'Student answer or model answer is missing.'}

    similarity = _semantic_score(student, model)
    score = round(similarity * 100, 2)
    feedback = _generate_feedback(similarity)

    if score <= 5:
        feedback = 'No match detected. Include key ideas from the model answer and improve structure.'

    return {'score': score, 'feedback': feedback}
