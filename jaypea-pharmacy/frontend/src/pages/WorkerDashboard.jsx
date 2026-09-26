import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function WorkerDashboard() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard/worker')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load dashboard'));
  }, []);

  function formatMoney(n) {
    return `GH₵ ${Number(n).toFixed(2)}`;
  }

  return (
    <div className="dash-shell">
      <div className="dash-topbar">
        <div className="dash-topbar-brand">JAYPEA PHARMACY</div>
        <div className="dash-topbar-right">
          <span className="dash-topbar-user">{user?.username} · WORKER</span>
          <button className="dash-logout" onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="dash-body">
        <div className="dash-heading">Worker Dashboard</div>
        <div className="dash-subheading">Your activity and today's pharmacy overview.</div>

        <div className="dash-nav">
          <a href="/worker">Dashboard</a>
          <a href="/sales">Sales</a>
          <a href="/medicines">Inventory</a>
          <a href="/purchases">Purchases</a>
          <a href="#">Invoices</a>
          <a href="/customers">Customers</a>
          <a href="/prescriptions">Prescriptions</a>
          <a href="/suppliers">Suppliers</a>
        </div>

        {error && <div className="login-error">{error}</div>}
        {!data && !error && <div className="dash-empty">Loading dashboard...</div>}

        {data && (
          <>
            <div className="dash-stat-grid">
              <div className="dash-stat-card">
                <div className="dash-stat-label">My Sales Today</div>
                <div className="dash-stat-value">{formatMoney(data.my_sales_today)}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">My Transactions</div>
                <div className="dash-stat-value">{data.my_transactions_today}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Medicines in Stock</div>
                <div className="dash-stat-value">{data.inventory_summary.total_medicines}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Total Units</div>
                <div className="dash-stat-value">{data.inventory_summary.total_units}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Low Stock Alerts</div>
                <div className="dash-stat-value warning">{data.low_stock.length}</div>
              </div>
            </div>

            <div className="dash-columns">
              <div>
                <div className="dash-panel">
                  <h3>Low Stock Products</h3>
                  {data.low_stock.length === 0 && <div className="dash-empty">Nothing low on stock.</div>}
                  {data.low_stock.map((m) => (
                    <div className="dash-list-item" key={m.id}>
                      <div>
                        <div className="dash-list-item-name">{m.name}</div>
                        <div className="dash-list-item-meta">Min: {m.reorder_level}</div>
                      </div>
                      <span className="dash-badge low">{m.quantity} left</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="dash-panel">
                  <h3>My Recent Sales</h3>
                  {data.my_recent_sales.length === 0 && <div className="dash-empty">No sales recorded yet.</div>}
                  {data.my_recent_sales.map((s) => (
                    <div className="dash-list-item" key={s.id}>
                      <div>
                        <div className="dash-list-item-name">{s.sale_number}</div>
                        <div className="dash-list-item-meta">{new Date(s.created_at).toLocaleString()}</div>
                      </div>
                      <span>{formatMoney(s.grand_total)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}






