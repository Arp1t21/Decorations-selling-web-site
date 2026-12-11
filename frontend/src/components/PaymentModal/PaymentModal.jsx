import { useState, useEffect } from 'react';
import { CheckCircle2, CreditCard, Smartphone, X } from 'lucide-react';
import { createOrder, getPaymentConfig, initCardPayment } from '../../services/api';
import { formatPrice } from '../../utils/format';
import { KASPI_PAY_LINK } from '../../config/payment';
import styles from './PaymentModal.module.css';

// Оформление заказа. Два способа оплаты:
//  • «Картой онлайн» — Halyk ePay: любые карты Visa / Mastercard, в том числе Kaspi Gold.
//    Данные карты вводятся только на платёжной странице банка, сайт их не видит.
//    Способ показывается, только если на сервере подключены ключи ePay.
//  • «Kaspi» — оплата в приложении Kaspi по ссылке магазина или по счёту на номер.

// Скрипт платёжной страницы Халыка подгружаем только при оплате картой
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.halyk && typeof window.halyk.pay === 'function') {
      resolve();
      return;
    }
    const existing = document.querySelector(`script[data-epay="1"]`);
    if (existing) existing.remove();
    const el = document.createElement('script');
    el.src = src;
    el.async = true;
    el.dataset.epay = '1';
    el.onload = () => resolve();
    el.onerror = () => reject(new Error('Не удалось загрузить платёжную страницу банка'));
    document.head.appendChild(el);
  });
}
export default function PaymentModal({
  isOpen,
  onClose,
  totalAmount = 0,
  cartItems = [],
  user = null,
  onSuccess,
}) {
  const [name, setName] = useState(user?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || user?.city || '');
  const [comment, setComment] = useState('');
  const [processing, setProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [cardConfig, setCardConfig] = useState(null);
  const [method, setMethod] = useState('kaspi');

  useEffect(() => {
    if (!isOpen) return undefined;
    let alive = true;
    getPaymentConfig()
      .then((cfg) => {
        if (!alive) return;
        const card = cfg?.card?.enabled ? cfg.card : null;
        setCardConfig(card);
        setMethod(card ? 'card' : 'kaspi');
      })
      .catch(() => {
        if (alive) {
          setCardConfig(null);
          setMethod('kaspi');
        }
      });
    return () => {
      alive = false;
    };
  }, [isOpen]);

  const isCard = method === 'card' && Boolean(cardConfig);

  useEffect(() => {
    setName(user?.username || '');
    setPhone(user?.phone || '');
    setAddress(user?.address || user?.city || '');
  }, [user?.id, user?.username, user?.phone, user?.address, user?.city]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !processing) {
        setIsSuccess(false);
        setErrorMsg('');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, processing, onClose]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (processing) return;
    setIsSuccess(false);
    setProcessing(false);
    setErrorMsg('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setErrorMsg('Укажите ваше имя');
      return;
    }
    if (phoneDigits.length < 10) {
      setErrorMsg(isCard ? 'Укажите номер телефона' : 'Укажите номер телефона, привязанный к Kaspi');
      return;
    }
    if (!cartItems.length) {
      setErrorMsg('Корзина пуста');
      return;
    }

    setProcessing(true);
    try {
      const addressLine = address.trim() || 'Самовывоз из шоурума / уточнить по телефону';
      const orderPayload = {
        customer_name: cleanName,
        customer_phone: cleanPhone,
        customer_email: user?.email || undefined,
        delivery_address: comment.trim() ? `${addressLine}. Комментарий: ${comment.trim()}` : addressLine,
        items: cartItems.map(({ product, quantity }) => ({
          product_id: product.id,
          name: product.name,
          price: product.price,
          quantity,
        })),
        payment_method: isCard ? 'card' : 'kaspi',
      };

      const result = await createOrder(orderPayload);

      if (isCard) {
        // Переходим на платёжную страницу банка. Корзину очистим на странице «Спасибо»,
        // когда банк подтвердит оплату — если покупатель передумает, товары останутся.
        const init = await initCardPayment(result.order_number);
        await loadScript(init.js_url);
        if (!window.halyk || typeof window.halyk.pay !== 'function') {
          throw new Error('Не удалось открыть платёжную страницу банка');
        }
        try {
          sessionStorage.setItem('aru-pending-order', result.order_number);
        } catch {
          /* приватный режим браузера */
        }
        window.halyk.pay(init.payment);
        return; // processing остаётся true — идёт переход на страницу банка
      }

      const confirmedNumber = result?.order_number || 'ARU-' + Date.now().toString().slice(-6);

      setConfirmedTotal(result?.total_amount ?? totalAmount);
      setOrderNumber(confirmedNumber);
      setIsSuccess(true);
      if (onSuccess) onSuccess(confirmedNumber);
      setProcessing(false);
    } catch (err) {
      setErrorMsg(err.message || 'Не удалось оформить заказ. Попробуйте ещё раз или позвоните нам.');
      setProcessing(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={handleClose}
          disabled={processing}
          aria-label="Закрыть"
        >
          <X size={20} strokeWidth={1.25} />
        </button>

        {isSuccess ? (
          <div className={styles.successState}>
            <CheckCircle2 size={48} strokeWidth={1} className={styles.successIcon} />
            <h3 className={styles.successTitle}>Заказ оформлен</h3>
            <p className={styles.orderNumber}>
              Заказ № <strong>{orderNumber}</strong> на сумму <strong>{formatPrice(confirmedTotal)}</strong>
            </p>

            {KASPI_PAY_LINK ? (
              <>
                <p className={styles.successDesc}>
                  Оплатите заказ в приложении Kaspi: нажмите кнопку ниже и введите сумму{' '}
                  <strong>{formatPrice(confirmedTotal)}</strong>. В комментарии к платежу укажите номер
                  заказа <strong>{orderNumber}</strong>.
                </p>
                <a
                  href={KASPI_PAY_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`btn ${styles.kaspiBtn}`}
                >
                  Оплатить в Kaspi
                </a>
                <p className={styles.successNote}>
                  После оплаты мы подтвердим заказ и свяжемся с вами по номеру {phone.trim()}.
                </p>
              </>
            ) : (
              <p className={styles.successDesc}>
                В ближайшее время мы выставим счёт в Kaspi на номер <strong>{phone.trim()}</strong>. Он
                появится в приложении Kaspi.kz — останется подтвердить оплату. После оплаты мы свяжемся с
                вами, чтобы согласовать доставку.
              </p>
            )}

            <button type="button" className={styles.actionBtn} onClick={handleClose}>
              Готово
            </button>
          </div>
        ) : (
          <div>
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalTitle}>Оформление заказа</h3>
                <p className={styles.modalSubtitle}>
                  {cardConfig ? 'Оплата картой онлайн или через Kaspi' : 'Оплата через Kaspi.kz'}
                </p>
              </div>
            </div>

            <div className={styles.amountBox}>
              <span>Сумма заказа</span>
              <strong>{formatPrice(totalAmount)}</strong>
            </div>

            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              {cardConfig && (
                <fieldset className={styles.methods}>
                  <legend className={styles.label}>Способ оплаты</legend>
                  <label className={`${styles.method} ${method === 'card' ? styles.methodActive : ''}`}>
                    <input
                      type="radio"
                      name="pm-method"
                      value="card"
                      checked={method === 'card'}
                      onChange={() => setMethod('card')}
                    />
                    <CreditCard size={20} strokeWidth={1.25} aria-hidden="true" />
                    <span>
                      <strong>Картой онлайн</strong>
                      <small>Visa, Mastercard, в том числе Kaspi Gold</small>
                    </span>
                  </label>
                  <label className={`${styles.method} ${method === 'kaspi' ? styles.methodActive : ''}`}>
                    <input
                      type="radio"
                      name="pm-method"
                      value="kaspi"
                      checked={method === 'kaspi'}
                      onChange={() => setMethod('kaspi')}
                    />
                    <Smartphone size={20} strokeWidth={1.25} aria-hidden="true" />
                    <span>
                      <strong>Kaspi</strong>
                      <small>Счёт в приложении Kaspi.kz</small>
                    </span>
                  </label>
                  {cardConfig.test_mode && (
                    <p className={styles.testNote}>Тестовый режим: реальные деньги не списываются.</p>
                  )}
                </fieldset>
              )}

              <div className={styles.field}>
                <label className={styles.label} htmlFor="pm-name">Имя</label>
                <input
                  id="pm-name"
                  className={styles.input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="pm-phone">
                  {isCard ? 'Телефон' : 'Телефон, привязанный к Kaspi'}
                </label>
                <input
                  id="pm-phone"
                  className={styles.input}
                  type="tel"
                  inputMode="tel"
                  placeholder="+7 (7__) ___-__-__"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  required
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="pm-address">Адрес доставки</label>
                <input
                  id="pm-address"
                  className={styles.input}
                  placeholder="Город, улица, дом — или самовывоз из шоурума"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  autoComplete="street-address"
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="pm-comment">Комментарий (необязательно)</label>
                <input
                  id="pm-comment"
                  className={styles.input}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>

              {errorMsg && <p className={styles.errorMsg}>{errorMsg}</p>}

              <button type="submit" className={styles.submitBtn} disabled={processing}>
                {processing
                  ? isCard
                    ? 'Переходим к оплате…'
                    : 'Оформляем…'
                  : isCard
                    ? `Перейти к оплате · ${formatPrice(totalAmount)}`
                    : `Оформить заказ · ${formatPrice(totalAmount)}`}
              </button>

              <p className={styles.securityNote}>
                {isCard
                  ? 'Данные карты вводятся на защищённой странице Halyk Bank (epay.homebank.kz) — сайт их не видит и не хранит.'
                  : 'Данные карты на сайте не вводятся — оплата проходит в приложении Kaspi.kz.'}
              </p>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
