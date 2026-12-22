import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Check, Copy, Minus, Plus } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { createOrder } from '../../services/api';
import { formatPrice } from '../../utils/format';
import { cardSrc } from '../../utils/useStorefront';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import { FREE_DELIVERY_FROM, KASPI_PAY_LINK, SHOWROOM_ADDRESS } from '../../config/payment';
import CheckoutSteps from './CheckoutSteps';
import styles from './CheckoutPage.module.css';

// Оформление заказа: контакты → доставка → проверка → оплата по ссылке Kaspi.
// Заказ создаётся на шаге «Перейти к оплате», финальная кнопка открывает Kaspi,
// где покупатель вводит сумму заказа и оплачивает.

const DRAFT_KEY = 'aru-checkout-draft';
const ORDER_KEY = 'aru-checkout-order';

const DELIVERY = {
  courier: {
    title: 'Курьером по Астане',
    note: (free) => (free ? 'Бесплатно' : `Бесплатно от ${formatPrice(FREE_DELIVERY_FROM)}, иначе по тарифу`),
  },
  pickup: {
    title: 'Самовывоз из шоурума',
    note: () => `Бесплатно · ${SHOWROOM_ADDRESS}`,
  },
  kazakhstan: {
    title: 'По Казахстану — СДЭК или Рика',
    note: () => 'До двери или в пункт выдачи, 2–5 дней, по тарифу перевозчика',
  },
};

function readSession(key, fallback) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function writeSession(key, value) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* приватный режим */
  }
}

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Укажите имя и фамилию';
  const digits = form.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 12) errors.phone = 'Укажите номер в формате +7 7XX XXX XX XX';
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Проверьте адрес почты';
  }
  if (form.delivery !== 'pickup') {
    if (form.delivery === 'kazakhstan' && form.city.trim().length < 2) errors.city = 'Укажите город';
    if (form.street.trim().length < 3) errors.street = 'Укажите улицу и номер дома';
  }
  if (!form.agree) errors.agree = 'Нужно согласие с условиями, чтобы оформить заказ';
  return errors;
}

function buildAddress(form) {
  const parts = [];
  if (form.delivery === 'pickup') {
    parts.push(`Самовывоз из шоурума (${SHOWROOM_ADDRESS})`);
  } else {
    const city = form.delivery === 'courier' ? 'Астана' : form.city.trim();
    const label = form.delivery === 'courier' ? 'Курьер по Астане' : 'СДЭК / Рика';
    let line = `${label}: ${city}, ${form.street.trim()}`;
    if (form.apartment.trim()) line += `, кв./офис ${form.apartment.trim()}`;
    parts.push(line);
  }
  if (form.comment.trim()) parts.push(`Комментарий: ${form.comment.trim()}`);
  return parts.join('. ').slice(0, 500);
}

