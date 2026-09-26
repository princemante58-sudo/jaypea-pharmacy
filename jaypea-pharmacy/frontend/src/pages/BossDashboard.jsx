import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import {
  DollarSign, TrendingUp, Receipt, Package, AlertTriangle, Clock,
  ShoppingCart, Activity, ArrowUpRight
} from 'lucide-react';

export default function BossDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard/boss')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load dashboard'));
  }, []);

  function formatMoney(n) {
    return `GH\u20B5 ${Number(n).toFixed(2)}`;
  }

  return (
    <Layout title="Owner Dashboard" subtitle="Here's what's happening at the pharmacy today">
      {error && <div className="login-error">{error}</div>}
      {!data && !error && <div className="empty-dark">Loading dashboard...</div>}

      {data && (
        <>
          <div className="hero-banner">
            <div>
              <div className="hero-banner-label">Today's Revenue</div>
              <div className="hero-banner-value">{formatMoney(data.today_sales)}</div>
              <div className="hero-banner-sub">{data.today_transactions} transactions today</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="hero-banner-label">Estimated Profit</div>
              <div className="hero-banner-value" style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                {formatMoney(data.today_estimated_profit)} <ArrowUpRight size={22} />
              </div>
            </div>
          </div>

          <div className="stat-grid-dark">
            <div className="stat-card-dark">
              <div className="stat-icon-badge green"><DollarSign size={20} /></div>
              <div className="stat-card-dark-label">Today's Sales</div>
              <div className="stat-card-dark-value">{formatMoney(data.today_sales)}</div>
            </div>
            <div className="stat-card-dark">
              <div className="stat-icon-badge blue"><TrendingUp size={20} /></div>
              <div className="stat-card-dark-label">Estimated Profit</div>
              <div className="stat-card-dark-value">{formatMoney(data.today_estimated_profit)}</div>
            </div>
            <div className="stat-card-dark">
              <div className="stat-icon-badge purple"><Receipt size={20} /></div>
              <div className="stat-card-dark-label">Expenses</div>
              <div className="stat-card-dark-value">{formatMoney(data.today_expenses)}</div>
            </div>
            <div className="stat-card-dark">
              <div className="stat-icon-badge orange"><Package size={20} /></div>
              <div className="stat-card-dark-label">Products Sold</div>
              <div className="stat-card-dark-value">{data.products_sold_today}</div>
            </div>
            <div className="stat-card-dark">
              <div className="stat-icon-badge orange"><AlertTriangle size={20} /></div>
              <div className="stat-card-dark-label">Low Stock</div>
              <div className="stat-card-dark-value">{data.low_stock.length}</div>
            </div>
            <div className="stat-card-dark">
              <div className="stat-icon-badge red"><Clock size={20} /></div>
              <div className="stat-card-dark-label">Expiring Soon</div>
              <div className="stat-card-dark-value">{data.expiring_soon.length}</div>
            </div>
          </div>

          <div className="dash-columns">
            <div>
              <div className="panel-dark">
                <div className="panel-dark-title"><AlertTriangle size={16} /> Low Stock Products</div>
                {data.low_stock.length === 0 && <div className="empty-dark">Nothing low on stock.</div>}
                {data.low_stock.map((m) => (
                  <div className="list-item-dark" key={m.id}>
                    <div>
                      <div className="list-item-dark-name">{m.name}</div>
                      <div className="list-item-dark-meta">Min: {m.reorder_level}</div>
                    </div>
                    <span className="badge-dark warning">{m.quantity} left</span>
                  </div>
                ))}
              </div>

              <div className="panel-dark">
                <div className="panel-dark-title"><Clock size={16} /> Expiring Soon (30 days)</div>
                {data.expiring_soon.length === 0 && <div className="empty-dark">Nothing expiring soon.</div>}
                {data.expiring_soon.map((m) => (
                  <div className="list-item-dark" key={m.id}>
                    <div>
                      <div className="list-item-dark-name">{m.name}</div>
                      <div className="list-item-dark-meta">Qty: {m.quantity}</div>
                    </div>
                    <span className="badge-dark danger">{new Date(m.expiry_date).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="panel-dark">
                <div className="panel-dark-title"><ShoppingCart size={16} /> Today's Transactions</div>
                {data.recent_sales.length === 0 && <div className="empty-dark">No sales yet today.</div>}
                {data.recent_sales.map((s) => (
                  <div className="list-item-dark" key={s.id}>
                    <div>
                      <div className="list-item-dark-name">{s.sale_number}</div>
                      <div className="list-item-dark-meta">{s.cashier_name} · {new Date(s.created_at).toLocaleTimeString()}</div>
                    </div>
                    <span className="list-item-dark-value">{formatMoney(s.grand_total)}</span>
                  </div>
                ))}
              </div>

              <div className="panel-dark">
                <div className="panel-dark-title"><Activity size={16} /> Recent Worker Activity</div>
                {data.recent_activity.length === 0 && <div className="empty-dark">No recent activity.</div>}
                {data.recent_activity.map((a) => (
                  <div className="list-item-dark" key={a.id}>
                    <div>
                      <div className="list-item-dark-name">{a.username}</div>
                      <div className="list-item-dark-meta">{a.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}
