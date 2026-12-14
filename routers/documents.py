import os
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from database import get_db
from dependencies import get_current_user, require_admin
from models import Document, DocumentStatus, User
from services import cache
from worker.tasks import process_document

router = APIRouter(prefix="/documents", tags=["Documents"])

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", 20))
os.makedirs(UPLOAD_DIR, exist_ok=True)


def _serialize(doc: Document) -> dict:
    return {
        "id": doc.id,
        "filename": doc.filename,
        "status": doc.status.value,
        "chunk_count": doc.chunk_count,
        "created_at": doc.created_at,
    }


def _get_tenant_document(db: Session, document_id: int, tenant_id: int) -> Document:
    # Filtering by tenant_id as well as id means another tenant's document
    # looks exactly like a missing one (404), so ids can't be probed.
    document = db.query(Document).filter(
        Document.id == document_id, Document.tenant_id == tenant_id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.post("/upload")
def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    # basename() strips any folder parts, so a name like "../../main.py.pdf"
    # can't make us write outside the upload folder.
    filename = os.path.basename(file.filename or "")
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files allowed")

    content = file.file.read(MAX_UPLOAD_MB * 1024 * 1024 + 1)
    if len(content) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"File larger than {MAX_UPLOAD_MB} MB")
    if not content.startswith(b"%PDF"):
        # The extension is only a name; real PDFs start with this signature.
        raise HTTPException(status_code=400, detail="File is not a valid PDF")

    file_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}_{filename}")
    with open(file_path, "wb") as f:
        f.write(content)

    document = Document(
        tenant_id=current_user.tenant_id,
        uploaded_by=current_user.id,
        filename=filename,
        file_path=file_path,
        status=DocumentStatus.pending,
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    # Hand the slow work (parse, chunk, embed) to Celery and return at once.
    process_document.delay(document.id, file_path, current_user.tenant_id)

    return {
        "document_id": document.id,
        "filename": document.filename,
        "status": document.status.value,
        "message": "File uploaded. Processing will begin shortly.",
    }


@router.get("/")
def list_documents(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    documents = (
        db.query(Document)
        .filter(Document.tenant_id == current_user.tenant_id)
        .order_by(Document.created_at.desc())
        .all()
    )
    return [_serialize(doc) for doc in documents]


@router.get("/{document_id}")
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _serialize(_get_tenant_document(db, document_id, current_user.tenant_id))


@router.delete("/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    document = _get_tenant_document(db, document_id, current_user.tenant_id)

    from vector_store.chroma import delete_document_chunks

    delete_document_chunks(document.id, current_user.tenant_id)
    if document.file_path and os.path.exists(document.file_path):
        os.remove(document.file_path)
    db.delete(document)
    db.commit()

    # The deleted text must not keep appearing in cached answers.
    cache.bump_version(current_user.tenant_id)
    return {"message": f"Deleted {document.filename}"}
