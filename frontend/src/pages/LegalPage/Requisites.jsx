import { SELLER } from '../../config/legal';
import styles from './LegalPage.module.css';

// Реквизиты продавца: показываем только заполненные поля
export default function Requisites() {
  const rows = [
    ['Продавец', SELLER.name],
    ['ИИН', SELLER.iin],
    ['Адрес регистрации', SELLER.legalAddress],
    ['Шоурум', SELLER.showroom],
    ['Телефон', SELLER.phone && <a href={`tel:${SELLER.phoneHref}`}>{SELLER.phone}</a>],
    ['Электронная почта', SELLER.email && <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a>],
    ['Сайт', SELLER.site],
  ].filter(([, value]) => value);

  return (
    <section className={styles.requisitesBox} aria-labelledby="requisites-title">
      <h2 id="requisites-title" className={styles.requisitesTitle}>
        Реквизиты продавца
      </h2>
      <dl className={styles.requisites}>
        {rows.map(([label, value]) => (
          <div key={label} className={styles.requisiteRow}>
            <dt className={styles.requisiteLabel}>{label}</dt>
            <dd className={styles.requisiteValue}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
