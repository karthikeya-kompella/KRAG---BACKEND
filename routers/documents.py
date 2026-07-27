from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Document, DocumentStatus
from dependencies import get_current_user, require_admin
from models import User
from worker.tasks import process_document
import os
import uuid

router = APIRouter(prefix="/documents", tags=["Documents"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/upload")
def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files allowed")

    unique_filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    with open(file_path, "wb") as f:
        content = file.file.read()
        f.write(content)

    document = Document(
        tenant_id=current_user.tenant_id,
        uploaded_by=current_user.id,
        filename=file.filename,
        file_path=file_path,
        status=DocumentStatus.pending
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    print(f"Sending task for document {document.id}")
    result = process_document.delay(document.id, file_path, current_user.tenant_id)
    print(f"Task sent: {result}")

    return {
        "document_id": document.id,
        "filename": document.filename,
        "status": document.status.value,
        "message": "File uploaded. Processing will begin shortly."
    }


@router.get("/")
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    documents = db.query(Document).filter(
        Document.tenant_id == current_user.tenant_id
    ).all()

    return [
        {
            "id": doc.id,
            "filename": doc.filename,
            "status": doc.status.value,
            "chunk_count": doc.chunk_count,
            "created_at": doc.created_at
        }
        for doc in documents
    ]


@router.get("/{document_id}")
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.tenant_id == current_user.tenant_id
    ).first()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    return {
        "id": document.id,
        "filename": document.filename,
        "status": document.status.value,
        "chunk_count": document.chunk_count,
        "created_at": document.created_at
    }