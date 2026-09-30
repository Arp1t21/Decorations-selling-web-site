import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { CheckCircle2, X } from 'lucide-react';
import styles from './NotificationBanner.module.css';

export default function NotificationBanner() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (location.state?.showSuccessBanner && location.state?.bannerMessage) {
      setMessage(location.state.bannerMessage);
      setVisible(true);

      // Очищаем state, чтобы при перезагрузке окно не выпадало повторно
      window.history.replaceState({}, document.title);

      const timer = setTimeout(() => {
        setVisible(false);
      }, 5500);

      return () => clearTimeout(timer);
    }
  }, [location.state]);

  if (!visible) return null;

  return (
    <div className={styles.bannerWrapper}>
      <div className={styles.bannerCard}>
        <div className={styles.iconWrapper}>
          <CheckCircle2 size={22} className={styles.icon} />
        </div>
        <div className={styles.messageText}>{message}</div>
        <button 
          className={styles.closeBtn} 
          onClick={() => setVisible(false)}
          aria-label="Закрыть уведомление"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
