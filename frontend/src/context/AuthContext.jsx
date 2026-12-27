import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

/**
 * Authentication state management for CommunityConnect.
 *
 * - Persists the JWT in localStorage under 'cc_token' and the user profile under 'cc_user'.
 * - The axios request interceptor (services/api.js) attaches `Authorization: Bearer <token>`
 *   to every request. A 401 response dispatches a `cc:unauthorized` window event that clears
 *   the session here.
 * - GET /auth/me is called on load when a token exists, to restore the user profile.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('cc_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('cc_user');
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        setUser(null);
      }
    }
    if (token) {
      loadMe();
    } else {
      setLoading(false);
    }
  }, [token]);

  const handleUnauthorized = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('cc_token');
    localStorage.removeItem('cc_user');
  };

  useEffect(() => {
    window.addEventListener('cc:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('cc:unauthorized', handleUnauthorized);
  }, []);

  const loadMe = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      localStorage.setItem('cc_user', JSON.stringify(res.data.user));
    } catch {
      handleUnauthorized();
    } finally {
      setLoading(false);
    }
  };

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const { user: loggedInUser, token: authToken } = res.data;
    setToken(authToken);
    setUser(loggedInUser);
    localStorage.setItem('cc_token', authToken);
    localStorage.setItem('cc_user', JSON.stringify(loggedInUser));
    return res.data;
  };

  const register = async (data) => {
    const res = await api.post('/auth/register', data);
    const { user: registeredUser, token: authToken } = res.data;
    setToken(authToken);
    setUser(registeredUser);
    localStorage.setItem('cc_token', authToken);
    localStorage.setItem('cc_user', JSON.stringify(registeredUser));
    return res.data;
  };

  const logout = () => {
    handleUnauthorized();
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    loadUser: loadMe,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
