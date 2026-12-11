import { Link } from "react-router-dom";

export default function Home() {
  return (
    <main className="landing container">
      <div className="landing-grid">
        <section>
          <div className="eyebrow"><span className="pulse-dot" /> YOUR MARKET, IN FOCUS</div>
          <h1>Make sense of<br /><span>every market move.</span></h1>
          <p className="landing-copy">Explore historical stock data, track the names you care about, and experiment with transparent machine-learning estimates.</p>
          <div className="d-flex flex-wrap gap-3 mt-4">
            <Link to="/register" className="btn btn-lime btn-lg">Start exploring <span aria-hidden="true">↗</span></Link>
            <Link to="/login" className="btn btn-outline-light btn-lg">Sign in</Link>
          </div>
          <p className="fine-print mt-4">Historical and delayed market data. Predictions are experimental, not financial advice.</p>
        </section>
        <section className="hero-card">
          <div className="hero-card-top"><span>MARKET SNAPSHOT</span><span className="live-tag"><i /> HISTORICAL</span></div>
          <div className="hero-chart">
            <svg viewBox="0 0 540 230" role="img" aria-label="Illustrative market trend graphic">
              <path d="M0 180 C35 174 38 145 70 153 S110 178 140 142 175 155 206 112 245 126 271 96 313 121 341 72 373 100 403 55 440 92 466 48 502 66 540 18" fill="none" stroke="#b8f36b" strokeWidth="4" />
              <path d="M0 180 C35 174 38 145 70 153 S110 178 140 142 175 155 206 112 245 126 271 96 313 121 341 72 373 100 403 55 440 92 466 48 502 66 540 18 V230 H0Z" fill="url(#heroGrad)" opacity=".55" />
              <defs><linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#b8f36b" /><stop offset="1" stopColor="#b8f36b" stopOpacity="0" /></linearGradient></defs>
            </svg>
          </div>
          <div className="hero-metrics"><div><small>BUILT FOR CLARITY</small><strong>Data, not noise.</strong></div><div className="metric-change">Explore <span>→</span></div></div>
        </section>
      </div>
      <section className="feature-strip">
        <div><span className="feature-number">01</span><strong>Understand the past</strong><small>Quotes and historical charts powered by Yahoo Finance.</small></div>
        <div><span className="feature-number">02</span><strong>Test an estimate</strong><small>Compare model performance against a simple baseline.</small></div>
        <div><span className="feature-number">03</span><strong>Keep your view</strong><small>Personal watchlists, prediction history, and StockBot.</small></div>
      </section>
    </main>
  );
}
