import numpy as np
import pandas as pd

from app.ml.predict import _market_context, predict_or_train


def test_prediction_trains_chronologically_and_persists_model(tmp_path):
    rng = np.random.default_rng(42)
    dates = pd.date_range("2022-01-01", periods=280, freq="B")
    returns = rng.normal(0.0004, 0.012, size=len(dates))
    close = 100 * np.cumprod(1 + returns)
    frame = pd.DataFrame({
        "Close": close,
        "Volume": rng.integers(100_000, 900_000, size=len(dates)),
    }, index=dates)

    first = predict_or_train(frame.copy(), "TEST", tmp_path)
    second = predict_or_train(frame.copy(), "TEST", tmp_path)

    assert first["model_status"] == "trained"
    assert second["model_status"] == "loaded"
    assert first["symbol"] == "TEST"
    assert first["last_close"] > 0
    assert first["predicted_price"] > 0
    assert first["metrics"]["test_observations"] > 0
    assert first["metrics"]["baseline_mae_return"] >= 0
    assert second["metrics"] == first["metrics"]
    assert (tmp_path / "TEST.joblib").is_file()


def test_market_context_reports_estimate_without_buy_sell_advice():
    rising = pd.DataFrame({"Close": np.arange(100.0, 380.0)})
    context = _market_context(rising, 0.01, 0.02, 0.03)

    assert context["outlook"] == "Positive next-session estimate"
    assert context["chart_signal"] == "Upward 1-year trend — potential buy signal"
    assert context["chart_signal_status"] == "positive"
    assert context["chart_change_percent"] > 0
    assert context["trend_context"] == "Price is above its 20- and 50-day averages."
    assert context["rsi_14"] == 100.0
    assert "lower error" in context["test_comparison"]
    assert "does not guarantee future gains" in context["note"]

    falling = pd.DataFrame({"Close": np.arange(380.0, 100.0, -1.0)})
    falling_context = _market_context(falling, -0.01, 0.04, 0.03)
    assert falling_context["outlook"] == "Negative next-session estimate"
    assert falling_context["chart_signal"] == "Downward 1-year trend — not a buy signal"
    assert falling_context["chart_signal_status"] == "negative"
    assert falling_context["chart_change_percent"] < 0
    assert falling_context["trend_context"] == "Price is below its 20- and 50-day averages."
    assert falling_context["rsi_14"] == 0.0
    assert "higher error" in falling_context["test_comparison"]
