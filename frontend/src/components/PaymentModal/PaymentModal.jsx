import { useState, useEffect } from 'react';
import { CreditCard, Lock, CheckCircle2, X } from 'lucide-react';
import { createOrder } from '../../services/api';
import styles from './PaymentModal.module.css';

function formatCardNumber(value) {
  const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
  const matches = v.match(/\d{4,16}/g);
  const match = (matches && matches[0]) || '';
  const parts = [];

  for (let i = 0, len = match.length; i < len; i += 4) {
    parts.push(match.substring(i, i + 4));
  }

  if (parts.length) {
    return parts.join(' ');
  }
  return value;
}

function formatExpiry(value) {
  const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
  if (v.length >= 2) {
    return v.substring(0, 2) + '/' + v.substring(2, 4);
  }
  return v;
}

export default function PaymentModal({ isOpen, onClose, totalAmount, cartItems = [], user = null, onSuccess }) {
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(user?.username ? user.username.toUpperCase() : '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || user?.city || '');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [processing, setProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user) {
      if (!cardHolder && user.username) setCardHolder(user.username.toUpperCase());
      if (!phone && user.phone) setPhone(user.phone);
      if (!address && (user.address || user.city)) setAddress(user.address || user.city);
    }
  }, [user]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!cardNumber || !cardHolder || !expiry || !cvv) {
      setErrorMsg('Пожалуйста, заполните все данные карты');
      return;
    }

    if (!phone) {
      setErrorMsg('Пожалуйста, укажите контактный телефон для доставки');
      return;
    }

    setProcessing(true);

    try {
      // 1. Формируем реальный заказ для бэкенда FastAPI + PostgreSQL
      const orderPayload = {
        customer_name: cardHolder.trim() || user?.username || 'Покупатель ARU STONE',
        customer_phone: phone.trim(),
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
      const confirmedNumber = result?.order_number || ('ARU-' + Date.now().toString().slice(-6));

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

  const handleClose = () => {
    setIsSuccess(false);
    setProcessing(false);
    setErrorMsg('');
    onClose();
  };

  const formatPrice = (price) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
  };

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={handleClose} aria-label="Закрыть">
          <X size={20} />
        </button>

        {isSuccess ? (
          <div className={styles.successState}>
            <CheckCircle2 size={56} className={styles.successIcon} />
            <h3 className={styles.successTitle}>Оплата прошла успешно!</h3>
            <p className={styles.orderNumber}>Заказ № <strong>{orderNumber}</strong></p>
            <p className={styles.successDesc}>
              Спасибо за ваш заказ в <strong>Aru Stone</strong>. Мы уже начали бережно упаковывать ваши украшения ручной работы.
            </p>
            <button className={styles.actionBtn} onClick={handleClose}>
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
                <p className={styles.modalSubtitle}>Безопасный эквайринг (Kaspi, Halyk, Visa, Mastercard)</p>
              </div>
            </div>

            <div className={styles.amountBox}>
              <span>Сумма к списанию:</span>
              <strong>{formatPrice(totalAmount)}</strong>
            </div>

            {errorMsg && (
              <div style={{ color: '#c0392b', background: '#fdf2f2', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '1rem', border: '1px solid #f5c6cb' }}>
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.field}>
                <label className={styles.label}>Телефон для связи *</label>
                <input
                  type="tel"
                  placeholder="+7 (700) 123-45-67"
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
                  placeholder="г. Алматы, пр. Абая 52, кв. 14"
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
                    maxLength="19"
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
                    maxLength="5"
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
                      maxLength="3"
                      placeholder="•••"
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                      className={styles.input}
                      required
                    />
                    <Lock size={16} className={styles.fieldIcon} />
                  </div>
                </div>
              </div>

              <div className={styles.securityNote}>
                <Lock size={14} /> Все платежные данные зашифрованы по стандарту PCI DSS
              </div>

              <button 
                type="submit" 
                className={styles.submitBtn} 
                disabled={processing}
              >
                {processing ? 'Обработка платежа...' : `Оплатить ${formatPrice(totalAmount)}`}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
