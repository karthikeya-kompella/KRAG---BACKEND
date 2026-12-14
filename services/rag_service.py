import os
import re
from pathlib import Path

import requests
from dotenv import load_dotenv
from rank_bm25 import BM25Okapi

from vector_store import chroma

load_dotenv(dotenv_path=Path(__file__).parent.parent / ".env")

LLM_MODEL = os.getenv("LLM_MODEL", "google/gemma-3-4b-it")
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
NOT_FOUND_ANSWER = "I couldn't find this information in your documents."

_TOKEN_RE = re.compile(r"\w+")


class LLMError(Exception):
    pass


def tokenize(text: str) -> list[str]:
    """Lowercase word tokens, punctuation dropped ("Policy," and "policy" match)."""
    return _TOKEN_RE.findall(text.lower())


# ---------- Keyword search (BM25) ----------

# One BM25 index per tenant, kept in memory. The key includes the number of
# chunks the tenant has, so the index is rebuilt automatically when documents
# are added or removed.
_bm25_cache: dict[int, tuple[int, BM25Okapi, list[dict]]] = {}


def bm25_search(query: str, tenant_id: int, n_results: int = 10) -> list[dict]:
    chunks = chroma.get_tenant_chunks(tenant_id)
    if not chunks:
        return []

    cached = _bm25_cache.get(tenant_id)
    if cached and cached[0] == len(chunks):
        _, bm25, chunks = cached
    else:
        bm25 = BM25Okapi([tokenize(c["text"]) for c in chunks])
        _bm25_cache[tenant_id] = (len(chunks), bm25, chunks)

    scores = bm25.get_scores(tokenize(query))
    ranked = sorted(range(len(chunks)), key=lambda i: scores[i], reverse=True)
    return [
        {**chunks[i], "score": float(scores[i])}
        for i in ranked[:n_results]
        if scores[i] > 0  # no shared words means no keyword evidence at all
    ]


# ---------- Fusion ----------

def reciprocal_rank_fusion(result_lists: list[list[dict]], k: int = 60, top_n: int = 5) -> list[dict]:
    """Merge ranked lists by rank position, not raw score.

    Vector scores (cosine, 0..1) and BM25 scores (unbounded) are on different
    scales, so they can't be added directly. RRF gives each chunk
    1 / (k + rank) from every list it appears in; chunks ranked well by both
    retrievers rise to the top. k = 60 is the value from the original RRF paper.
    """
    fused: dict[str, dict] = {}
    for results in result_lists:
        for rank, chunk in enumerate(results):
            entry = fused.setdefault(chunk["id"], {"chunk": chunk, "score": 0.0})
            entry["score"] += 1 / (k + rank + 1)
    ranked = sorted(fused.values(), key=lambda e: e["score"], reverse=True)
    return [e["chunk"] for e in ranked[:top_n]]


def hybrid_search(query: str, tenant_id: int, top_n: int = 5) -> list[dict]:
    """Semantic search + keyword search over the tenant's chunks, fused with RRF."""
    vector_results = chroma.vector_search(query, tenant_id, n_results=10)
    keyword_results = bm25_search(query, tenant_id, n_results=10)
    return reciprocal_rank_fusion([vector_results, keyword_results], top_n=top_n)


# ---------- Generation ----------

def build_prompt(query: str, chunks: list[dict]) -> str:
    context = "\n\n".join(
        f"[{i + 1}] ({c.get('filename') or 'document'})\n{c['text']}" for i, c in enumerate(chunks)
    )
    return f"""You are a helpful assistant that answers questions using company documents.

Use only the numbered context below. Cite the sources you used like [1] or [2].
If the answer is not in the context, reply exactly: "{NOT_FOUND_ANSWER}"

Context:
{context}

Question: {query}

Answer:"""


def call_llm(query: str, chunks: list[dict]) -> str:
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise LLMError("OPENROUTER_API_KEY is not set")
    try:
        response = requests.post(
            OPENROUTER_URL,
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "X-Title": "KRAG",
            },
            json={
                "model": LLM_MODEL,
                "messages": [{"role": "user", "content": build_prompt(query, chunks)}],
            },
            timeout=60,
        )
        data = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise LLMError(f"LLM request failed: {exc}") from exc

    if "choices" not in data:
        message = data.get("error", {}).get("message", str(data))
        raise LLMError(f"LLM error: {message}")
    return data["choices"][0]["message"]["content"]
