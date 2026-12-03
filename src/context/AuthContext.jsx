import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import client from '../api/client.js';
import { clearStoredAuth, readStoredAuth, storeAuth } from '../api/authStorage.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readStoredAuth());

  // The API client fires this event when the server says the token is no longer valid
  useEffect(() => {
    const onExpired = () => setAuth(null);
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await client.post('/api/auth/login', { email, password });
    const next = {
      token: data.token,
      user: { name: data.name, email: data.email, role: data.role },
    };
    storeAuth(next);
    setAuth(next);
    return next.user;
  }, []);

  const register = useCallback(
    async ({ name, email, phone, password }) => {
      await client.post('/api/auth/register', { name, email, phone, password });
      return login(email, password);
    },
    [login],
  );

  const logout = useCallback(() => {
    clearStoredAuth();
    setAuth(null);
  }, []);

  const value = useMemo(
    () => ({ user: auth?.user ?? null, token: auth?.token ?? null, login, register, logout }),
    [auth, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
