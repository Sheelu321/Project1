import { useEffect, useState } from 'react';
import { api, formatINR } from '../../api';
import AdminNav from '../../components/AdminNav';
import StatusTag from '../../components/StatusTag';

const STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  const load = () =>
    api(`/admin/orders${filter ? `?status=${filter}` : ''}`).then(setOrders).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const change = async (order, status) => {
    if (status === 'cancelled' && !window.confirm(`Cancel order #${order.id}? Items go back into stock.`)) return;
    setError('');
    try {
      await api(`/admin/orders/${order.id}/status`, { method: 'PATCH', body: { status } });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page">
      <div className="section-head">
        <h1 className="page-title">Orders</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <AdminNav />
      {error && <p className="alert">{error}</p>}
      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th><th>Update</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>#{o.id}</td>
                <td>{o.customer}<br /><span className="muted small">{o.email}</span></td>
                <td>{new Date(o.created_at).toLocaleString('en-IN')}</td>
                <td>{formatINR(o.total_amount)}</td>
                <td className="small">{o.payment_status}{o.payment_reference ? <><br />{o.payment_reference}</> : null}</td>
                <td><StatusTag status={o.status} /></td>
                <td>
                  <select value={o.status} disabled={o.status === 'cancelled'} onChange={(e) => change(o, e.target.value)}
                    aria-label={`Status of order ${o.id}`}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={7} className="muted">No orders found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