function Field({ id, label, error, hint, optional, children }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {optional && <span className={styles.optional}> — необязательно</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      ) : (
        hint && <p className={styles.hint}>{hint}</p>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  const { cartItems, updateQuantity, removeFromCart, getCartTotal, clearCart } = useCart();
  const { user } = useAuth();

  const [form, setForm] = useState(() =>
    readSession(DRAFT_KEY, {
      name: user?.username || '',
      phone: user?.phone || '',
      email: user?.email || '',
      delivery: 'courier',
      city: '',
      street: user?.address || '',
      apartment: '',
      comment: '',
      agree: false,
    })
  );
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [order, setOrder] = useState(() => readSession(ORDER_KEY, null));
  const [copied, setCopied] = useState(false);
  const [wentToKaspi, setWentToKaspi] = useState(false);

  useEffect(() => {
    // Черновик живёт до закрытия вкладки, чтобы не вводить данные заново
    const { agree, ...rest } = form;
    writeSession(DRAFT_KEY, rest);
  }, [form]);

  useEffect(() => {
    document.title = order ? 'Оплата заказа — Aru Stone' : 'Оформление заказа — Aru Stone';
    window.scrollTo(0, 0);
  }, [order]);

  const subtotal = getCartTotal();
  const count = useMemo(() => cartItems.reduce((n, i) => n + i.quantity, 0), [cartItems]);
  const freeCourier = subtotal >= FREE_DELIVERY_FROM;
  const unavailable = cartItems.some((i) => i.product.in_stock === false);

  if (!order && cartItems.length === 0) return <Navigate to="/cart" replace />;

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const deliveryCostLabel =
    form.delivery === 'pickup' || (form.delivery === 'courier' && freeCourier)
      ? 'Бесплатно'
      : 'По тарифу, сообщит менеджер';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const found = validate(form);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`co-${first}`)?.focus();
      return;
    }
    if (unavailable) {
      setSubmitError('В корзине есть товары, которых нет в наличии. Вернитесь в корзину и удалите их.');
      return;
    }
    setSubmitting(true);
    try {
      const result = await createOrder({
        customer_name: form.name.trim(),
        customer_phone: form.phone.trim(),
        customer_email: form.email.trim() || undefined,
        delivery_address: buildAddress(form),
        items: cartItems.map(({ product, quantity }) => ({
          product_id: product.id,
          name: product.name,
          price: product.price,
          quantity,
        })),
        payment_method: 'kaspi',
        delivery_method: form.delivery,
        delivery_city: form.delivery === 'kazakhstan' ? form.city.trim() : 'Астана',
        delivery_street: form.delivery === 'pickup' ? undefined : form.street.trim(),
        delivery_apartment: form.delivery === 'pickup' ? undefined : form.apartment.trim() || undefined,
        comment: form.comment.trim() || undefined,
      });
      const placed = {
        number: result?.order_number,
        total: result?.total_amount ?? subtotal,
        phone: form.phone.trim(),
        delivery: form.delivery,
        items: cartItems.map(({ product, quantity }) => ({
          id: product.id,
          name: product.name,
          price: product.price,
          quantity,
          image: product.image,
        })),
      };
      writeSession(ORDER_KEY, placed);
      setOrder(placed);
    } catch (err) {
      setSubmitError(err.message || 'Не удалось оформить заказ. Попробуйте ещё раз или позвоните нам.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyAmount = async () => {
    try {
      await navigator.clipboard.writeText(String(order.total));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* буфер обмена недоступен — сумма и так на экране */
    }
  };

  const handlePay = () => {
    // Заказ уже у нас — корзину можно очищать, когда покупатель ушёл платить
    setWentToKaspi(true);
    clearCart();
    writeSession(DRAFT_KEY, null);
  };

  const finish = () => {
    writeSession(ORDER_KEY, null);
  };

  // ── Шаг 3: оплата ──────────────────────────────────────
  if (order) {
    return (
      <div className={styles.page}>
        <CheckoutSteps current="pay" lockBack />
        <div className={`${styles.layout} ${styles.payLayout}`}>
          <section className={styles.payCard} aria-labelledby="pay-title">
            <span className="eyebrow">Заказ № {order.number}</span>
            <h1 id="pay-title" className={styles.title}>
              Осталось оплатить
            </h1>

            <div className={styles.amountBox}>
              <span className={styles.amountLabel}>Сумма к оплате</span>
              <span className={styles.amount}>{formatPrice(order.total)}</span>
              <button type="button" className={styles.copyBtn} onClick={copyAmount}>
                {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                {copied ? 'Скопировано' : 'Скопировать сумму'}
              </button>
            </div>

            <ol className={styles.howTo}>
              <li>Нажмите «Оплатить в Kaspi» — откроется приложение Kaspi.kz.</li>
              <li>
                Введите сумму <strong>{formatPrice(order.total)}</strong> и подтвердите оплату.
              </li>
              <li>Мы увидим оплату и свяжемся с вами по номеру {order.phone}, чтобы договориться о доставке.</li>
            </ol>

            <a
              href={KASPI_PAY_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn ${styles.payBtn}`}
              onClick={handlePay}
            >
              Оплатить {formatPrice(order.total)} в Kaspi
            </a>

            {wentToKaspi ? (
              <p className={styles.afterPay} role="status">
                Спасибо! Если приложение Kaspi не открылось, нажмите кнопку ещё раз.{' '}
                <Link to="/catalog" onClick={finish}>
                  Вернуться в каталог
                </Link>
              </p>
            ) : (
              <p className={styles.payNote}>
                Оплата проходит в приложении Kaspi.kz. Данные карты на нашем сайте не вводятся.
              </p>
            )}
          </section>

          <aside className={styles.summary} aria-label="Ваш заказ">
            <h2 className={styles.summaryTitle}>Ваш заказ</h2>
            <ul className={styles.items}>
              {order.items.map((it) => (
                <li key={it.id} className={styles.item}>
                  <img
                    src={it.image ? cardSrc(it.image) : FALLBACK_JEWELRY_IMAGE}
                    alt=""
                    className={styles.thumb}
                    onError={handleImageError()}
                    loading="lazy"
                  />
                  <div className={styles.itemInfo}>
                    <span className={styles.itemName}>{it.name}</span>
                    <span className={styles.itemMeta}>
                      {it.quantity} × {formatPrice(it.price)}
                    </span>
                  </div>
                  <span className={styles.itemSum}>{formatPrice(it.price * it.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className={`${styles.row} ${styles.total}`}>
              <span>Итого</span>
              <span>{formatPrice(order.total)}</span>
            </div>
            <p className={styles.summaryNote}>{DELIVERY[order.delivery]?.title}</p>
          </aside>
        </div>
      </div>
    );
  }

  // ── Шаг 2: контакты и доставка ─────────────────────────
  const invalid = (key) => (errors[key] ? { 'aria-invalid': true, 'aria-describedby': `co-${key}-error` } : {});

  return (
    <div className={styles.page}>
      <CheckoutSteps current="details" />
      <form className={styles.layout} onSubmit={handleSubmit} noValidate>
        <div className={styles.formCol}>
          <h1 className={styles.title}>Оформление заказа</h1>

          <fieldset className={styles.group}>
            <legend className={styles.groupTitle}>Контакты</legend>
            <Field id="co-name" label="Имя и фамилия" error={errors.name}>
              <input
                id="co-name"
                className={styles.input}
                value={form.name}
                onChange={set('name')}
                autoComplete="name"
                {...invalid('name')}
              />
            </Field>
            <div className={styles.pair}>
              <Field id="co-phone" label="Телефон" error={errors.phone} hint="Позвоним, чтобы подтвердить заказ">
                <input
                  id="co-phone"
                  className={styles.input}
                  type="tel"
                  inputMode="tel"
                  placeholder="+7 7__ ___ __ __"
                  value={form.phone}
                  onChange={set('phone')}
                  autoComplete="tel"
                  {...invalid('phone')}
                />
              </Field>
              <Field id="co-email" label="Почта" optional error={errors.email}>
                <input
                  id="co-email"
                  className={styles.input}
                  type="email"
                  inputMode="email"
                  value={form.email}
                  onChange={set('email')}
                  autoComplete="email"
                  {...invalid('email')}
                />
              </Field>
            </div>
          </fieldset>

          <fieldset className={styles.group}>
            <legend className={styles.groupTitle}>Доставка</legend>
            <div className={styles.options}>
              {Object.entries(DELIVERY).map(([key, opt]) => (
                <label key={key} className={`${styles.option} ${form.delivery === key ? styles.optionActive : ''}`}>
                  <input
                    type="radio"
                    name="delivery"
                    value={key}
                    checked={form.delivery === key}
                    onChange={set('delivery')}
                  />
                  <span className={styles.radio} aria-hidden="true" />
                  <span className={styles.optionText}>
                    <strong>{opt.title}</strong>
                    <small>{opt.note(freeCourier)}</small>
                  </span>
                </label>
              ))}
            </div>

            {form.delivery !== 'pickup' && (
              <div className={styles.address}>
                {form.delivery === 'kazakhstan' && (
                  <Field id="co-city" label="Город" error={errors.city}>
                    <input
                      id="co-city"
                      className={styles.input}
                      value={form.city}
                      onChange={set('city')}
                      autoComplete="address-level2"
                      {...invalid('city')}
                    />
                  </Field>
                )}
                <div className={styles.pair}>
                  <Field id="co-street" label="Улица и дом" error={errors.street}>
                    <input
                      id="co-street"
                      className={styles.input}
                      value={form.street}
                      onChange={set('street')}
                      autoComplete="street-address"
                      placeholder={form.delivery === 'courier' ? 'Например, Кабанбай батыра, 11' : ''}
                      {...invalid('street')}
                    />
                  </Field>
                  <Field id="co-apartment" label="Квартира или офис" optional>
                    <input
                      id="co-apartment"
                      className={styles.input}
                      value={form.apartment}
                      onChange={set('apartment')}
                      autoComplete="address-line2"
                    />
                  </Field>
                </div>
              </div>
            )}

            <Field id="co-comment" label="Комментарий к заказу" optional>
              <textarea
                id="co-comment"
                className={`${styles.input} ${styles.textarea}`}
                rows={3}
                value={form.comment}
                onChange={set('comment')}
                placeholder="Удобное время доставки, подарочная упаковка, пожелания"
              />
            </Field>
          </fieldset>
        </div>

        <aside className={styles.summary} aria-label="Ваш заказ">
          <h2 className={styles.summaryTitle}>
            Ваш заказ <span className={styles.count}>· {count}</span>
          </h2>
          <ul className={styles.items}>
            {cartItems.map(({ product, quantity }) => (
              <li key={product.id} className={styles.item}>
                <img
                  src={product.image ? cardSrc(product.image) : FALLBACK_JEWELRY_IMAGE}
                  alt=""
                  className={styles.thumb}
                  onError={handleImageError()}
                  loading="lazy"
                />
                <div className={styles.itemInfo}>
                  <span className={styles.itemName}>{product.name}</span>
                  <div className={styles.qty}>
                    <button
                      type="button"
                      onClick={() =>
                        quantity > 1 ? updateQuantity(product.id, quantity - 1) : removeFromCart(product.id)
                      }
                      aria-label={quantity > 1 ? `Уменьшить: ${product.name}` : `Удалить: ${product.name}`}
                    >
                      <Minus size={12} aria-hidden="true" />
                    </button>
                    <span aria-live="polite">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, quantity + 1)}
                      aria-label={`Увеличить: ${product.name}`}
                    >
                      <Plus size={12} aria-hidden="true" />
                    </button>
                  </div>
                  {product.in_stock === false && <span className={styles.outOfStock}>Нет в наличии</span>}
                </div>
                <span className={styles.itemSum}>{formatPrice(product.price * quantity)}</span>
              </li>
            ))}
          </ul>

          <div className={styles.row}>
            <span>Товары</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className={styles.row}>
            <span>Доставка</span>
            <span className={deliveryCostLabel === 'Бесплатно' ? styles.free : styles.muted}>{deliveryCostLabel}</span>
          </div>
          <div className={`${styles.row} ${styles.total}`}>
            <span>К оплате</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <label className={styles.agree}>
            <input id="co-agree" type="checkbox" checked={form.agree} onChange={set('agree')} {...invalid('agree')} />
            <span>
              Принимаю условия <Link to="/terms">публичной оферты</Link> и даю согласие на сбор и обработку
              персональных данных согласно <Link to="/privacy">политике конфиденциальности</Link>
            </span>
          </label>
          {errors.agree && (
            <p id="co-agree-error" className={styles.error} role="alert">
              {errors.agree}
            </p>
          )}

          {submitError && (
            <p className={styles.submitError} role="alert">
              {submitError}
            </p>
          )}

          <button type="submit" className={`btn ${styles.submit}`} disabled={submitting}>
            {submitting ? 'Оформляем заказ…' : 'Перейти к оплате'}
          </button>
          <p className={styles.summaryNote}>На следующем шаге — оплата через Kaspi.kz</p>
        </aside>
      </form>
    </div>
  );
}
