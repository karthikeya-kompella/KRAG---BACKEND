import os
import sys
from pathlib import Path

import pytest

# Configure the app for tests before any project module is imported.
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
os.environ["DATABASE_URL"] = "sqlite:///./test_krag.db"
os.environ["SECRET_KEY"] = "test-secret-key-at-least-32-bytes-long!"
os.environ["UPLOAD_DIR"] = "./test_uploads"
os.environ.pop("REDIS_URL", None)
os.environ.pop("OPENROUTER_API_KEY", None)

from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402
from database import Base, engine  # noqa: E402
from routers import documents as documents_router  # noqa: E402
from services import cache  # noqa: E402

PDF_BYTES = b"%PDF-1.4\n% minimal test file\n"


class FakeRedis:
    """Just enough of the Redis API for services.cache."""

    def __init__(self):
        self.store = {}

    def get(self, key):
        return self.store.get(key)

    def setex(self, key, ttl, value):
        self.store[key] = value

    def incr(self, key):
        self.store[key] = str(int(self.store.get(key, 0)) + 1)
        return int(self.store[key])


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture(autouse=True)
def no_celery(monkeypatch):
    """Record queued tasks instead of sending them to a real broker."""
    queued = []
    monkeypatch.setattr(
        documents_router.process_document, "delay", lambda *args: queued.append(args)
    )
    return queued


@pytest.fixture
def fake_redis(monkeypatch):
    fake = FakeRedis()
    monkeypatch.setattr(cache, "get_redis", lambda: fake)
    return fake


@pytest.fixture
def client():
    return TestClient(main.app)


def register(client, company="Acme", email="admin@acme.com", password="password123"):
    response = client.post(
        "/auth/register",
        json={
            "tenant_data": {"name": company},
            "user_data": {"email": email, "password": password, "role": "admin"},
        },
    )
    assert response.status_code == 201, response.text
    return response.json()["access_token"]


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def upload(client, token, name="handbook.pdf", content=PDF_BYTES):
    return client.post(
        "/documents/upload",
        headers=auth(token),
        files={"file": (name, content, "application/pdf")},
    )
