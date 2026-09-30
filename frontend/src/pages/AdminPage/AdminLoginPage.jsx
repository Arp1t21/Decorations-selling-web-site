import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import styles from './AdminLoginPage.module.css';

const AdminLoginPage = () => {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Чистые пустые поля без автоматического заполнения
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    navigate('/admin');
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(username, password);
      navigate('/admin');
    } catch {
      setError('Неверные данные для входа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.minimalContainer}>
      <div className={styles.minimalBox}>
        <div className={styles.header}>
          <h1 className={styles.minimalTitle}>Вход</h1>
        </div>

        {error && <div className={styles.errorText}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Логин"
              className={styles.minimalInput}
              autoComplete="off"
              required
            />
          </div>

          <div className={styles.field}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Пароль"
              className={styles.minimalInput}
              required
            />
          </div>

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? '...' : 'Войти'}
          </button>
        </form>

        <div className={styles.footerNote}>
          <Link to="/" className={styles.backLink}>
            Вернуться назад
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
