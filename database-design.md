# Database design

SQLite is the default store and SQLAlchemy creates the schema when the API starts.

| Table | Important fields | Relationships / constraints |
|---|---|---|
| `user` | `id`, `username`, `email`, `password_hash`, `is_admin`, `created_at` | Username and email are unique. User owns watchlist entries, predictions, and chat messages. |
| `watchlist` | `id`, `user_id`, `stock_symbol`, `created_at` | Foreign key to `user`; a user can save a ticker only once. |
| `price_alert` | `id`, `user_id`, `stock_symbol`, `target_price`, `direction`, `status`, `trigger_price`, `triggered_at`, `created_at` | Foreign key to `user`; limited to 20 waiting alerts per user. |
| `prediction` | `id`, `user_id`, `stock_symbol`, `actual_last_close`, `predicted_price`, `prediction_date`, `model_name`, `created_at` | Foreign key to `user`; records each successful estimate. |
| `chat_message` | `id`, `user_id`, `message`, `response`, `created_at` | Foreign key to `user`; stores each StockBot exchange. |
| `portfolio_holdings` | `id`, `user_id`, `symbol`, `quantity`, `buy_price`, `buy_date`, timestamps | User-scoped holdings; positive quantity and buy price. `user_id` is indexed without a foreign key. |
| `model_evaluations` | `id`, `symbol`, `model_type`, train/test row counts, held-out metrics, `trained_at` | Stores training evaluations and optional no-change baseline metrics. |
| `ai_usage_log` | `id`, `user_id`, tool/model, purpose, query, response summary, validation status, `created_at` | User-scoped AI interaction log; `user_id` is indexed without a foreign key. Automated validation is heuristic only. |

Passwords are stored as Werkzeug password hashes. The admin bit is not user-editable; an administrator is provisioned only from the backend's `ADMIN_USERNAME` and `ADMIN_PASSWORD` environment variables. JWT identity is the user ID. All user-owned reads and mutations are scoped to that identity.

Price checks use the latest available daily close and require the separate `SERVICE_KEY`; provider errors leave an alert in `waiting` state for a later check. The scheduled n8n workflow does not contact users or send notifications.

Models are not stored in SQLite. A ticker-keyed `.joblib` estimator lives in `backend/models/`; it can be rebuilt by removing that file. No external API keys or credentials are stored in the database.

The API creates the three extra tables above on startup. AI usage records include user queries and response summaries; avoid sending secrets or sensitive personal information to chat.
