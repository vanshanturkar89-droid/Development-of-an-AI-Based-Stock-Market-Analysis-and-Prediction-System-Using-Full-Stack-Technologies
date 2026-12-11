import pandas as pd
import pytest
from flask import Flask
from flask_jwt_extended import JWTManager, create_access_token
from flask_sqlalchemy import SQLAlchemy

from app.extra import init_extra, log_ai_usage, record_evaluation, validate_ai_response
from app.extra import market


def _df(prices):
    idx = pd.date_range("2026-01-01", periods=len(prices), freq="D")
    return pd.DataFrame({"Close": prices}, index=idx)


PRICES = {"TCS.NS": [100, 102, 101, 105, 110], "INFY.NS": [50, 49, 51, 52, 50]}


@pytest.fixture()
def app(monkeypatch):
    app = Flask(__name__)
    app.config.update(SQLALCHEMY_DATABASE_URI="sqlite://", JWT_SECRET_KEY="t" * 40, TESTING=True)
    db = SQLAlchemy(app)
    JWTManager(app)
    init_extra(app, db)

    def fake_history(symbol, period="1y"):
        if symbol not in PRICES and not symbol.startswith("^"):
            raise market.MarketDataError(f"No market data found for {symbol}")
        if symbol == "^BSESN":
            raise market.MarketDataError("provider down")
        return _df(PRICES.get(symbol, [100, 101]) if not symbol.startswith("^") else [100, 101])

    monkeypatch.setattr(market, "get_history", fake_history)
    with app.app_context():
        db.create_all()
        yield app


@pytest.fixture()
def client(app):
    return app.test_client()


def auth(app, uid=1):
    return {"Authorization": f"Bearer {create_access_token(identity=str(uid))}"}


# ---- auth
@pytest.mark.parametrize("path", ["/api/market/overview", "/api/stocks/compare?symbols=A,B",
                                  "/api/portfolio", "/api/portfolio/performance",
                                  "/api/reports/prediction", "/api/ai-usage"])
def test_requires_jwt(client, path):
    assert client.get(path).status_code == 401


# ---- market overview
def test_overview_partial_failure(client, app):
    r = client.get("/api/market/overview", headers=auth(app))
    d = r.get_json()["data"]
    assert r.status_code == 200
    assert len(d["indices"]) == 4 and d["unavailable"][0]["symbol"] == "^BSESN"
    assert d["indices"][0]["change_pct"] == 1.0


def test_overview_all_fail(client, app, monkeypatch):
    def boom(*a, **k):
        raise market.MarketDataError("down")
    monkeypatch.setattr(market, "get_history", boom)
    assert client.get("/api/market/overview", headers=auth(app)).status_code == 502


# ---- compare
def test_compare_ok(client, app):
    r = client.get("/api/stocks/compare?symbols=tcs.ns,INFY.NS", headers=auth(app))
    d = r.get_json()["data"]
    assert r.status_code == 200 and [s["symbol"] for s in d["stocks"]] == ["TCS.NS", "INFY.NS"]
    assert d["stocks"][0]["period_return_pct"] == 10.0
    assert d["stocks"][0]["series"][0]["value"] == 100.0
    assert d["stocks"][1]["max_drawdown_pct"] < 0


def test_compare_validation(client, app):
    h = auth(app)
    assert client.get("/api/stocks/compare?symbols=TCS.NS", headers=h).status_code == 400
    assert client.get("/api/stocks/compare?symbols=A,B,C,D,E,F", headers=h).status_code == 400
    assert client.get("/api/stocks/compare?symbols=TCS.NS,$$$", headers=h).status_code == 400
    assert client.get("/api/stocks/compare?symbols=TCS.NS,INFY.NS&period=9y", headers=h).status_code == 400


def test_compare_bad_symbol_reported(client, app):
    r = client.get("/api/stocks/compare?symbols=TCS.NS,NOPE", headers=auth(app))
    d = r.get_json()["data"]
    assert r.status_code == 200 and len(d["stocks"]) == 1 and d["errors"][0]["symbol"] == "NOPE"
    assert client.get("/api/stocks/compare?symbols=NOPE,NADA", headers=auth(app)).status_code == 502


