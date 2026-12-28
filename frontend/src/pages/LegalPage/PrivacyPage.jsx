import { useEffect } from 'react';
import { LEGAL_EDITION, SELLER, sellerNominative } from '../../config/legal';
import Requisites from './Requisites';
import styles from './LegalPage.module.css';

export default function PrivacyPage() {
  useEffect(() => {
    document.title = 'Политика конфиденциальности — Aru Stone';
  }, []);

  return (
    <article className={styles.page}>
      <span className="eyebrow">Документы</span>
      <h1 className={styles.title}>Политика конфиденциальности</h1>
      <p className={styles.subtitle}>
        Порядок сбора, обработки и защиты персональных данных на сайте {SELLER.site} в соответствии с Законом
        Республики Казахстан «О персональных данных и их защите». Редакция от {LEGAL_EDITION}.
      </p>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>1. Кто обрабатывает данные</h2>
        <p className={styles.text}>
          Собственником и оператором персональных данных является {sellerNominative()} (далее — «Продавец»). Политика
          действует для всех данных, которые Продавец получает через сайт {SELLER.site}.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>2. Какие данные мы собираем</h2>
        <ul className={styles.list}>
          <li className={styles.listItem}>при оформлении заказа — имя, номер телефона, адрес электронной почты (по желанию), город и адрес доставки, комментарий к заказу, состав и сумма заказа;</li>
          <li className={styles.listItem}>при регистрации личного кабинета — имя, адрес электронной почты и пароль (пароль хранится только в зашифрованном виде);</li>
          <li className={styles.listItem}>технические данные, которые браузер передаёт при посещении сайта: IP-адрес, тип браузера и устройства, время обращения.</li>
        </ul>
        <p className={styles.text}>
          Данные банковских карт на сайте не вводятся и не хранятся: оплата проходит в приложении Kaspi.kz.
        </p>
        <p className={styles.text}>
          Корзина, избранное и черновик формы заказа сохраняются только в вашем браузере (локальное хранилище) и
          на наш сервер не передаются, пока вы не оформите заказ.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>3. Зачем мы их используем</h2>
        <ul className={styles.list}>
          <li className={styles.listItem}>чтобы принять, подтвердить и выполнить заказ;</li>
          <li className={styles.listItem}>чтобы доставить заказ или договориться о самовывозе;</li>
          <li className={styles.listItem}>чтобы связаться с вами по вопросам заказа, оплаты, обмена и возврата;</li>
          <li className={styles.listItem}>чтобы обеспечить работу и безопасность сайта и личного кабинета.</li>
        </ul>
        <p className={styles.text}>Мы не продаём персональные данные и не используем их для рассылок без вашего согласия.</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>4. Основание обработки</h2>
        <p className={styles.text}>
          Данные обрабатываются с вашего согласия, которое вы даёте, отмечая соответствующий пункт при оформлении
          заказа или регистрации, а также для исполнения заключённого с вами договора купли-продажи.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>5. Где и сколько хранятся данные</h2>
        <p className={styles.text}>
          Данные хранятся в базе данных на сервере, расположенном на территории Республики Казахстан (г. Астана).
        </p>
        <p className={styles.text}>
          Данные заказа хранятся, пока это нужно для его выполнения, обмена, возврата и бухгалтерского учёта, и
          затем удаляются. Данные личного кабинета хранятся до его удаления по вашему запросу.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>6. Кому передаются данные</h2>
        <ul className={styles.list}>
          <li className={styles.listItem}>службам доставки (СДЭК, Рика, курьер) — имя, телефон и адрес, только для доставки вашего заказа;</li>
          <li className={styles.listItem}>сотрудникам Продавца, которые обрабатывают заказы, — через уведомления о новых заказах в мессенджере Telegram и по электронной почте (Gmail).</li>
          <li className={styles.listItem}>мессенджеру WhatsApp — номер телефона и данные заказа, когда мы пишем вам, чтобы подтвердить заказ и прислать ссылку на оплату.</li>
        </ul>
        <p className={styles.text}>
          Серверы Telegram, WhatsApp и Gmail могут находиться за пределами Республики Казахстан. Оформляя заказ, вы
          соглашаетесь на такую трансграничную передачу данных заказа исключительно для его обработки.
        </p>
        <p className={styles.text}>
          Оплату вы совершаете напрямую в приложении Kaspi.kz: Kaspi Bank обрабатывает платёжные данные по своим
          правилам. В остальных случаях данные передаются третьим лицам только по требованию, предусмотренному
          законом.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>7. Как мы защищаем данные</h2>
        <p className={styles.text}>
          Сайт работает по защищённому протоколу HTTPS, пароли хранятся в зашифрованном виде, доступ к данным
          заказов есть только у сотрудников, которые их обрабатывают.
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>8. Ваши права</h2>
        <p className={styles.text}>Вы вправе:</p>
        <ul className={styles.list}>
          <li className={styles.listItem}>узнать, какие ваши данные у нас есть, и получить их копию;</li>
          <li className={styles.listItem}>потребовать исправить неточные данные;</li>
          <li className={styles.listItem}>отозвать согласие и потребовать удалить данные, если они больше не нужны для выполнения заказа или требований закона.</li>
        </ul>
        <p className={styles.text}>
          После отзыва согласия мы прекращаем обработку ваших данных в течение 15 рабочих дней, кроме данных, которые
          закон обязывает хранить (например, для бухгалтерского учёта).
        </p>
        <p className={styles.text}>
          Для этого свяжитесь с нами по телефону{' '}
          <a href={`tel:${SELLER.phoneHref}`}>{SELLER.phone}</a>
          {SELLER.email && (
            <>
              {' '}
              или по почте <a href={`mailto:${SELLER.email}`}>{SELLER.email}</a>
            </>
          )}
          .
        </p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>9. Изменения политики</h2>
        <p className={styles.text}>
          Мы можем обновлять эту политику. Новая редакция действует с момента публикации на этой странице; дата
          редакции указана в начале документа.
        </p>
      </section>

      <Requisites />
    </article>
  );
}
