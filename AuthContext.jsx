import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("marketmind_user") || "null");
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("marketmind_token")));

  useEffect(() => {
    const handleLogout = () => {
      setUser(null);
      setLoading(false);
    };
    window.addEventListener("marketmind:logout", handleLogout);
    if (localStorage.getItem("marketmind_token")) {
      api.get("/auth/profile")
        .then(({ data }) => {
          setUser(data.user);
          localStorage.setItem("marketmind_user", JSON.stringify(data.user));
        })
        .catch(() => {
          localStorage.removeItem("marketmind_token");
          localStorage.removeItem("marketmind_user");
          setUser(null);
        })
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener("marketmind:logout", handleLogout);
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    setSession(data) {
      localStorage.setItem("marketmind_token", data.token);
      localStorage.setItem("marketmind_user", JSON.stringify(data.user));
      setUser(data.user);
    },
    updateUser(nextUser) {
      localStorage.setItem("marketmind_user", JSON.stringify(nextUser));
      setUser(nextUser);
    },
    logout() {
      localStorage.removeItem("marketmind_token");
      localStorage.removeItem("marketmind_user");
      setUser(null);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
