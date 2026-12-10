# MarketMind — Stock Market Analysis and Prediction

MarketMind is a full-stack academic project for exploring historical stock prices, tracking a personal watchlist, and evaluating experimental next-session price estimates. The browser app is built with React/Vite; a Flask REST API owns persistence, market data, model training, and chatbot requests.

## Features

- Username or email registration/login with JWT-protected personal routes.
- Quote and historical-price charts from Yahoo Finance (delayed/historical data).
- Per-user watchlist and prediction history.
- Per-user target-price alerts, checked by a service-key-protected endpoint.
- Authenticated market overview and stock comparison, personal portfolio tracking, prediction evaluation reports, and AI-response usage logs.
- Per-symbol Random Forest / Extra Trees return model selection using chronological train/validation splits, with test metrics compared to a zero-return baseline.
- One saved Joblib model per symbol.
- Educational StockBot with optional Groq integration and a local fallback.
- Project-document Q&A with TF-IDF retrieval, cited Markdown sources, and optional Groq answers.
- Optional MCP tools for project-document search and Yahoo Finance history.
- Optional n8n price-alert workflow, OpenClaw skill, GitHub Actions CI, and Docker Compose deployment.
- Admin-only aggregate usage dashboard.
- Responsive dark dashboard.

The API creates the additional portfolio, model-evaluation, and AI-usage tables on startup. AI queries and response summaries are stored for the authenticated user; do not submit secrets or sensitive personal information in chat.

## Requirements

- Python 3.12 or newer
- Node.js 22 or newer and npm
- Internet access for Yahoo Finance; `GROQ_API_KEY` is optional

## Run locally (Windows PowerShell)

From the folder containing this README:

### Backend

```powershell
cd backend
py -3.12 -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\venv\Scripts\python.exe run.py
```

The API listens at `http://127.0.0.1:5000`. The SQLite database is created on first start. To enable an administrator, set both `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `backend\.env` before starting. Never use public/demo credentials for the administrator account. For generated document answers, set `GROQ_API_KEY` and `GROQ_MODEL`; without them, Project docs mode returns matching passages with their source names.

### Frontend

In another terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL (normally `http://127.0.0.1:5173`). Change `VITE_API_URL` if the Flask API is hosted elsewhere.

### Project Q&A and MCP

The StockBot page has a **Project docs** mode that searches Markdown/text files in `backend\knowledge`, the project `docs` folder, and the README. Add project notes as `.md` or `.txt` files under `backend\knowledge`.

The optional MCP server is configured in `.vscode\mcp.json`. After installing backend requirements into `backend\venv`, use VS Code's MCP controls to start the `marketmind` server. It exposes `ask_project_docs`, `get_stock_quote`, `get_company_info`, `get_stock_history`, and `predict_next_close`. To run it manually from the backend folder:

```powershell
.\venv\Scripts\python.exe mcp_server.py
```

### Price alerts and n8n

Create and manage alerts from the **Alerts** page. To let a scheduler check them, set a long random `SERVICE_KEY` in `backend\.env`, then import `n8n\stock-alerts.json` into n8n and replace its header placeholder with the same key. The workflow checks waiting alerts every 15 minutes. If n8n runs in a container, change its API URL to an address that reaches the host (for example `http://host.docker.internal:5000/api/alerts/check`). Triggered alerts are recorded in the app; the workflow does not send email or push notifications.

### Docker

With Docker Compose installed, copy and edit the backend environment file, then launch the frontend and API:

```powershell
Copy-Item backend\.env.example backend\.env
# Set strong SECRET_KEY and JWT_SECRET_KEY values in backend\.env before use.
docker compose up --build
```

Open `http://localhost:8080`. SQLite data and saved models persist in the Compose volume.

### OpenClaw

Install OpenClaw using the [official Windows instructions](https://docs.openclaw.ai/start/getting-started) (PowerShell installer: `iwr -useb https://openclaw.ai/install.ps1 | iex`). OpenClaw requires Node.js 24.16+ or 26.1+; the OpenClaw docs recommend patched releases 24.22.1+ or 26.12.1+.

Run `openclaw onboard` and configure an AI provider/API key in its local setup. Do not put that key in this repository or send it in chat. Then connect the backend MCP server from OpenClaw's **Settings → MCP → Add server**:

- Transport: **Stdio**
- Command: `backend\venv\Scripts\python.exe`
- Arguments: `backend\mcp_server.py`
- Working directory: the absolute `backend` folder path

The project MCP server exposes `get_stock_quote`, `get_company_info`, `get_stock_history`, `predict_next_close`, and `ask_project_docs`. Use **Probe/Doctor** in OpenClaw to verify the server and tools. Install the project skill by copying `openclaw\skills\stock-project` into `<OpenClaw workspace>\skills\stock-project`, then start a new session. Ask **“Analyze AAPL stock.”** The skill instructs the agent to call quote, company-info, one-year history, and prediction tools; Yahoo Finance access and a configured OpenClaw model are required for an end-to-end live answer.

For detailed OpenClaw setup and MCP configuration, see [Getting started](https://docs.openclaw.ai/start/getting-started) and [Connect MCP servers](https://docs.openclaw.ai/tools/mcp).

### Tests and production build

```powershell
cd backend
.\venv\Scripts\python.exe -m pytest
```

```powershell
cd frontend
npm run build
```

## Data and model notes

Quotes and history are provided by Yahoo Finance and can be delayed. The app does not substitute made-up market values when the provider fails. Prediction targets are next-day returns, not raw prices. Rows are kept in chronological order: 70% training, 15% validation for model selection, and 15% held-out testing. The held-out model MAE and "tomorrow equals today" baseline MAE are shown in the analysis result.

Saved estimators are stored under `backend\models\` and keyed by ticker. Delete a ticker’s `.joblib` file to retrain it after changing model logic. The prediction is an experimental statistical output only; it is not a forecast guarantee or investment recommendation.

## Project layout

```text
stock-market-ai/
  backend/
    app/             Flask API, models, market data, ML and chatbot services
    knowledge/       Markdown/text knowledge base for project Q&A
    mcp_server.py    Optional MCP stdio entry point
    Dockerfile       Containerized API
  n8n/               Optional scheduled alert workflow
  openclaw/          Optional local assistant skill
    tests/           API and prediction tests
    config.py
    run.py
  docs/              Architecture, diagrams, database and API references
  frontend/
    src/             React pages, components, context and API client
```
