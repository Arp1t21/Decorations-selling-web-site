import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { X } from '../Icons/Icons';
import styles from './NotificationBanner.module.css';

export default function NotificationBanner() {
  const location = useLocation();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (location.state?.showSuccessBanner && location.state?.bannerMessage) {
      setMessage(location.state.bannerMessage);
      setVisible(true);

      navigate(`${location.pathname}${location.search}`, {
        replace: true,
        state: null,
      });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(() => {
      setVisible(false);
    }, 5500);
    return () => clearTimeout(timer);
  }, [visible, message]);

  if (!visible) return null;

  return (
    <div className={styles.bannerWrapper}>
      <div className={styles.bannerCard}>
        <div className={styles.iconWrapper}>
          <CheckCircle2 size={22} className={styles.icon} />
        </div>
        <div className={styles.messageText}>{message}</div>
        <button
          type="button"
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
