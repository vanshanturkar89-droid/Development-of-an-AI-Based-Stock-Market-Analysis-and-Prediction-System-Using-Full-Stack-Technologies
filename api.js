import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api",
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("marketmind_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("marketmind_token");
      localStorage.removeItem("marketmind_user");
      window.dispatchEvent(new Event("marketmind:logout"));
    }
    return Promise.reject(error);
  },
);

export function errorMessage(error) {
  return error.response?.data?.error || error.message || "Something went wrong. Please try again.";
}

export default api;
