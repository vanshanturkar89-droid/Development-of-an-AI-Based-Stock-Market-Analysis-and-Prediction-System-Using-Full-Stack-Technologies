import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import StockChart from "../components/StockChart";

const money = (value) => `$${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const shortDate = (value) => value ? new Date(value).toLocaleDateString() : "—";

const GENERAL_PROMPTS = [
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
];

const FEATURED_STOCKS = [
  { name: "Apple", symbol: "AAPL" },
  { name: "NVIDIA", symbol: "NVDA" },
  { name: "Microsoft", symbol: "MSFT" },
  { name: "Amazon", symbol: "AMZN" },
  { name: "Alphabet (Google)", symbol: "GOOGL" },
  { name: "Meta Platforms", symbol: "META" },
  { name: "Tesla", symbol: "TSLA" },
  { name: "Netflix", symbol: "NFLX" },
  { name: "Broadcom", symbol: "AVGO" },
  { name: "AMD", symbol: "AMD" },
  { name: "Intel", symbol: "INTC" },
  { name: "Walmart", symbol: "WMT" },
  { name: "JPMorgan Chase", symbol: "JPM" },
  { name: "Coca-Cola", symbol: "KO" },
  { name: "PepsiCo", symbol: "PEP" },
  { name: "Oracle", symbol: "ORCL" },
  { name: "Adobe", symbol: "ADBE" },
  { name: "Salesforce", symbol: "CRM" },
  { name: "Uber", symbol: "UBER" },
  { name: "McDonald's", symbol: "MCD" },
];

function PageTitle({ eyebrow, title, action }) {
  return <div className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1></div>{action}</div>;
}

export function Dashboard() {
  const { user } = useAuth();
  const [watchlist, setWatchlist] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api.get("/watchlist"), api.get("/history")])
      .then(([watch, records]) => { setWatchlist(watch.data.watchlist); setHistory(records.data.history); })
      .catch((requestError) => setError(errorMessage(requestError)));
  }, []);
  return <main className="container app-container">
    <PageTitle eyebrow="MONDAY, MARKET WATCH" title={`Good to see you, ${user.username}.`} action={<Link to="/stocks" className="btn btn-lime">Explore stocks <span>↗</span></Link>} />
    {error && <div className="alert alert-warning">{error}</div>}
    <div className="row g-3 mb-4">
      <div className="col-md-4"><div className="stat-card"><span>TRACKING</span><strong>{watchlist.length}</strong><small>symbols in your watchlist</small></div></div>
      <div className="col-md-4"><div className="stat-card"><span>MODEL RUNS</span><strong>{history.length}</strong><small>saved predictions</small></div></div>
      <div className="col-md-4"><div className="stat-card"><span>YOUR WORKSPACE</span><strong className="stat-word">Ready</strong><small>market data is delayed / historical</small></div></div>
    </div>
    <div className="row g-4">
      <section className="col-lg-7"><div className="panel h-100">
        <div className="section-heading"><div><span className="eyebrow">YOUR LIST</span><h2>Watchlist</h2></div><Link to="/watchlist" className="text-link">View all →</Link></div>
        {watchlist.length ? <div className="table-responsive"><table className="table market-table"><thead><tr><th>SYMBOL</th><th>LAST PRICE</th><th>DAY CHANGE</th></tr></thead><tbody>{watchlist.slice(0, 5).map((item) => <tr key={item.id}><td><Link to={`/stocks?symbol=${item.symbol}`} className="symbol-link">{item.symbol}</Link></td><td>{item.quote ? money(item.quote.price) : item.quote_error || "Unavailable"}</td><td className={item.quote?.change >= 0 ? "positive" : "negative"}>{item.quote ? `${item.quote.change >= 0 ? "+" : ""}${item.quote.change_percent.toFixed(2)}%` : "—"}</td></tr>)}</tbody></table></div> : <EmptyState title="Your watchlist is quiet." body="Add tickers as you explore to keep an eye on them here." link="/stocks" label="Find a stock" />}
      </div></section>
      <section className="col-lg-5"><div className="panel h-100">
        <div className="section-heading"><div><span className="eyebrow">RECENT ACTIVITY</span><h2>Predictions</h2></div><Link to="/history" className="text-link">History →</Link></div>
        {history.length ? <div className="activity-list">{history.slice(0, 5).map((row) => <div className="activity-row" key={row.id}><div className="ticker-badge">{row.symbol.slice(0, 1)}</div><div className="activity-main"><strong>{row.symbol}</strong><small>{row.model_name} · {shortDate(row.created_at)}</small></div><div className="activity-price">{money(row.predicted_price)}</div></div>)}</div> : <EmptyState title="No predictions yet." body="Run an estimate from any stock analysis page." link="/stocks" label="Explore a ticker" />}
      </div></section>
    </div>
    <div className="notice-banner mt-4"><span>↗</span><p><strong>Use estimates thoughtfully.</strong> Predictions are experimental, historical data can be delayed, and nothing here is a recommendation to buy or sell.</p></div>
  </main>;
}

export function Stocks() {
  const [symbol, setSymbol] = useState(new URLSearchParams(window.location.search).get("symbol") || "");
  const [quote, setQuote] = useState(null);
  const [chart, setChart] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function loadTicker(value) {
    const ticker = value.trim().toUpperCase();
    if (!ticker) return;
    setSymbol(ticker); setError(""); setQuote(null); setChart([]); setPrediction(null); setSaved(false); setBusy(true);
    try {
      const [quoteResponse, historyResponse] = await Promise.all([
        api.get(`/stocks/${encodeURIComponent(ticker)}/quote`),
        api.get(`/stocks/${encodeURIComponent(ticker)}/history`),
      ]);
      setQuote(quoteResponse.data); setChart(historyResponse.data.history);
    } catch (requestError) { setError(errorMessage(requestError)); }
    finally { setBusy(false); }
  }
  async function search(event) {
    event?.preventDefault();
    await loadTicker(symbol);
  }
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("symbol");
    if (initial) loadTicker(initial);
  // Initial URL parameters only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addWatchlist() {
    try { await api.post("/watchlist", { symbol }); setSaved(true); }
    catch (requestError) { setError(errorMessage(requestError)); }
  }
  async function runPrediction() {
    setError(""); setBusy(true);
    try { const { data } = await api.post(`/predictions/${encodeURIComponent(symbol)}`); setPrediction(data); }
    catch (requestError) { setError(errorMessage(requestError)); }
    finally { setBusy(false); }
  }

  return <main className="container app-container">
    <PageTitle eyebrow="MARKET EXPLORER" title="Find your next angle." />
    <section className="search-panel panel">
      <form className="search-form" onSubmit={search}><div className="search-input-wrap"><span>⌕</span><input aria-label="Stock ticker" value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} placeholder="Search a ticker, e.g. AAPL" maxLength="20" /></div><button className="btn btn-lime" disabled={busy}>{busy ? "Loading…" : "Analyze ticker"} <span>→</span></button></form>
      <p className="fine-print mb-0">Enter any Yahoo Finance ticker or choose one of these 20 companies.</p>
    </section>
    <section className="featured-stocks panel mt-3">
      <div className="section-heading"><div><span className="eyebrow">POPULAR COMPANIES</span><h2>Choose a stock to analyze</h2></div><span className="company-count">20 COMPANIES</span></div>
      <div className="featured-stock-grid">{FEATURED_STOCKS.map((stock) =>
        <button
          className={`featured-stock ${symbol === stock.symbol ? "selected" : ""}`}
          key={stock.symbol}
          type="button"
          onClick={() => loadTicker(stock.symbol)}
          disabled={busy}
          aria-pressed={symbol === stock.symbol}
        >
          <strong>{stock.name}</strong><span>{stock.symbol}</span>
        </button>
      )}</div>
    </section>
    {error && <div className="alert alert-warning mt-3">{error}</div>}
    {quote && <div className="row g-4 mt-1">
      <section className="col-lg-8"><div className="panel">
        <div className="section-heading stock-head"><div><div className="eyebrow">PRICE OVERVIEW · {FEATURED_STOCKS.find((stock) => stock.symbol === quote.symbol)?.name || quote.symbol}</div><h2>{money(quote.price)} <span className={quote.change >= 0 ? "positive" : "negative"}>{quote.change >= 0 ? "+" : ""}{quote.change_percent.toFixed(2)}%</span></h2></div><button className={`btn ${saved ? "btn-success" : "btn-outline-light"}`} onClick={addWatchlist} disabled={saved}>{saved ? "✓ Saved" : "+ Watchlist"}</button></div>
        <div className="chart-caption"><span>1Y PRICE HISTORY</span><span>{quote.source} · {shortDate(quote.as_of)}</span></div><StockChart data={chart} />
        <p className="fine-print mb-0 mt-2">{quote.data_note}</p>
      </div></section>
      <section className="col-lg-4"><div className="panel prediction-panel">
        <div className="eyebrow">EXPERIMENTAL MODEL</div><h2>Next-session estimate</h2>
        <p className="muted">Estimate the next daily return from historical price and volume patterns.</p>
        <button className="btn btn-lime w-100" onClick={runPrediction} disabled={busy}>{busy ? "Evaluating model…" : "Run prediction"} <span>↗</span></button>
        {prediction && <div className="prediction-result mt-4"><small>MODEL ESTIMATE</small><strong>{money(prediction.predicted_price)}</strong><span className={prediction.trend === "up" ? "positive" : "negative"}>{prediction.predicted_return_percent >= 0 ? "+" : ""}{prediction.predicted_return_percent.toFixed(2)}% estimated</span><div className="metric-box"><div><span>Model</span><b>{prediction.model_name}</b></div><div><span>Test MAE</span><b>{(prediction.metrics.test_mae_return * 100).toFixed(2)}%</b></div><div><span>Baseline MAE</span><b>{(prediction.metrics.baseline_mae_return * 100).toFixed(2)}%</b></div></div>
          <div className="timing-context">
            <small>CHART-BASED INDICATOR · 1 YEAR</small>
            <strong className={`chart-signal-${prediction.market_context.chart_signal_status}`}>{prediction.market_context.chart_signal}</strong>
            <p>One-year chart change: {prediction.market_context.chart_change_percent >= 0 ? "+" : ""}{prediction.market_context.chart_change_percent.toFixed(2)}%</p>
            <p>{prediction.market_context.trend_context}</p>
            <div className="timing-detail"><span>14-day RSI</span><b>{prediction.market_context.rsi_14}</b></div>
            <div className="timing-detail"><span>Next-session model</span><b>{prediction.market_context.outlook}</b></div>
            <p>{prediction.market_context.test_comparison}</p>
            <p className="fine-print mb-0">{prediction.market_context.note}</p>
          </div>
          <p className="fine-print mb-0">{prediction.disclaimer}</p></div>}
      </div></section>
    </div>}
    {!quote && !error && !busy && <div className="empty-explore"><div className="empty-orbit">↗</div><h2>Choose a company above.</h2><p>We’ll load its latest available quote and historical prices. Select “Run prediction” to get its experimental next-session estimate.</p></div>}
  </main>;
}

export function Watchlist() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  function load() { setBusy(true); api.get("/watchlist").then(({ data }) => setItems(data.watchlist)).catch((e) => setError(errorMessage(e))).finally(() => setBusy(false)); }
  useEffect(load, []);
  async function remove(id) { try { await api.delete(`/watchlist/${id}`); setItems(items.filter((item) => item.id !== id)); } catch (e) { setError(errorMessage(e)); } }
  return <main className="container app-container"><PageTitle eyebrow="SAVED TICKERS" title="Your watchlist." action={<Link className="btn btn-lime" to="/stocks">Add a ticker <span>↗</span></Link>} />
    {error && <div className="alert alert-warning">{error}</div>}
    <section className="panel">{busy ? <p className="muted">Loading your list…</p> : items.length ? <div className="table-responsive"><table className="table market-table align-middle"><thead><tr><th>SYMBOL</th><th>LAST PRICE</th><th>DAY CHANGE</th><th>ADDED</th><th /></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><Link to={`/stocks?symbol=${item.symbol}`} className="symbol-link">{item.symbol}</Link></td><td>{item.quote ? money(item.quote.price) : item.quote_error || "Unavailable"}</td><td className={item.quote?.change >= 0 ? "positive" : "negative"}>{item.quote ? `${item.quote.change_percent.toFixed(2)}%` : "—"}</td><td>{shortDate(item.created_at)}</td><td><button className="btn btn-quiet btn-sm" onClick={() => remove(item.id)}>Remove</button></td></tr>)}</tbody></table></div> : <EmptyState title="Nothing saved yet." body="Search a ticker and use Add to watchlist." link="/stocks" label="Explore stocks" />}</section>
  </main>;
}

export function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [form, setForm] = useState({ symbol: "", target_price: "", direction: "above" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/alerts")
      .then(({ data }) => setAlerts(data.alerts))
      .catch((requestError) => setError(errorMessage(requestError)));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/alerts", {
        ...form,
        symbol: form.symbol.trim().toUpperCase(),
        target_price: Number(form.target_price),
      });
      setAlerts((current) => [data, ...current]);
      setForm({ symbol: "", target_price: "", direction: "above" });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function removeAlert(id) {
    setError("");
    try {
      await api.delete(`/alerts/${id}`);
      setAlerts((current) => current.filter((alert) => alert.id !== id));
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  return <main className="container app-container">
    <PageTitle eyebrow="PRICE MONITORING" title="Price alerts." action={<Link className="btn btn-lime" to="/stocks">Explore stocks <span>↗</span></Link>} />
    <div className="notice-banner mb-4"><span>↗</span><p><strong>Alerts are checked by the optional scheduler.</strong> Configure the n8n workflow and SERVICE_KEY to check prices automatically. Quotes may be delayed.</p></div>
    {error && <div className="alert alert-warning">{error}</div>}
    <section className="panel mb-4">
      <div className="section-heading"><div><span className="eyebrow">NEW ALERT</span><h2>Set a target price</h2></div></div>
      <form className="alert-form" onSubmit={submit}>
        <label><span>Stock ticker</span><input className="form-control" value={form.symbol} onChange={(event) => setForm({ ...form, symbol: event.target.value.toUpperCase() })} maxLength="20" required placeholder="e.g. AAPL" /></label>
        <label><span>When price is</span><select className="form-select" value={form.direction} onChange={(event) => setForm({ ...form, direction: event.target.value })}><option value="above">At or above</option><option value="below">At or below</option></select></label>
        <label><span>Target price</span><input className="form-control" type="number" min="0.01" step="0.01" value={form.target_price} onChange={(event) => setForm({ ...form, target_price: event.target.value })} required placeholder="0.00" /></label>
        <button className="btn btn-lime" disabled={busy}>{busy ? "Saving…" : "Create alert"}</button>
      </form>
    </section>
    <section className="panel alerts-list-panel">
      <div className="section-heading alerts-section-heading"><div><span className="eyebrow">YOUR PRICE CONDITIONS</span><h2>Alerts</h2></div><span className="company-count alerts-count">{alerts.length} TOTAL</span></div>
      {alerts.length ? <div className="table-responsive alerts-table-wrap"><table className="table market-table align-middle alerts-table"><thead><tr><th scope="col">SYMBOL</th><th scope="col">CONDITION</th><th scope="col">STATUS</th><th scope="col">TRIGGER PRICE</th><th scope="col">CREATED</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead><tbody>{alerts.map((alert) => <tr key={alert.id}><td><Link to={`/stocks?symbol=${alert.symbol}`} className="symbol-link">{alert.symbol}</Link></td><td>{alert.direction === "above" ? "At/above" : "At/below"} {money(alert.target_price)}</td><td><span className={alert.status === "triggered" ? "positive" : "muted"}>{alert.status}</span></td><td className={alert.trigger_price == null ? "alerts-placeholder" : ""}>{alert.trigger_price == null ? "—" : money(alert.trigger_price)}</td><td>{shortDate(alert.triggered_at || alert.created_at)}</td><td className="alerts-action-cell"><button className="btn btn-quiet btn-sm" onClick={() => removeAlert(alert.id)}>Remove</button></td></tr>)}</tbody></table></div> : <EmptyState title="No alerts set." body="Create a target price condition above. The scheduled checker will evaluate it using the latest available market data." link="/stocks" label="Explore stocks" />}
    </section>
  </main>;
}

export function History() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/history").then(({ data }) => setItems(data.history)).catch((e) => setError(errorMessage(e))); }, []);
  return <main className="container app-container"><PageTitle eyebrow="MODEL ACTIVITY" title="Prediction history." />
    {error && <div className="alert alert-warning">{error}</div>}
    <section className="panel">{items.length ? <div className="table-responsive"><table className="table market-table"><thead><tr><th>SYMBOL</th><th>LAST CLOSE</th><th>ESTIMATE</th><th>MODEL</th><th>RUN DATE</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><Link to={`/stocks?symbol=${item.symbol}`} className="symbol-link">{item.symbol}</Link></td><td>{money(item.actual_last_close)}</td><td>{money(item.predicted_price)}</td><td>{item.model_name}</td><td>{shortDate(item.created_at)}</td></tr>)}</tbody></table></div> : <EmptyState title="Your history starts with an estimate." body="Run a prediction from a stock’s analysis page. Results are saved to your account." link="/stocks" label="Find a stock" />}</section>
  </main>;
}

export function Profile() {
  const { user, updateUser } = useAuth();
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try { const { data } = await api.put("/auth/profile", { email, ...(password ? { password } : {}) }); updateUser(data.user); setPassword(""); setMessage("Profile updated."); }
    catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  return <main className="container app-container"><PageTitle eyebrow="ACCOUNT SETTINGS" title="Your profile." />
    <div className="row"><div className="col-lg-7"><section className="panel"><div className="profile-id"><div className="avatar avatar-large">{user.username.slice(0, 1).toUpperCase()}</div><div><h2>{user.username}</h2><span className="muted">{user.is_admin ? "Administrator" : "Member"}</span></div></div>
      <form className="auth-form mt-4" onSubmit={submit}>{error && <div className="alert alert-danger">{error}</div>}{message && <div className="alert alert-success">{message}</div>}
        <label className="form-label">Username</label><input className="form-control" value={user.username} disabled />
        <label className="form-label mt-3">Email</label><input className="form-control" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="form-label mt-3">New password <span className="muted">(optional)</span></label><input className="form-control" type="password" minLength="8" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Leave blank to keep your password" />
        <button className="btn btn-lime mt-4" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      </form></section></div></div>
  </main>;
}

export function Chatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("general");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get("/chat/history").then(({ data }) => setMessages(data.messages)).catch((e) => setError(errorMessage(e))); }, []);
  async function submit(event) {
    event.preventDefault();
    const message = input.trim();
    if (!message) return;
    setInput(""); setError(""); setBusy(true);
    setMessages((current) => [...current, { message, pending: true }]);
    try { const { data } = await api.post("/chat", { message, mode }); setMessages((current) => [...current.filter((row) => !row.pending), { message, response: data.response, provider: data.provider, sources: data.sources }]); }
    catch (e) { setMessages((current) => current.filter((row) => !row.pending)); setInput(message); setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  return <main className="container app-container"><PageTitle eyebrow="MARKET EDUCATION" title="Ask StockBot." />
    <div className="chat-shell panel">
      <div className="chat-intro"><div className="bot-avatar">M</div><div><strong>StockBot</strong><small>Here to explain market concepts, not make decisions for you.</small></div></div>
      <div className="chat-mode-switch" role="group" aria-label="Choose chat mode">
        <button type="button" className={mode === "general" ? "active" : ""} aria-pressed={mode === "general"} onClick={() => setMode("general")}>StockBot</button>
        <button type="button" className={mode === "project_docs" ? "active" : ""} aria-pressed={mode === "project_docs"} onClick={() => setMode("project_docs")}>Project docs</button>
      </div>
      <div className="chat-messages">{!messages.length && <div className="bot-message"><strong>{mode === "general" ? "Hi, I’m StockBot." : "Ask about the project."}</strong><p>{mode === "general" ? <>Ask me about market basics, indicators, predictions, stock search, or watchlists. For a live quote, head to <Link to="/stocks">Explore</Link>.</> : "I’ll search the project README, architecture, API, database, and indicator notes. Sources are shown with each answer."}</p><div className="prompt-chips">{mode === "general" ? GENERAL_PROMPTS.map((prompt) => <button key={prompt} onClick={() => setInput(prompt)}>{prompt}</button>) : <><button onClick={() => setInput("How does the prediction model work?")}>How does prediction work?</button><button onClick={() => setInput("What indicators are documented?")}>Which indicators are documented?</button></>}</div></div>}
        {messages.map((row, i) => <div className="message-pair" key={`${i}-${row.message}`}><div className="user-message">{row.message}</div>{row.pending ? <div className="bot-message muted">StockBot is thinking…</div> : row.response && <div className="bot-message"><p>{row.response}</p>{row.provider && <small>{row.provider}</small>}{row.sources?.length > 0 && <small className="chat-sources">Sources: {row.sources.join(", ")}</small>}</div>}</div>)}
      </div>
      {error && <div className="alert alert-warning mx-4 mb-0">{error}</div>}
      <form className="chat-form" onSubmit={submit}><input value={input} onChange={(e) => setInput(e.target.value)} maxLength="2000" placeholder={mode === "general" ? "Ask a question about the market…" : "Ask a question about this project…"} aria-label="Chat message" /><button className="btn btn-lime" disabled={busy || !input.trim()}>Send <span>↗</span></button></form>
      <p className="fine-print chat-disclaimer">{mode === "general" ? "StockBot can make mistakes. Its responses are educational and are not financial advice." : "Project answers use retrieved documentation passages. Verify details against the cited source."}</p>
    </div>
  </main>;
}

export function Admin() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/admin/stats").then(({ data }) => setStats(data)).catch((e) => setError(errorMessage(e))); }, []);
  return <main className="container app-container"><PageTitle eyebrow="ADMINISTRATION" title="Platform overview." />
    {error && <div className="alert alert-danger">{error}</div>}
    {stats && <><div className="row g-3">{[["Users", stats.users], ["Watchlist items", stats.watchlist_items], ["Price alerts", stats.price_alerts], ["Predictions", stats.predictions], ["Chat messages", stats.chat_messages]].map(([label, count]) => <div className="col-6 col-lg-3" key={label}><div className="stat-card"><span>{label.toUpperCase()}</span><strong>{count}</strong><small>all platform activity</small></div></div>)}</div><section className="panel mt-4"><div className="section-heading"><h2>Most predicted tickers</h2></div>{stats.popular_symbols.length ? stats.popular_symbols.map((item) => <div className="activity-row" key={item.symbol}><strong className="symbol-link">{item.symbol}</strong><span>{item.count} model runs</span></div>) : <p className="muted">No prediction activity yet.</p>}</section></>}
  </main>;
}

function EmptyState({ title, body, link, label }) {
  return <div className="empty-state"><div className="empty-orbit">↗</div><h3>{title}</h3><p>{body}</p><Link to={link} className="text-link">{label} →</Link></div>;
}
