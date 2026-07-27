from celery import Celery
from dotenv import load_dotenv
from pathlib import Path
import sys
import os

sys.path.insert(0, str(Path(__file__).parent.parent))

load_dotenv(dotenv_path=Path(__file__).parent.parent / ".env")

celery_app = Celery(
    "krag",
    broker=os.getenv("REDIS_URL"),
    backend=os.getenv("REDIS_URL")
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
)


@celery_app.task(name="process_document")
def process_document(document_id: int, file_path: str, tenant_id: int):
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from models import Document, DocumentStatus

    engine = create_engine(os.getenv("DATABASE_URL"))
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()

    try:
        document = db.query(Document).filter(Document.id == document_id).first()
        if not document:
            return {"error": "Document not found"}

        document.status = DocumentStatus.processing
        db.commit()

        chunks = extract_and_chunk_pdf(file_path)
        embed_and_store(chunks, document_id, tenant_id)

        document.status = DocumentStatus.ready
        document.chunk_count = len(chunks)
        db.commit()

        return {"status": "done", "chunks": len(chunks)}

    except Exception as e:
        from models import Document, DocumentStatus
        doc = db.query(Document).filter(Document.id == document_id).first()
        if doc:
            doc.status = DocumentStatus.failed
            db.commit()
        raise e

    finally:
        db.close()


def extract_and_chunk_pdf(file_path: str) -> list:
    import pdfplumber

    chunk_size = 400
    overlap = 50

    with pdfplumber.open(file_path) as pdf:
        full_text = ""
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                full_text += text + "\n"

    words = full_text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunk = " ".join(words[i:i + chunk_size])
        if chunk.strip():
            chunks.append(chunk)
        i += (chunk_size - overlap)

    return chunks


def embed_and_store(chunks: list, document_id: int, tenant_id: int):
    from sentence_transformers import SentenceTransformer
    import chromadb

    model = SentenceTransformer("all-MiniLM-L6-v2")
    embeddings = model.encode(chunks).tolist()

    client = chromadb.PersistentClient(path="./chroma_db")
    collection = client.get_or_create_collection(name="documents")

    ids = [f"{tenant_id}_{document_id}_{i}" for i in range(len(chunks))]
    metadatas = [
        {
            "tenant_id": str(tenant_id),
            "document_id": str(document_id),
            "chunk_index": str(i)
        }
        for i in range(len(chunks))
    ]

    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=chunks,
        metadatas=metadatas
    )