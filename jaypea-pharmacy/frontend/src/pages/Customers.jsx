import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { Plus, Search } from 'lucide-react';

const EMPTY_FORM = { first_name: '', last_name: '', phone: '', email: '', address: '' };

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => { loadCustomers(); }, []);

  function loadCustomers(searchTerm = '') {
    api.get('/customers', { params: searchTerm ? { search: searchTerm } : {} })
      .then((res) => setCustomers(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load customers'));
  }

  function handleSearchSubmit(e) { e.preventDefault(); loadCustomers(search); }
  function openAddModal() { setForm(EMPTY_FORM); setError(''); setShowModal(true); }
  function handleChange(e) { const { name, value } = e.target; setForm((f) => ({ ...f, [name]: value })); }

  async function handleSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      await api.post('/customers', form);
      setShowModal(false); loadCustomers(search);
    } catch (err) { setError(err.response?.data?.error || 'Failed to save customer'); }
    finally { setLoading(false); }
  }

  function viewHistory(customer) {
    setViewingCustomer(customer);
    api.get(`/customers/${customer.id}/history`).then((res) => setHistory(res.data)).catch(() => setHistory([]));
  }

  return (
    <Layout title="Customers" subtitle="Customer records and purchase history">
      {error && <div className="login-error">{error}</div>}

      <div className="toolbar-dark">
        <form onSubmit={handleSearchSubmit} style={{ flex: 1, display: 'flex', gap: 10 }}>
          <input className="search-dark" placeholder="Search by name or phone..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn-dark-secondary"><Search size={15} /> Search</button>
        </form>
        <button className="btn-dark-primary" onClick={openAddModal}><Plus size={16} /> Add Customer</button>
      </div>

      <div className="table-dark-wrap">
        <table className="table-dark">
          <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Added</th></tr></thead>
          <tbody>
            {customers.length === 0 && (<tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--dark-text-muted)', padding: 24 }}>No customers found.</td></tr>)}
            {customers.map((c) => (
              <tr key={c.id} onClick={() => viewHistory(c)}>
                <td>{c.first_name} {c.last_name}</td><td>{c.phone || '—'}</td><td>{c.email || '—'}</td>
                <td>{new Date(c.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {viewingCustomer && (
        <div className="panel-dark" style={{ marginTop: 20 }}>
          <div className="panel-dark-title">Purchase History — {viewingCustomer.first_name} {viewingCustomer.last_name}</div>
          {history.length === 0 && <div className="empty-dark">No purchases recorded for this customer.</div>}
          {history.map((s) => (
            <div className="list-item-dark" key={s.id}>
              <div>
                <div className="list-item-dark-name">{s.sale_number} {s.invoice_number ? `· ${s.invoice_number}` : ''}</div>
                <div className="list-item-dark-meta">{new Date(s.created_at).toLocaleString()}</div>
              </div>
              <span className="list-item-dark-value">{`GH\u20B5 ${Number(s.grand_total).toFixed(2)}`}</span>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay-dark" onClick={() => setShowModal(false)}>
          <div className="modal-box-dark" onClick={(e) => e.stopPropagation()}>
            <h2>Add Customer</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field-dark"><label>First Name</label><input name="first_name" value={form.first_name} onChange={handleChange} required /></div>
                <div className="form-field-dark"><label>Last Name</label><input name="last_name" value={form.last_name} onChange={handleChange} /></div>
                <div className="form-field-dark"><label>Phone</label><input name="phone" value={form.phone} onChange={handleChange} /></div>
                <div className="form-field-dark"><label>Email</label><input name="email" type="email" value={form.email} onChange={handleChange} /></div>
                <div className="form-field-dark full-width"><label>Address</label><input name="address" value={form.address} onChange={handleChange} /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-dark-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-dark-primary" disabled={loading}>{loading ? 'Saving...' : 'Save Customer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
