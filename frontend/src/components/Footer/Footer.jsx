import { Link } from 'react-router-dom';
import styles from './Footer.module.css';

function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <p className={styles.wordmark}>Aru Stone</p>
            <p className={styles.lead}>
              Украшения ручной работы из натуральных камней. Каждое изделие собирается вручную в Астане.
            </p>
          </div>

          <nav className={styles.col} aria-label="Украшения">
            <span className={styles.colTitle}>Украшения</span>
            <Link to="/catalog">Вся коллекция</Link>
            <Link to="/catalog?category=КОЛЬЕ">Колье</Link>
            <Link to="/catalog?category=СЕРЬГИ">Серьги</Link>
            <Link to="/catalog?category=СЕРТИФИКАТЫ">Подарочные сертификаты</Link>
            <Link to="/favorites">Избранное</Link>
          </nav>

          <nav className={styles.col} aria-label="Информация">
            <span className={styles.colTitle}>Сервис</span>
            <Link to="/delivery">Доставка и возврат</Link>
            <Link to="/terms">Публичная оферта</Link>
            <Link to="/privacy">Конфиденциальность</Link>
            <Link to="/about">О бренде</Link>
          </nav>

          <div className={styles.col}>
            <span className={styles.colTitle}>Контакты</span>
            <a href="tel:+77759999152">+7 (775) 999-91-52</a>
            <a href="https://www.instagram.com/aru_stone/" target="_blank" rel="noopener noreferrer">
              Instagram · @aru_stone
            </a>
            <a href="mailto:info@arustone.kz">info@arustone.kz</a>
            <span>Астана, Казахстан</span>
          </div>
        </div>

        <div className={styles.bottom}>
          <span>© 2024–{year} Aru Stone. ИП. Все права защищены.</span>
          <span className={styles.pay}>Visa · Mastercard · Kaspi QR</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
