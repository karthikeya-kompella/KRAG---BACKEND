import pytest

from conftest import auth, register
from services import cache, rag_service

CHUNKS = [
    {"id": "1_7_0", "text": "Employees get 24 days of paid leave per year.",
     "document_id": 7, "chunk_index": 0, "filename": "handbook.pdf"},
]


@pytest.fixture
def fake_rag(monkeypatch):
    calls = {"llm": 0}

    def fake_llm(query, chunks):
        calls["llm"] += 1
        return "24 days [1]"

    monkeypatch.setattr(rag_service, "hybrid_search", lambda q, t: CHUNKS)
    monkeypatch.setattr(rag_service, "call_llm", fake_llm)
    return calls


def test_chat_returns_answer_with_sources(client, fake_rag):
    token = register(client)
    response = client.post("/chat/query", headers=auth(token), json={"query": "How much leave?"})
    body = response.json()
    assert response.status_code == 200
    assert body["answer"] == "24 days [1]"
    assert body["sources"][0]["filename"] == "handbook.pdf"
    assert body["cached"] is False


def test_repeat_question_is_served_from_cache(client, fake_rag, fake_redis):
    token = register(client)
    client.post("/chat/query", headers=auth(token), json={"query": "How much leave?"})
    second = client.post("/chat/query", headers=auth(token), json={"query": "  how much LEAVE? "})

    assert second.json()["cached"] is True
    assert fake_rag["llm"] == 1  # the LLM was called only once


def test_new_document_invalidates_cached_answers(client, fake_rag, fake_redis):
    token = register(client)
    client.post("/chat/query", headers=auth(token), json={"query": "How much leave?"})
    cache.bump_version(1)  # what the worker does when a document finishes
    again = client.post("/chat/query", headers=auth(token), json={"query": "How much leave?"})

    assert again.json()["cached"] is False
    assert fake_rag["llm"] == 2


def test_no_documents_skips_the_llm(client, monkeypatch):
    monkeypatch.setattr(rag_service, "hybrid_search", lambda q, t: [])
    monkeypatch.setattr(rag_service, "call_llm", lambda *a: pytest.fail("LLM should not be called"))
    token = register(client)
    body = client.post("/chat/query", headers=auth(token), json={"query": "anything"}).json()
    assert body["answer"] == rag_service.NOT_FOUND_ANSWER
    assert body["sources"] == []


def test_llm_failure_returns_502(client, monkeypatch):
    def broken(*args):
        raise rag_service.LLMError("provider down")

    monkeypatch.setattr(rag_service, "hybrid_search", lambda q, t: CHUNKS)
    monkeypatch.setattr(rag_service, "call_llm", broken)
    token = register(client)
    response = client.post("/chat/query", headers=auth(token), json={"query": "How much leave?"})
    assert response.status_code == 502


def test_cache_failure_does_not_break_chat(client, fake_rag, monkeypatch):
    class DeadRedis:
        def __getattr__(self, name):
            def fail(*args, **kwargs):
                raise ConnectionError("redis down")
            return fail

    monkeypatch.setattr(cache, "get_redis", lambda: DeadRedis())
    token = register(client)
    response = client.post("/chat/query", headers=auth(token), json={"query": "How much leave?"})
    assert response.status_code == 200
