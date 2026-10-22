import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { Trash2, Plus, Minus, ShoppingBag, ShieldCheck } from 'lucide-react';
import PaymentModal from '../../components/PaymentModal/PaymentModal';
import { handleImageError, FALLBACK_JEWELRY_IMAGE } from '../../utils/imageFallback';
import styles from './CartPage.module.css';

const formatPrice = (price) => {
  return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
};

const CartPage = () => {
  const { cartItems, removeFromCart, updateQuantity, getCartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  const handleCheckout = () => {
    setIsPaymentOpen(true);
  };

  const handlePaymentSuccess = () => {
    // Clear cart after successful transaction
    setTimeout(() => {
      clearCart();
    }, 1500);
  };

  if (cartItems.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.emptyCart}>
          <ShoppingBag size={56} className={styles.emptyIcon} />
          <h2 className={styles.emptyText}>Ваша корзина пуста</h2>
          <p className={styles.emptySubtext}>Откройте для себя нашу коллекцию украшений ручной работы</p>
          <Link to="/catalog" className={styles.continueLink}>Перейти в каталог</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Ваша корзина</h1>
      <div className={styles.cartLayout}>
        <div className={styles.itemsList}>
          {cartItems.map(({ product, quantity }) => (
            <div key={product.id} className={styles.cartItem}>
              <Link to={`/product/${product.id}`} className={styles.itemImageLink}>
                <img 
                  src={product.image || FALLBACK_JEWELRY_IMAGE} 
                  alt={product.name} 
                  className={styles.itemImage} 
                  onError={handleImageError()}
                />
              </Link>
              
              <div className={styles.itemDetails}>
                <div className={styles.itemCollection}>Коллекция {product.collection}</div>
                <Link to={`/product/${product.id}`} className={styles.itemNameLink}>
                  <h3 className={styles.itemName}>{product.name}</h3>
                </Link>
                <div className={styles.itemPrice}>{formatPrice(product.price)}</div>
                
                <div className={styles.quantityControls}>
                  <button 
                    className={styles.qtyBtn}
                    onClick={() => updateQuantity(product.id, quantity - 1)}
                    aria-label="Уменьшить"
                  >
                    <Minus size={13} />
                  </button>
                  <span className={styles.quantity}>{quantity}</span>
                  <button 
                    className={styles.qtyBtn}
                    onClick={() => updateQuantity(product.id, quantity + 1)}
                    aria-label="Увеличить"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
              
              <div className={styles.itemSubtotal}>
                <div className={styles.subtotalPrice}>{formatPrice(product.price * quantity)}</div>
                <button 
                  className={styles.removeBtn}
                  onClick={() => removeFromCart(product.id)}
                  title="Удалить из корзины"
                  aria-label="Удалить"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}
        </div>
        
        <div className={styles.summary}>
          <h3 className={styles.summaryTitle}>Итого заказа</h3>
          <div className={styles.summaryRow}>
            <span>Товары ({cartItems.reduce((acc, item) => acc + item.quantity, 0)})</span>
            <span>{formatPrice(getCartTotal())}</span>
          </div>
          <div className={styles.summaryRow}>
            <span>Доставка по Казахстану</span>
            <span className={styles.freeDelivery}>Бесплатно</span>
          </div>
          <div className={styles.summaryTotal}>
            <span>К оплате</span>
            <span>{formatPrice(getCartTotal())}</span>
          </div>

          <button className={styles.checkoutBtn} onClick={handleCheckout}>
            Оплатить картой
          </button>

          <div className={styles.guarantee}>
            <ShieldCheck size={16} />
            <span>Безопасная оплата картой онлайн</span>
          </div>
        </div>
      </div>

      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        totalAmount={getCartTotal()}
        cartItems={cartItems}
        user={user}
        onSuccess={handlePaymentSuccess}
      />
    </div>
  );
};

export default CartPage;
