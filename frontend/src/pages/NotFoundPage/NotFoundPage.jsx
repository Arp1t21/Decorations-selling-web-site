import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.css';

export default function NotFoundPage() {
  return (
    <section className={styles.page}>
      <div className={styles.inner}>
        <span className={styles.code}>404</span>
        <h1 className={styles.title}>Страница не найдена</h1>
        <p className={styles.desc}>
          Возможно, ссылка устарела или украшение было перенесено в другой раздел каталога.
        </p>
        <div className={styles.actions}>
          <Link to="/catalog" className={styles.primaryLink}>
            Перейти в каталог
          </Link>
          <Link to="/" className={styles.secondaryLink}>
            На главную
          </Link>
        </div>
      </div>
    </section>
  );
}
