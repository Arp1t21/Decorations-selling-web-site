import { maxQuantity } from '../utils/format';
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const CartContext = createContext();
const CART_STORAGE_KEY = 'aru_cart';

// Позиция корзины = товар + выбранный вариант («Комплект», «Серьги»…).
export const cartItemKey = (item) => `${item.product.id}::${item.option?.label || ''}`;
export const cartItemPrice = (item) => {
  const price = Number(item.option ? item.option.price : item.product?.price);
  return Number.isFinite(price) ? price : 0;
};
const findOption = (product, label) =>
  (Array.isArray(product?.options) ? product.options : []).find((o) => o.label === label) || null;

function readStoredCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => {
        const qty = Number(item?.quantity);
        const price = Number(item?.product?.price);
        return (
          item &&
          item.product &&
          item.product.id &&
          Number.isFinite(qty) &&
          qty > 0 &&
          Number.isFinite(price) &&
          price >= 0
        );
      })
      .map((item) => ({
        ...item,
        option:
          item.option && typeof item.option.label === 'string' && Number.isFinite(Number(item.option.price))
            ? {
                label: item.option.label,
                price: Math.round(Number(item.option.price)),
                ...(item.option.price_from ? { price_from: true } : {}),
              }
            : null,
        product: {
          ...item.product,
          price: Math.round(Number(item.product.price)),
        },
        quantity: Math.min(maxQuantity(item.product), Math.max(1, Math.round(Number(item.quantity)))),
      }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(readStoredCart);
  // Выдвижная панель корзины (открывается после добавления товара и по значку в шапке)
  const [isCartOpen, setIsCartOpen] = useState(false);
  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [cartItems]);

  const addToCart = useCallback((product, quantity = 1, option = null) => {
    if (!product || product.in_stock === false) {
      return false;
    }
    const limit = maxQuantity(product);
    const delta = Math.max(1, Math.min(limit, Number(quantity) || 1));
    const chosen = option
      ? { label: option.label, price: option.price, ...(option.price_from ? { price_from: true } : {}) }
      : null;
    const key = `${product.id}::${chosen?.label || ''}`;

    setCartItems((prev) => {
      const existing = prev.find((item) => cartItemKey(item) === key);
      if (existing) {
        return prev.map((item) =>
          cartItemKey(item) === key
            ? { ...item, product, option: chosen, quantity: Math.min(limit, item.quantity + delta) }
            : item
        );
      }
      return [...prev, { product, option: chosen, quantity: delta }];
    });
    return true;
  }, []);

  // key — значение cartItemKey(item); для старых вызовов допускается и id товара
  const matches = (item, key) => cartItemKey(item) === key || (!item.option && item.product.id === key);

  const removeFromCart = useCallback((key) => {
    setCartItems((prev) => prev.filter((item) => !matches(item, key)));
  }, []);

  const updateQuantity = useCallback((key, quantity) => {
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setCartItems((prev) => prev.filter((item) => !matches(item, key)));
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        matches(item, key) ? { ...item, quantity: Math.min(maxQuantity(item.product), Math.round(qty)) } : item
      )
    );
  }, []);

  const syncCartWithProducts = useCallback((latestProducts) => {
    if (!Array.isArray(latestProducts) || latestProducts.length === 0) return;
    const byId = new Map(latestProducts.map((p) => [p.id, p]));
    setCartItems((prev) => {
      let changed = false;
      const next = prev
        .map((item) => {
          const fresh = byId.get(item.product.id);
          if (!fresh) {
            changed = true;
            return null;
          }
          if (item.option) {
            const freshOption = findOption(fresh, item.option.label);
            if (!freshOption) {
              changed = true;
              return null;
            }
            if (freshOption.price !== item.option.price) {
              changed = true;
              return { ...item, product: fresh, option: { ...freshOption } };
            }
          }
          if (
            fresh.price !== item.product.price ||
            fresh.old_price !== item.product.old_price ||
            fresh.discount_percent !== item.product.discount_percent ||
            fresh.in_stock !== item.product.in_stock ||
            fresh.expected_date !== item.product.expected_date ||
            fresh.name !== item.product.name ||
            fresh.collection !== item.product.collection ||
            fresh.image !== item.product.image ||
            JSON.stringify(fresh.options || []) !== JSON.stringify(item.product.options || []) ||
            JSON.stringify(fresh.images || []) !== JSON.stringify(item.product.images || [])
          ) {
            changed = true;
            return { ...item, product: fresh };
          }
          return item;
        })
        .filter(Boolean);
      return changed ? next : prev;
    });
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const getCartTotal = useCallback(() => {
    return cartItems.reduce((total, item) => {
      const unitPrice = cartItemPrice(item);
      const qty = Number(item.quantity);
      if (!Number.isFinite(unitPrice) || !Number.isFinite(qty)) return total;
      return total + unitPrice * qty;
    }, 0);
  }, [cartItems]);

  const getCartCount = useCallback(() => {
    return cartItems.reduce((count, item) => {
      const qty = Number(item.quantity);
      return count + (Number.isFinite(qty) ? qty : 0);
    }, 0);
  }, [cartItems]);

  const value = useMemo(
    () => ({
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      syncCartWithProducts,
      clearCart,
      getCartTotal,
      getCartCount,
      isCartOpen,
      openCart,
      closeCart,
    }),
    [
      cartItems,
      addToCart,
      removeFromCart,
      updateQuantity,
      syncCartWithProducts,
      clearCart,
      getCartTotal,
      getCartCount,
      isCartOpen,
      openCart,
      closeCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

export default CartContext;
