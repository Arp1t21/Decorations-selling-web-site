import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart, cartItemKey, cartItemPrice } from '../../context/CartContext';
import { fetchProducts } from '../../services/api';
import { Trash2, Plus, Minus } from 'lucide-react';
import { ShoppingBag, ShieldCheck } from '../../components/Icons/Icons';
import CheckoutSteps from '../CheckoutPage/CheckoutSteps';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import { formatPrice, isOneOfAKind } from '../../utils/format';
import styles from './CartPage.module.css';
import { productPath } from '../../utils/productUrl';

const CartPage = () => {
  const {
    cartItems,
    removeFromCart,
    updateQuantity,
    syncCartWithProducts,
    getCartTotal,
  } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts()
      .then((list) => syncCartWithProducts(list))
      .catch(() => {});
  }, [syncCartWithProducts]);

  const handleCheckout = () => {
    navigate('/checkout');
  };

  const cartSubtotal = getCartTotal();
  const isFreeDelivery = cartSubtotal >= 50000;
  const hasUnavailableItems = cartItems.some((item) => item.product.in_stock === false);
  const totalCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className={styles.page}>
      {cartItems.length === 0 ? (
        <div className={styles.emptyCart}>
          <ShoppingBag size={56} className={styles.emptyIcon} />
          <h2 className={styles.emptyText}>Ваша корзина пуста</h2>
          <p className={styles.emptySubtext}>
            Откройте для себя нашу коллекцию украшений ручной работы
          </p>
          <Link to="/catalog" className={styles.continueLink}>
            Перейти в каталог
          </Link>
        </div>
      ) : (
        <>
          <CheckoutSteps current="cart" />
          <h1 className={styles.title}>Ваша корзина</h1>
          <div className={styles.cartLayout}>
            <div className={styles.itemsList}>
              {cartItems.map((item) => { const { product, quantity, option } = item; const key = cartItemKey(item); const unit = cartItemPrice(item); return (
                <div key={key} className={styles.cartItem}>
                  <Link to={productPath(product)} className={styles.itemImageLink}>
                    <img
              loading="lazy"
              decoding="async"
                      src={product.image || FALLBACK_JEWELRY_IMAGE}
                      alt={product.name}
                      className={styles.itemImage}
                      onError={handleImageError()}
                    />
                  </Link>

                  <div className={styles.itemDetails}>
                    <div className={styles.itemCollection}>Коллекция {product.collection}</div>
                    <Link to={productPath(product)} className={styles.itemNameLink}>
                      <h3 className={styles.itemName}>{product.name}</h3>
                    </Link>
                    {option && <div className={styles.itemOption}>{option.label}</div>}
                    <div className={styles.itemPrice}>
                      {option?.price_from ? 'от ' : ''}
                      {formatPrice(unit)}
                    </div>
                    {product.in_stock === false && (
                      <div style={{ color: '#b91c1c', fontSize: '0.78rem', marginTop: '0.25rem' }}>
                        Временно нет в наличии — удалите позицию для оформления заказа
                      </div>
                    )}

                    {isOneOfAKind(product) ? (
                      <span className={styles.unique}>Единственный экземпляр</span>
                    ) : (
                    <div className={styles.quantityControls}>
                      <button
                        type="button"
                        className={styles.qtyBtn}
                        onClick={() => updateQuantity(key, quantity - 1)}
                        aria-label="Уменьшить"
                      >
                        <Minus size={13} />
                      </button>
                      <span className={styles.quantity}>{quantity}</span>
                      <button
                        type="button"
                        className={styles.qtyBtn}
                        onClick={() => updateQuantity(key, quantity + 1)}
                        aria-label="Увеличить"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    )}
                  </div>

                  <div className={styles.itemSubtotal}>
                    <div className={styles.subtotalPrice}>
                      {formatPrice(unit * quantity)}
                    </div>
                    <button
                      type="button"
                      className={styles.removeBtn}
                      onClick={() => removeFromCart(key)}
                      title="Удалить из корзины"
                      aria-label="Удалить"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ); })}
            </div>

            <div className={styles.summary}>
              <h3 className={styles.summaryTitle}>Итого заказа</h3>
              <div className={styles.summaryRow}>
                <span>Товары ({totalCount})</span>
                <span>{formatPrice(cartSubtotal)}</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Доставка по Астане</span>
                <span className={isFreeDelivery ? styles.freeDelivery : undefined}>
                  {isFreeDelivery ? 'Бесплатно' : 'По тарифу (бесплатно от 50 000 ₸)'}
                </span>
              </div>
              <div className={styles.summaryTotal}>
                <span>К оплате</span>
                <span>{formatPrice(cartSubtotal)}</span>
              </div>

              <button
                type="button"
                className={styles.checkoutBtn}
                onClick={handleCheckout}
                disabled={hasUnavailableItems}
              >
                {hasUnavailableItems ? 'Есть недоступные товары' : 'Продолжить'}
              </button>

              <div className={styles.guarantee}>
                <ShieldCheck size={16} />
                <span>Оплата через Kaspi.kz</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CartPage;
