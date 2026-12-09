import { useState, useEffect } from 'react';
import { CreditCard, Lock, CheckCircle2, X } from 'lucide-react';
import { createOrder } from '../../services/api';
import { formatPrice } from '../../utils/format';
import styles from './PaymentModal.module.css';

function formatCardNumber(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function isValidExpiry(expiry) {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear) return false;
  if (year === currentYear && month < currentMonth) return false;
  return true;
}

export default function PaymentModal({
  isOpen,
  onClose,
  totalAmount = 0,
  cartItems = [],
  user = null,
  onSuccess,
}) {
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(user?.username ? user.username.toUpperCase() : '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || user?.city || '');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [processing, setProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setCardHolder(user?.username ? user.username.toUpperCase() : '');
    setPhone(user?.phone || '');
    setAddress(user?.address || user?.city || '');
  }, [user?.id, user?.username, user?.phone, user?.address, user?.city]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !processing) {
        setCardNumber('');
        setExpiry('');
        setCvv('');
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

  const resetSensitiveFields = () => {
    setCardNumber('');
    setExpiry('');
    setCvv('');
  };

  const handleClose = () => {
    if (processing) return;
    resetSensitiveFields();
    setIsSuccess(false);
    setProcessing(false);
    setErrorMsg('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanPhone = phone.trim();
    const cleanHolder = cardHolder.trim();
    const rawCardDigits = cardNumber.replace(/\D/g, '');

    if (cleanPhone.length < 7) {
      setErrorMsg('Укажите корректный контактный телефон (минимум 7 символов)');
      return;
    }
    if (rawCardDigits.length !== 16) {
      setErrorMsg('Введите полный 16-значный номер банковской карты');
      return;
    }
    if (cleanHolder.length < 2) {
      setErrorMsg('Укажите имя и фамилию владельца карты (минимум 2 символа)');
      return;
    }
    if (!isValidExpiry(expiry)) {
      setErrorMsg('Укажите корректный и действующий срок карты в формате ММ/ГГ');
      return;
    }
    if (cvv.length !== 3) {
      setErrorMsg('Укажите 3-значный код CVV / CVC');
      return;
    }
    if (!cartItems.length) {
      setErrorMsg('Корзина пуста');
      return;
    }

    setProcessing(true);

    try {
      const orderPayload = {
        customer_name: cleanHolder || user?.username || 'Покупатель Aru Stone',
        customer_phone: cleanPhone,
        customer_email: user?.email || undefined,
        delivery_address: address.trim() || 'Самовывоз / Уточнить при подтверждении',
        items: cartItems.map(({ product, quantity }) => ({
          product_id: product.id,
          name: product.name,
          price: product.price,
          quantity: quantity,
        })),
        payment_method: 'card',
      };

      const result = await createOrder(orderPayload);
      const confirmedNumber =
        result?.order_number || 'ARU-' + Date.now().toString().slice(-6);

      resetSensitiveFields();
      setConfirmedTotal(result?.total_amount ?? totalAmount);
      setOrderNumber(confirmedNumber);
      setIsSuccess(true);

      if (onSuccess) {
        onSuccess(confirmedNumber);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Ошибка оформления заказа');
    } finally {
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
          <X size={20} />
        </button>

        {isSuccess ? (
          <div className={styles.successState}>
            <CheckCircle2 size={56} className={styles.successIcon} />
            <h3 className={styles.successTitle}>Заказ успешно оформлен!</h3>
            <p className={styles.orderNumber}>
              Заказ № <strong>{orderNumber}</strong> на сумму{' '}
              <strong>{formatPrice(confirmedTotal)}</strong>
            </p>
            <p className={styles.successDesc}>
              Спасибо за ваш заказ в <strong>Aru Stone</strong>. Наш менеджер свяжется с вами для
              подтверждения оплаты и доставки ваших украшений ручной работы.
            </p>
            <button type="button" className={styles.actionBtn} onClick={handleClose}>
              Отлично
            </button>
          </div>
        ) : (
          <div>
            <div className={styles.modalHeader}>
              <div className={styles.iconCircle}>
                <CreditCard size={24} />
              </div>
              <div>
                <h3 className={styles.modalTitle}>Оплата банковской картой</h3>
                <p className={styles.modalSubtitle}>
                  Безопасный эквайринг (Kaspi, Halyk, Visa, Mastercard)
                </p>
              </div>
            </div>

            <div className={styles.amountBox}>
              <span>Сумма к списанию:</span>
              <strong>{formatPrice(totalAmount)}</strong>
            </div>

            {errorMsg && (
              <div
                style={{
                  color: '#c0392b',
                  background: '#fdf2f2',
                  padding: '0.6rem 0.8rem',
                  borderRadius: '6px',
                  fontSize: '0.85rem',
                  marginBottom: '1rem',
                  border: '1px solid #f5c6cb',
                }}
                role="alert"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.field}>
                <label className={styles.label}>Телефон для связи *</label>
                <input
                  type="tel"
                  placeholder="+7 (7XX) XXX-XX-XX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={styles.input}
                  required
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Адрес доставки (город, улица, дом)</label>
                <input
                  type="text"
                  placeholder="г. Астана, пр. Мангилик Ел 55, кв. 14"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Номер карты *</label>
                <div className={styles.inputWrapper}>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={19}
                    placeholder="0000 0000 0000 0000"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    className={styles.input}
                    required
                  />
                  <CreditCard size={18} className={styles.fieldIcon} />
                </div>
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Имя владельца (как на карте)</label>
                <input
                  type="text"
                  autoComplete="off"
                  placeholder="АЙЖАН НУРСЕИТОВА"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                  className={styles.input}
                  required
                />
              </div>

              <div className={styles.row}>
                <div className={styles.field}>
                  <label className={styles.label}>Срок (ММ/ГГ)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={5}
                    placeholder="12/28"
                    value={expiry}
                    onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                    className={styles.input}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>CVV / CVC</label>
                  <div className={styles.inputWrapper}>
                    <input
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={3}
                      placeholder="•••"
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                      className={styles.input}
                      required
                    />
                    <Lock size={16} className={styles.fieldIcon} />
                  </div>
                </div>
              </div>

              <div className={styles.securityNote}>
                <Lock size={14} /> Защищённая передача данных по протоколу TLS
              </div>

              <button type="submit" className={styles.submitBtn} disabled={processing}>
                {processing ? 'Обработка заказа...' : `Оплатить ${formatPrice(totalAmount)}`}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
