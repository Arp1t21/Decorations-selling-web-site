import styles from './LegalPage.module.css';

export default function TermsPage() {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Публичная оферта интернет-магазина</h1>
      <p className={styles.subtitle}>Договор купли-продажи товаров дистанционным способом</p>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>1. Общие положения</h2>
        <p className={styles.text}>
          Настоящий документ является официальным предложением (публичной офертой) Индивидуального предпринимателя (далее — «Продавец») о продаже ювелирных украшений и бижутерии ручной работы через интернет-сайт ARU STONE любому физическому лицу (далее — «Покупатель»).
        </p>
        <p className={styles.text}>
          Оформление и оплата Заказа на сайте означает полное и безоговорочное согласие Покупателя с условиями настоящего Договора (акцепт оферты в соответствии со ст. 395–396 Гражданского кодекса Республики Казахстан).
        </p>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>2. Предмет договора и порядок покупки</h2>
        <p className={styles.text}>
          Продавец обязуется передать в собственность Покупателя заказанные товары (авторские украшения из натуральных камней), а Покупатель обязуется принять и оплатить их на условиях настоящего Договора.
        </p>
        <p className={styles.text}>
          Все фотографии и описания товаров являются иллюстрациями. Поскольку изделия изготавливаются вручную из природных камней, оттенок и природный рисунок камня могут иметь естественные индивидуальные особенности.
        </p>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>3. Стоимость и порядок онлайн-оплаты</h2>
        <p className={styles.text}>
          Цены на все товары указаны в национальной валюте Республики Казахстан — тенге (₸).
        </p>
        <p className={styles.text}>
          Оплата производится банковской картой онлайн (Visa, Mastercard, Kaspi) через защищённый платёжный шлюз банка с поддержкой стандарта безопасности 3D-Secure. Обработка конфиденциальных данных карты осуществляется на стороне банка-эквайера.
        </p>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>4. Доставка и передача товара</h2>
        <p className={styles.text}>
          Доставка осуществляется курьерскими службами по городу Алматы и в любой населённый пункт Республики Казахстан. Сроки и стоимость доставки уточняются при оформлении заказа.
        </p>
      </div>

      <div className={styles.requisitesBox}>
        <h3 className={styles.requisitesTitle}>Реквизиты Продавца (ИП)</h3>
        <div className={styles.requisiteRow}>
          <span className={styles.requisiteLabel}>Наименование:</span>
          <span className={styles.requisiteValue}>ИП «ARU STONE»</span>
        </div>
        <div className={styles.requisiteRow}>
          <span className={styles.requisiteLabel}>ИИН:</span>
          <span className={styles.requisiteValue}>[Укажите ваш ИИН]</span>
        </div>
        <div className={styles.requisiteRow}>
          <span className={styles.requisiteLabel}>Юридический адрес:</span>
          <span className={styles.requisiteValue}>г. Алматы, Республика Казахстан</span>
        </div>
        <div className={styles.requisiteRow}>
          <span className={styles.requisiteLabel}>Телефон:</span>
          <span className={styles.requisiteValue}>+7 (700) 123-45-67</span>
        </div>
        <div className={styles.requisiteRow}>
          <span className={styles.requisiteLabel}>Электронная почта:</span>
          <span className={styles.requisiteValue}>info@arustone.kz</span>
        </div>
        <div className={styles.requisiteRow}>
          <span className={styles.requisiteLabel}>Банк / Расчётный счёт:</span>
          <span className={styles.requisiteValue}>[Наименование банка, IBAN счет ИП]</span>
        </div>
      </div>
    </div>
  );
}
