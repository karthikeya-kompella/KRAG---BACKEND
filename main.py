import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import models  # noqa: F401  (registers the tables with Base before create_all)
from database import Base, engine
from routers import auth, chat, documents, users

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="KRAG API",
    description="Multi-tenant RAG SaaS backend",
    version="1.1.0",
)

# Comma-separated list in .env, e.g. CORS_ORIGINS=http://localhost:3000,https://krag.example.com
cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.include_router(users.router)


@app.get("/")
def health_check():
    return {"status": "ok", "message": "KRAG API is running"}
