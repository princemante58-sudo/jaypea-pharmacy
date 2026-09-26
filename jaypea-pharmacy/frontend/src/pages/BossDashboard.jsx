import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function BossDashboard() {
  const { user, logout } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard/boss')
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
          <span className="dash-topbar-user">{user?.username} · BOSS</span>
          <button className="dash-logout" onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="dash-body">
        <div className="dash-heading">Owner Dashboard</div>
        <div className="dash-subheading">Here's what's happening at the pharmacy today.</div>

        <div className="dash-nav">
          <a href="/boss">Dashboard</a>
          <a href="/sales">Sales</a>
          <a href="/medicines">Inventory</a>
          <a href="/purchases">Purchases</a>
          <a href="/suppliers">Suppliers</a>
          <a href="/customers">Customers</a>
          <a href="/prescriptions">Prescriptions</a>
          <a href="/reports">Reports</a>
          <a href="/audit-logs">Audit Logs</a>
          <a href="/expenses">Expenses</a>
          <a href="/workers">Workers</a>
          <a href="/settings">Settings</a>
        </div>

        {error && <div className="login-error">{error}</div>}

        {!data && !error && <div className="dash-empty">Loading dashboard...</div>}

        {data && (
          <>
            <div className="dash-stat-grid">
              <div className="dash-stat-card">
                <div className="dash-stat-label">Today's Sales</div>
                <div className="dash-stat-value">{formatMoney(data.today_sales)}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Estimated Profit</div>
                <div className="dash-stat-value">{formatMoney(data.today_estimated_profit)}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Expenses</div>
                <div className="dash-stat-value">{formatMoney(data.today_expenses)}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Products Sold</div>
                <div className="dash-stat-value">{data.products_sold_today}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Low Stock</div>
                <div className="dash-stat-value warning">{data.low_stock.length}</div>
              </div>
              <div className="dash-stat-card">
                <div className="dash-stat-label">Expiring Soon</div>
                <div className="dash-stat-value danger">{data.expiring_soon.length}</div>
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

                <div className="dash-panel">
                  <h3>Expiring Soon (30 days)</h3>
                  {data.expiring_soon.length === 0 && <div className="dash-empty">Nothing expiring soon.</div>}
                  {data.expiring_soon.map((m) => (
                    <div className="dash-list-item" key={m.id}>
                      <div>
                        <div className="dash-list-item-name">{m.name}</div>
                        <div className="dash-list-item-meta">Qty: {m.quantity}</div>
                      </div>
                      <span className="dash-badge low">{new Date(m.expiry_date).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="dash-panel">
                  <h3>Today's Transactions</h3>
                  {data.recent_sales.length === 0 && <div className="dash-empty">No sales yet today.</div>}
                  {data.recent_sales.map((s) => (
                    <div className="dash-list-item" key={s.id}>
                      <div>
                        <div className="dash-list-item-name">{s.sale_number}</div>
                        <div className="dash-list-item-meta">{s.cashier_name} · {new Date(s.created_at).toLocaleTimeString()}</div>
                      </div>
                      <span>{formatMoney(s.grand_total)}</span>
                    </div>
                  ))}
                </div>

                <div className="dash-panel">
                  <h3>Recent Worker Activity</h3>
                  {data.recent_activity.length === 0 && <div className="dash-empty">No recent activity.</div>}
                  {data.recent_activity.map((a) => (
                    <div className="dash-list-item" key={a.id}>
                      <div>
                        <div className="dash-list-item-name">{a.username}</div>
                        <div className="dash-list-item-meta">{a.description}</div>
                      </div>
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















