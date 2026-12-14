import os
import sys
from pathlib import Path

from celery import Celery
from dotenv import load_dotenv

sys.path.insert(0, str(Path(__file__).parent.parent))

load_dotenv(dotenv_path=Path(__file__).parent.parent / ".env")

celery_app = Celery(
    "krag",
    broker=os.getenv("REDIS_URL"),
    backend=os.getenv("REDIS_URL"),
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    # Acknowledge a task only after it finishes, so if the worker crashes
    # mid-task the broker hands it to another worker instead of losing it.
    task_acks_late=True,
    worker_prefetch_multiplier=1,
)


@celery_app.task(name="process_document")
def process_document(document_id: int, file_path: str, tenant_id: int):
    from database import SessionLocal
    from models import Document, DocumentStatus
    from services import cache
    from services.chunking import chunk_words, extract_pdf_text
    from vector_store.chroma import store_chunks

    db = SessionLocal()
    try:
        document = db.query(Document).filter(
            Document.id == document_id, Document.tenant_id == tenant_id
        ).first()
        if not document:
            return {"error": "Document not found"}

        document.status = DocumentStatus.processing
        db.commit()

        chunks = chunk_words(extract_pdf_text(file_path))
        if not chunks:
            # Scanned PDFs are images with no text layer; they need OCR first.
            raise ValueError("No text could be extracted from this PDF")
        store_chunks(chunks, document_id, tenant_id, document.filename)

        document.status = DocumentStatus.ready
        document.chunk_count = len(chunks)
        db.commit()

        # New content for this tenant: cached answers may now be out of date.
        cache.bump_version(tenant_id)
        return {"status": "done", "chunks": len(chunks)}

    except Exception:
        db.rollback()
        document = db.query(Document).filter(Document.id == document_id).first()
        if document:
            document.status = DocumentStatus.failed
            db.commit()
        raise

    finally:
        db.close()
