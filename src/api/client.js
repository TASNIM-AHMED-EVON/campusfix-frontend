import axios from 'axios';
import { clearStoredAuth, readStoredAuth } from './authStorage.js';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
});

// Send the JWT with every request
client.interceptors.request.use((config) => {
  const auth = readStoredAuth();
  if (auth?.token) {
    config.headers.Authorization = `Bearer ${auth.token}`;
  }
  return config;
});

// An expired or invalid token logs the user out (login and register calls are excluded)
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/api/auth/');
    if (error.response?.status === 401 && !isAuthCall) {
      clearStoredAuth();
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  },
);

export default client;
