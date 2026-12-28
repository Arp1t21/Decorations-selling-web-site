import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Check, Minus, Plus } from 'lucide-react';
import { useCart, cartItemKey, cartItemPrice } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { createOrder } from '../../services/api';
import { formatPrice } from '../../utils/format';
import { cardSrc } from '../../utils/useStorefront';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import CheckoutSteps from './CheckoutSteps';
import styles from './CheckoutPage.module.css';

// Оформление заявки: количество, ФИО, телефон (WhatsApp), город и адрес.
// Оплаты на сайте нет: менеджер пишет клиенту в WhatsApp, уточняет заказ
// и присылает ссылку на оплату через Kaspi.

const DRAFT_KEY = 'aru-checkout-draft';
const DONE_KEY = 'aru-checkout-done';

function readSession(key, fallback) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return fallback && typeof fallback === 'object' ? { ...fallback, ...parsed } : parsed;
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
  if (form.name.trim().split(/\s+/).filter(Boolean).length < 2) errors.name = 'Укажите фамилию и имя';
  const digits = form.phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 12) errors.phone = 'Укажите номер в формате +7 7XX XXX XX XX';
  if (form.city.trim().length < 2) errors.city = 'Укажите город';
  if (form.street.trim().length < 3) errors.street = 'Укажите улицу и номер дома';
  if (!form.agree) errors.agree = 'Нужно согласие, чтобы отправить заказ';
  return errors;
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
      city: 'Астана',
      street: user?.address || '',
      apartment: '',
      comment: '',
      agree: false,
    })
  );
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [done, setDone] = useState(() => readSession(DONE_KEY, null));

  useEffect(() => {
    const { agree, ...rest } = form;
    writeSession(DRAFT_KEY, rest);
  }, [form]);

  useEffect(() => {
    document.title = done ? 'Спасибо за заказ — Aru Stone' : 'Оформление заказа — Aru Stone';
    window.scrollTo(0, 0);
  }, [done]);

  const subtotal = getCartTotal();
  const count = useMemo(() => cartItems.reduce((n, i) => n + i.quantity, 0), [cartItems]);
  const unavailable = cartItems.some((i) => i.product.in_stock === false);

  if (!done && cartItems.length === 0) return <Navigate to="/cart" replace />;

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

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
    const city = form.city.trim();
    const isAstana = /астан/i.test(city);
    const address = `${city}, ${form.street.trim()}${form.apartment.trim() ? `, кв./офис ${form.apartment.trim()}` : ''}`;
    try {
      const result = await createOrder({
        customer_name: form.name.trim(),
        customer_phone: form.phone.trim(),
        delivery_address: (form.comment.trim() ? `${address}. Комментарий: ${form.comment.trim()}` : address).slice(0, 500),
        items: cartItems.map((it) => ({
          product_id: it.product.id,
          name: it.product.name,
          price: cartItemPrice(it),
          quantity: it.quantity,
          ...(it.option ? { option: it.option.label } : {}),
        })),
        payment_method: 'kaspi_link',
        delivery_method: isAstana ? 'courier' : 'kazakhstan',
        delivery_city: city,
        delivery_street: form.street.trim(),
        delivery_apartment: form.apartment.trim() || undefined,
        comment: form.comment.trim() || undefined,
      });
      const placed = { number: result?.order_number, total: result?.total_amount ?? subtotal, phone: form.phone.trim() };
      writeSession(DONE_KEY, placed);
      writeSession(DRAFT_KEY, null);
      clearCart();
      setDone(placed);
    } catch (err) {
      setSubmitError(err.message || 'Не удалось отправить заказ. Попробуйте ещё раз или позвоните нам.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Спасибо за заказ ───────────────────────────────────
  if (done) {
    return (
      <div className={styles.page}>
        <CheckoutSteps current="pay" lockBack />
        <section className={styles.thanks} aria-labelledby="thanks-title">
          <span className={styles.thanksIcon} aria-hidden="true">
            <Check size={26} strokeWidth={1.5} />
          </span>
          <span className="eyebrow">Заказ № {done.number}</span>
          <h1 id="thanks-title" className={styles.title}>
            Спасибо за заказ!
          </h1>
          <p className={styles.thanksText}>
            Мы свяжемся с вами в WhatsApp по номеру <strong>{done.phone}</strong>, уточним детали и пришлём ссылку на
            оплату через Kaspi.
          </p>
          <p className={styles.thanksSum}>Сумма заказа: {formatPrice(done.total)}</p>
          <Link to="/catalog" className="btn" onClick={() => writeSession(DONE_KEY, null)}>
            Вернуться в каталог
          </Link>
        </section>
      </div>
    );
  }

  // ── Форма ──────────────────────────────────────────────
  const invalid = (key) => (errors[key] ? { 'aria-invalid': true, 'aria-describedby': `co-${key}-error` } : {});

  return (
    <div className={styles.page}>
      <CheckoutSteps current="details" />
      <form className={styles.layout} onSubmit={handleSubmit} noValidate>
        <div className={styles.formCol}>
          <h1 className={styles.title}>Оформление заказа</h1>

          <fieldset className={styles.group}>
            <legend className={styles.groupTitle}>Получатель</legend>
            <Field id="co-name" label="Фамилия и имя" error={errors.name}>
              <input
                id="co-name"
                className={styles.input}
                value={form.name}
                onChange={set('name')}
                autoComplete="name"
                {...invalid('name')}
              />
            </Field>
            <Field
              id="co-phone"
              label="Телефон с WhatsApp"
              error={errors.phone}
              hint="Напишем на этот номер, чтобы подтвердить заказ и прислать ссылку на оплату"
            >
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
          </fieldset>

          <fieldset className={styles.group}>
            <legend className={styles.groupTitle}>Адрес доставки</legend>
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
            <div className={styles.pair}>
              <Field id="co-street" label="Улица и дом" error={errors.street}>
                <input
                  id="co-street"
                  className={styles.input}
                  value={form.street}
                  onChange={set('street')}
                  autoComplete="street-address"
                  placeholder="Например, Кабанбай батыра, 11"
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
            {cartItems.map((item) => { const { product, quantity, option } = item; const key = cartItemKey(item); const unit = cartItemPrice(item); return (
              <li key={key} className={styles.item}>
                <img
                  src={product.image ? cardSrc(product.image) : FALLBACK_JEWELRY_IMAGE}
                  alt=""
                  className={styles.thumb}
                  onError={handleImageError()}
                  loading="lazy"
                />
                <div className={styles.itemInfo}>
                  <span className={styles.itemName}>{product.name}</span>
                  {option && <span className={styles.itemOption}>{option.label}</span>}
                  <div className={styles.qty}>
                    <button
                      type="button"
                      onClick={() =>
                        quantity > 1 ? updateQuantity(key, quantity - 1) : removeFromCart(key)
                      }
                      aria-label={quantity > 1 ? `Уменьшить: ${product.name}` : `Удалить: ${product.name}`}
                    >
                      <Minus size={12} aria-hidden="true" />
                    </button>
                    <span aria-live="polite">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(key, quantity + 1)}
                      aria-label={`Увеличить: ${product.name}`}
                    >
                      <Plus size={12} aria-hidden="true" />
                    </button>
                  </div>
                  {product.in_stock === false && <span className={styles.outOfStock}>Нет в наличии</span>}
                </div>
                <span className={styles.itemSum}>{formatPrice(unit * quantity)}</span>
              </li>
            ); })}
          </ul>

          <div className={`${styles.row} ${styles.total}`}>
            <span>Итого</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <p className={styles.deliveryNote}>Стоимость доставки уточним в WhatsApp. По Астане — бесплатно от 50 000 ₸.</p>

          <label className={styles.agree}>
            <input id="co-agree" type="checkbox" checked={form.agree} onChange={set('agree')} {...invalid('agree')} />
            <span>
              Принимаю условия <Link to="/terms">публичной оферты</Link> и даю согласие на обработку персональных
              данных согласно <Link to="/privacy">политике конфиденциальности</Link>, в том числе на передачу
              данных заказа через WhatsApp, Telegram и электронную почту для его обработки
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
            {submitting ? 'Отправляем…' : 'Оформить заказ'}
          </button>
          <p className={styles.summaryNote}>Оплата после подтверждения — по ссылке Kaspi в WhatsApp</p>
        </aside>
      </form>
    </div>
  );
}
