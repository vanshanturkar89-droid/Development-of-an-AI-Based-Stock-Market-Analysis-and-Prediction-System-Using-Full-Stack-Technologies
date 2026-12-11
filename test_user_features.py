def test_watchlist_is_user_scoped_and_rejects_duplicate(client, auth_headers):
    first = client.post("/api/watchlist", headers=auth_headers, json={"symbol": "aapl"})
    duplicate = client.post("/api/watchlist", headers=auth_headers, json={"symbol": "AAPL"})
    assert first.status_code == 201
    assert first.json["symbol"] == "AAPL"
    assert duplicate.status_code == 409

    response = client.get("/api/watchlist", headers=auth_headers)
    assert response.status_code == 200
    assert [item["symbol"] for item in response.json["watchlist"]] == ["AAPL"]
    assert client.delete("/api/watchlist/1").status_code == 401
    assert client.delete("/api/watchlist/1", headers=auth_headers).status_code == 200


def test_admin_route_denies_regular_user(client, auth_headers):
    response = client.get("/api/admin/stats", headers=auth_headers)
    assert response.status_code == 403


def test_admin_is_provisioned_from_backend_configuration(admin_client):
    login = admin_client.post("/api/auth/login", json={
        "login": "configured-admin",
        "password": "configured-admin-password",
    })
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json['token']}"}
    stats = admin_client.get("/api/admin/stats", headers=headers)
    assert stats.status_code == 200
    assert stats.json["users"] == 1


def test_local_chat_fallback_is_saved_for_user(client, auth_headers):
    response = client.post("/api/chat", headers=auth_headers, json={"message": "What is volatility?"})
    assert response.status_code == 200
    assert response.json["provider"] == "Local assistant"
    assert "Volatility" in response.json["response"]

    history = client.get("/api/chat/history", headers=auth_headers)
    assert len(history.json["messages"]) == 1
    assert history.json["messages"][0]["message"] == "What is volatility?"


def test_project_document_chat_returns_sources(client, auth_headers):
    response = client.post(
        "/api/chat",
        headers=auth_headers,
        json={"message": "What is RSI?", "mode": "project_docs"},
    )
    assert response.status_code == 200
    assert response.json["provider"] == "Project docs · retrieval-only"
    assert any(source.endswith("indicators.md") for source in response.json["sources"])
    history = client.get("/api/chat/history", headers=auth_headers)
    assert "Sources: " in history.json["messages"][0]["response"]


def test_chat_rejects_unknown_mode(client, auth_headers):
    response = client.post(
        "/api/chat",
        headers=auth_headers,
        json={"message": "hello", "mode": "unsupported"},
    )
    assert response.status_code == 400


def test_company_info_endpoint_returns_provider_data(client, monkeypatch):
    monkeypatch.setattr(
        "app.routes.stocks.fetch_company_info",
        lambda symbol: {"symbol": symbol.upper(), "name": "Apple Inc.", "source": "Yahoo Finance"},
    )
    response = client.get("/api/stocks/AAPL/info")
    assert response.status_code == 200
    assert response.json["name"] == "Apple Inc."
