import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'MTN_MOMO', label: 'MTN MoMo' },
  { value: 'AIRTELTIGO', label: 'AirtelTigo' },
  { value: 'VODAFONE', label: 'Vodafone' },
  { value: 'CARD', label: 'Card' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
];

export default function Sales() {
  const { user, logout } = useAuth();
  const homeLink = user?.role === 'BOSS' ? '/boss' : '/worker';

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
    if (value.trim().length < 2) {
      setResults([]);
      return;
    }
    api.get('/medicines', { params: { search: value } })
      .then((res) => setResults(res.data))
      .catch(() => setResults([]));
  }

  function addToCart(med) {
    setCart((prev) => {
      const existing = prev.find((item) => item.medicine_id === med.id);
      if (existing) {
        return prev.map((item) =>
          item.medicine_id === med.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, {
        medicine_id: med.id,
        name: med.name,
        unit_price: Number(med.selling_price),
        quantity: 1,
        available: med.quantity,
      }];
    });
    setSearch('');
    setResults([]);
  }

  function updateQty(medicineId, qty) {
    const parsed = Math.max(1, Number(qty) || 1);
    setCart((prev) => prev.map((item) =>
      item.medicine_id === medicineId ? { ...item, quantity: parsed } : item
    ));
  }

  function removeFromCart(medicineId) {
    setCart((prev) => prev.filter((item) => item.medicine_id !== medicineId));
  }

  const subtotal = cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const grandTotal = Math.max(0, subtotal - Number(discount || 0));

  async function completeSale() {
    if (cart.length === 0) {
      setError('Add at least one item to the cart.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const payload = {
        items: cart.map((item) => ({ medicine_id: item.medicine_id, quantity: item.quantity })),
        payments: [{ method: paymentMethod, amount: grandTotal }],
        discount: Number(discount || 0),
      };
      const res = await api.post('/sales', payload);
      setCompletedSale(res.data.sale);
      setCart([]);
      setDiscount(0);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to complete sale');
    } finally {
      setLoading(false);
    }
  }

  function startNewSale() {
    setCompletedSale(null);
    setError('');
  }

  function goToInvoice() {
    if (completedSale) {
      window.open('/invoice/' + completedSale.id, '_blank');
    }
  }

  return (
    <div className="dash-shell">
      <div className="dash-topbar">
        <div className="dash-topbar-brand">JAYPEA PHARMACY</div>
        <div className="dash-topbar-right">
          <span className="dash-topbar-user">{user?.username} · {user?.role}</span>
          <button className="dash-logout" onClick={logout}>Log out</button>
        </div>
      </div>

      <div className="dash-body">
        <div className="dash-heading">Sales / POS</div>
        <div className="dash-subheading">Search medicines, build a sale, and take payment.</div>

        <div className="dash-nav">
          <a href={homeLink}>Dashboard</a>
          <a href="/medicines">Inventory</a>
          <a href="/sales">Sales</a>
          <a href="/purchases">Purchases</a>
        </div>

        {error && <div className="login-error">{error}</div>}

        {completedSale ? (
          <div className="pos-success-box">
            <h3>Sale Completed</h3>
            <p>Sale Number: <strong>{completedSale.sale_number}</strong></p>
            <p>Invoice Number: <strong>{completedSale.invoice_number}</strong></p>
            <p>Total: <strong>GH₵ {Number(completedSale.grand_total).toFixed(2)}</strong></p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
              <button className="btn-secondary" onClick={goToInvoice}>View Invoice</button>
              <button className="btn-primary" onClick={startNewSale}>Start New Sale</button>
            </div>
          </div>
        ) : (
          <div className="pos-layout">
            <div>
              <input
                className="page-search"
                placeholder="Search medicine by name or code..."
                value={search}
                onChange={handleSearchChange}
              />
              {results.length > 0 && (
                <div className="pos-search-results">
                  {results.map((med) => (
                    <div className="pos-search-item" key={med.id} onClick={() => addToCart(med)}>
                      <div>
                        <div className="pos-search-item-name">{med.name}</div>
                        <div className="pos-search-item-meta">{med.medicine_code} · {med.quantity} in stock</div>
                      </div>
                      <div>GH₵ {Number(med.selling_price).toFixed(2)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pos-cart">
              <h3>Current Sale</h3>

              {cart.length === 0 && <div className="pos-cart-empty">No items added yet.</div>}

              {cart.map((item) => (
                <div className="pos-cart-item" key={item.medicine_id}>
                  <div>
                    <div className="pos-cart-item-name">{item.name}</div>
                    <div className="pos-cart-item-price">GH₵ {item.unit_price.toFixed(2)} each</div>
                  </div>
                  <input
                    className="pos-qty-input"
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateQty(item.medicine_id, e.target.value)}
                  />
                  <div>GH₵ {(item.unit_price * item.quantity).toFixed(2)}</div>
                  <button className="pos-remove-btn" onClick={() => removeFromCart(item.medicine_id)}>✕</button>
                </div>
              ))}

              <div className="pos-totals">
                <div className="pos-totals-row">
                  <span>Subtotal</span>
                  <span>GH₵ {subtotal.toFixed(2)}</span>
                </div>
                <div className="pos-totals-row">
                  <span>Discount</span>
                  <input
                    className="pos-qty-input"
                    style={{ width: 80 }}
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                  />
                </div>
                <div className="pos-totals-row grand">
                  <span>Grand Total</span>
                  <span>GH₵ {grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <div className="pos-payment-method">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm.value}
                    className={`pos-payment-btn ${paymentMethod === pm.value ? 'active' : ''}`}
                    onClick={() => setPaymentMethod(pm.value)}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>

              <button className="pos-complete-btn" onClick={completeSale} disabled={loading || cart.length === 0}>
                {loading ? 'Processing...' : `Complete Sale — GH₵ ${grandTotal.toFixed(2)}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
