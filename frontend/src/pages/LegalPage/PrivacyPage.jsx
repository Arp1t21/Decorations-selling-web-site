import styles from './LegalPage.module.css';

export default function PrivacyPage() {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Политика конфиденциальности</h1>
      <p className={styles.subtitle}>
        Обработка и защита персональных данных в соответствии с Законом Республики Казахстан от 21 мая 2013 года № 94-V «О персональных данных и их защите»
      </p>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>1. Какие данные мы собираем</h2>
        <p className={styles.text}>
          При оформлении заказа на сайте ARU STONE Покупатель предоставляет следующие персональные данные:
        </p>
        <ul className={styles.list}>
          <li className={styles.listItem}>Фамилия, имя, отчество;</li>
          <li className={styles.listItem}>Контактный номер телефона;</li>
          <li className={styles.listItem}>Адрес электронной почты (e-mail);</li>
          <li className={styles.listItem}>Адрес для доставки заказа.</li>
        </ul>
        <p className={styles.text}>
          <strong>Важно:</strong> Данные банковских карт (номер карты, срок действия, CVV-код) на нашем сайте не хранятся и не обрабатываются. Ввод платёжных реквизитов происходит в защищённом окне банка-эквайера по протоколу шифрования PCI DSS.
        </p>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>2. Цели сбора персональных данных</h2>
        <p className={styles.text}>
          Персональные данные Покупателя используются исключительно для:
        </p>
        <ul className={styles.list}>
          <li className={styles.listItem}>Обработки и исполнения заказа;</li>
          <li className={styles.listItem}>Организации курьерской доставки товара;</li>
          <li className={styles.listItem}>Отправки электронного кассового чека и уведомлений о статусе заказа;</li>
          <li className={styles.listItem}>Обратной связи и клиентской поддержки.</li>
        </ul>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>3. Защита информации</h2>
        <p className={styles.text}>
          Продавец обязуется не передавать полученные персональные данные третьим лицам, за исключением курьерских и почтовых служб, необходимых для доставки оплаченного заказа.
        </p>
      </div>
    </div>
  );
}
