import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const CartContext = createContext();
const CART_STORAGE_KEY = 'aru_cart';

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
        product: {
          ...item.product,
          price: Math.round(Number(item.product.price)),
        },
        quantity: Math.min(100, Math.max(1, Math.round(Number(item.quantity)))),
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

  const addToCart = useCallback((product, quantity = 1) => {
    if (!product || product.in_stock === false) {
      return false;
    }
    const delta = Math.max(1, Math.min(100, Number(quantity) || 1));

    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, product, quantity: Math.min(100, item.quantity + delta) }
            : item
        );
      }
      return [...prev, { product, quantity: delta }];
    });
    return true;
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    const clamped = Math.min(100, Math.round(qty));
    setCartItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: clamped } : item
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
          if (
            fresh.price !== item.product.price ||
            fresh.old_price !== item.product.old_price ||
            fresh.discount_percent !== item.product.discount_percent ||
            fresh.in_stock !== item.product.in_stock ||
            fresh.expected_date !== item.product.expected_date ||
            fresh.name !== item.product.name ||
            fresh.collection !== item.product.collection ||
            fresh.image !== item.product.image ||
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
      const unitPrice = Number(item.product?.price);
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
