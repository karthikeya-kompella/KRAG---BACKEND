import pytest

from services import rag_service
from services.chunking import chunk_words
from vector_store import chroma


def chunk(cid, text="x"):
    return {"id": cid, "text": text, "document_id": 1, "chunk_index": 0, "filename": "f.pdf"}


def test_rrf_rewards_chunks_found_by_both_retrievers():
    vector = [chunk("a"), chunk("b"), chunk("c")]
    keyword = [chunk("c"), chunk("d")]
    fused = rag_service.reciprocal_rank_fusion([vector, keyword], top_n=4)
    ids = [c["id"] for c in fused]
    assert ids[0] == "c"  # 3rd in one list + 1st in the other beats 1st in one list
    assert len(ids) == len(set(ids)) == 4  # no duplicates


def test_rrf_uses_chunk_ids_not_text_prefixes():
    same_start = "Section 1. Leave policy applies to all employees of the company "
    a, b = chunk("a", same_start + "in India"), chunk("b", same_start + "in the US")
    fused = rag_service.reciprocal_rank_fusion([[a, b]], top_n=5)
    assert len(fused) == 2


def test_tokenize_ignores_case_and_punctuation():
    assert rag_service.tokenize("Leave-Policy, 2026!") == ["leave", "policy", "2026"]


def test_bm25_searches_the_whole_tenant_corpus(monkeypatch):
    rag_service._bm25_cache.clear()
    corpus = [
        chunk("1", "The cafeteria opens at nine"),
        chunk("2", "Maternity leave is twenty six weeks"),
        chunk("3", "Parking passes are issued by facilities"),
    ]
    monkeypatch.setattr(chroma, "get_tenant_chunks", lambda tenant_id: corpus)
    results = rag_service.bm25_search("maternity leave weeks", tenant_id=1)
    assert [r["id"] for r in results] == ["2"]


def test_bm25_index_is_rebuilt_when_corpus_grows(monkeypatch):
    rag_service._bm25_cache.clear()
    corpus = [chunk("1", "alpha beta"), chunk("2", "gamma delta")]
    monkeypatch.setattr(chroma, "get_tenant_chunks", lambda tenant_id: list(corpus))
    assert rag_service.bm25_search("epsilon", 1) == []

    corpus.append(chunk("3", "epsilon zeta"))
    assert [r["id"] for r in rag_service.bm25_search("epsilon", 1)] == ["3"]


def test_chunking_overlap_and_coverage():
    words = [f"w{i}" for i in range(10)]
    chunks = chunk_words(" ".join(words), chunk_size=4, overlap=1)
    assert chunks == ["w0 w1 w2 w3", "w3 w4 w5 w6", "w6 w7 w8 w9"]


def test_chunking_rejects_bad_settings():
    with pytest.raises(ValueError):
        chunk_words("a b c", chunk_size=4, overlap=4)


def test_chunking_empty_text():
    assert chunk_words("   ") == []
