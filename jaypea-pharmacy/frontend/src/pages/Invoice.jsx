import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const PAYMENT_LABELS = {
  CASH: 'Cash', MTN_MOMO: 'MTN MoMo', AIRTELTIGO: 'AirtelTigo',
  VODAFONE: 'Vodafone', CARD: 'Card', BANK_TRANSFER: 'Bank Transfer',
};

export default function Invoice() {
  const { saleId } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/sales/${saleId}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load invoice'));
    api.get('/settings').then((res) => setSettings(res.data)).catch(() => {});
  }, [saleId]);

  function money(n) {
    return `GH₵ ${Number(n).toFixed(2)}`;
  }

  if (error) {
    return (
      <div className="dash-shell">
        <div className="dash-body"><div className="login-error">{error}</div></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="dash-shell">
        <div className="dash-body"><div className="dash-empty">Loading invoice...</div></div>
      </div>
    );
  }

  const { sale, items, payments } = data;

  return (
    <div className="dash-shell">
      <div className="dash-topbar">
        <div className="dash-topbar-brand">JAYPEA PHARMACY</div>
        <div className="dash-topbar-right">
          <span className="dash-topbar-user">{user?.username} · {user?.role}</span>
          <button className="dash-logout" onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="dash-body invoice-page">
        <div className="invoice-actions">
          <button className="btn-secondary" onClick={() => navigate('/sales')}>Back to Sales</button>
          <button className="btn-primary" onClick={() => window.print()}>Print Invoice</button>
        </div>

        <div className="invoice-sheet">
          <div className="invoice-header">
            <div>
              <div className="invoice-header-brand">{settings?.pharmacy_name || 'JAYPEA PHARMACY'}</div>
              <div className="invoice-header-meta">
                {settings?.address || ''}<br />
                {settings?.phone ? `Tel: ${settings.phone}` : ''}
              </div>
            </div>
            <div className="invoice-header-right">
              <div className="invoice-number">{sale.invoice_number}</div>
              <div className="invoice-date">{new Date(sale.created_at).toLocaleString()}</div>
            </div>
          </div>

          <div className="invoice-meta-row">
            <div>
              <span>Sale Number</span>
              {sale.sale_number}
            </div>
            <div>
              <span>Cashier</span>
              {sale.cashier_name}
            </div>
            <div>
              <span>Status</span>
              {sale.status}
            </div>
          </div>

          <table className="invoice-table">
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.medicine_name}</td>
                  <td>{item.quantity}</td>
                  <td>{money(item.unit_price)}</td>
                  <td>{money(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="invoice-totals">
            <div className="invoice-totals-row">
              <span>Subtotal</span>
              <span>{money(sale.subtotal)}</span>
            </div>
            <div className="invoice-totals-row">
              <span>Discount</span>
              <span>{money(sale.discount)}</span>
            </div>
            <div className="invoice-totals-row grand">
              <span>Grand Total</span>
              <span>{money(sale.grand_total)}</span>
            </div>
          </div>

          <div style={{ marginTop: 20, fontSize: 13 }}>
            <strong>Payment:</strong>{' '}
            {payments.map((p) => `${PAYMENT_LABELS[p.method] || p.method} — ${money(p.amount)}`).join(', ')}
          </div>

          <div className="invoice-footer">
            {settings?.invoice_footer || 'Thank you for choosing JAYPEA PHARMACY.'}<br />
            {settings?.receipt_footer || 'Get well soon!'}
          </div>
        </div>
      </div>
    </div>
  );
}
