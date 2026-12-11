import pandas as pd


def test_alerts_are_user_scoped_and_validate_inputs(client, auth_headers):
    created = client.post("/api/alerts", headers=auth_headers, json={
        "symbol": "aapl",
        "target_price": 200,
        "direction": "above",
    })
    assert created.status_code == 201
    assert created.json["symbol"] == "AAPL"
    assert client.get("/api/alerts").status_code == 401
    assert client.get("/api/alerts", headers=auth_headers).json["alerts"][0]["id"] == created.json["id"]
    assert client.delete(f"/api/alerts/{created.json['id']}").status_code == 401
    assert client.delete(f"/api/alerts/{created.json['id']}", headers=auth_headers).status_code == 200

    invalid = client.post("/api/alerts", headers=auth_headers, json={
        "symbol": "AAPL",
        "target_price": 0,
        "direction": "sideways",
    })
    assert invalid.status_code == 400


def test_alert_check_requires_service_key_and_triggers_matching_targets(client, auth_headers, monkeypatch):
    above = client.post("/api/alerts", headers=auth_headers, json={
        "symbol": "AAPL",
        "target_price": 99,
        "direction": "above",
    })
    below = client.post("/api/alerts", headers=auth_headers, json={
        "symbol": "MSFT",
        "target_price": 101,
        "direction": "below",
    })
    assert above.status_code == 201
    assert below.status_code == 201
    assert client.post("/api/alerts/check").status_code == 401

    def fake_history(symbol, period):
        return pd.DataFrame({"Close": [99.0, 100.0]})

    monkeypatch.setattr("app.routes.alerts.fetch_history", fake_history)
    result = client.post(
        "/api/alerts/check",
        headers={"X-Service-Key": "test-service-key"},
    )
    assert result.status_code == 200
    assert {item["symbol"] for item in result.json["triggered"]} == {"AAPL", "MSFT"}
    alerts = client.get("/api/alerts", headers=auth_headers).json["alerts"]
    assert all(item["status"] == "triggered" for item in alerts)
