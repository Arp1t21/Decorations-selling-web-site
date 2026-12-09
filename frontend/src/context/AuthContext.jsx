import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';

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
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem('aru_auth_token') || localStorage.getItem('aru_admin_token'))
  );
  const verifiedTokenRef = useRef(null);
  const authReqIdRef = useRef(0);

  const clearStoredSession = useCallback(() => {
    authReqIdRef.current += 1;
    verifiedTokenRef.current = null;
    localStorage.removeItem('aru_auth_token');
    localStorage.removeItem('aru_admin_token');
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  const checkAuth = useCallback(
    async (authToken) => {
      if (!authToken) {
        verifiedTokenRef.current = null;
        setUser(null);
        setLoading(false);
        return;
      }

      if (verifiedTokenRef.current === authToken) {
        setLoading(false);
        return;
      }

      const reqId = ++authReqIdRef.current;
      setLoading(true);
      try {
        const res = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });
        if (reqId !== authReqIdRef.current) return;

        if (res.ok) {
          const data = await res.json();
          if (reqId !== authReqIdRef.current) return;
          verifiedTokenRef.current = authToken;
          setUser(data);
        } else if (res.status === 401 || res.status === 403) {
          clearStoredSession();
        }
      } catch {
        // Preserve stored token on transient network error so session survives reload
      } finally {
        if (reqId === authReqIdRef.current) {
          setLoading(false);
        }
      }
    },
    [clearStoredSession]
  );

  useEffect(() => {
    checkAuth(token);
  }, [token, checkAuth]);

  useEffect(() => {
    const handleExpired = () => {
      clearStoredSession();
    };
    const handleStorage = (e) => {
      if (e.key === 'aru_auth_token' || e.key === 'aru_admin_token') {
        const nextToken =
          localStorage.getItem('aru_auth_token') || localStorage.getItem('aru_admin_token') || null;
        if (!nextToken) {
          clearStoredSession();
        } else if (nextToken !== verifiedTokenRef.current) {
          verifiedTokenRef.current = null;
          setToken(nextToken);
        }
      }
    };

    window.addEventListener('aru-auth-expired', handleExpired);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('aru-auth-expired', handleExpired);
      window.removeEventListener('storage', handleStorage);
    };
  }, [clearStoredSession]);

  const persistSession = useCallback((accessToken, userData) => {
    authReqIdRef.current += 1;
    verifiedTokenRef.current = accessToken;
    localStorage.setItem('aru_auth_token', accessToken);
    localStorage.removeItem('aru_admin_token');
    setUser(userData);
    setToken(accessToken);
    setLoading(false);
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
    clearStoredSession();
  }, [clearStoredSession]);

  const updateUser = useCallback((updatedUser, newToken) => {
    if (newToken) {
      authReqIdRef.current += 1;
      verifiedTokenRef.current = newToken;
      localStorage.setItem('aru_auth_token', newToken);
      localStorage.removeItem('aru_admin_token');
      setToken(newToken);
    }
    setUser((prev) => ({ ...(prev || {}), ...updatedUser }));
    setLoading(false);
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
