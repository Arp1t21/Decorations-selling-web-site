import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Lock } from 'lucide-react';
import styles from './Footer.module.css';

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerGrid}>
          <div className={styles.brandColumn}>
            <h3 className={styles.brandName}>ARU STONE</h3>
            <p className={styles.brandDesc}>
              Украшения ручной работы из натуральных камней. 
              Каждое изделие уникально и создано с любовью.
            </p>
            <div className={styles.socials}>
              <a href="https://instagram.com" className={styles.socialLink} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
              </a>
              <a href="https://t.me" className={styles.socialLink} target="_blank" rel="noopener noreferrer" aria-label="Telegram">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m22 2-7 20-4-9-9-4Z"/>
                  <path d="M22 2 11 13"/>
                </svg>
              </a>
            </div>
          </div>

          <div className={styles.navColumn}>
            <h4 className={styles.columnTitle}>Навигация</h4>
            <Link to="/catalog" className={styles.footerLink}>Каталог</Link>
            <Link to="/about" className={styles.footerLink}>О нас</Link>
            <Link to="/catalog?category=СЕРЬГИ" className={styles.footerLink}>Серьги</Link>
            <Link to="/catalog?category=БРАСЛЕТЫ" className={styles.footerLink}>Браслеты</Link>
            <Link to="/catalog?category=КОЛЬЦА" className={styles.footerLink}>Кольца</Link>
            <Link to="/catalog?category=КОЛЬЕ" className={styles.footerLink}>Колье</Link>
          </div>

          <div className={styles.contactColumn}>
            <h4 className={styles.columnTitle}>Контакты</h4>
            <div className={styles.contactItem}>
              <Phone size={16} />
              <span>+7 (700) 123-45-67</span>
            </div>
            <div className={styles.contactItem}>
              <Mail size={16} />
              <span>info@arustone.kz</span>
            </div>
            <div className={styles.contactItem}>
              <MapPin size={16} />
              <span>Алматы, Казахстан</span>
            </div>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <span>© 2024 Aru Stone. Все права защищены.</span>
          {/* Незаметная точка/логотип входа для администратора */}
          <Link to="/admin/login" className={styles.adminQuietLink} title="Вход" aria-label="Вход">
            <Lock size={11} />
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
