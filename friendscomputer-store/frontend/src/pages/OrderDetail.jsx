import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, formatINR } from '../api';
import StatusTag from '../components/StatusTag';

export default function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="container page"><p className="alert">{error}</p></div>;
  if (!order) return <div className="container page"><p className="muted">Loading…</p></div>;

  const a = order.address_snapshot || {};

  return (
    <div className="container page">
      {location.state?.placed && <p className="success">Thank you! Your order has been placed.</p>}
      <p className="breadcrumb"><Link to="/orders">My orders</Link> / #{order.id}</p>
      <div className="section-head">
        <h1 className="page-title">Order #{order.id}</h1>
        <StatusTag status={order.status} />
      </div>
      <div className="cart-layout">
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Total</th></tr></thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.product_id}>
                  <td>{i.product_name}</td>
                  <td>{formatINR(i.unit_price)}</td>
                  <td>{i.quantity}</td>
                  <td>{formatINR(i.unit_price * i.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <aside className="card summary">
          <h3>Delivery to</h3>
          <p>
            <strong>{a.fullName}</strong> · {a.phone}
            <br />
            {a.line1}{a.line2 ? `, ${a.line2}` : ''}
            <br />
            {a.city}, {a.state} {a.pincode}
          </p>
          <div className="summary-row total"><span>Total</span><span>{formatINR(order.total_amount)}</span></div>
          {order.payment && (
            <p className="muted small">
              Payment: {order.payment.status}{order.payment.reference ? ` · Ref ${order.payment.reference}` : ''}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
