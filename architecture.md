# Architecture

React (browser) talks to a Flask REST API over JSON. Only Flask touches the database, Yahoo Finance and Groq.

## Components
| Component | Purpose |
|---|---|
| React pages | Screens, forms and navigation |
| React Router | Page routing and protected routes |
| Axios service | Calls the API and attaches the JWT |
| Recharts | Price and prediction charts |
| Bootstrap 5.3 | Responsive layout, dark and light themes |
| Auth API | Registration, login, profile |
| Stock API | Search, quote, history |
| Prediction API | Runs the model, stores results |
| Chatbot API | Groq, with local fallback |
| Watchlist / History API | Per-user saved data |
| Market / Portfolio API | Market overview, comparisons, and per-user holdings |
| Reports / AI Usage API | Held-out model metrics and per-user AI interaction logs |
| Admin API | Usage counts, admins only |
| SQLite + SQLAlchemy | Persistent storage |
| yfinance | Historical and delayed prices |
| scikit-learn + Joblib | Training, evaluation, saved models |

## Design decisions
1. **Login ID:** `vansh@123` is not an email address, so login accepts a username or an email.
2. **Admin:** `users` gets an extra `is_admin` column. The public demo account is never an admin.
3. **Prediction target:** models predict the next day's return, converted back to a price. Random Forest cannot predict values outside its training range, so raw price targets fail on trending stocks.
4. **No leakage:** chronological train (70%), validation (15%), test (15%). Validation picks the model; test metrics are reported.
5. **Baseline:** results are compared with "tomorrow equals today" so accuracy is judged honestly.
6. **One model per stock**, saved as a `.joblib` file.
7. **Data honesty:** prices are labelled delayed/historical with source and timestamp. Failures show an error, never invented numbers.

## Implemented project structure
```
stock-market-ai/
  README.md, .gitignore
  docs/ architecture.md, diagrams.md
        database-design.md, api-documentation.md
  backend/
    requirements.txt, .env.example
    config.py, run.py
    app/           Flask app, SQLAlchemy models, REST routes
    app/services/  market data
    app/ml/        features and prediction
    app/chatbot/   Groq client and local fallback
    tests/         auth, user features and prediction tests
  frontend/
    package.json, .env.example
    index.html, vite.config.js
    src/           React routes, pages, components, context and API client
```
