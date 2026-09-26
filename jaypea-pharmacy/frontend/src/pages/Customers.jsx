import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const EMPTY_FORM = { first_name: '', last_name: '', phone: '', email: '', address: '' };

export default function Customers() {
  const { user, logout } = useAuth();
  const homeLink = user?.role === 'BOSS' ? '/boss' : '/worker';

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    loadCustomers();
  }, []);

  function loadCustomers(searchTerm = '') {
    api.get('/customers', { params: searchTerm ? { search: searchTerm } : {} })
      .then((res) => setCustomers(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load customers'));
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    loadCustomers(search);
  }

  function openAddModal() {
    setForm(EMPTY_FORM);
    setError('');
    setShowModal(true);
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
      await api.post('/customers', form);
      setShowModal(false);
      loadCustomers(search);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save customer');
    } finally {
      setLoading(false);
    }
  }

  function viewHistory(customer) {
    setViewingCustomer(customer);
    api.get(`/customers/${customer.id}/history`)
      .then((res) => setHistory(res.data))
      .catch(() => setHistory([]));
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
        <div className="dash-heading">Customers</div>
        <div className="dash-subheading">Customer records and purchase history.</div>

        <div className="dash-nav">
          <a href={homeLink}>Dashboard</a>
          <a href="/medicines">Inventory</a>
          <a href="/sales">Sales</a>
          <a href="/purchases">Purchases</a>
          <a href="/suppliers">Suppliers</a>
          <a href="/customers">Customers</a>
        </div>

        {error && <div className="login-error">{error}</div>}

        <div className="page-toolbar">
          <form onSubmit={handleSearchSubmit} style={{ flex: 1, display: 'flex', gap: 10 }}>
            <input
              className="page-search"
              placeholder="Search by name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn-secondary">Search</button>
          </form>
          <button className="btn-primary" onClick={openAddModal}>+ Add Customer</button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Added</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 && (
              <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: 24 }}>
                No customers found.
              </td></tr>
            )}
            {customers.map((c) => (
              <tr key={c.id} onClick={() => viewHistory(c)}>
                <td>{c.first_name} {c.last_name}</td>
                <td>{c.phone || '—'}</td>
                <td>{c.email || '—'}</td>
                <td>{new Date(c.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {viewingCustomer && (
          <div className="dash-panel" style={{ marginTop: 20 }}>
            <h3>Purchase History — {viewingCustomer.first_name} {viewingCustomer.last_name}</h3>
            {history.length === 0 && <div className="dash-empty">No purchases recorded for this customer.</div>}
            {history.map((s) => (
              <div className="dash-list-item" key={s.id}>
                <div>
                  <div className="dash-list-item-name">{s.sale_number} {s.invoice_number ? `· ${s.invoice_number}` : ''}</div>
                  <div className="dash-list-item-meta">{new Date(s.created_at).toLocaleString()}</div>
                </div>
                <span>GH₵ {Number(s.grand_total).toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>Add Customer</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field">
                  <label>First Name</label>
                  <input name="first_name" value={form.first_name} onChange={handleChange} required />
                </div>
                <div className="form-field">
                  <label>Last Name</label>
                  <input name="last_name" value={form.last_name} onChange={handleChange} />
                </div>
                <div className="form-field">
                  <label>Phone</label>
                  <input name="phone" value={form.phone} onChange={handleChange} />
                </div>
                <div className="form-field">
                  <label>Email</label>
                  <input name="email" type="email" value={form.email} onChange={handleChange} />
                </div>
                <div className="form-field full-width">
                  <label>Address</label>
                  <input name="address" value={form.address} onChange={handleChange} />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
