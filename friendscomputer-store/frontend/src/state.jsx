import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from './api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(Boolean(tokenStore.get()));
  const [cartCount, setCartCount] = useState(0);

  const refreshCart = useCallback(async () => {
    if (!tokenStore.get()) return setCartCount(0);
    try {
      const cart = await api('/cart');
      setCartCount(cart.count);
    } catch {
      setCartCount(0);
    }
  }, []);

  useEffect(() => {
    if (!tokenStore.get()) return;
    api('/auth/me')
      .then((u) => {
        setUser(u);
        refreshCart();
      })
      .catch(() => tokenStore.clear())
      .finally(() => setLoadingUser(false));
  }, [refreshCart]);

  const login = async (email, password) => {
    const { token, user: u } = await api('/auth/login', { method: 'POST', body: { email, password }, auth: false });
    tokenStore.set(token);
    setUser(u);
    refreshCart();
    return u;
  };

  const register = async (name, email, password) => {
    const { token, user: u } = await api('/auth/register', {
      method: 'POST',
      body: { name, email, password },
      auth: false,
    });
    tokenStore.set(token);
    setUser(u);
    return u;
  };

  const logout = () => {
    tokenStore.clear();
    setUser(null);
    setCartCount(0);
  };

  return (
    <AppContext.Provider value={{ user, loadingUser, login, register, logout, cartCount, setCartCount, refreshCart }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
