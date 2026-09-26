import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { DollarSign, ShoppingCart, Package, Boxes, AlertTriangle } from 'lucide-react';

export default function WorkerDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard/worker')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load dashboard'));
  }, []);

  function formatMoney(n) {
    return `GH\u20B5 ${Number(n).toFixed(2)}`;
  }

  return (
    <Layout title="Worker Dashboard" subtitle="Your activity and today's pharmacy overview">
      {error && <div className="login-error">{error}</div>}
      {!data && !error && <div className="empty-dark">Loading dashboard...</div>}

      {data && (
        <>
          <div className="hero-banner">
            <div>
              <div className="hero-banner-label">My Sales Today</div>
              <div className="hero-banner-value">{formatMoney(data.my_sales_today)}</div>
              <div className="hero-banner-sub">{data.my_transactions_today} transactions</div>
            </div>
          </div>

          <div className="stat-grid-dark">
            <div className="stat-card-dark">
              <div className="stat-icon-badge green"><DollarSign size={20} /></div>
              <div className="stat-card-dark-label">My Sales Today</div>
              <div className="stat-card-dark-value">{formatMoney(data.my_sales_today)}</div>
            </div>
            <div className="stat-card-dark">
              <div className="stat-icon-badge blue"><ShoppingCart size={20} /></div>
              <div className="stat-card-dark-label">My Transactions</div>
              <div className="stat-card-dark-value">{data.my_transactions_today}</div>
            </div>
            <div className="stat-card-dark">
              <div className="stat-icon-badge purple"><Package size={20} /></div>
              <div className="stat-card-dark-label">Medicines in Stock</div>
              <div className="stat-card-dark-value">{data.inventory_summary.total_medicines}</div>
            </div>
            <div className="stat-card-dark">
              <div className="stat-icon-badge orange"><Boxes size={20} /></div>
              <div className="stat-card-dark-label">Total Units</div>
              <div className="stat-card-dark-value">{data.inventory_summary.total_units}</div>
            </div>
            <div className="stat-card-dark">
              <div className="stat-icon-badge red"><AlertTriangle size={20} /></div>
              <div className="stat-card-dark-label">Low Stock Alerts</div>
              <div className="stat-card-dark-value">{data.low_stock.length}</div>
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
            </div>

            <div>
              <div className="panel-dark">
                <div className="panel-dark-title"><ShoppingCart size={16} /> My Recent Sales</div>
                {data.my_recent_sales.length === 0 && <div className="empty-dark">No sales recorded yet.</div>}
                {data.my_recent_sales.map((s) => (
                  <div className="list-item-dark" key={s.id}>
                    <div>
                      <div className="list-item-dark-name">{s.sale_number}</div>
                      <div className="list-item-dark-meta">{new Date(s.created_at).toLocaleString()}</div>
                    </div>
                    <span className="list-item-dark-value">{formatMoney(s.grand_total)}</span>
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
