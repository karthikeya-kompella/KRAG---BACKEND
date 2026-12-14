import jwt

from conftest import auth, register


def test_register_returns_token_with_tenant_and_admin_role(client):
    token = register(client)
    claims = jwt.decode(token, options={"verify_signature": False})
    assert claims["role"] == "admin"
    assert claims["email"] == "admin@acme.com"
    assert isinstance(claims["tenant_id"], int)


def test_register_always_creates_admin_even_if_another_role_is_sent(client):
    response = client.post(
        "/auth/register",
        json={
            "tenant_data": {"name": "Acme"},
            "user_data": {"email": "a@acme.com", "password": "password123", "role": "employee"},
        },
    )
    claims = jwt.decode(response.json()["access_token"], options={"verify_signature": False})
    assert claims["role"] == "admin"


def test_duplicate_email_is_rejected(client):
    register(client)
    response = client.post(
        "/auth/register",
        json={
            "tenant_data": {"name": "Other Co"},
            "user_data": {"email": "ADMIN@acme.com", "password": "password123"},
        },
    )
    assert response.status_code == 400


def test_login_success_and_wrong_password(client):
    register(client)
    ok = client.post("/auth/login", json={"email": "admin@acme.com", "password": "password123"})
    assert ok.status_code == 200 and ok.json()["access_token"]

    bad = client.post("/auth/login", json={"email": "admin@acme.com", "password": "nope-nope"})
    assert bad.status_code == 401


def test_protected_route_needs_a_valid_token(client):
    assert client.get("/documents/").status_code == 401
    assert client.get("/documents/", headers=auth("not-a-jwt")).status_code == 401


def test_deactivated_user_loses_access_immediately(client):
    admin = register(client)
    client.post(
        "/users/invite",
        headers=auth(admin),
        json={"email": "emp@acme.com", "password": "temp1234", "role": "employee"},
    )
    employee = client.post(
        "/auth/login", json={"email": "emp@acme.com", "password": "temp1234"}
    ).json()["access_token"]
    emp_id = next(u["id"] for u in client.get("/users/", headers=auth(admin)).json()
                  if u["email"] == "emp@acme.com")

    client.patch(f"/users/{emp_id}/deactivate", headers=auth(admin))

    # The old token is still unexpired, but the user is checked on every request.
    assert client.get("/documents/", headers=auth(employee)).status_code == 401
    login = client.post("/auth/login", json={"email": "emp@acme.com", "password": "temp1234"})
    assert login.status_code == 403
