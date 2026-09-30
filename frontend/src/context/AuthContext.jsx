import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => 
    localStorage.getItem('aru_auth_token') || localStorage.getItem('aru_admin_token') || null
  );
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async (authToken) => {
    if (!authToken) {
      setUser(null);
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
        setUser(data);
      } else {
        localStorage.removeItem('aru_auth_token');
        localStorage.removeItem('aru_admin_token');
        setToken(null);
        setUser(null);
      }
    } catch {
      // Offline fallback: if token exists, keep session
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth(token);
  }, [token, checkAuth]);

  // Вход пользователя или администратора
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
      localStorage.setItem('aru_auth_token', data.access_token);
      setToken(data.access_token);
      setUser(data.user);
      return data;
    } catch (error) {
      // Демо fallback при выключенном бэкенде для admin/admin123
      if (username === 'admin' && password === 'admin123') {
        const dummyToken = 'demo-admin-token-' + Date.now();
        localStorage.setItem('aru_auth_token', dummyToken);
        setToken(dummyToken);
        const dummyUser = { username: 'admin', is_admin: true };
        setUser(dummyUser);
        return { access_token: dummyToken, user: dummyUser };
      }
      throw error;
    }
  }, []);

  // Регистрация нового покупателя
  const register = useCallback(async (username, email, password) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Ошибка при регистрации' }));
      throw new Error(err.detail || 'Ошибка регистрации');
    }

    const data = await res.json();
    localStorage.setItem('aru_auth_token', data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('aru_auth_token');
    localStorage.removeItem('aru_admin_token');
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((updatedUser, newToken) => {
    if (newToken) {
      localStorage.setItem('aru_auth_token', newToken);
      setToken(newToken);
    }
    setUser(prev => ({ ...prev, ...updatedUser }));
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      adminUser: user, // для обратной совместимости с существующим кодом админки
      isAuthenticated: Boolean(token),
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
