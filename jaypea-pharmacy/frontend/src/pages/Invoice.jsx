import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { APP_NAME } from '../config';
import { ArrowLeft, Printer } from 'lucide-react';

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
    api.get(`/sales/${saleId}`).then((res) => setData(res.data)).catch((err) => setError(err.response?.data?.error || 'Failed to load invoice'));
    api.get('/settings').then((res) => setSettings(res.data)).catch(() => {});
  }, [saleId]);

  function money(n) { return `GH\u20B5 ${Number(n).toFixed(2)}`; }

  if (error) return <div style={{ padding: 40 }}><div className="login-error">{error}</div></div>;
  if (!data) return <div style={{ padding: 40, color: '#6B7280' }}>Loading invoice...</div>;

  const { sale, items, payments } = data;

  return (
    <div style={{ minHeight: '100vh', background: '#F3F4F6' }}>
      <div className="invoice-actions" style={{ maxWidth: 700, margin: '0 auto', padding: '24px 24px 0' }}>
        <button className="btn-dark-secondary" onClick={() => navigate('/sales')} style={{ background: 'white', color: '#111827', border: '1px solid #E5E7EB' }}>
          <ArrowLeft size={15} /> Back to Sales
        </button>
        <button className="btn-dark-primary" onClick={() => window.print()}>
          <Printer size={15} /> Print Invoice
        </button>
      </div>

      <div className="invoice-page">
        <div style={{ background: 'white', borderRadius: 14, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
          <div style={{ height: 8, background: 'linear-gradient(90deg, #4338CA, #6D28D9, #7C3AED)' }} />
          <div style={{ padding: 40 }}>
            <div className="invoice-header" style={{ borderBottom: '2px solid #111827' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 22, color: '#111827' }}>
                  {settings?.pharmacy_name || APP_NAME}
                </div>
                <div style={{ fontSize: 13, color: '#6B7280', marginTop: 4, lineHeight: 1.6 }}>
                  {settings?.address || ''}<br />
                  {settings?.phone ? `Tel: ${settings.phone}` : ''}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ display: 'inline-block', background: '#EDE9FE', color: '#6D28D9', fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 16, padding: '6px 14px', borderRadius: 100 }}>
                  {sale.invoice_number}
                </div>
                <div style={{ fontSize: 13, color: '#6B7280', marginTop: 8 }}>{new Date(sale.created_at).toLocaleString()}</div>
              </div>
            </div>

            <div className="invoice-meta-row" style={{ color: '#111827' }}>
              <div><span style={{ color: '#9CA3AF' }}>Sale Number</span>{sale.sale_number}</div>
              <div><span style={{ color: '#9CA3AF' }}>Cashier</span>{sale.cashier_name}</div>
              <div><span style={{ color: '#9CA3AF' }}>Status</span>{sale.status}</div>
            </div>

            <table className="invoice-table" style={{ color: '#111827' }}>
              <thead><tr><th>Medicine</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.medicine_name}</td><td>{item.quantity}</td>
                    <td>{money(item.unit_price)}</td><td>{money(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="invoice-totals" style={{ color: '#111827' }}>
              <div className="invoice-totals-row"><span>Subtotal</span><span>{money(sale.subtotal)}</span></div>
              <div className="invoice-totals-row"><span>Discount</span><span>{money(sale.discount)}</span></div>
              <div className="invoice-totals-row grand" style={{ borderTop: '2px solid #111827', color: '#111827' }}><span>Grand Total</span><span>{money(sale.grand_total)}</span></div>
            </div>

            <div style={{ marginTop: 20, fontSize: 13, color: '#111827' }}>
              <strong>Payment:</strong> {payments.map((p) => `${PAYMENT_LABELS[p.method] || p.method} — ${money(p.amount)}`).join(', ')}
            </div>

            <div className="invoice-footer" style={{ color: '#6B7280' }}>
              {settings?.invoice_footer || 'Thank you for your purchase.'}<br />
              {settings?.receipt_footer || 'Get well soon!'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
