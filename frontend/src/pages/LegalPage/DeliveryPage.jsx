import styles from './LegalPage.module.css';

export default function DeliveryPage() {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Доставка, оплата и возврат</h1>
      <p className={styles.subtitle}>Условия доставки заказов по Казахстану и правила возврата</p>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>1. Способы и сроки доставки</h2>
        <ul className={styles.list}>
          <li className={styles.listItem}>
            <strong>Курьерская доставка по Алматы:</strong> 1–2 рабочих дня. При заказе на сумму от 20 000 ₸ доставка бесплатная. При заказе до 20 000 ₸ — 1 500 ₸.
          </li>
          <li className={styles.listItem}>
            <strong>Доставка по регионам Казахстана:</strong> курьерскими службами (СДЭК, Казпочта) до двери или в пункт выдачи. Срок доставки: 2–5 рабочих дней.
          </li>
        </ul>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>2. Способы оплаты</h2>
        <p className={styles.text}>
          Оплата производится онлайн на сайте в момент оформления заказа:
        </p>
        <ul className={styles.list}>
          <li className={styles.listItem}>Банковскими картами Visa, Mastercard любого банка;</li>
          <li className={styles.listItem}>Kaspi Pay / Kaspi QR;</li>
          <li className={styles.listItem}>Apple Pay и Google Pay.</li>
        </ul>
        <p className={styles.text}>
          Безопасность платежей обеспечивается протоколом 3D-Secure. Все транзакции защищены банком-эквайером.
        </p>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>3. Условия возврата и обмена</h2>
        <p className={styles.text}>
          В соответствии с Законом Республики Казахстан «О защите прав потребителей»:
        </p>
        <ul className={styles.list}>
          <li className={styles.listItem}>
            Покупатель имеет право на возврат товара надлежащего качества в течение 14 дней с момента получения, если сохранены его товарный вид, потребительские свойства, фабричные пломбы, ярлыки и фирменная упаковка.
          </li>
          <li className={styles.listItem}>
            В случае обнаружения производственного брака Продавец осуществляет бесплатный ремонт, замену изделия на аналогичное либо полный возврат денежных средств.
          </li>
          <li className={styles.listItem}>
            Для оформления возврата свяжитесь с нами по телефону <strong>+7 (700) 123-45-67</strong> или напишите на <strong>info@arustone.kz</strong>.
          </li>
        </ul>
      </div>
    </div>
  );
}
