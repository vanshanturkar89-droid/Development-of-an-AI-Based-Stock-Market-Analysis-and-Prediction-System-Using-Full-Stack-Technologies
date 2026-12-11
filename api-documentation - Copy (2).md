# REST API

Base URL: `http://127.0.0.1:5000/api`. Requests and responses use JSON. Protected endpoints require `Authorization: Bearer <JWT>`. Error responses use `{"error":"..."}`.

## Health and account

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | No | API liveness |
| `POST` | `/auth/register` | No | Create account; body: `username`, `email`, `password` |
| `POST` | `/auth/login` | No | Login; body: `login` (username or email), `password` |
| `GET` | `/auth/profile` | Yes | Current user's profile |
| `PUT` | `/auth/profile` | Yes | Update `email`; optional `password` |

Registration returns `{ "token": "...", "user": {...} }`. Usernames may include `@` (for example `vansh@123`) and passwords must be at least eight characters.

## Stocks and predictions

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/stocks/{symbol}/quote` | No | Latest available quote and source timestamp |
| `GET` | `/stocks/{symbol}/info` | No | Company name, sector, industry, and available Yahoo Finance details |
| `GET` | `/stocks/{symbol}/history` | No | Up to one year of daily OHLCV history |
| `POST` | `/predictions/{symbol}` | Yes | Train/load model, return next-session estimate, save history |
| `GET` | `/history` | Yes | Current user's latest 100 saved predictions |

Stock responses identify Yahoo Finance as the source and label data historical/delayed. A missing provider response is returned as an error rather than a synthetic quote. Prediction output includes `predicted_price`, `predicted_return_percent`, `model_name`, held-out test metrics, and `market_context` containing a simple 1-year chart-direction indicator, the model's next-session estimate, price-versus-moving-average context, 14-day RSI, and test-set comparison with the no-change baseline. The chart indicator labels an upward trend as a potential buy signal and a downward trend as not a buy signal; it is a simple historical heuristic, not personalized advice or a guarantee. An insufficient dataset returns `422`.

## Personal features and administration

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/watchlist` | Yes | List current user's tickers and available quotes |
| `POST` | `/watchlist` | Yes | Add ticker; body: `{ "symbol": "AAPL" }` |
| `DELETE` | `/watchlist/{id}` | Yes | Remove current user's ticker |
| `GET` | `/alerts` | Yes | List current user's price alerts |
| `POST` | `/alerts` | Yes | Create `{ "symbol": "AAPL", "target_price": 200, "direction": "above" }` |
| `DELETE` | `/alerts/{id}` | Yes | Delete current user's alert |
| `POST` | `/alerts/check` | `X-Service-Key` | Check all waiting alerts against latest available prices |
| `POST` | `/chat` | Yes | Submit `{ "message": "...", "mode": "general" }` to StockBot, or use `"mode": "project_docs"` for cited document retrieval |
| `GET` | `/chat/history` | Yes | Current user's most recent 50 exchanges |
| `GET` | `/admin/stats` | Admin | Aggregate usage and popular predicted tickers |

An unconfigured Groq key uses the local educational fallback for general chat and passage retrieval for project-doc mode. Project-doc responses include a `sources` array. The optional MCP server exposes `ask_project_docs`, `get_stock_quote`, `get_company_info`, `get_stock_history`, and `predict_next_close` over stdio.

Alert checking is disabled with `503` until `SERVICE_KEY` is configured. Alert checks return `{ "triggered": [...], "errors": [...] }`; provider failures leave affected alerts waiting for a later check. The scheduled n8n workflow calls this service-key-protected endpoint.

## Market, portfolio, and reporting

These endpoints require a JWT. Portfolio records and AI usage logs are scoped to the current user. Compare requests accept 2–5 distinct symbols and periods `1mo`, `3mo`, `6mo`, `1y`, `2y`, or `5y`.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/market/overview` | Available index quotes and a market summary; returns `502` if all providers fail. |
| `GET` | `/stocks/compare?symbols=TCS.NS,INFY.NS&period=6mo` | Compare normalized prices, period returns, volatility, and drawdowns. |
| `GET` | `/portfolio` | List the current user's holdings. |
| `POST` | `/portfolio` | Add a holding; body: `{ "symbol": "AAPL", "quantity": 2, "buy_price": 150, "buy_date": "2025-01-15" }`. `buy_date` is optional. |
| `PUT` | `/portfolio/{id}` | Update one or more of `quantity`, `buy_price`, and `buy_date` for the current user's holding. |
| `DELETE` | `/portfolio/{id}` | Delete the current user's holding. |
| `GET` | `/portfolio/performance` | Live-price valuation and profit/loss; totals exclude holdings with unavailable quotes. |
| `GET` | `/reports/prediction` | Paginated stored held-out model evaluations; optional `symbol`, `limit`, and `offset` filters. |
| `GET` | `/ai-usage` | Paginated AI usage and response-validation records; optional `tool` and `status` filters. |

Successful chatbot answers are logged automatically. New model evaluations are recorded when a prediction request trains a model; loading an existing saved model does not create another evaluation. The AI response validator is heuristic only, not a factuality check.
