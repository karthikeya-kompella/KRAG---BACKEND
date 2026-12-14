import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv(dotenv_path=Path(__file__).parent / ".env")

# Postgres in normal use; SQLite works for local experiments and the test suite.
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./krag.db")

# SQLite connections are tied to one thread by default, but FastAPI serves
# sync endpoints from a thread pool, so that check has to be switched off.
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

# pool_pre_ping tests a pooled connection before handing it out, so a
# connection the database already closed (restart, idle timeout) is replaced
# instead of failing the request.
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)

SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

Base = declarative_base()


def get_db():
    """FastAPI dependency: one session per request, always closed afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
