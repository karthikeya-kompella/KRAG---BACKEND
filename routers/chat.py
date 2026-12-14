from fastapi import APIRouter, Depends, HTTPException

from dependencies import get_current_user
from models import User
from schemas import ChatQuery, ChatResponse, Source
from services import cache, rag_service

router = APIRouter(prefix="/chat", tags=["Chat"])

SNIPPET_CHARS = 200


@router.post("/query", response_model=ChatResponse)
def query(body: ChatQuery, current_user: User = Depends(get_current_user)):
    tenant_id = current_user.tenant_id

    cached = cache.get_answer(tenant_id, body.query)
    if cached:
        return ChatResponse(**cached, cached=True)

    chunks = rag_service.hybrid_search(body.query, tenant_id)
    if not chunks:
        # Nothing indexed yet: answer without calling the LLM, and don't cache,
        # because the answer will change as soon as a document is processed.
        return ChatResponse(answer=rag_service.NOT_FOUND_ANSWER, sources=[])

    try:
        answer = rag_service.call_llm(body.query, chunks)
    except rag_service.LLMError as exc:
        raise HTTPException(status_code=502, detail=str(exc))

    sources = [
        Source(
            document_id=c.get("document_id"),
            filename=c.get("filename"),
            chunk_index=c.get("chunk_index"),
            snippet=c["text"][:SNIPPET_CHARS],
        )
        for c in chunks
    ]
    payload = {"answer": answer, "sources": [s.model_dump() for s in sources]}
    cache.set_answer(tenant_id, body.query, payload)
    return ChatResponse(**payload)
