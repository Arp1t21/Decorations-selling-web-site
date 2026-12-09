import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const FavoritesContext = createContext();

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem('aru_favorites');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter((p) => p && p.id) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('aru_favorites', JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  const isFavorite = useCallback(
    (productId) => favorites.some((item) => item.id === productId),
    [favorites]
  );

  const toggleFavorite = useCallback((product) => {
    if (!product?.id) return;
    setFavorites((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) {
        return prev.filter((item) => item.id !== product.id);
      }
      return [...prev, product];
    });
  }, []);

  const removeFromFavorites = useCallback((productId) => {
    setFavorites((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  const syncFavoritesWithProducts = useCallback((latestProducts) => {
    if (!Array.isArray(latestProducts) || latestProducts.length === 0) return;
    const byId = new Map(latestProducts.map((p) => [p.id, p]));
    setFavorites((prev) => {
      let changed = false;
      const next = prev
        .map((item) => {
          const fresh = byId.get(item.id);
          if (!fresh) {
            changed = true;
            return null;
          }
          if (
            fresh.price !== item.price ||
            fresh.old_price !== item.old_price ||
            fresh.discount_percent !== item.discount_percent ||
            fresh.in_stock !== item.in_stock ||
            fresh.expected_date !== item.expected_date ||
            fresh.name !== item.name ||
            fresh.collection !== item.collection ||
            fresh.image !== item.image ||
            JSON.stringify(fresh.images || []) !== JSON.stringify(item.images || [])
          ) {
            changed = true;
            return fresh;
          }
          return item;
        })
        .filter(Boolean);
      return changed ? next : prev;
    });
  }, []);

  const getFavoritesCount = useCallback(() => favorites.length, [favorites]);

  const value = useMemo(
    () => ({
      favorites,
      isFavorite,
      toggleFavorite,
      removeFromFavorites,
      syncFavoritesWithProducts,
      getFavoritesCount,
    }),
    [
      favorites,
      isFavorite,
      toggleFavorite,
      removeFromFavorites,
      syncFavoritesWithProducts,
      getFavoritesCount,
    ]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
}

export default FavoritesContext;
