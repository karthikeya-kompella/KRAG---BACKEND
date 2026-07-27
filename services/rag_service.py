from rank_bm25 import BM25Okapi
from vector_store.chroma import vector_search
from dotenv import load_dotenv
from pathlib import Path
import requests
import os

load_dotenv(dotenv_path=Path(__file__).parent.parent / ".env")


def bm25_search(query: str, chunks: list[str], n_results: int = 10) -> list:
    tokenized_chunks = [chunk.split() for chunk in chunks]
    tokenized_query = query.split()

    bm25 = BM25Okapi(tokenized_chunks)
    scores = bm25.get_scores(tokenized_query)

    results = []
    for i, score in enumerate(scores):
        results.append({"index": i, "score": float(score)})

    results.sort(key=lambda x: x["score"], reverse=True)
    return results[:n_results]


def reciprocal_rank_fusion(
    vector_results: list,
    bm25_results: list,
    all_chunks: list[str],
    k: int = 60
) -> list:
    scores = {}

    for rank, result in enumerate(vector_results):
        doc_id = result["text"][:50]
        if doc_id not in scores:
            scores[doc_id] = {"score": 0, "data": result}
        scores[doc_id]["score"] += 1 / (k + rank + 1)

    for rank, result in enumerate(bm25_results):
        chunk_text = all_chunks[result["index"]]
        doc_id = chunk_text[:50]
        if doc_id not in scores:
            scores[doc_id] = {
                "score": 0,
                "data": {
                    "text": chunk_text,
                    "document_id": "unknown",
                    "chunk_index": result["index"]
                }
            }
        scores[doc_id]["score"] += 1 / (k + rank + 1)

    sorted_results = sorted(
        scores.values(),
        key=lambda x: x["score"],
        reverse=True
    )

    return [r["data"] for r in sorted_results[:5]]


def call_llm(query: str, context_chunks: list) -> str:
    context = "\n\n".join([chunk["text"] for chunk in context_chunks])

    prompt = f"""You are a helpful assistant that answers questions based on company documents.

Use only the context below to answer the question. If the answer is not in the context, say "I couldn't find this information in your documents."

Context:
{context}

Question: {query}

Answer:"""

    response = requests.post(
        "https://openrouter.ai/api/v1/chat/completions",
        headers={
            "Authorization": f"Bearer {os.getenv('OPENROUTER_API_KEY')}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "KRAG"
        },
        json={
            "model": "google/gemma-3-4b-it",
            "messages": [{"role": "user", "content": prompt}]
        }
    )

    data = response.json()

    if "choices" not in data:
        error_msg = data.get("error", {}).get("message", str(data))
        return f"LLM error: {error_msg}"

    return data["choices"][0]["message"]["content"]

def hybrid_search(query: str, tenant_id: int) -> tuple:
    vector_results = vector_search(query, tenant_id, n_results=10)

    all_chunk_texts = [r["text"] for r in vector_results]

    if not all_chunk_texts:
        return [], []

    bm25_results = bm25_search(query, all_chunk_texts, n_results=10)

    final_chunks = reciprocal_rank_fusion(
        vector_results,
        bm25_results,
        all_chunk_texts
    )

    return final_chunks, vector_results