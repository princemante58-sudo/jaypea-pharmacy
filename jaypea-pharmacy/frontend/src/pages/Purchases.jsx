import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { Plus, X } from 'lucide-react';

const EMPTY_ITEM = { medicine_id: '', quantity: '', unit_cost: '', batch_number: '', expiry_date: '' };

export default function Purchases() {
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
    api.get('/suppliers').then((res) => setSuppliers(res.data)).catch(() => {});
    api.get('/medicines').then((res) => setMedicines(res.data)).catch(() => {});
    loadPurchases();
  }, []);

  function loadPurchases() { api.get('/purchases').then((res) => setPurchases(res.data)).catch(() => {}); }
  function updateItem(index, field, value) { setItems((prev) => prev.map((item, i) => i === index ? { ...item, [field]: value } : item)); }
  function addItemRow() { setItems((prev) => [...prev, { ...EMPTY_ITEM }]); }
  function removeItemRow(index) { setItems((prev) => prev.filter((_, i) => i !== index)); }

  async function handleAddSupplier(e) {
    e.preventDefault();
    try {
      const res = await api.post('/suppliers', newSupplier);
      setSuppliers((prev) => [...prev, res.data]);
      setSupplierId(res.data.id); setShowSupplierForm(false);
      setNewSupplier({ company_name: '', contact_person: '', phone: '' });
    } catch (err) { setError(err.response?.data?.error || 'Failed to add supplier'); }
  }

  const totalCost = items.reduce((sum, item) => sum + ((Number(item.quantity) || 0) * (Number(item.unit_cost) || 0)), 0);

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setSuccess('');
    const validItems = items.filter((i) => i.medicine_id && i.quantity && i.unit_cost);
    if (validItems.length === 0) { setError('Add at least one valid item.'); return; }
    setLoading(true);
    try {
      const payload = {
        supplier_id: supplierId || null, payment_status: paymentStatus, notes: notes || null,
        items: validItems.map((i) => ({ medicine_id: Number(i.medicine_id), quantity: Number(i.quantity), unit_cost: Number(i.unit_cost), batch_number: i.batch_number || null, expiry_date: i.expiry_date || null })),
      };
      const res = await api.post('/purchases', payload);
      setSuccess(`Purchase ${res.data.purchase_number} recorded. Total: GH\u20B5 ${Number(res.data.total_cost).toFixed(2)}`);
      setItems([{ ...EMPTY_ITEM }]); setSupplierId(''); setNotes('');
      loadPurchases();
    } catch (err) { setError(err.response?.data?.error || 'Failed to record purchase'); }
    finally { setLoading(false); }
  }

  return (
    <Layout title="Purchases" subtitle="Record stock received from suppliers">
      {error && <div className="login-error">{error}</div>}
      {success && <div style={{ background: '#052E1F', border: '1px solid #059669', color: '#6EE7B7', padding: '10px 12px', borderRadius: 8, marginBottom: 18, fontSize: 13 }}>{success}</div>}

      <div className="panel-dark">
        <div className="panel-dark-title">New Purchase</div>
        <form onSubmit={handleSubmit}>
          <div className="form-grid" style={{ marginBottom: 16 }}>
            <div className="form-field-dark">
              <label>Supplier</label>
              <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                <option value="">-- No supplier --</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.company_name}</option>)}
              </select>
              <button type="button" className="btn-dark-secondary" style={{ marginTop: 6, padding: '4px 10px', fontSize: 12 }} onClick={() => setShowSupplierForm((v) => !v)}>
                {showSupplierForm ? 'Cancel' : '+ Add new supplier'}
              </button>
            </div>
            <div className="form-field-dark">
              <label>Payment Status</label>
              <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                <option value="PAID">Paid</option><option value="UNPAID">Unpaid</option><option value="PARTIAL">Partial</option>
              </select>
            </div>
            <div className="form-field-dark full-width"><label>Notes (optional)</label><input value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          </div>

          {showSupplierForm && (
            <div style={{ background: 'var(--dark-bg)', border: '1px solid var(--dark-border)', borderRadius: 10, padding: 14, marginBottom: 16 }}>
              <div className="form-grid">
                <div className="form-field-dark"><label>Company Name</label><input value={newSupplier.company_name} onChange={(e) => setNewSupplier((s) => ({ ...s, company_name: e.target.value }))} /></div>
                <div className="form-field-dark"><label>Contact Person</label><input value={newSupplier.contact_person} onChange={(e) => setNewSupplier((s) => ({ ...s, contact_person: e.target.value }))} /></div>
                <div className="form-field-dark"><label>Phone</label><input value={newSupplier.phone} onChange={(e) => setNewSupplier((s) => ({ ...s, phone: e.target.value }))} /></div>
              </div>
              <button type="button" className="btn-dark-secondary" style={{ marginTop: 10 }} onClick={handleAddSupplier}>Save Supplier</button>
            </div>
          )}

          <div style={{ marginBottom: 10, fontSize: 13, fontWeight: 600, color: 'white' }}>Items</div>
          {items.map((item, index) => (
            <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 8, alignItems: 'end', padding: '12px 0', borderBottom: '1px solid var(--dark-border)' }}>
              <div className="form-field-dark"><label>Medicine</label><select value={item.medicine_id} onChange={(e) => updateItem(index, 'medicine_id', e.target.value)}><option value="">-- Select --</option>{medicines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-field-dark"><label>Quantity</label><input type="number" value={item.quantity} onChange={(e) => updateItem(index, 'quantity', e.target.value)} /></div>
              <div className="form-field-dark"><label>Unit Cost</label><input type="number" step="0.01" value={item.unit_cost} onChange={(e) => updateItem(index, 'unit_cost', e.target.value)} /></div>
              <div className="form-field-dark"><label>Expiry</label><input type="date" value={item.expiry_date} onChange={(e) => updateItem(index, 'expiry_date', e.target.value)} /></div>
              <button type="button" onClick={() => removeItemRow(index)} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer' }}><X size={16} /></button>
            </div>
          ))}
          <button type="button" className="btn-dark-secondary" style={{ marginTop: 10 }} onClick={addItemRow}><Plus size={14} /> Add another item</button>

          <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: 17, fontWeight: 700, color: 'white' }}>{`Total: GH\u20B5 ${totalCost.toFixed(2)}`}</div>
            <button type="submit" className="btn-dark-primary" disabled={loading}>{loading ? 'Recording...' : 'Record Purchase'}</button>
          </div>
        </form>
      </div>

      <div className="panel-dark">
        <div className="panel-dark-title">Purchase History</div>
        {purchases.length === 0 && <div className="empty-dark">No purchases recorded yet.</div>}
        {purchases.map((p) => (
          <div className="list-item-dark" key={p.id}>
            <div>
              <div className="list-item-dark-name">{p.purchase_number} — {p.supplier_name || 'No supplier'}</div>
              <div className="list-item-dark-meta">{new Date(p.created_at).toLocaleString()} · {p.employee_name} · {p.payment_status}</div>
            </div>
            <span className="list-item-dark-value">{`GH\u20B5 ${Number(p.total_cost).toFixed(2)}`}</span>
          </div>
        ))}
      </div>
    </Layout>
  );
}
