# KRAG — Multi-Tenant RAG Platform (Backend)

A SaaS backend that lets companies upload their internal PDFs and lets their
employees ask questions in plain language, getting answers **with sources** —
with every company's data fully isolated from every other's.

Frontend: [KRAG---OCEAN-OF-KNOWLEDGE-](https://github.com/karthikeya-kompella/KRAG---OCEAN-OF-KNOWLEDGE-)

---

## Features

- **Multi-tenancy** — each company is a tenant; every query is scoped by `tenant_id`
  in PostgreSQL *and* in the vector store, and other tenants' documents return 404
- **Roles** — admins upload documents and manage users; employees chat
- **Asynchronous ingestion** — uploads return immediately; a Celery worker
  extracts, chunks, embeds and indexes the PDF
- **Hybrid retrieval** — semantic search (ChromaDB) + BM25 keyword search over the
  tenant's whole corpus, merged with Reciprocal Rank Fusion
- **Grounded answers** — the LLM answers only from retrieved chunks and cites them
- **Answer cache** — Redis, invalidated per tenant whenever its documents change
- **Hardened uploads** — PDF signature check, size limit, path-traversal-safe filenames
- **Tested** — 26 pytest tests and GitHub Actions CI

## Architecture

```
React frontend
      │  JWT
      ▼
FastAPI ── /auth  /users  /documents  /chat
  │            │                │
  │            │ enqueue        │ hybrid search + LLM
  ▼            ▼                ▼
PostgreSQL   Redis ──► Celery worker ──► ChromaDB
tenants,     broker,   extract → chunk    vectors with
users,       answer    → embed → upsert   tenant metadata
documents    cache
```

## How It Works

**Document ingestion**

1. Admin uploads a PDF → validated, saved, row created with status `pending`
2. Celery worker extracts text (pdfplumber) and splits it into 400-word chunks
   with 50-word overlap
3. Chunks are embedded (`all-MiniLM-L6-v2`) and **upserted** into ChromaDB with
   deterministic ids and tenant metadata — retries never create duplicates
4. Status becomes `ready` (or `failed`, e.g. for scanned PDFs with no text layer)
   and the tenant's cache version is bumped

**Answering a question**

1. Look up the answer cache for this tenant
2. Vector search (top 10) and BM25 over all of the tenant's chunks (top 10)
3. Reciprocal Rank Fusion: each chunk scores Σ 1 / (60 + rank) across both lists; top 5 kept
4. The LLM (via OpenRouter) answers from the numbered chunks and cites them
5. Answer and sources are cached and returned

**Cache invalidation**

Keys include a per-tenant version, `krag:answer:<tenant>:v<version>:<sha256(question)>`.
Uploading or deleting a document increments the version, so stale answers are
never read again and simply expire. If Redis is down, chat keeps working uncached.

## API

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/auth/register` | public | Create a company and its first admin; returns a JWT |
| `POST` | `/auth/login` | public | Sign in; returns a JWT |
| `POST` | `/documents/upload` | admin | Upload a PDF for background processing |
| `GET` | `/documents/` | member | List the tenant's documents and their status |
| `GET` | `/documents/{id}` | member | One document's status |
| `DELETE` | `/documents/{id}` | admin | Delete a document, its chunks and cached answers |
| `POST` | `/chat/query` | member | Ask a question → `{answer, sources, cached}` |
| `POST` | `/users/invite` | admin | Add an employee or admin |
| `GET` | `/users/` | admin | List users in the tenant |
| `PATCH` | `/users/{id}/deactivate` | admin | Deactivate a user (takes effect immediately) |
| `PATCH` | `/users/{id}/role` | admin | Change a user's role |

Interactive docs: http://127.0.0.1:8000/docs

## Tech Stack

| Layer | Technology |
|---|---|
| API | FastAPI, Pydantic v2 |
| Database | PostgreSQL, SQLAlchemy |
| Auth | JWT (PyJWT), bcrypt |
| Background jobs | Celery with Redis broker |
| Vector store | ChromaDB |
| Embeddings | sentence-transformers `all-MiniLM-L6-v2` |
| Keyword search | BM25 (`rank-bm25`) |
| LLM | OpenRouter (default `google/gemma-3-4b-it`) |
| Cache | Redis |
| PDF parsing | pdfplumber |
| Testing / CI | pytest, GitHub Actions |

## Getting Started

Requires Python 3.11+ and Docker (for PostgreSQL and Redis).

```bash
git clone https://github.com/karthikeya-kompella/KRAG---BACKEND.git krag
cd krag
python -m venv venv && source venv/bin/activate     # Windows: venv\Scripts\activate
pip install -r requirements.txt

docker compose up -d          # PostgreSQL + Redis
cp .env.example .env          # set SECRET_KEY and OPENROUTER_API_KEY

uvicorn main:app --reload                                        # API
celery -A worker.tasks:celery_app worker --loglevel=info        # worker (new terminal; add --pool=solo on Windows)
```

## Configuration

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis URL (Celery broker and answer cache) |
| `SECRET_KEY` | JWT signing secret |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime (default 60) |
| `OPENROUTER_API_KEY` | LLM access |
| `LLM_MODEL` | OpenRouter model id |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `CACHE_TTL_SECONDS` | Cached answer lifetime (default 3600) |
| `MAX_UPLOAD_MB` | Largest accepted PDF (default 20) |

## Testing

The suite runs without PostgreSQL, Redis, ChromaDB or the embedding model —
it uses SQLite and in-memory fakes:

```bash
pip install -r requirements-dev.txt
pytest -q
```

Covered: registration and login, tenant isolation, role checks, immediate
deactivation, upload validation, answer caching and invalidation, BM25,
Reciprocal Rank Fusion and chunking.

## Project Structure

```
├── main.py               app, CORS, routers
├── database.py           engine, sessions
├── models.py             Tenant, User, Document
├── schemas.py            request / response models
├── dependencies.py       JWT auth, admin check
├── routers/              auth, documents, chat, users
├── services/
│   ├── auth_service.py   hashing, tokens
│   ├── rag_service.py    BM25, RRF, prompt, LLM call
│   ├── cache.py          versioned Redis cache
│   └── chunking.py       PDF text, chunking
├── vector_store/chroma.py
├── worker/tasks.py       Celery ingestion task
├── tests/
└── docker-compose.yml
```

## Roadmap

- [ ] Streaming responses
- [ ] Corrective RAG (grade retrieved chunks, re-query when confidence is low)
- [ ] Retrieval and answer-quality evaluation (e.g. RAGAS)
- [ ] Cross-encoder re-ranking
- [ ] Containerised API and worker; AWS deployment

## Author

**Karthikeya Kompella** — [GitHub](https://github.com/karthikeya-kompella) ·
[LinkedIn](https://www.linkedin.com/in/karthikeyakompella/)

## License

[MIT](LICENSE)
