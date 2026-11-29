import axios from 'axios';
import { getToken, clearSession, AUTH_EXPIRED_EVENT } from './authStorage';

const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL ?? 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url === '/login';
    // 401 di luar /login = token kedaluwarsa/dicabut. (Salah password saat
    // login juga 401, makanya /login dikecualikan.) Bersihkan sesi lalu
    // beri tahu AuthProvider supaya pengguna diarahkan ke halaman login.
    if (error.response?.status === 401 && !isLoginRequest && getToken()) {
      clearSession();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

export default api;