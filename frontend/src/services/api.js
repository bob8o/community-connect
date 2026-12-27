import axios from 'axios';

/**
 * Axios client for the CommunityConnect API.
 *
 * baseURL is read from the VITE_API_URL environment variable (configured in .env
 * or on your hosting platform). It defaults to '/api', which Vite's dev server
 * proxies to the backend (see vite.config.js).
 *
 * Request interceptor: attaches `Authorization: Bearer <token>` from localStorage.
 * Response interceptor: on 401, clears the session and dispatches a `cc:unauthorized`
 * window event so AuthContext can log the user out globally.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cc_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('cc_token');
      localStorage.removeItem('cc_user');
      window.dispatchEvent(new Event('cc:unauthorized'));
    }
    return Promise.reject(error);
  },
);

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem('cc_token', token);
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    localStorage.removeItem('cc_token');
    delete api.defaults.headers.common.Authorization;
  }
}

export default api;
