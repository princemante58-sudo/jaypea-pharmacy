import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const EMPTY_ITEM = { medicine_id: '', quantity: '', unit_cost: '', batch_number: '', expiry_date: '' };

export default function Purchases() {
  const { user, logout } = useAuth();
  const homeLink = user?.role === 'BOSS' ? '/boss' : '/worker';

  const [suppliers, setSuppliers] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [purchases, setPurchases] = useState([]);

  const [supplierId, setSupplierId] = useState('');
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [paymentStatus, setPaymentStatus] = useState('UNPAID');
  const [notes, setNotes] = useState('');

  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [newSupplier, setNewSupplier] = useState({ company_name: '', contact_person: '', phone: '' });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSuppliers();
    loadMedicines();
    loadPurchases();
  }, []);

  function loadSuppliers() {
    api.get('/suppliers').then((res) => setSuppliers(res.data)).catch(() => {});
  }
  function loadMedicines() {
    api.get('/medicines').then((res) => setMedicines(res.data)).catch(() => {});
  }
  function loadPurchases() {
    api.get('/purchases').then((res) => setPurchases(res.data)).catch(() => {});
  }

  function updateItem(index, field, value) {
    setItems((prev) => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  }

  function addItemRow() {
    setItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  }

  function removeItemRow(index) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleAddSupplier(e) {
    e.preventDefault();
    try {
      const res = await api.post('/suppliers', newSupplier);
      setSuppliers((prev) => [...prev, res.data]);
      setSupplierId(res.data.id);
      setShowSupplierForm(false);
      setNewSupplier({ company_name: '', contact_person: '', phone: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add supplier');
    }
  }

  const totalCost = items.reduce((sum, item) => {
    const qty = Number(item.quantity) || 0;
    const cost = Number(item.unit_cost) || 0;
    return sum + (qty * cost);
  }, 0);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const validItems = items.filter((i) => i.medicine_id && i.quantity && i.unit_cost);
    if (validItems.length === 0) {
      setError('Add at least one valid item (medicine, quantity, and unit cost required).');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        supplier_id: supplierId || null,
        payment_status: paymentStatus,
        notes: notes || null,
        items: validItems.map((i) => ({
          medicine_id: Number(i.medicine_id),
          quantity: Number(i.quantity),
          unit_cost: Number(i.unit_cost),
          batch_number: i.batch_number || null,
          expiry_date: i.expiry_date || null,
        })),
      };
      const res = await api.post('/purchases', payload);
      setSuccess(`Purchase ${res.data.purchase_number} recorded successfully. Total: GH₵ ${Number(res.data.total_cost).toFixed(2)}`);
      setItems([{ ...EMPTY_ITEM }]);
      setSupplierId('');
      setNotes('');
      loadPurchases();
      loadMedicines();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record purchase');
    } finally {
      setLoading(false);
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
        <div className="dash-heading">Purchases</div>
        <div className="dash-subheading">Record stock received from suppliers.</div>

        <div className="dash-nav">
          <a href={homeLink}>Dashboard</a>
          <a href="/medicines">Inventory</a>
          <a href="/sales">Sales</a>
          <a href="/purchases">Purchases</a>
        </div>

        {error && <div className="login-error">{error}</div>}
        {success && <div style={{ background: '#E6F0E9', border: '1px solid var(--color-primary)', color: 'var(--color-primary-dark)', padding: '10px 12px', borderRadius: 3, marginBottom: 18, fontSize: 13 }}>{success}</div>}

        <div className="dash-panel">
          <h3>New Purchase</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-grid" style={{ marginBottom: 16 }}>
              <div className="form-field">
                <label>Supplier</label>
                <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                  <option value="">-- No supplier --</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.company_name}</option>)}
                </select>
                <button type="button" className="inline-add-btn" onClick={() => setShowSupplierForm((v) => !v)}>
                  {showSupplierForm ? 'Cancel' : '+ Add new supplier'}
                </button>
              </div>
              <div className="form-field">
                <label>Payment Status</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                  <option value="PAID">Paid</option>
                  <option value="UNPAID">Unpaid</option>
                  <option value="PARTIAL">Partial</option>
                </select>
              </div>
              <div className="form-field full-width">
                <label>Notes (optional)</label>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
            </div>

            {showSupplierForm && (
              <div style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 4, padding: 14, marginBottom: 16 }}>
                <div className="form-grid">
                  <div className="form-field">
                    <label>Company Name</label>
                    <input value={newSupplier.company_name} onChange={(e) => setNewSupplier((s) => ({ ...s, company_name: e.target.value }))} />
                  </div>
                  <div className="form-field">
                    <label>Contact Person</label>
                    <input value={newSupplier.contact_person} onChange={(e) => setNewSupplier((s) => ({ ...s, contact_person: e.target.value }))} />
                  </div>
                  <div className="form-field">
                    <label>Phone</label>
                    <input value={newSupplier.phone} onChange={(e) => setNewSupplier((s) => ({ ...s, phone: e.target.value }))} />
                  </div>
                </div>
                <button type="button" className="btn-secondary" style={{ marginTop: 10 }} onClick={handleAddSupplier}>Save Supplier</button>
              </div>
            )}

            <div style={{ marginBottom: 10, fontSize: 13, fontWeight: 600 }}>Items</div>
            {items.map((item, index) => (
              <div className="purchase-item-row" key={index}>
                <div className="form-field">
                  <label>Medicine</label>
                  <select value={item.medicine_id} onChange={(e) => updateItem(index, 'medicine_id', e.target.value)}>
                    <option value="">-- Select --</option>
                    {medicines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label>Quantity</label>
                  <input type="number" value={item.quantity} onChange={(e) => updateItem(index, 'quantity', e.target.value)} />
                </div>
                <div className="form-field">
                  <label>Unit Cost (GH₵)</label>
                  <input type="number" step="0.01" value={item.unit_cost} onChange={(e) => updateItem(index, 'unit_cost', e.target.value)} />
                </div>
                <div className="form-field">
                  <label>Expiry Date</label>
                  <input type="date" value={item.expiry_date} onChange={(e) => updateItem(index, 'expiry_date', e.target.value)} />
                </div>
                <button type="button" className="pos-remove-btn" onClick={() => removeItemRow(index)}>✕</button>
              </div>
            ))}

            <button type="button" className="inline-add-btn" onClick={addItemRow} style={{ marginTop: 10 }}>+ Add another item</button>

            <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: 17, fontWeight: 700, color: 'var(--color-primary-dark)' }}>
                Total: GH₵ {totalCost.toFixed(2)}
              </div>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Recording...' : 'Record Purchase'}
              </button>
            </div>
          </form>
        </div>

        <div className="dash-panel">
          <h3>Purchase History</h3>
          {purchases.length === 0 && <div className="dash-empty">No purchases recorded yet.</div>}
          {purchases.map((p) => (
            <div className="dash-list-item" key={p.id}>
              <div>
                <div className="dash-list-item-name">{p.purchase_number} — {p.supplier_name || 'No supplier'}</div>
                <div className="dash-list-item-meta">{new Date(p.created_at).toLocaleString()} · {p.employee_name} · {p.payment_status}</div>
              </div>
              <span>GH₵ {Number(p.total_cost).toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

