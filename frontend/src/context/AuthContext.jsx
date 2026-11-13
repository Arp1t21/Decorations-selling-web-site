import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const AuthContext = createContext();

function parseApiError(payload, fallback) {
  if (!payload) return fallback;
  if (typeof payload.detail === 'string') return payload.detail;
  if (Array.isArray(payload.detail)) {
    return (
      payload.detail
        .map((item) => item?.msg || item?.message || '')
        .filter(Boolean)
        .join('. ') || fallback
    );
  }
  return payload.message || fallback;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem('aru_auth_token') || localStorage.getItem('aru_admin_token') || null
  );
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async (authToken) => {
    if (!authToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
      } else {
        localStorage.removeItem('aru_auth_token');
        localStorage.removeItem('aru_admin_token');
        setToken(null);
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth(token);
  }, [token, checkAuth]);

  const persistSession = useCallback((accessToken, userData) => {
    localStorage.setItem('aru_auth_token', accessToken);
    localStorage.removeItem('aru_admin_token');
    setToken(accessToken);
    setUser(userData);
  }, []);

  const login = useCallback(
    async (username, password) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(parseApiError(payload, 'Неверный логин или пароль'));
      }

      persistSession(payload.access_token, payload.user);
      return payload;
    },
    [persistSession]
  );

  const register = useCallback(
    async (username, email, password) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email: email?.trim() ? email.trim() : null,
          password,
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(parseApiError(payload, 'Ошибка регистрации'));
      }

      persistSession(payload.access_token, payload.user);
      return payload;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('aru_auth_token');
    localStorage.removeItem('aru_admin_token');
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((updatedUser, newToken) => {
    if (newToken) {
      localStorage.setItem('aru_auth_token', newToken);
      localStorage.removeItem('aru_admin_token');
      setToken(newToken);
    }
    setUser((prev) => ({ ...(prev || {}), ...updatedUser }));
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      adminUser: user,
      isAuthenticated: Boolean(token && user),
      isAdmin: Boolean(user?.is_admin),
      loading,
      login,
      register,
      logout,
      updateUser,
    }),
    [token, user, loading, login, register, logout, updateUser]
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
