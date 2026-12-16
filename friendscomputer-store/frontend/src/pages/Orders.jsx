import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatINR } from '../api';
import StatusTag from '../components/StatusTag';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/orders').then(setOrders).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="container page"><p className="alert">{error}</p></div>;
  if (!orders) return <div className="container page"><p className="muted">Loading orders…</p></div>;

  return (
    <div className="container page">
      <h1 className="page-title">My orders</h1>
      {orders.length === 0 ? (
        <div className="empty card">
          <p>You have not placed any orders yet.</p>
          <Link to="/products" className="btn">Start shopping</Link>
        </div>
      ) : (
        <div className="card table-wrap">
          <table className="table">
            <thead>
              <tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><Link to={`/orders/${o.id}`}>#{o.id}</Link></td>
                  <td>{new Date(o.created_at).toLocaleDateString('en-IN')}</td>
                  <td>{o.item_count}</td>
                  <td>{formatINR(o.total_amount)}</td>
                  <td><StatusTag status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
