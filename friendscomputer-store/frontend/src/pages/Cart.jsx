import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatINR } from '../api';
import { useApp } from '../state';
import ProductImage from '../components/ProductImage';

export default function Cart() {
  const { setCartCount } = useApp();
  const [cart, setCart] = useState(null);
  const [error, setError] = useState('');

  const apply = (c) => {
    setCart(c);
    setCartCount(c.count);
  };

  useEffect(() => {
    api('/cart').then(apply).catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setQty = async (productId, quantity) => {
    setError('');
    try {
      apply(await api(`/cart/items/${productId}`, { method: 'PATCH', body: { quantity } }));
    } catch (e) {
      setError(e.message);
    }
  };

  const remove = async (productId) => {
    try {
      apply(await api(`/cart/items/${productId}`, { method: 'DELETE' }));
    } catch (e) {
      setError(e.message);
    }
  };

  if (!cart) return <div className="container page"><p className="muted">Loading cart…</p></div>;

  if (cart.items.length === 0) {
    return (
      <div className="container page empty card">
        <h1>Your cart is empty</h1>
        <Link to="/products" className="btn">Start shopping</Link>
      </div>
    );
  }

  const blocked = cart.items.some((i) => !i.available);

  return (
    <div className="container page">
      <h1 className="page-title">Your cart</h1>
      {error && <p className="alert">{error}</p>}
      <div className="cart-layout">
        <div className="card">
          {cart.items.map((item) => (
            <div key={item.productId} className="cart-row">
              <ProductImage src={item.image} alt={item.name} className="cart-thumb" />
              <div className="cart-info">
                <Link to={`/products/${item.slug}`}><strong>{item.name}</strong></Link>
                <span className="muted small">{formatINR(item.price)} each</span>
                {!item.available && <span className="tag tag-red">Only {item.stock} available</span>}
              </div>
              <select value={item.quantity} onChange={(e) => setQty(item.productId, Number(e.target.value))}
                aria-label={`Quantity of ${item.name}`}>
                {Array.from({ length: Math.max(1, Math.min(Math.max(item.stock, item.quantity), 10)) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <strong className="cart-total">{formatINR(item.lineTotal)}</strong>
              <button className="link-button danger" onClick={() => remove(item.productId)}>Remove</button>
            </div>
          ))}
        </div>

        <aside className="card summary">
          <h3>Order summary</h3>
          <div className="summary-row"><span>Items</span><span>{cart.count}</span></div>
          <div className="summary-row"><span>Delivery</span><span>Free</span></div>
          <div className="summary-row total"><span>Total</span><span>{formatINR(cart.subtotal)}</span></div>
          {blocked ? (
            <p className="alert small">Reduce quantities marked in red to continue.</p>
          ) : (
            <Link to="/checkout" className="btn btn-large btn-block">Proceed to checkout</Link>
          )}
        </aside>
      </div>
    </div>
  );
}
