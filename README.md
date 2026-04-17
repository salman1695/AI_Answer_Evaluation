# AI-Powered Automatic Answer Evaluation System

## Overview
A premium SaaS-style evaluation platform with teacher/student roles, AI semantic scoring, rubric-based scoring, analytics, and CSV export.

## Run locally
1. Start backend:
   ```bash
   cd server
   npm install
   npm run dev
   ```
2. Start client:
   ```bash
   cd client
   npm install
   npm run dev
   ```
3. Start AI service (in Python environment):
   ```bash
   cd ai-service
   python -m venv venv
   venv\\Scripts\\activate
   pip install -r requirements.txt
   uvicorn main:app --reload --port 8000
   ```

## API endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET/POST /api/questions`
- `POST /api/submissions`

## Features
- Teacher question creation with rubric weights
- Student answer submission with image upload
- AI semantic evaluation (transformer or TF-IDF fallback)
- Score analytics chart and CSV export
- Integration tests with Jest + Supertest

## Production Notes
1. Run a real MongoDB and set `MONGO_URI` in `server/.env` (example: `mongodb://localhost:27017/ai-answer-eval`).
2. Set `JWT_SECRET` in `server/.env` to a secure random string.
3. Set `AI_SERVICE_URL` in `server/.env` to your Python AI service endpoint (default `http://localhost:8000/evaluate`).
4. In production, remove `USE_IN_MEMORY_DB` or set to `false`.

### Production run (dev-style)
```bash
# Start AI service first
cd ai-service
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Start backend
cd ../server
npm install
npm start

# Start frontend
cd ../client
npm install
npm run dev
```

### Dev quick run (no local Mongo required)
```bash
cd server
set USE_IN_MEMORY_DB=true
npm run dev
cd ../client
npm run dev
```

## Tests
Run backend tests:
```bash
cd server
npm test -- --runInBand --testTimeout=120000
```
