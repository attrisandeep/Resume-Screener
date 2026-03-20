# Resume Screener

AI-powered resume screening system with:
- Single resume analysis (match score, strengths, gaps, insights)
- Multi-resume ranking against one job description
- RAG-powered chat grounded on retrieved resume chunks

## Tech Stack (Assessment-aligned)
- Backend: Node.js 18+, Express, TypeScript
- Frontend: React 18, TypeScript, Vite (Lovable-generated UI)
- LLM: Groq API (LLaMA via OpenAI-compatible client)
- Vector DB: Pinecone
- Parsing: `pdf-parse` + TXT support

## Repository Structure
- `backend/` — API, scoring logic, RAG retrieval + chat
- `frontend/match-maker-ai-main/` — main UI app
- `samples/` — test resumes and job descriptions

---

## Deliverable 1: Source Code in Private GitHub Repo

Target repo: `https://github.com/attrisandeep/Resume-Screener`

### A) Initialize and connect local project (run once)
```bash
cd "c:/Users/Arjun/Sandeep LTI"
git init
git branch -M main
git remote add origin https://github.com/attrisandeep/Resume-Screener.git
```

If remote already exists:
```bash
git remote set-url origin https://github.com/attrisandeep/Resume-Screener.git
```

### B) Push code to GitHub
```bash
git add .
git commit -m "Initial Resume Screener submission"
git push -u origin main
```

### C) Make repo private on GitHub
GitHub → `Settings` → `General` → `Danger Zone` → `Change repository visibility` → `Make private`.

---

## Deliverable 2: Documentation (Setup + API + Architecture)

### Prerequisites
- Node.js 18+
- npm
- Pinecone account + index
- Groq API key

### Environment Configuration

#### Backend (`backend/.env`)
```env
PORT=4000
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.1-8b-instant
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_INDEX=resume-screening-index
FRONTEND_ORIGIN=http://localhost:8080,http://localhost:8081,http://localhost:5173
```

Pinecone index requirements:
- Dimensions: `256`
- Metric: `cosine`

#### Frontend (`frontend/match-maker-ai-main/.env`)
```env
VITE_API_URL=http://localhost:4000
```

### Run Locally

#### 1) Backend
```bash
cd backend
npm install
npm run dev
```
Runs on: `http://localhost:4000`

#### 2) Frontend
```bash
cd frontend/match-maker-ai-main
npm install
npm run dev
```
Runs on: usually `http://localhost:8080` (or next free port)

### Build Commands
```bash
cd backend
npm run build

cd ../frontend/match-maker-ai-main
npm run build
```

### API Documentation

#### `GET /api/health`
Response:
```json
{ "ok": true }
```

#### `POST /api/upload`
Single resume analysis.

Form-data fields:
- `resume` (file: PDF/TXT)
- `jobDescription` (file: PDF/TXT)

Response:
```json
{
  "sessionId": "uuid",
  "resumeFileName": "resume_1_fullstack.txt",
  "matchScore": 92,
  "strengths": ["react experience"],
  "gaps": ["kubernetes"],
  "keyInsights": ["Matched 5 out of 6 required skills"],
  "resumeHighlights": {
    "skills": ["react", "node", "postgresql"],
    "experienceYears": 5,
    "education": ["B.S. Computer Science, SUNY Buffalo"],
    "summary": "..."
  }
}
```

#### `POST /api/rank`
Multi-resume ranking against one JD.

Form-data fields:
- `resumes` (2 to 10 files, each PDF/TXT)
- `jobDescription` (1 file, PDF/TXT)

Response:
```json
{
  "totalCandidates": 3,
  "jobDescriptionName": "jd_1_senior_fullstack.txt",
  "rankedCandidates": [
    {
      "rank": 1,
      "sessionId": "uuid",
      "resumeFileName": "resume_1_fullstack.txt",
      "matchScore": 92,
      "strengths": ["..."],
      "gaps": ["..."],
      "keyInsights": ["..."],
      "resumeHighlights": {
        "skills": ["..."],
        "experienceYears": 5,
        "education": ["..."],
        "summary": "..."
      }
    }
  ]
}
```

#### `POST /api/chat`
Context-aware candidate Q&A.

Request:
```json
{
  "sessionId": "uuid-from-upload-or-rank",
  "question": "Does this candidate have React and PostgreSQL experience?"
}
```

Response:
```json
{
  "answer": "Yes ...",
  "contextSnippets": ["..."]
}
```

---

## Architecture Overview

```mermaid
flowchart TD
  A[Upload Resume(s) + JD] --> B[Parse PDF/TXT]
  B --> C[Chunk Resume Text]
  C --> D[Create Embeddings]
  D --> E[Store in Pinecone Namespace per Candidate]
  A --> F[Skill/Experience Match Scoring]
  F --> G[Single Analysis or Ranked Candidates]
  H[Chat Question] --> I[Embed Question]
  I --> J[Vector Search in Candidate Namespace]
  J --> K[Retrieve Top Resume Chunks]
  K --> L[Groq LLM with Context + Conversation History]
  L --> M[Grounded Answer + Snippets]
```

```mermaid
sequenceDiagram
  participant UI as Frontend (React)
  participant API as Backend (Express)
  participant VDB as Pinecone
  participant LLM as Groq LLaMA

  UI->>API: POST /api/rank (resumes[], jobDescription)
  API->>VDB: upsert candidate resume chunk vectors
  API-->>UI: rankedCandidates[]
  UI->>API: POST /api/chat (sessionId, question)
  API->>VDB: query topK chunks by question embedding
  API->>LLM: question + retrieved chunks + history
  LLM-->>API: answer
  API-->>UI: answer + contextSnippets
```

---

## Deliverable 3: Sample Files (Included)

Resumes (3):
- `samples/resumes/resume_1_fullstack.txt`
- `samples/resumes/resume_2_backend.txt`
- `samples/resumes/resume_3_junior.txt`

Job Descriptions (2):
- `samples/job-descriptions/jd_1_senior_fullstack.txt`
- `samples/job-descriptions/jd_2_backend_lead.txt`

---

## Submission Checklist
- [x] Complete backend + frontend source code
- [x] Private GitHub repo target configured
- [x] README with setup, API docs, and architecture diagrams
- [x] 2–3 sample resumes + job descriptions
