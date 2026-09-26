import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { Plus, Search } from 'lucide-react';

const EMPTY_FORM = { company_name: '', contact_person: '', phone: '', email: '', address: '', status: 'ACTIVE' };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadSuppliers(); }, []);

  function loadSuppliers(searchTerm = '') {
    api.get('/suppliers', { params: searchTerm ? { search: searchTerm } : {} })
      .then((res) => setSuppliers(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load suppliers'));
  }

  function handleSearchSubmit(e) { e.preventDefault(); loadSuppliers(search); }
  function openAddModal() { setForm(EMPTY_FORM); setEditingId(null); setError(''); setShowModal(true); }
  function openEditModal(s) {
    setForm({ company_name: s.company_name || '', contact_person: s.contact_person || '', phone: s.phone || '', email: s.email || '', address: s.address || '', status: s.status || 'ACTIVE' });
    setEditingId(s.id); setError(''); setShowModal(true);
  }
  function handleChange(e) { const { name, value } = e.target; setForm((f) => ({ ...f, [name]: value })); }

  async function handleSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      if (editingId) await api.put(`/suppliers/${editingId}`, form);
      else await api.post('/suppliers', form);
      setShowModal(false); loadSuppliers(search);
    } catch (err) { setError(err.response?.data?.error || 'Failed to save supplier'); }
    finally { setLoading(false); }
  }

  return (
    <Layout title="Suppliers" subtitle="Manage supplier companies and contacts">
      {error && <div className="login-error">{error}</div>}

      <div className="toolbar-dark">
        <form onSubmit={handleSearchSubmit} style={{ flex: 1, display: 'flex', gap: 10 }}>
          <input className="search-dark" placeholder="Search by company or contact person..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn-dark-secondary"><Search size={15} /> Search</button>
        </form>
        <button className="btn-dark-primary" onClick={openAddModal}><Plus size={16} /> Add Supplier</button>
      </div>

      <div className="table-dark-wrap">
        <table className="table-dark">
          <thead><tr><th>Company</th><th>Contact Person</th><th>Phone</th><th>Email</th><th>Status</th></tr></thead>
          <tbody>
            {suppliers.length === 0 && (<tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--dark-text-muted)', padding: 24 }}>No suppliers found.</td></tr>)}
            {suppliers.map((s) => (
              <tr key={s.id} onClick={() => openEditModal(s)}>
                <td>{s.company_name}</td><td>{s.contact_person || '—'}</td><td>{s.phone || '—'}</td><td>{s.email || '—'}</td>
                <td><span className={`badge-dark ${s.status === 'ACTIVE' ? '' : 'warning'}`} style={s.status === 'ACTIVE' ? { background: '#D1FAE5', color: '#059669' } : {}}>{s.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay-dark" onClick={() => setShowModal(false)}>
          <div className="modal-box-dark" onClick={(e) => e.stopPropagation()}>
            <h2>{editingId ? 'Edit Supplier' : 'Add Supplier'}</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field-dark full-width"><label>Company Name</label><input name="company_name" value={form.company_name} onChange={handleChange} required /></div>
                <div className="form-field-dark"><label>Contact Person</label><input name="contact_person" value={form.contact_person} onChange={handleChange} /></div>
                <div className="form-field-dark"><label>Phone</label><input name="phone" value={form.phone} onChange={handleChange} /></div>
                <div className="form-field-dark"><label>Email</label><input name="email" type="email" value={form.email} onChange={handleChange} /></div>
                <div className="form-field-dark"><label>Status</label><select name="status" value={form.status} onChange={handleChange}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></div>
                <div className="form-field-dark full-width"><label>Address</label><input name="address" value={form.address} onChange={handleChange} /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-dark-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-dark-primary" disabled={loading}>{loading ? 'Saving...' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
