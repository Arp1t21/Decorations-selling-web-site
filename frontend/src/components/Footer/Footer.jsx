import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Send } from 'lucide-react';
import styles from './Footer.module.css';

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerGrid}>
          {/* Бренд и соцсети */}
          <div className={styles.brandColumn}>
            <h3 className={styles.brandName}>ARU STONE</h3>
            <p className={styles.brandDesc}>
              Авторские украшения ручной работы из натуральных камней. 
              Каждое изделие уникально и создано с любовью в Казахстане.
            </p>
            <div className={styles.socials}>
              <a 
                href="https://www.instagram.com/aru_stone/" 
                className={styles.socialLink} 
                target="_blank" 
                rel="noopener noreferrer" 
                aria-label="Instagram"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
                </svg>
              </a>
              <a 
                href="https://t.me/aru_stone" 
                className={styles.socialLink} 
                target="_blank" 
                rel="noopener noreferrer" 
                aria-label="Telegram"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m22 2-7 20-4-9-9-4Z"/>
                  <path d="M22 2 11 13"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Каталог */}
          <div className={styles.navColumn}>
            <h4 className={styles.columnTitle}>Каталог</h4>
            <Link to="/catalog" className={styles.footerLink}>Все изделия</Link>
            <Link to="/catalog?category=СЕРЬГИ" className={styles.footerLink}>Серьги</Link>
            <Link to="/catalog?category=БРАСЛЕТЫ" className={styles.footerLink}>Браслеты</Link>
            <Link to="/catalog?category=КОЛЬЦА" className={styles.footerLink}>Кольца</Link>
            <Link to="/catalog?category=КОЛЬЕ" className={styles.footerLink}>Колье</Link>
          </div>

          {/* Юридическая информация для банка и покупателей */}
          <div className={styles.navColumn}>
            <h4 className={styles.columnTitle}>Информация</h4>
            <Link to="/delivery" className={styles.footerLink}>Доставка и возврат</Link>
            <Link to="/terms" className={styles.footerLink}>Публичная оферта</Link>
            <Link to="/privacy" className={styles.footerLink}>Конфиденциальность</Link>
            <Link to="/about" className={styles.footerLink}>О бренде</Link>
          </div>

          {/* Контакты ИП */}
          <div className={styles.contactColumn}>
            <h4 className={styles.columnTitle}>Контакты</h4>
            <div className={styles.contactItem}>
              <Phone size={16} />
              <a href="tel:+77001234567" className={styles.contactLink}>+7 (700) 123-45-67</a>
            </div>
            <div className={styles.contactItem}>
              <Send size={16} />
              <a href="https://t.me/aru_stone" target="_blank" rel="noopener noreferrer" className={styles.contactLink}>Telegram: @aru_stone</a>
            </div>
            <div className={styles.contactItem}>
              <Mail size={16} />
              <a href="mailto:info@arustone.kz" className={styles.contactLink}>info@arustone.kz</a>
            </div>
            <div className={styles.contactItem}>
              <MapPin size={16} />
              <span>Алматы, Казахстан</span>
            </div>
            {/* Платежные методы */}
            <div className={styles.paymentBadges}>
              <span className={styles.payBadge}>VISA</span>
              <span className={styles.payBadge}>Mastercard</span>
              <span className={styles.payBadge}>Kaspi QR</span>
            </div>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <span>© 2024–2026 ARU STONE. ИП. Все права защищены.</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
