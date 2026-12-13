import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import styles from './AdminLoginPage.module.css';

export default function AdminLoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, logout, isAuthenticated, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Вход в студию управления — Aru Stone';
    return () => {
      document.title = 'Украшения ручной работы в Астане — Aru Stone';
    };
  }, []);

  useEffect(() => {
    if (!loading && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [loading, isAdmin, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await login(username.trim(), password);
      if (!data?.user?.is_admin) {
        logout();
        setError('У этой учётной записи нет прав администратора');
        return;
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Неверный логин или пароль');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className={styles.page}><div className={styles.loadingText}>Проверка сессии...</div></div>;
  }

  return (
    <div className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.header}>
          <span className={`${styles.eyebrow} ${styles.eyebrowBrand}`}>Aru Stone Studio</span>
          <h1 className={styles.title}>Панель управления</h1>
          <p className={styles.subtitle}>Авторизация администратора каталога и заказов</p>
        </div>

        {isAuthenticated && !isAdmin && (
          <div className={styles.roleNotice}>
            <p>
              Вы авторизованы как покупатель. Для работы в студии войдите с учётной записью
              администратора или вернитесь в личный кабинет.
            </p>
            <div className={styles.roleActions}>
              <button type="button" onClick={logout} className={styles.textActionBtn}>
                Сменить аккаунт
              </button>
              <Link to="/profile" className={styles.textActionLink}>
                Личный кабинет
              </Link>
            </div>
          </div>
        )}

        {error && (
          <div className={styles.errorBox} role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="admin-username">
              Логин администратора
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              className={styles.input}
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="admin-password">
              Пароль
            </label>
            <div className={styles.passwordWrap}>
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Введите пароль"
                className={styles.input}
                required
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={submitting}>
            {submitting ? 'Выполняется вход...' : 'Войти в студию'}
          </button>
        </form>

        <div className={styles.footer}>
          <Link to="/" className={styles.backLink}>
            <ArrowLeft size={14} />
            <span>Вернуться в магазин</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
