import { Link } from 'react-router-dom';
import styles from './CheckoutSteps.module.css';

const STEPS = [
  { key: 'cart', label: 'Корзина', to: '/cart' },
  { key: 'details', label: 'Доставка', to: '/checkout' },
  { key: 'pay', label: 'Оплата' },
];

// Шаги оформления: Корзина → Доставка → Оплата
export default function CheckoutSteps({ current, lockBack = false }) {
  const currentIndex = STEPS.findIndex((s) => s.key === current);
  return (
    <ol className={styles.steps} aria-label="Шаги оформления заказа">
      {STEPS.map((step, i) => {
        const state = i < currentIndex ? 'done' : i === currentIndex ? 'current' : 'next';
        const canGoBack = state === 'done' && step.to && !lockBack;
        return (
          <li
            key={step.key}
            className={`${styles.step} ${styles[state]}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className={styles.num}>{i + 1}</span>
            {canGoBack ? (
              <Link to={step.to} className={styles.label}>
                {step.label}
              </Link>
            ) : (
              <span className={styles.label}>{step.label}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
