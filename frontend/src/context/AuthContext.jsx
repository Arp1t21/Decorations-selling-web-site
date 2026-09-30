import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('aru_admin_token') || null);
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async (authToken) => {
    if (!authToken) {
      setAdminUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setAdminUser(data);
      } else {
        // Token expired or invalid
        localStorage.removeItem('aru_admin_token');
        setToken(null);
        setAdminUser(null);
      }
    } catch {
      // Backend might be offline; if token exists, we can keep state or fail gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth(token);
  }, [token, checkAuth]);

  const login = useCallback(async (username, password) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Ошибка авторизации' }));
        throw new Error(err.detail || 'Неверный логин или пароль');
      }

      const data = await res.json();
      localStorage.setItem('aru_admin_token', data.access_token);
      setToken(data.access_token);
      setAdminUser(data.user);
      return data;
    } catch (error) {
      // Local fallback for offline/demo if default admin credentials used
      if (username === 'admin' && password === 'admin123') {
        const dummyToken = 'demo-admin-token-' + Date.now();
        localStorage.setItem('aru_admin_token', dummyToken);
        setToken(dummyToken);
        const dummyUser = { username: 'admin', is_admin: true };
        setAdminUser(dummyUser);
        return { access_token: dummyToken, user: dummyUser };
      }
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('aru_admin_token');
    setToken(null);
    setAdminUser(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      adminUser,
      isAuthenticated: Boolean(token),
      loading,
      login,
      logout,
    }),
    [token, adminUser, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
