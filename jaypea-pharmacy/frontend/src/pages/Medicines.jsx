import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const EMPTY_FORM = {
  name: '', generic_name: '', brand: '', category_id: '', dosage: '',
  form: 'Tablet', selling_price: '', cost_price: '', quantity: '',
  reorder_level: '10', batch_number: '', manufacturing_date: '',
  expiry_date: '', prescription_required: false, supplier_id: ''
};

const MEDICINE_FORMS = ['Tablet','Capsule','Syrup','Cream','Ointment','Injection','Drops','Powder','Other'];
const STOCK_REASONS = ['NEW_STOCK','ADJUSTMENT','DAMAGED','EXPIRED','RETURNED','CORRECTION'];

export default function Medicines() {
  const { user, logout } = useAuth();
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [currentQuantity, setCurrentQuantity] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('NEW_STOCK');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [adjustLoading, setAdjustLoading] = useState(false);
  const [adjustMsg, setAdjustMsg] = useState('');

  const homeLink = user?.role === 'BOSS' ? '/boss' : '/worker';

  useEffect(() => {
    loadMedicines();
  }, []);

  function loadMedicines(searchTerm = '') {
    api.get('/medicines', { params: searchTerm ? { search: searchTerm } : {} })
      .then((res) => setMedicines(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load medicines'));
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadMedicines(search);
  }

  function openAddModal() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setCurrentQuantity(0);
    setError('');
    setAdjustMsg('');
    setShowModal(true);
  }

  function openEditModal(med) {
    setForm({
      name: med.name || '', generic_name: med.generic_name || '', brand: med.brand || '',
      category_id: med.category_id || '', dosage: med.dosage || '', form: med.form || 'Tablet',
      selling_price: med.selling_price || '', cost_price: med.cost_price || '',
      quantity: med.quantity ?? '', reorder_level: med.reorder_level ?? '10',
      batch_number: med.batch_number || '',
      manufacturing_date: med.manufacturing_date ? med.manufacturing_date.slice(0, 10) : '',
      expiry_date: med.expiry_date ? med.expiry_date.slice(0, 10) : '',
      prescription_required: med.prescription_required || false,
      supplier_id: med.supplier_id || ''
    });
    setEditingId(med.id);
    setCurrentQuantity(med.quantity);
    setError('');
    setAdjustQty('');
    setAdjustReason('NEW_STOCK');
    setAdjustNotes('');
    setAdjustMsg('');
    setShowModal(true);
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        ...form,
        category_id: form.category_id || null,
        supplier_id: form.supplier_id || null,
        selling_price: Number(form.selling_price),
        cost_price: Number(form.cost_price),
        quantity: form.quantity === '' ? 0 : Number(form.quantity),
        reorder_level: Number(form.reorder_level),
        manufacturing_date: form.manufacturing_date || null,
        expiry_date: form.expiry_date || null,
      };

      if (editingId) {
        await api.put(`/medicines/${editingId}`, payload);
      } else {
        await api.post('/medicines', payload);
      }
      setShowModal(false);
      loadMedicines(search);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save medicine');
    } finally {
      setLoading(false);
    }
  }

  async function handleAdjustStock() {
    if (!adjustQty || Number(adjustQty) === 0) {
      setAdjustMsg('Enter a non-zero quantity.');
      return;
    }
    setAdjustLoading(true);
    setAdjustMsg('');
    try {
      const signedQty = ['DAMAGED', 'EXPIRED'].includes(adjustReason)
        ? -Math.abs(Number(adjustQty))
        : Number(adjustQty);

      const res = await api.post('/stock-movements', {
        medicine_id: editingId,
        quantity_changed: signedQty,
        reason: adjustReason,
        notes: adjustNotes || null,
      });
      setCurrentQuantity(res.data.new_quantity);
      setAdjustMsg(`Stock updated. New quantity: ${res.data.new_quantity}`);
      setAdjustQty('');
      setAdjustNotes('');
      loadMedicines(search);
    } catch (err) {
      setAdjustMsg(err.response?.data?.error || 'Failed to adjust stock');
    } finally {
      setAdjustLoading(false);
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
        <div className="dash-heading">Medicines & Inventory</div>
        <div className="dash-subheading">Manage stock, prices, and product details.</div>

        <div className="dash-nav">
          <a href={homeLink}>Dashboard</a>
          <a href="/medicines">Inventory</a>
          <a href="#">Sales</a>
          <a href="/purchases">Purchases</a>
        </div>

        {error && <div className="login-error">{error}</div>}

        <div className="page-toolbar">
          <form onSubmit={handleSearchSubmit} style={{ flex: 1, display: 'flex', gap: 10 }}>
            <input
              className="page-search"
              placeholder="Search by name, generic name, or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn-secondary">Search</button>
          </form>
          <button className="btn-primary" onClick={openAddModal}>+ Add Medicine</button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Form</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Expiry</th>
            </tr>
          </thead>
          <tbody>
            {medicines.length === 0 && (
              <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: 24 }}>
                No medicines found.
              </td></tr>
            )}
            {medicines.map((m) => (
              <tr key={m.id} onClick={() => openEditModal(m)}>
                <td>{m.medicine_code}</td>
                <td>{m.name}</td>
                <td>{m.form}</td>
                <td>GH₵ {Number(m.selling_price).toFixed(2)}</td>
                <td>
                  {m.quantity <= m.reorder_level
                    ? <span className="table-badge low">{m.quantity} — Low</span>
                    : <span className="table-badge ok">{m.quantity}</span>}
                </td>
                <td>{m.expiry_date ? new Date(m.expiry_date).toLocaleDateString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>{editingId ? 'Edit Medicine' : 'Add Medicine'}</h2>
            {error && <div className="login-error">{error}</div>}

            {editingId && (
              <div style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 4, padding: 16, marginBottom: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>
                  Adjust Stock — Current: {currentQuantity}
                </div>
                {adjustMsg && <div className="field-note" style={{ marginBottom: 8 }}>{adjustMsg}</div>}
                <div className="form-grid">
                  <div className="form-field">
                    <label>Reason</label>
                    <select value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)}>
                      {STOCK_REASONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Quantity {['DAMAGED','EXPIRED'].includes(adjustReason) ? '(to remove)' : '(+ / -)'}</label>
                    <input type="number" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} placeholder="e.g. 50" />
                  </div>
                  <div className="form-field full-width">
                    <label>Notes (optional)</label>
                    <input value={adjustNotes} onChange={(e) => setAdjustNotes(e.target.value)} placeholder="e.g. Received from supplier" />
                  </div>
                </div>
                <button type="button" className="btn-secondary" style={{ marginTop: 10 }} onClick={handleAdjustStock} disabled={adjustLoading}>
                  {adjustLoading ? 'Updating...' : 'Apply Stock Change'}
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field full-width">
                  <label>Medicine Name</label>
                  <input name="name" value={form.name} onChange={handleChange} required />
                </div>
                <div className="form-field">
                  <label>Generic Name</label>
                  <input name="generic_name" value={form.generic_name} onChange={handleChange} />
                </div>
                <div className="form-field">
                  <label>Brand</label>
                  <input name="brand" value={form.brand} onChange={handleChange} />
                </div>
                <div className="form-field">
                  <label>Form</label>
                  <select name="form" value={form.form} onChange={handleChange}>
                    {MEDICINE_FORMS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label>Dosage</label>
                  <input name="dosage" value={form.dosage} onChange={handleChange} placeholder="e.g. 500mg" />
                </div>
                <div className="form-field">
                  <label>Selling Price (GH₵)</label>
                  <input name="selling_price" type="number" step="0.01" value={form.selling_price} onChange={handleChange} required />
                  {editingId && user?.role !== 'BOSS' && (
                    <div className="field-note">Only the BOSS can change prices.</div>
                  )}
                </div>
                <div className="form-field">
                  <label>Cost Price (GH₵)</label>
                  <input name="cost_price" type="number" step="0.01" value={form.cost_price} onChange={handleChange} required />
                </div>
                <div className="form-field">
                  <label>Quantity {editingId && '(use Adjust Stock above to change)'}</label>
                  <input name="quantity" type="number" value={editingId ? currentQuantity : form.quantity} onChange={handleChange} disabled={!!editingId} />
                </div>
                <div className="form-field">
                  <label>Minimum Stock</label>
                  <input name="reorder_level" type="number" value={form.reorder_level} onChange={handleChange} />
                </div>
                <div className="form-field">
                  <label>Batch Number</label>
                  <input name="batch_number" value={form.batch_number} onChange={handleChange} />
                </div>
                <div className="form-field">
                  <label>Expiry Date</label>
                  <input name="expiry_date" type="date" value={form.expiry_date} onChange={handleChange} />
                </div>
                <div className="form-field full-width form-checkbox">
                  <input
                    type="checkbox"
                    id="prescription_required"
                    name="prescription_required"
                    checked={form.prescription_required}
                    onChange={handleChange}
                  />
                  <label htmlFor="prescription_required" style={{ marginBottom: 0 }}>Prescription required</label>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

