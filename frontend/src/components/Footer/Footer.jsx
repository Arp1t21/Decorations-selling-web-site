import { Link } from 'react-router-dom';
import { useStorefrontProducts, onSale } from '../../utils/useStorefront';
import styles from './Footer.module.css';

function Footer() {
  const year = new Date().getFullYear();
  const { products } = useStorefrontProducts();
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <p className={styles.wordmark}>Aru Stone</p>
            <p className={styles.lead}>
              Украшения ручной работы из камней и жемчуга. Каждое изделие собирается вручную в Астане.
            </p>
          </div>

          <nav className={styles.col} aria-label="Украшения">
            <span className={styles.colTitle}>Украшения</span>
            <Link to="/catalog">Вся коллекция</Link>
            <Link to="/catalog?category=НОВИНКИ">Новинки</Link>
            {onSale(products).length > 0 && <Link to="/catalog?category=АУТЛЕТ">Аутлет</Link>}
            <Link to="/catalog?category=КОМПЛЕКТЫ">Комплекты</Link>
            <Link to="/catalog?category=КОЛЬЕ">Колье</Link>
            <Link to="/catalog?category=КОЛЬЕ-СЕРДЦА">Колье-сердца</Link>
            <Link to="/catalog?category=СОТУАРЫ">Сотуары</Link>
            <Link to="/catalog?category=СЕРЬГИ">Серьги</Link>
            <Link to="/catalog?category=ПОДВЕСКИ">Подвески</Link>
            <Link to="/catalog?category=БРАСЛЕТЫ">Браслеты</Link>
            <Link to="/catalog?category=КОЛЬЦА">Кольца</Link>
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
            <a href="https://www.google.com/maps/search/?api=1&query=%D0%90%D1%81%D1%82%D0%B0%D0%BD%D0%B0%2C+%D0%BF%D1%80%D0%BE%D1%81%D0%BF%D0%B5%D0%BA%D1%82+%D0%A1%D0%B0%D1%80%D1%8B%D0%B0%D1%80%D0%BA%D0%B0+4" target="_blank" rel="noopener noreferrer">
              Шоурум: Астана, проспект Сарыарка, 4
            </a>
          </div>
        </div>

        <div className={styles.bottom}>
          <span>© 2024–{year} Aru Stone. ИП. Все права защищены.</span>
          <span className={styles.pay}>Оплата через Kaspi.kz</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
