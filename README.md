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
DELETE /documents/{document_id} → delete document, its chunks and cached answers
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
git clone https://github.com/karthikeya-kompella/KRAG---BACKEND.git krag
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
```bash
cp .env.example .env   # then fill in SECRET_KEY and OPENROUTER_API_KEY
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

## Running the Tests

The test suite runs without Postgres, Redis, ChromaDB or the embedding model:
it uses SQLite and replaces the external services with fakes.

```bash
pip install -r requirements-dev.txt
pytest -q
```

It covers registration and login, tenant isolation, admin-only routes,
upload validation, answer caching and its invalidation, and the retrieval
logic (BM25, Reciprocal Rank Fusion, chunking). GitHub Actions runs it on
every push.

Postgres and Redis for local development can be started with
`docker compose up -d`.

---

## How Hybrid Retrieval Works

```
User query
    │
    ├── Vector search (ChromaDB ANN)
    │   → finds semantically similar chunks
    │
    ├── BM25 search (rank-bm25) over all of the tenant's chunks
    │   → finds exact keyword matches (index cached per tenant,
    │     rebuilt when the tenant's chunk count changes)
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

## How Answer Caching Works

Answers are cached in Redis under a key that includes a per-tenant version:

```
krag:answer:<tenant_id>:v<version>:<sha256 of the normalised question>
```

When a document finishes processing or is deleted, the tenant's version is
incremented, so every older cached answer is simply never read again and
expires on its TTL. If Redis is unavailable, chat keeps working without the
cache.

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
| `LLM_MODEL` | OpenRouter model id (default `google/gemma-3-4b-it`) |
| `CORS_ORIGINS` | Comma-separated list of allowed frontend origins |
| `CACHE_TTL_SECONDS` | How long cached answers live (default 3600) |
| `MAX_UPLOAD_MB` | Largest accepted PDF (default 20) |

A ready-to-copy template is in `.env.example`.

---

## Roadmap

- [ ] **CRAG** — Corrective RAG: score retrieved chunks for relevance, trigger web search if confidence is low
- [ ] **Self-RAG** — LLM decides when retrieval is needed and critiques its own output
- [ ] **RAGAS evaluation** — automated scoring of faithfulness, relevance, context precision
- [ ] **Graph RAG** — knowledge graph over documents for relationship-aware retrieval
- [ ] **Multi-modal** — query across PDFs, images, and spreadsheets
- [ ] **Streaming responses** — token-by-token output
- [ ] **Fine-tuned reranker** — cross-encoder trained on domain-specific query pairs
- [x] **Answer caching** — Redis cache with per-tenant versioned invalidation
- [x] **Test suite + CI** — pytest and GitHub Actions
- [ ] **Docker deployment** — containerised API and auto-scaling Celery workers
- [ ] **AWS deployment** — production hosting with load balancing

---

## Author

**Karthikeya Kompella**
B.Tech CSE (Minor: Fintech) — VIT-AP University, 2028

Connect on LinkedIn: https://www.linkedin.com/in/karthikeyakompella/
GitHub: https://github.com/karthikeya-kompella

---

## License

MIT License — feel free to use, fork, and extend.
