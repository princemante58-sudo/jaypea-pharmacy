import { useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { Search, X, ShoppingCart } from 'lucide-react';

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' }, { value: 'MTN_MOMO', label: 'MTN MoMo' },
  { value: 'AIRTELTIGO', label: 'AirtelTigo' }, { value: 'VODAFONE', label: 'Vodafone' },
  { value: 'CARD', label: 'Card' }, { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
];

export default function Sales() {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [completedSale, setCompletedSale] = useState(null);

  function handleSearchChange(e) {
    const value = e.target.value;
    setSearch(value);
    if (value.trim().length < 2) { setResults([]); return; }
    api.get('/medicines', { params: { search: value } }).then((res) => setResults(res.data)).catch(() => setResults([]));
  }

  function addToCart(med) {
    setCart((prev) => {
      const existing = prev.find((item) => item.medicine_id === med.id);
      if (existing) return prev.map((item) => item.medicine_id === med.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { medicine_id: med.id, name: med.name, unit_price: Number(med.selling_price), quantity: 1, available: med.quantity }];
    });
    setSearch(''); setResults([]);
  }

  function updateQty(medicineId, qty) {
    const parsed = Math.max(1, Number(qty) || 1);
    setCart((prev) => prev.map((item) => item.medicine_id === medicineId ? { ...item, quantity: parsed } : item));
  }

  function removeFromCart(medicineId) {
    setCart((prev) => prev.filter((item) => item.medicine_id !== medicineId));
  }

  const subtotal = cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const grandTotal = Math.max(0, subtotal - Number(discount || 0));

  async function completeSale() {
    if (cart.length === 0) { setError('Add at least one item to the cart.'); return; }
    setLoading(true); setError('');
    try {
      const payload = {
        items: cart.map((item) => ({ medicine_id: item.medicine_id, quantity: item.quantity })),
        payments: [{ method: paymentMethod, amount: grandTotal }],
        discount: Number(discount || 0),
      };
      const res = await api.post('/sales', payload);
      setCompletedSale(res.data.sale);
      setCart([]); setDiscount(0);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to complete sale');
    } finally { setLoading(false); }
  }

  function startNewSale() { setCompletedSale(null); setError(''); }
  function goToInvoice() { if (completedSale) window.open('/invoice/' + completedSale.id, '_blank'); }

  return (
    <Layout title="Sales / POS" subtitle="Search medicines, build a sale, and take payment">
      {error && <div className="login-error">{error}</div>}

      {completedSale ? (
        <div className="panel-dark" style={{ textAlign: 'center', maxWidth: 420, margin: '0 auto' }}>
          <div className="panel-dark-title" style={{ justifyContent: 'center' }}>Sale Completed</div>
          <p style={{ color: 'white', marginBottom: 6 }}>Sale Number: <strong>{completedSale.sale_number}</strong></p>
          <p style={{ color: 'white', marginBottom: 6 }}>Invoice Number: <strong>{completedSale.invoice_number}</strong></p>
          <p style={{ color: 'white', marginBottom: 16 }}>Total: <strong>{`GH\u20B5 ${Number(completedSale.grand_total).toFixed(2)}`}</strong></p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button className="btn-dark-secondary" onClick={goToInvoice}>View Invoice</button>
            <button className="btn-dark-primary" onClick={startNewSale}>Start New Sale</button>
          </div>
        </div>
      ) : (
        <div className="pos-layout">
          <div>
            <input className="search-dark" placeholder="Search medicine by name or code..." value={search} onChange={handleSearchChange} />
            {results.length > 0 && (
              <div style={{ background: 'var(--dark-surface)', border: '1px solid var(--dark-border)', borderRadius: 10, maxHeight: 320, overflowY: 'auto', marginTop: 10 }}>
                {results.map((med) => (
                  <div key={med.id} onClick={() => addToCart(med)} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid var(--dark-border)', cursor: 'pointer', color: 'white' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{med.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--dark-text-muted)' }}>{med.medicine_code} · {med.quantity} in stock</div>
                    </div>
                    <div>{`GH\u20B5 ${Number(med.selling_price).toFixed(2)}`}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel-dark" style={{ position: 'sticky', top: 20 }}>
            <div className="panel-dark-title"><ShoppingCart size={16} /> Current Sale</div>
            {cart.length === 0 && <div className="empty-dark">No items added yet.</div>}
            {cart.map((item) => (
              <div key={item.medicine_id} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 8, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--dark-border)', fontSize: 13.5 }}>
                <div>
                  <div style={{ color: 'white', fontWeight: 500 }}>{item.name}</div>
                  <div style={{ color: 'var(--dark-text-muted)', fontSize: 12 }}>{`GH\u20B5 ${item.unit_price.toFixed(2)} each`}</div>
                </div>
                <input type="number" min="1" value={item.quantity} onChange={(e) => updateQty(item.medicine_id, e.target.value)} style={{ width: 50, padding: 5, borderRadius: 6, border: '1px solid var(--dark-border)', background: 'var(--dark-bg)', color: 'white', textAlign: 'center' }} />
                <div style={{ color: 'white' }}>{`GH\u20B5 ${(item.unit_price * item.quantity).toFixed(2)}`}</div>
                <button onClick={() => removeFromCart(item.medicine_id)} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer' }}><X size={16} /></button>
              </div>
            ))}

            <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--dark-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'white', marginBottom: 8 }}><span>Subtotal</span><span>{`GH\u20B5 ${subtotal.toFixed(2)}`}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: 'white', marginBottom: 8, alignItems: 'center' }}>
                <span>Discount</span>
                <input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} style={{ width: 80, padding: 5, borderRadius: 6, border: '1px solid var(--dark-border)', background: 'var(--dark-bg)', color: 'white', textAlign: 'center' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 18, color: 'white', marginTop: 6 }}><span>Grand Total</span><span>{`GH\u20B5 ${grandTotal.toFixed(2)}`}</span></div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, margin: '14px 0' }}>
              {PAYMENT_METHODS.map((pm) => (
                <button key={pm.value} onClick={() => setPaymentMethod(pm.value)} style={{ padding: 9, borderRadius: 8, border: paymentMethod === pm.value ? '1px solid #2563EB' : '1px solid var(--dark-border)', background: paymentMethod === pm.value ? '#1E3A8A' : 'var(--dark-bg)', color: 'white', fontSize: 12, cursor: 'pointer' }}>
                  {pm.label}
                </button>
              ))}
            </div>

            <button className="btn-dark-primary" style={{ width: '100%', justifyContent: 'center', padding: 13 }} onClick={completeSale} disabled={loading || cart.length === 0}>
              {loading ? 'Processing...' : `Complete Sale — GH\u20B5 ${grandTotal.toFixed(2)}`}
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
}
