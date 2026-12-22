import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SELLER } from '../../config/legal';
import styles from './LegalPage.module.css';

export default function DeliveryPage() {
  useEffect(() => {
    document.title = 'Доставка, оплата и возврат — Aru Stone';
  }, []);

  return (
    <article className={styles.page}>
      <span className="eyebrow">Покупателям</span>
      <h1 className={styles.title}>Доставка, оплата и возврат</h1>
      <p className={styles.subtitle}>Коротко о том, как получить заказ, оплатить его и что делать, если изделие не подошло.</p>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Доставка</h2>
        <ul className={styles.list}>
          <li className={styles.listItem}>
            <strong>Самовывоз из шоурума</strong> — {SELLER.showroom}. Бесплатно, время согласуем по телефону.
          </li>
          <li className={styles.listItem}>
            <strong>Курьером по Астане</strong> — 1–2 рабочих дня. Бесплатно при заказе от 50 000 ₸, при меньшей
            сумме — по тарифу, который сообщим до отправки.
          </li>
          <li className={styles.listItem}>
            <strong>По Казахстану</strong> — СДЭК или Рика до двери или пункта выдачи, 2–5 рабочих дней, по тарифу
            перевозчика.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Оплата</h2>
        <p className={styles.text}>
          Оплата проходит через приложение Kaspi.kz. На последнем шаге оформления мы покажем номер заказа и сумму: нажмите
          «Оплатить в Kaspi», введите эту сумму в приложении и подтвердите оплату. Данные карты на нашем сайте не
          вводятся.
        </p>
        <p className={styles.text}>После оплаты мы свяжемся с вами, чтобы подтвердить заказ и согласовать доставку.</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Возврат и обмен</h2>
        <ul className={styles.list}>
          <li className={styles.listItem}>
            Изделие надлежащего качества можно вернуть или обменять в течение 14 календарных дней, если оно не было в
            употреблении и сохранило товарный вид, ярлыки и документ о покупке.
          </li>
          <li className={styles.listItem}>
            Ювелирные изделия из драгоценных металлов и драгоценных камней надлежащего качества по законодательству
            Республики Казахстан обмену и возврату не подлежат.
          </li>
          <li className={styles.listItem}>
            Если в изделии обнаружится недостаток, мы заменим его, устраним недостаток или вернём деньги — в
            соответствии с Законом «О защите прав потребителей». Доставку такого изделия оплачиваем мы.
          </li>
        </ul>
        <p className={styles.text}>
          Чтобы оформить возврат, позвоните нам: <a href={`tel:${SELLER.phoneHref}`}>{SELLER.phone}</a>. Подробные
          условия — в <Link to="/terms">публичной оферте</Link>.
        </p>
      </section>
    </article>
  );
}
