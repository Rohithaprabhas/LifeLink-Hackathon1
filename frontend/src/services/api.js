import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV
      ? "http://127.0.0.1:8000/api"
      : "/api"),

  headers: {
    "Content-Type": "application/json"
  },

  timeout: 15000
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem(
    "lifelink_access_token"
  );

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;