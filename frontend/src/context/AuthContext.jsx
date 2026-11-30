import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);
const TOKEN_KEY = 'thrift_token';

// Reads the JWT payload for display only (role, id, expiry).
// The server still enforces every permission.
function readPayload(token) {
  try {
    const part = token.split('.')[1];
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

function userFromToken(token) {
  if (!token) return null;
  const payload = readPayload(token);
  if (!payload || !payload.exp || payload.exp * 1000 <= Date.now()) return null;
  return { id: payload.sub, role: payload.role };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    return userFromToken(saved) ? saved : null;
  });

  const user = useMemo(() => userFromToken(token), [token]);

  const login = useCallback(async (email, password) => {
    const json = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    localStorage.setItem(TOKEN_KEY, json.data.token);
    setToken(json.data.token);
    return json.data;
  }, []);

  const register = useCallback(
    async (fields) => {
      await apiRequest('/auth/register', { method: 'POST', body: fields });
      return login(fields.email, fields.password);
    },
    [login]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [token, user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}