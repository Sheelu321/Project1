import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, formatINR } from '../api';
import { useApp } from '../state';

const EMPTY = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' };

export default function Checkout() {
  const { setCartCount } = useApp();
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/cart').then(setCart).catch((e) => setError(e.message));
    api('/addresses')
      .then((list) => {
        setAddresses(list);
        setSelected(list[0]?.id || null);
        setShowForm(list.length === 0);
      })
      .catch((e) => setError(e.message));
  }, []);

  const saveAddress = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const address = await api('/addresses', { method: 'POST', body: form });
      setAddresses([address, ...addresses]);
      setSelected(address.id);
      setForm(EMPTY);
      setShowForm(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const placeOrder = async () => {
    setBusy(true);
    setError('');
    try {
      const order = await api('/orders', { method: 'POST', body: { addressId: selected } });
      setCartCount(0);
      // Test payment only: in production the payment gateway confirms this server-to-server.
      await api(`/orders/${order.id}/pay`, { method: 'POST' });
      navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  if (!cart) return <div className="container page"><p className="muted">Loading…</p></div>;

  return (
    <div className="container page">
      <h1 className="page-title">Checkout</h1>
      {error && <p className="alert">{error}</p>}
      <div className="cart-layout">
        <div className="card">
          <h3>Delivery address</h3>
          {addresses.map((a) => (
            <label key={a.id} className={`address ${selected === a.id ? 'active' : ''}`}>
              <input type="radio" name="address" checked={selected === a.id} onChange={() => setSelected(a.id)} />
              <span>
                <strong>{a.full_name}</strong> · {a.phone}
                <br />
                {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}
              </span>
            </label>
          ))}

          {showForm ? (
            <form className="form grid-2" onSubmit={saveAddress}>
              <label>Full name<input required {...field('fullName')} /></label>
              <label>Phone<input required {...field('phone')} /></label>
              <label className="span-2">Address line 1<input required {...field('line1')} /></label>
              <label className="span-2">Address line 2<input {...field('line2')} /></label>
              <label>City<input required {...field('city')} /></label>
              <label>State<input required {...field('state')} /></label>
              <label>PIN code<input required pattern="\d{6}" {...field('pincode')} /></label>
              <div className="span-2 row-actions">
                <button className="btn">Save address</button>
                {addresses.length > 0 && (
                  <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                )}
              </div>
            </form>
          ) : (
            <button className="btn btn-ghost" onClick={() => setShowForm(true)}>+ Add a new address</button>
          )}
        </div>

        <aside className="card summary">
          <h3>Order summary</h3>
          {cart.items.map((i) => (
            <div key={i.productId} className="summary-row">
              <span>{i.name} × {i.quantity}</span>
              <span>{formatINR(i.lineTotal)}</span>
            </div>
          ))}
          <div className="summary-row total"><span>Total</span><span>{formatINR(cart.subtotal)}</span></div>
          <p className="notice small">Test payment mode: no money is charged.</p>
          <button className="btn btn-large btn-block" disabled={!selected || busy || cart.items.length === 0}
            onClick={placeOrder}>
            {busy ? 'Placing order…' : 'Place order and pay (test)'}
          </button>
        </aside>
      </div>
    </div>
  );
}
