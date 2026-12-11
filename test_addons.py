import asyncio

import pandas as pd

from app.chatbot.assistant import local_market_answer
from app.chatbot.knowledge import answer, retrieve
from app.chatbot.mcp_server import (
    get_company_info,
    get_stock_history,
    get_stock_quote,
    mcp,
    predict_next_close,
)
from app.ml.predict import PredictionError
from app.services.market_data import MarketDataError


def test_retrieves_indicator_knowledge():
    matches = retrieve("What is RSI?")
    assert matches
    assert any("RSI" in match["text"] for match in matches)


def test_unknown_question_has_no_sources():
    result = answer("zebra volcano")
    assert result["mode"] == "none"
    assert result["sources"] == []


def test_empty_knowledge_folder_returns_no_matches(tmp_path):
    assert retrieve("RSI", folders=[tmp_path]) == []


def test_answers_include_document_sources():
    result = answer("moving average")
    assert result["sources"]
    assert any(source.endswith("indicators.md") for source in result["sources"])


def test_local_market_answers_cover_common_questions():
    questions = [
        "What is the stock market?",
        "What is NSE?",
        "What is BSE?",
        "What is a share?",
        "What is a stock price?",
        "What is RSI?",
        "What is MACD?",
        "What is a moving average?",
        "What is a bullish market?",
        "What is a bearish market?",
        "How does AI stock prediction work?",
        "How accurate is the prediction model?",
        "How do I search for stocks?",
        "How do I add stocks to my watchlist?",
        "What does the prediction result mean?",
    ]

    for question in questions:
        assert local_market_answer(question), question


def test_mcp_tools_are_registered():
    tools = asyncio.run(mcp.list_tools())
    assert {tool.name for tool in tools} == {
        "ask_project_docs",
        "get_company_info",
        "get_stock_history",
        "get_stock_quote",
        "predict_next_close",
    }


def test_mcp_rejects_unsupported_period():
    assert "error" in get_stock_history("AAPL", "2d")


def test_mcp_returns_market_data_errors(monkeypatch):
    def fail_fetch(*args, **kwargs):
        raise MarketDataError("No market data was returned.")

    monkeypatch.setattr("app.chatbot.mcp_server.fetch_history", fail_fetch)
    assert "error" in get_stock_history("BAD")


def test_mcp_prediction_returns_model_error(monkeypatch):
    monkeypatch.setattr("app.chatbot.mcp_server.fetch_history", lambda *args, **kwargs: object())

    def fail_prediction(*args, **kwargs):
        raise PredictionError("Not enough historical data.")

    monkeypatch.setattr("app.chatbot.mcp_server.predict_or_train", fail_prediction)
    assert "error" in predict_next_close("BAD")


def test_mcp_quote_returns_delayed_quote(monkeypatch):
    history = pd.DataFrame(
        {"Close": [99.0, 100.0]},
        index=pd.date_range("2026-01-01", periods=2, tz="UTC"),
    )
    monkeypatch.setattr("app.chatbot.mcp_server.fetch_history", lambda *args, **kwargs: history)
    result = get_stock_quote("AAPL")
    assert result["symbol"] == "AAPL"
    assert result["price"] == 100
    assert result["source"] == "Yahoo Finance"


def test_mcp_company_info_reports_provider_error(monkeypatch):
    def fail_info(*_):
        raise MarketDataError("Provider unavailable.")

    monkeypatch.setattr("app.chatbot.mcp_server.fetch_company_details", fail_info)
    assert "error" in get_company_info("AAPL")


def test_chat_answers_are_logged_for_the_current_user(app, client, auth_headers, monkeypatch):
    monkeypatch.setattr(
        "app.routes.chatbot.stockbot_answer",
        lambda _message: ("RSI is a momentum indicator used to describe recent price changes.", "Local assistant"),
    )

    response = client.post(
        "/api/chat",
        json={"message": "What is RSI?", "mode": "general"},
        headers=auth_headers,
    )

    assert response.status_code == 200
    with app.app_context():
        usage_model = app.extensions["marketmind_extra"]["models"].AIUsageLog
        rows = usage_model.query.filter_by(user_id=1).all()
        assert len(rows) == 1
        assert rows[0].tool_name == "Local assistant"
        assert rows[0].validation_status == "passed"


def test_new_prediction_training_is_recorded(app, client, auth_headers, monkeypatch):
    history = pd.DataFrame(
        {"Close": [100.0, 101.0]},
        index=pd.date_range("2026-01-01", periods=2, freq="D"),
    )
    result = {
        "symbol": "AAPL",
        "last_close": 101.0,
        "predicted_price": 102.0,
        "model_name": "Extra Trees",
        "model_status": "trained",
        "metrics": {
            "train_observations": 100,
            "test_observations": 20,
            "test_mae_return": 0.01,
            "test_rmse_return": 0.02,
            "baseline_mae_return": 0.015,
        },
    }
    monkeypatch.setattr("app.routes.prediction.fetch_history", lambda *_args, **_kwargs: history)
    monkeypatch.setattr("app.routes.prediction.predict_or_train", lambda *_args, **_kwargs: result)

    response = client.post("/api/predictions/AAPL", headers=auth_headers)

    assert response.status_code == 200
    with app.app_context():
        evaluation_model = app.extensions["marketmind_extra"]["models"].ModelEvaluation
        evaluation = evaluation_model.query.one()
        assert evaluation.symbol == "AAPL"
        assert evaluation.train_rows == 100
        assert evaluation.test_rows == 20
        assert evaluation.baseline_mae == 0.015
