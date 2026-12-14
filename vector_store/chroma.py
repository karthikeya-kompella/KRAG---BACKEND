"""ChromaDB access for KRAG.

The embedding model and the Chroma client are created lazily and only once per
process (functools.lru_cache). Loading a sentence-transformer takes seconds, so
doing it on every request or every Celery task would dominate the latency.
"""
import os
from functools import lru_cache

CHROMA_PATH = os.getenv("CHROMA_PATH", "./chroma_db")
COLLECTION_NAME = "documents"
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")


@lru_cache(maxsize=1)
def get_model():
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(EMBEDDING_MODEL)


@lru_cache(maxsize=1)
def get_collection():
    import chromadb

    client = chromadb.PersistentClient(path=CHROMA_PATH)
    return client.get_or_create_collection(name=COLLECTION_NAME)


def chunk_id(tenant_id: int, document_id: int, chunk_index: int) -> str:
    return f"{tenant_id}_{document_id}_{chunk_index}"


def embed_texts(texts: list[str]) -> list[list[float]]:
    return get_model().encode(texts).tolist()


def store_chunks(chunks: list[str], document_id: int, tenant_id: int, filename: str) -> None:
    """Embed and store a document's chunks.

    upsert (not add) with deterministic ids makes this idempotent: if a Celery
    task is retried after a crash, the same chunks are overwritten instead of
    being duplicated.
    """
    if not chunks:
        return
    get_collection().upsert(
        ids=[chunk_id(tenant_id, document_id, i) for i in range(len(chunks))],
        embeddings=embed_texts(chunks),
        documents=chunks,
        metadatas=[
            {
                "tenant_id": str(tenant_id),
                "document_id": str(document_id),
                "chunk_index": str(i),
                "filename": filename,
            }
            for i in range(len(chunks))
        ],
    )


def delete_document_chunks(document_id: int, tenant_id: int) -> None:
    get_collection().delete(
        where={"$and": [{"tenant_id": str(tenant_id)}, {"document_id": str(document_id)}]}
    )


def _to_chunk(chunk_id_: str, text: str, meta: dict) -> dict:
    return {
        "id": chunk_id_,
        "text": text,
        "document_id": int(meta["document_id"]),
        "chunk_index": int(meta["chunk_index"]),
        "filename": meta.get("filename"),
    }


def vector_search(query: str, tenant_id: int, n_results: int = 10) -> list[dict]:
    """Nearest chunks by embedding similarity, only within this tenant."""
    results = get_collection().query(
        query_embeddings=embed_texts([query]),
        n_results=n_results,
        where={"tenant_id": str(tenant_id)},  # tenant isolation in the vector store
    )
    chunks = []
    for i, text in enumerate(results["documents"][0]):
        chunk = _to_chunk(results["ids"][0][i], text, results["metadatas"][0][i])
        chunk["score"] = 1 - results["distances"][0][i]
        chunks.append(chunk)
    return chunks


def get_tenant_chunks(tenant_id: int) -> list[dict]:
    """Every chunk this tenant owns. Used to build the BM25 keyword index."""
    results = get_collection().get(
        where={"tenant_id": str(tenant_id)}, include=["documents", "metadatas"]
    )
    return [
        _to_chunk(cid, text, meta)
        for cid, text, meta in zip(results["ids"], results["documents"], results["metadatas"])
    ]
