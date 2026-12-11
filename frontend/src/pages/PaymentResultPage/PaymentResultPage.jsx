import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { getPaymentStatus } from '../../services/api';
import { formatPrice } from '../../utils/format';
import styles from './PaymentResultPage.module.css';

// Страница, на которую банк возвращает покупателя после оплаты картой.
// Оплату подтверждает сервер (уведомление от банка), поэтому статус проверяем у себя.
export default function PaymentResultPage() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const { clearCart } = useCart();
  const orderNumber = params.get('order') || '';
  const failed = pathname.startsWith('/payment/fail');
  const [state, setState] = useState(failed ? 'failed' : 'checking');
  const [amount, setAmount] = useState(null);

  useEffect(() => {
    if (failed || !orderNumber) {
      if (!orderNumber) setState(failed ? 'failed' : 'unknown');
      return undefined;
    }
    let alive = true;
    let tries = 0;
    let timer;
    const check = async () => {
      tries += 1;
      try {
        const res = await getPaymentStatus(orderNumber);
        if (!alive) return;
        setAmount(res?.amount ?? null);
        if (res?.status === 'paid') {
          setState('paid');
          clearCart();
          try {
            sessionStorage.removeItem('aru-pending-order');
          } catch {
            /* ignore */
          }
          return;
        }
      } catch {
        /* повторим */
      }
      if (!alive) return;
      if (tries < 8) timer = setTimeout(check, 2500);
      else setState('pending');
    };
    check();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [failed, orderNumber, clearCart]);

  const content = {
    checking: {
      eyebrow: 'Оплата',
      title: 'Проверяем оплату…',
      text: 'Получаем подтверждение от банка, это займёт несколько секунд.',
    },
    paid: {
      eyebrow: 'Заказ оплачен',
      title: 'Спасибо за покупку',
      text: 'Оплата прошла успешно. Мы свяжемся с вами, чтобы согласовать доставку или самовывоз из шоурума.',
    },
    pending: {
      eyebrow: 'Оплата',
      title: 'Платёж обрабатывается',
      text: 'Банк ещё не прислал подтверждение. Если деньги списались, ничего делать не нужно — мы увидим оплату и свяжемся с вами.',
    },
    failed: {
      eyebrow: 'Оплата не прошла',
      title: 'Платёж не завершён',
      text: 'Деньги не списаны. Товары остались в корзине — можно попробовать ещё раз, выбрать оплату через Kaspi или позвонить нам.',
    },
    unknown: {
      eyebrow: 'Оплата',
      title: 'Заказ не найден',
      text: 'Не удалось определить номер заказа. Если вы оплатили покупку, свяжитесь с нами — мы всё проверим.',
    },
  }[state];

  return (
    <section className={styles.page}>
      <div className={styles.inner}>
        <span className="eyebrow">{content.eyebrow}</span>
        <h1 className={styles.title}>{content.title}</h1>
        {orderNumber && (
          <p className={styles.order}>
            Заказ № <strong>{orderNumber}</strong>
            {amount ? <> · {formatPrice(amount)}</> : null}
          </p>
        )}
        <p className={styles.text}>{content.text}</p>
        <div className={styles.actions}>
          {state === 'failed' ? (
            <>
              <Link to="/cart" className="btn">Вернуться в корзину</Link>
              <Link to="/catalog" className="btn btn-outline">В каталог</Link>
            </>
          ) : (
            <>
              <Link to="/catalog" className="btn">Продолжить покупки</Link>
              <Link to="/" className="btn btn-outline">На главную</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
