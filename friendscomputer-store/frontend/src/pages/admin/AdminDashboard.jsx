import { useEffect, useState } from 'react';
import { api, formatINR } from '../../api';
import AdminNav from '../../components/AdminNav';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/stats').then(setStats).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="container page">
      <h1 className="page-title">Admin dashboard</h1>
      <AdminNav />
      {error && <p className="alert">{error}</p>}
      {stats && (
        <>
          <div className="stat-grid">
            <div className="card stat"><span className="muted">Revenue</span><strong>{formatINR(stats.revenue)}</strong></div>
            <div className="card stat"><span className="muted">Orders</span><strong>{stats.orders}</strong></div>
            <div className="card stat"><span className="muted">Customers</span><strong>{stats.customers}</strong></div>
            <div className="card stat"><span className="muted">Low-stock products</span><strong>{stats.lowStockProducts}</strong></div>
          </div>
          <div className="card">
            <h3>Orders by status</h3>
            {Object.keys(stats.ordersByStatus).length === 0 ? (
              <p className="muted">No orders yet.</p>
            ) : (
              Object.entries(stats.ordersByStatus).map(([status, n]) => (
                <div key={status} className="summary-row"><span>{status}</span><strong>{n}</strong></div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
