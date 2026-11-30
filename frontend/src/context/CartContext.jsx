import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

const EMPTY_CART = { items: [], itemCount: 0, subtotalCentavos: 0 };

export function CartProvider({ children }) {
  const { token } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Loads the cart from the server. Only the server decides holds and totals.
  const refresh = useCallback(
    async (signal) => {
      if (!token) {
        setCart(EMPTY_CART);
        return;
      }
      setLoading(true);
      try {
        const json = await apiRequest('/cart', { token, signal });
        setCart(json.data);
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  // Reload whenever the user logs in or out.
  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  const addItem = useCallback(
    async (productId) => {
      setError(null);
      try {
        await apiRequest('/cart/items', { method: 'POST', token, body: { productId } });
      } catch (err) {
        setError(err);
        await refresh();
        throw err;
      }
      await refresh();
    },
    [token, refresh]
  );

  const removeItem = useCallback(
    async (productId) => {
      setError(null);
      try {
        await apiRequest(`/cart/items/${productId}`, { method: 'DELETE', token });
      } catch (err) {
        setError(err);
        await refresh();
        throw err;
      }
      await refresh();
    },
    [token, refresh]
  );

  const value = useMemo(
    () => ({
      cart,
      itemCount: cart.itemCount,
      loading,
      error,
      refresh,
      addItem,
      removeItem,
    }),
    [cart, loading, error, refresh, addItem, removeItem]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}