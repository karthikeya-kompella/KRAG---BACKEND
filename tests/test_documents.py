import os

from conftest import auth, register, upload


def test_admin_upload_queues_processing(client, no_celery):
    token = register(client)
    response = upload(client, token)
    assert response.status_code == 200
    assert response.json()["status"] == "pending"
    assert len(no_celery) == 1


def test_employee_cannot_upload(client):
    admin = register(client)
    client.post(
        "/users/invite",
        headers=auth(admin),
        json={"email": "emp@acme.com", "password": "temp1234", "role": "employee"},
    )
    employee = client.post(
        "/auth/login", json={"email": "emp@acme.com", "password": "temp1234"}
    ).json()["access_token"]
    assert upload(client, employee).status_code == 403


def test_rejects_non_pdf_and_fake_pdf(client):
    token = register(client)
    assert upload(client, token, name="notes.txt").status_code == 400
    assert upload(client, token, name="fake.pdf", content=b"not really a pdf").status_code == 400


def test_path_traversal_in_filename_is_neutralised(client):
    token = register(client)
    response = upload(client, token, name="../../evil.pdf")
    assert response.status_code == 200
    assert response.json()["filename"] == "evil.pdf"
    assert not os.path.exists("../evil.pdf")


def test_tenants_cannot_see_each_others_documents(client):
    acme = register(client, company="Acme", email="admin@acme.com")
    globex = register(client, company="Globex", email="admin@globex.com")

    doc_id = upload(client, acme).json()["document_id"]

    assert client.get("/documents/", headers=auth(globex)).json() == []
    assert client.get(f"/documents/{doc_id}", headers=auth(globex)).status_code == 404
    assert client.get(f"/documents/{doc_id}", headers=auth(acme)).status_code == 200


def test_delete_document_bumps_cache_version(client, fake_redis, monkeypatch):
    from vector_store import chroma

    deleted = []
    monkeypatch.setattr(chroma, "delete_document_chunks", lambda d, t: deleted.append((d, t)))

    token = register(client)
    doc_id = upload(client, token).json()["document_id"]
    response = client.delete(f"/documents/{doc_id}", headers=auth(token))

    assert response.status_code == 200
    assert deleted == [(doc_id, 1)]
    assert client.get(f"/documents/{doc_id}", headers=auth(token)).status_code == 404
    assert fake_redis.get("krag:tenant:1:version") == "1"
