import { API_URL } from "../apiConfig";
import axios from "axios";

const API = axios.create({ baseURL: `${API_URL}/api/users` });

// Add token automatically
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth APIs
export const registerUser = (data) => API.post("/register", data);
export const loginUser = (data) => API.post("/login", data);
export const getDashboard = () => API.get("/dashboard");
