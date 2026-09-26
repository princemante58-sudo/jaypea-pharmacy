import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { Plus } from 'lucide-react';

const STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'DISPENSED'];

export default function Prescriptions() {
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

  function handleChange(e) { const { name, value } = e.target; setForm((f) => ({ ...f, [name]: value })); }

  async function handleSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      await api.post('/prescriptions', { ...form, customer_id: form.customer_id || null, prescription_date: form.prescription_date || null });
      setShowModal(false);
      setForm({ customer_id: '', doctor_name: '', prescription_date: '', drug_name: '', prescription_info: '', notes: '' });
      loadPrescriptions();
    } catch (err) { setError(err.response?.data?.error || 'Failed to save prescription'); }
    finally { setLoading(false); }
  }

  async function updateStatus(id, status) {
    try { await api.patch(`/prescriptions/${id}/status`, { status }); loadPrescriptions(); }
    catch (err) { setError(err.response?.data?.error || 'Failed to update status'); }
  }

  return (
    <Layout title="Prescriptions" subtitle="Record and track prescription-based transactions">
      {error && <div className="login-error">{error}</div>}

      <div className="toolbar-dark">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '10px 14px', border: '1px solid var(--dark-border)', borderRadius: 8, background: 'var(--dark-surface)', color: 'white' }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn-dark-primary" onClick={() => { setError(''); setShowModal(true); }}><Plus size={16} /> Record Prescription</button>
      </div>

      <div className="table-dark-wrap">
        <table className="table-dark">
          <thead><tr><th>Customer</th><th>Doctor</th><th>Drug</th><th>Date</th><th>Status</th><th>Recorded By</th><th>Actions</th></tr></thead>
          <tbody>
            {prescriptions.length === 0 && (<tr><td colSpan="7" style={{ textAlign: 'center', color: 'var(--dark-text-muted)', padding: 24 }}>No prescriptions found.</td></tr>)}
            {prescriptions.map((p) => (
              <tr key={p.id}>
                <td>{p.first_name ? `${p.first_name} ${p.last_name || ''}` : '—'}</td>
                <td>{p.doctor_name || '—'}</td><td>{p.drug_name || '—'}</td>
                <td>{p.prescription_date ? new Date(p.prescription_date).toLocaleDateString() : '—'}</td>
                <td><span className="badge-dark" style={p.status === 'APPROVED' || p.status === 'DISPENSED' ? { background: '#D1FAE5', color: '#059669' } : { background: '#FED7AA', color: '#9A3412' }}>{p.status}</span></td>
                <td>{p.authorized_worker}</td>
                <td>
                  <select value={p.status} onChange={(e) => updateStatus(p.id, e.target.value)} style={{ padding: '5px 8px', fontSize: 12, border: '1px solid var(--dark-border)', borderRadius: 6, background: 'var(--dark-bg)', color: 'white' }}>
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay-dark" onClick={() => setShowModal(false)}>
          <div className="modal-box-dark" onClick={(e) => e.stopPropagation()}>
            <h2>Record Prescription</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field-dark">
                  <label>Customer</label>
                  <select name="customer_id" value={form.customer_id} onChange={handleChange}>
                    <option value="">-- Walk-in / not specified --</option>
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}
                  </select>
                </div>
                <div className="form-field-dark"><label>Doctor Name</label><input name="doctor_name" value={form.doctor_name} onChange={handleChange} /></div>
                <div className="form-field-dark"><label>Prescription Date</label><input name="prescription_date" type="date" value={form.prescription_date} onChange={handleChange} /></div>
                <div className="form-field-dark full-width"><label>Drug Name</label><input name="drug_name" value={form.drug_name} onChange={handleChange} placeholder="e.g. Amoxicillin 500mg" required /></div>
                <div className="form-field-dark full-width"><label>Prescription Information</label><input name="prescription_info" value={form.prescription_info} onChange={handleChange} required /></div>
                <div className="form-field-dark full-width"><label>Notes (optional)</label><input name="notes" value={form.notes} onChange={handleChange} /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-dark-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-dark-primary" disabled={loading}>{loading ? 'Saving...' : 'Save Prescription'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
