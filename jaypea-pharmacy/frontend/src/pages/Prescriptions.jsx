import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'DISPENSED'];

export default function Prescriptions() {
  const { user, logout } = useAuth();
  const homeLink = user?.role === 'BOSS' ? '/boss' : '/worker';

  const [prescriptions, setPrescriptions] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ customer_id: '', doctor_name: '', prescription_date: '', drug_name: '', prescription_info: '', notes: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPrescriptions();
    api.get('/customers').then((res) => setCustomers(res.data)).catch(() => {});
  }, [statusFilter]);

  function loadPrescriptions() {
    api.get('/prescriptions', { params: statusFilter ? { status: statusFilter } : {} })
      .then((res) => setPrescriptions(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load prescriptions'));
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post('/prescriptions', { ...form, customer_id: form.customer_id || null, prescription_date: form.prescription_date || null });
      setShowModal(false);
      setForm({ customer_id: '', doctor_name: '', prescription_date: '', drug_name: '', prescription_info: '', notes: '' });
      loadPrescriptions();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save prescription');
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id, status) {
    try {
      await api.patch(`/prescriptions/${id}/status`, { status });
      loadPrescriptions();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status');
    }
  }

  function statusBadgeClass(status) {
    if (status === 'APPROVED' || status === 'DISPENSED') return 'ok';
    if (status === 'REJECTED') return 'low';
    return 'low';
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
        <div className="dash-heading">Prescriptions</div>
        <div className="dash-subheading">Record and track prescription-based transactions.</div>

        <div className="dash-nav">
          <a href={homeLink}>Dashboard</a>
          <a href="/prescriptions">Prescriptions</a>
          <a href="/customers">Customers</a>
        </div>

        {error && <div className="login-error">{error}</div>}

        <div className="page-toolbar">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '10px 14px', border: '1px solid var(--color-border)', borderRadius: 3 }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn-primary" onClick={() => { setError(''); setShowModal(true); }}>+ Record Prescription</button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Doctor</th>
              <th>Drug</th>
              <th>Date</th>
              <th>Status</th>
              <th>Recorded By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {prescriptions.length === 0 && (
              <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: 24 }}>
                No prescriptions found.
              </td></tr>
            )}
            {prescriptions.map((p) => (
              <tr key={p.id}>
                <td>{p.first_name ? `${p.first_name} ${p.last_name || ''}` : '—'}</td>
                <td>{p.doctor_name || '—'}</td>
                <td>{p.drug_name || '—'}</td>
                <td>{p.prescription_date ? new Date(p.prescription_date).toLocaleDateString() : '—'}</td>
                <td><span className={`table-badge ${statusBadgeClass(p.status)}`}>{p.status}</span></td>
                <td>{p.authorized_worker}</td>
                <td>
                  <select
                    value={p.status}
                    onChange={(e) => updateStatus(p.id, e.target.value)}
                    style={{ padding: '5px 8px', fontSize: 12, border: '1px solid var(--color-border)', borderRadius: 3 }}
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>Record Prescription</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field">
                  <label>Customer</label>
                  <select name="customer_id" value={form.customer_id} onChange={handleChange}>
                    <option value="">-- Walk-in / not specified --</option>
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label>Doctor Name</label>
                  <input name="doctor_name" value={form.doctor_name} onChange={handleChange} />
                </div>
                <div className="form-field">
                  <label>Prescription Date</label>
                  <input name="prescription_date" type="date" value={form.prescription_date} onChange={handleChange} />
                </div>
                <div className="form-field full-width">
                  <label>Drug Name</label>
                  <input name="drug_name" value={form.drug_name} onChange={handleChange} placeholder="e.g. Amoxicillin 500mg" required />
                </div>
                <div className="form-field full-width">
                  <label>Prescription Information</label>
                  <input name="prescription_info" value={form.prescription_info} onChange={handleChange} placeholder="Medicines and dosage prescribed" required />
                </div>
                <div className="form-field full-width">
                  <label>Notes (optional)</label>
                  <input name="notes" value={form.notes} onChange={handleChange} />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Prescription'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
