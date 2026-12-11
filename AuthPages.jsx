import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { errorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";

function AuthLayout({ title, subtitle, children, footer }) {
  return <main className="auth-page"><section className="auth-card">
    <Link to="/" className="brand mb-4"><span className="brand-mark">M</span> MarketMind</Link>
    <div className="eyebrow">YOUR MARKET WORKSPACE</div>
    <h1>{title}</h1><p className="muted">{subtitle}</p>{children}<div className="auth-footer">{footer}</div>
  </section></main>;
}

export function Login() {
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  async function submit(event) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const { data } = await api.post("/auth/login", form);
      setSession(data); navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (requestError) { setError(errorMessage(requestError)); }
    finally { setBusy(false); }
  }
  return <AuthLayout title="Welcome back." subtitle="Sign in to pick up where you left off." footer={<>New to MarketMind? <Link to="/register">Create an account</Link></>}>
    <form onSubmit={submit} className="auth-form">
      {error && <div className="alert alert-danger">{error}</div>}
      <label className="form-label">Username or email</label><input className="form-control" autoComplete="username" required value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} placeholder="you@example.com" />
      <label className="form-label mt-3">Password</label><input className="form-control" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password" />
      <button className="btn btn-lime w-100 mt-4" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <span>→</span></button>
    </form>
  </AuthLayout>;
}

export function Register() {
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();
  async function submit(event) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const { data } = await api.post("/auth/register", form);
      setSession(data); navigate("/dashboard", { replace: true });
    } catch (requestError) { setError(errorMessage(requestError)); }
    finally { setBusy(false); }
  }
  return <AuthLayout title="Create your account." subtitle="A clearer view of your market starts here." footer={<>Already registered? <Link to="/login">Sign in</Link></>}>
    <form onSubmit={submit} className="auth-form">
      {error && <div className="alert alert-danger">{error}</div>}
      <label className="form-label">Username</label><input className="form-control" minLength="3" maxLength="40" autoComplete="username" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="Choose a username" />
      <label className="form-label mt-3">Email</label><input className="form-control" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
      <label className="form-label mt-3">Password</label><input className="form-control" type="password" minLength="8" autoComplete="new-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" />
      <button className="btn btn-lime w-100 mt-4" disabled={busy}>{busy ? "Creating account…" : "Create account"} <span>→</span></button>
      <p className="fine-print mt-3 mb-0">Your account is private. Never reuse an important password.</p>
    </form>
  </AuthLayout>;
}
