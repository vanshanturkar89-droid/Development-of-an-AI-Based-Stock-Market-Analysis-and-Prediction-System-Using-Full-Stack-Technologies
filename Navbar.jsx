import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem("marketmind_theme") || "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("marketmind_theme", theme);
  }, [theme]);
  return (
    <nav className="navbar navbar-expand-lg app-nav">
      <div className="container-fluid px-lg-5">
        <Link className="navbar-brand brand" to={user ? "/dashboard" : "/"}><span className="brand-mark">M</span> MarketMind</Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-label="Toggle navigation">
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="mainNav">
          <div className="navbar-nav me-auto">
            {user && <>
              <NavLink className="nav-link" to="/dashboard">Overview</NavLink>
              <NavLink className="nav-link" to="/stocks">Explore</NavLink>
              <NavLink className="nav-link" to="/watchlist">Watchlist</NavLink>
              <NavLink className="nav-link" to="/alerts">Alerts</NavLink>
              <NavLink className="nav-link" to="/history">History</NavLink>
              <NavLink className="nav-link" to="/chatbot">StockBot</NavLink>
              {user.is_admin && <NavLink className="nav-link" to="/admin">Admin</NavLink>}
            </>}
          </div>
          <div className="d-flex align-items-center gap-3">
            <button className="btn btn-quiet btn-sm theme-toggle" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
              {theme === "dark" ? "Light" : "Dark"} mode
            </button>
            {user ? <>
              <Link className="user-chip" to="/profile"><span className="avatar">{user.username?.slice(0, 1).toUpperCase()}</span><span>{user.username}</span></Link>
              <button className="btn btn-quiet btn-sm" onClick={() => { logout(); navigate("/"); }}>Log out</button>
            </> : <>
              <Link className="nav-link" to="/login">Log in</Link>
              <Link className="btn btn-primary-soft btn-sm" to="/register">Create account</Link>
            </>}
          </div>
        </div>
      </div>
    </nav>
  );
}
