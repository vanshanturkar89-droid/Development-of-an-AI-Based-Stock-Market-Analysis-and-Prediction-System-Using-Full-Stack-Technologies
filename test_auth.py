def test_registration_and_login_accept_username_or_email(client):
    registered = client.post("/api/auth/register", json={
        "username": "vansh@123",
        "email": "vansh@example.com",
        "password": "long-password",
    })
    assert registered.status_code == 201
    assert registered.json["user"]["is_admin"] is False

    username_login = client.post("/api/auth/login", json={"login": "vansh@123", "password": "long-password"})
    email_login = client.post("/api/auth/login", json={"login": "VANSH@example.com", "password": "long-password"})
    assert username_login.status_code == 200
    assert email_login.status_code == 200
    assert username_login.json["user"]["id"] == email_login.json["user"]["id"]


def test_registration_rejects_short_password_and_duplicate_email(client):
    payload = {"username": "first-user", "email": "same@example.com", "password": "short"}
    assert client.post("/api/auth/register", json=payload).status_code == 400
    payload["password"] = "long-enough-password"
    assert client.post("/api/auth/register", json=payload).status_code == 201
    payload["username"] = "second-user"
    assert client.post("/api/auth/register", json=payload).status_code == 409


def test_profile_requires_token_and_scopes_update(client, auth_headers):
    assert client.get("/api/auth/profile").status_code == 401
    response = client.put("/api/auth/profile", headers=auth_headers, json={"email": "updated@example.com"})
    assert response.status_code == 200
    assert response.json["user"]["email"] == "updated@example.com"
