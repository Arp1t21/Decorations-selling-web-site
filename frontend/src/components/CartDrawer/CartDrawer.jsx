import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { X } from '../Icons/Icons';
import { useCart, cartItemKey, cartItemPrice } from '../../context/CartContext';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import { formatPrice, isOneOfAKind } from '../../utils/format';
import styles from './CartDrawer.module.css';
import { productPath } from '../../utils/productUrl';

const FREE_DELIVERY_FROM = 50000;

const cardSrc = (src) =>
  typeof src === 'string' && /^\/products\/[^/]+\.jpg$/.test(src) ? src.replace(/\.jpg$/, '-card.jpg') : src;

// Выдвижная панель корзины справа. Оформление заказа и оплата остаются на странице /cart.
function CartDrawer() {
  const { cartItems, isCartOpen, closeCart, updateQuantity, removeFromCart, getCartTotal } = useCart();
  const location = useLocation();
  const panelRef = useRef(null);

  // Закрываем при переходе на другую страницу
  useEffect(() => {
    closeCart();
  }, [location.pathname, closeCart]);

  useEffect(() => {
    if (!isCartOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') closeCart();
    };
    document.addEventListener('keydown', onKey);
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [isCartOpen, closeCart]);

  const total = getCartTotal();
  const left = Math.max(0, FREE_DELIVERY_FROM - total);
  const progress = Math.min(1, total / FREE_DELIVERY_FROM);

  return (
    <div className={`${styles.root} ${isCartOpen ? styles.open : ''}`} aria-hidden={!isCartOpen}>
      <div className={styles.scrim} onClick={closeCart} />
      <aside
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label="Корзина"
        tabIndex={-1}
      >
        <header className={styles.head}>
          <h2 className={styles.title}>Корзина</h2>
          <button type="button" className={styles.close} onClick={closeCart} aria-label="Закрыть корзину">
            <X size={20} strokeWidth={1.25} />
          </button>
        </header>

        {cartItems.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>В корзине пока пусто</p>
            <p className={styles.emptyText}>Украшения, которые вы выберете, появятся здесь.</p>
            <Link to="/catalog" className="btn btn-outline" onClick={closeCart}>
              Смотреть коллекцию
            </Link>
          </div>
        ) : (
          <>
            <div className={styles.delivery}>
              <p>
                {left > 0
                  ? `До бесплатной доставки по Астане — ${formatPrice(left)}`
                  : 'Бесплатная доставка по Астане'}
              </p>
              <span className={styles.track}>
                <span className={styles.bar} style={{ transform: `scaleX(${progress})` }} />
              </span>
            </div>

            <ul className={styles.items}>
              {cartItems.map((item) => {
                const { product, quantity, option } = item;
                const key = cartItemKey(item);
                const img = (Array.isArray(product.images) && product.images[0]) || product.image;
                return (
                  <li key={key} className={styles.item}>
                    <Link to={productPath(product)} className={styles.thumb} onClick={closeCart}>
                      <img
                        src={cardSrc(img) || FALLBACK_JEWELRY_IMAGE}
                        alt={product.name}
                        loading="lazy"
                        onError={handleImageError()}
                      />
                    </Link>
                    <div className={styles.meta}>
                      <Link to={productPath(product)} className={styles.name} onClick={closeCart}>
                        {product.name}
                      </Link>
                      {option && <span className={styles.option}>{option.label}</span>}
                      <span className={styles.price}>
                        {option?.price_from ? 'от ' : ''}
                        {formatPrice(cartItemPrice(item))}
                      </span>
                      <div className={styles.row}>
                        {isOneOfAKind(product) ? (
                          <span className={styles.unique}>Единственный экземпляр</span>
                        ) : (
                        <div className={styles.qty}>
                          <button
                            type="button"
                            onClick={() => updateQuantity(key, quantity - 1)}
                            aria-label="Уменьшить количество"
                          >
                            <Minus size={13} strokeWidth={1.25} />
                          </button>
                          <span>{quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(key, quantity + 1)}
                            aria-label="Увеличить количество"
                          >
                            <Plus size={13} strokeWidth={1.25} />
                          </button>
                        </div>
                        )}
                        <button type="button" className={styles.remove} onClick={() => removeFromCart(key)}>
                          Удалить
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <footer className={styles.foot}>
              <div className={styles.total}>
                <span>Итого</span>
                <span>{formatPrice(total)}</span>
              </div>
              <Link to="/cart" className={`btn ${styles.checkout}`} onClick={closeCart}>
                Оформить заказ
              </Link>
              <button type="button" className={styles.continue} onClick={closeCart}>
                Продолжить покупки
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

export default CartDrawer;