# ---- portfolio CRUD + performance
def test_portfolio_crud_and_ownership(client, app):
    h1, h2 = auth(app, 1), auth(app, 2)
    r = client.post("/api/portfolio", json={"symbol": "tcs.ns", "quantity": 10, "buy_price": 90}, headers=h1)
    assert r.status_code == 201
    hid = r.get_json()["data"]["id"]
    assert client.get("/api/portfolio", headers=h2).get_json()["data"] == []
    assert client.put(f"/api/portfolio/{hid}", json={"quantity": 5}, headers=h2).status_code == 404
    assert client.delete(f"/api/portfolio/{hid}", headers=h2).status_code == 404
    u = client.put(f"/api/portfolio/{hid}", json={"quantity": 20}, headers=h1)
    assert u.status_code == 200 and u.get_json()["data"]["quantity"] == 20
    assert client.delete(f"/api/portfolio/{hid}", headers=h1).status_code == 200
    assert client.get("/api/portfolio", headers=h1).get_json()["data"] == []


@pytest.mark.parametrize("body", [
    {"symbol": "TCS.NS", "quantity": -1, "buy_price": 10},
    {"symbol": "TCS.NS", "quantity": 1, "buy_price": "abc"},
    {"symbol": "TCS.NS", "quantity": True, "buy_price": 10},
    {"symbol": "bad symbol!", "quantity": 1, "buy_price": 10},
    {"symbol": "TCS.NS", "quantity": 1, "buy_price": 10, "buy_date": "2999-01-01"},
    {"symbol": "TCS.NS", "quantity": 1, "buy_price": 10, "buy_date": "01/02/2020"},
])
def test_portfolio_validation(client, app, body):
    assert client.post("/api/portfolio", json=body, headers=auth(app)).status_code == 400


def test_portfolio_performance(client, app):
    h = auth(app)
    client.post("/api/portfolio", json={"symbol": "TCS.NS", "quantity": 10, "buy_price": 100}, headers=h)
    client.post("/api/portfolio", json={"symbol": "NOPE", "quantity": 1, "buy_price": 5}, headers=h)
    d = client.get("/api/portfolio/performance", headers=h).get_json()["data"]
    assert d["totals"]["invested"] == 1000.0 and d["totals"]["current_value"] == 1100.0
    assert d["totals"]["pnl_pct"] == 10.0
    assert d["totals"]["holdings_unpriced"] == 1 and d["unavailable"][0]["symbol"] == "NOPE"


def test_performance_empty(client, app):
    d = client.get("/api/portfolio/performance", headers=auth(app)).get_json()["data"]
    assert d["totals"]["pnl_pct"] is None and d["holdings"] == []


# ---- reports
def test_prediction_report(client, app):
    h = auth(app)
    assert client.get("/api/reports/prediction", headers=h).get_json()["data"]["message"]
    record_evaluation("TCS.NS", "RandomForest", 700, 150, 0.010, 0.0002, 0.014, -0.01, baseline_mae=0.012)
    record_evaluation("INFY.NS", "ExtraTrees", 700, 150, 0.020, baseline_mae=0.015)
    d = client.get("/api/reports/prediction", headers=h).get_json()["data"]
    assert d["summary"]["symbols_evaluated"] == 2
    assert d["summary"]["latest_models_beating_baseline"] == 1
    flags = {e["symbol"]: e["beats_baseline"] for e in d["evaluations"]}
    assert flags == {"TCS.NS": True, "INFY.NS": False}
    one = client.get("/api/reports/prediction?symbol=tcs.ns", headers=h).get_json()["data"]
    assert len(one["evaluations"]) == 1
    assert client.get("/api/reports/prediction?limit=x", headers=h).status_code == 400


# ---- AI usage + validation
def test_validator_rules():
    assert validate_ai_response("what is PE ratio", "")[0] == "failed"
    assert validate_ai_response("what is PE ratio", "Bananas are yellow fruits grown widely.")[0] == "flagged"
    assert validate_ai_response("TCS outlook", "TCS will definitely double, guaranteed returns!")[0] == "flagged"
    assert validate_ai_response("what is PE ratio",
                                "The PE ratio divides price by earnings per share. Educational only.")[0] == "passed"


def test_ai_usage_scoped_and_filtered(client, app):
    log_ai_usage(1, "groq", "what is PE ratio", "The PE ratio divides price by earnings per share.", "llama", "chat")
    log_ai_usage(1, "rag", "explain RSI", "", "tfidf", "docs")
    log_ai_usage(2, "groq", "other user", "Other user's private answer text here.", "llama", "chat")
    h = auth(app, 1)
    d = client.get("/api/ai-usage", headers=h).get_json()["data"]
    assert d["total"] == 2 and all(r["human_verified"] is False for r in d["records"])
    only = client.get("/api/ai-usage?status=failed", headers=h).get_json()["data"]
    assert only["total"] == 1 and only["records"][0]["tool_name"] == "rag"
    assert client.get("/api/ai-usage?tool=groq&limit=1", headers=h).get_json()["data"]["total"] == 1
