from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import auth
import models

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="KRAG API",
    description="Multi-tenant RAG SaaS backend",
    version="1.0.0"
)
from routers import documents

app.include_router(documents.router)
from routers import auth, documents, chat

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://172.18.115.21:3000",
        "http://localhost:5500"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
from routers import auth, documents, chat, users

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.include_router(users.router)
@app.get("/")
def health_check():
    return {"status": "ok", "message": "KRAG API is running"}

app.include_router(auth.router)