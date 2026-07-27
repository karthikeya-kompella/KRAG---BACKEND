# KRAG — Multi-Tenant RAG SaaS Platform

A production-grade Retrieval-Augmented Generation (RAG) SaaS backend that allows companies to upload internal documents and let their employees query them instantly using hybrid retrieval — all with complete tenant isolation.

Built from scratch over two months as a deep dive into backend engineering, async processing, vector databases, and AI retrieval systems.

---

## What This Is

KRAG lets multiple companies (tenants) use the same platform while keeping their data completely separate. Company A's employees can never see Company B's documents — enforced at both the database and vector store level.

**The flow:**
1. Admin uploads a PDF
2. Celery processes it in the background — chunks, embeds, stores in ChromaDB
3. Employees ask questions in natural language
4. Hybrid retrieval (BM25 + vector search) finds the most relevant chunks
5. LLM generates a grounded answer with sources cited

---

## Project Structure

```
projects/
├── krag/               ← Backend (FastAPI)
└── krag-frontend/      ← Frontend (React + Tailwind)
```

---

## Tech Stack

### Backend (`krag/`)
| Layer | Technology |
|---|---|
| Web framework | FastAPI |
| Database | PostgreSQL + SQLAlchemy |
| Auth | JWT (PyJWT) + bcrypt |
| Background tasks | Celery |
| Message broker | Redis |
| Vector store | ChromaDB |
| Embeddings | Sentence Transformers (all-MiniLM-L6-v2) |
| Keyword search | BM25 (rank-bm25) |
| Result merging | Reciprocal Rank Fusion |
| LLM | OpenRouter (Google Gemma 3) |
| PDF parsing | pdfplumber |

### Frontend (`krag-frontend/`)
| Layer | Technology |
|---|---|
| Framework | React + Vite |
| Styling | Tailwind CSS |
| HTTP | Fetch API |
| Auth | JWT stored in localStorage |

---

## Architecture

```
┌─────────────────────────────────────────────┐
│                  Frontend                    │
│         React app on localhost:3000          │
└──────────────────┬──────────────────────────┘
                   │ HTTP + JWT
┌──────────────────▼──────────────────────────┐
│              FastAPI Backend                 │
│  /auth  /documents  /chat  /users            │
│         localhost:8000                       │
└────┬──────────────┬──────────────┬───────────┘
     │              │              │
┌────▼────┐  ┌──────▼──────┐  ┌───▼──────────┐
│PostgreSQL│  │    Redis     │  │   ChromaDB   │
│ tenants  │  │  cache +     │  │  embeddings  │
│ users    │  │  task queue  │  │  per tenant  │
│ documents│  └──────┬───────┘  └─────────────┘
└──────────┘         │
              ┌──────▼───────┐
              │    Celery    │
              │ worker task  │
              │ chunk+embed  │
              └──────────────┘
```

---

## API Endpoints

### Auth
```
POST /auth/register    → create tenant + admin account, returns JWT
POST /auth/login       → verify credentials, returns JWT
```

### Documents (admin only)
```
POST /documents/upload          → upload PDF, triggers background processing
GET  /documents/                → list all documents for this tenant
GET  /documents/{document_id}   → get single document status
```

### Chat (all users)
```
POST /chat/query    → RAG query, returns answer + sources
```

### Users (admin only)
```
POST  /users/invite                    → invite employee
GET   /users/                          → list all users in tenant
PATCH /users/{user_id}/deactivate      → deactivate user
PATCH /users/{user_id}/role            → change user role
```

---

## Getting Started

### Prerequisites

- Python 3.11+
- PostgreSQL running locally
- Redis running locally
- Node.js 18+ (for frontend)

---

### Backend Setup (`krag/`)

**1. Clone and navigate:**
```bash
git clone https://github.com/YOUR_USERNAME/krag.git
cd krag
```

**2. Create virtual environment:**
```bash
python -m venv venv

# Windows
venv\Scripts\activate

# Mac/Linux
source venv/bin/activate
```

**3. Install dependencies:**
```bash
pip install -r requirements.txt
```

**4. Create PostgreSQL database:**
```bash
psql -U postgres
CREATE DATABASE krag;
\q
```

