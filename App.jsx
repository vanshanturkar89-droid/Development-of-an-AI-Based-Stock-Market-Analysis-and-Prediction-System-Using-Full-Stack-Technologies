import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import { Admin, Alerts, Chatbot, Dashboard, History, Login, Profile, Register, Stocks, Watchlist } from "./pages";
import { useAuth } from "./context/AuthContext";

export default function App() {
  const { user } = useAuth();
  return <>
    <Navbar />
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Home />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Register />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/stocks" element={<Stocks />} />
        <Route path="/watchlist" element={<Watchlist />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/history" element={<History />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/chatbot" element={<Chatbot />} />
      </Route>
      <Route element={<ProtectedRoute admin />}>
        <Route path="/admin" element={<Admin />} />
      </Route>
      <Route path="*" element={<main className="container app-container"><h1>Page not found</h1><a href="/">Return home</a></main>} />
    </Routes>
    <footer className="app-footer"><span>MarketMind</span><span>Market data may be delayed. Predictions are experimental, not investment advice.</span></footer>
  </>;
}