**5. Create `.env` file:**
```env
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/krag
SECRET_KEY=your_secret_key_here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REDIS_URL=redis://localhost:6379
OPENROUTER_API_KEY=your_openrouter_key_here
```

Get a free OpenRouter API key at https://openrouter.ai

**6. Start FastAPI server:**
```bash
uvicorn main:app --reload
```

API will be live at `http://127.0.0.1:8000`
Interactive docs at `http://127.0.0.1:8000/docs`

**7. Start Celery worker (new terminal):**
```bash
venv\Scripts\activate
celery -A worker.tasks:celery_app worker --loglevel=info --pool=solo
```

---

### Frontend Setup (`krag-frontend/`)

**1. Navigate to frontend:**
```bash
cd krag-frontend
```

**2. Install dependencies:**
```bash
npm install
```

**3. Create `.env.local`:**
```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

**4. Start dev server:**
```bash
npm start
```

Frontend will be live at `http://localhost:3000`

---

### Running Everything Together

You need 4 things running simultaneously:

| Terminal | Command | Purpose |
|---|---|---|
| 1 | `uvicorn main:app --reload` | FastAPI backend |
| 2 | `celery -A worker.tasks:celery_app worker --loglevel=info --pool=solo` | Background processing |
| 3 | Redis server | Message broker + cache |
| 4 | `npm start` (in krag-frontend/) | React frontend |

---

## How Tenant Isolation Works

Every table that holds sensitive data has a `tenant_id` column:

```python
# Every query is filtered by the current user's tenant
documents = db.query(Document).filter(
    Document.tenant_id == current_user.tenant_id
).all()
```

In ChromaDB, every chunk is stored with tenant metadata:

```python
metadatas = [{"tenant_id": str(tenant_id), ...}]

# Search is always scoped to one tenant
results = collection.query(
    query_embeddings=[query_embedding],
    where={"tenant_id": str(tenant_id)}
)
```

Company A can never access Company B's data — not by accident, not by guessing document IDs.

---

## How Hybrid Retrieval Works

```
User query
    │
    ├── Vector search (ChromaDB ANN)
    │   → finds semantically similar chunks
    │
    ├── BM25 search (rank-bm25)
    │   → finds exact keyword matches
    │
    └── Reciprocal Rank Fusion
        → merges both ranked lists
        → score = Σ 1/(k + rank)
        → top 5 chunks selected
            │
            └── LLM prompt with context
                → grounded answer + sources
```

---

## How Document Processing Works

```
Upload PDF
    │
    ├── FastAPI saves file to /uploads
    ├── Creates DB record (status=pending)
    └── Returns immediately to user
            │
            └── Celery picks up task
                    │
                    ├── Extract text (pdfplumber)
                    ├── Split into 400-word chunks
                    │   with 50-word overlap
                    ├── Generate embeddings
                    │   (all-MiniLM-L6-v2)
                    ├── Store in ChromaDB
                    │   with tenant_id metadata
                    └── Update status → ready
```

---

## Environment Variables Reference

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | JWT signing secret (keep private) |
| `ALGORITHM` | JWT algorithm (HS256) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime in minutes |
| `REDIS_URL` | Redis connection string |
| `OPENROUTER_API_KEY` | OpenRouter API key for LLM |

---

## Roadmap

- [ ] **CRAG** — Corrective RAG: score retrieved chunks for relevance, trigger web search if confidence is low
- [ ] **Self-RAG** — LLM decides when retrieval is needed and critiques its own output
- [ ] **RAGAS evaluation** — automated scoring of faithfulness, relevance, context precision
- [ ] **Graph RAG** — knowledge graph over documents for relationship-aware retrieval
- [ ] **Multi-modal** — query across PDFs, images, and spreadsheets
- [ ] **Streaming responses** — token-by-token output
- [ ] **Fine-tuned reranker** — cross-encoder trained on domain-specific query pairs
- [ ] **Docker deployment** — full docker-compose with auto-scaling Celery workers
- [ ] **AWS deployment** — production hosting with load balancing

---

## Author

**Karthikeya Kompella**
B.Tech CSE (Minor: Fintech) — VIT-AP University, 2028

Connect on LinkedIn: https://www.linkedin.com/in/karthikeyakompella/
GitHub: https://github.com/karthikeya5258044

---

## License

MIT License — feel free to use, fork, and extend.
