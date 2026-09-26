import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';
import { Plus, Receipt } from 'lucide-react';

const CATEGORIES = ['ELECTRICITY','WATER','RENT','INTERNET','SALARIES','TRANSPORT','MAINTENANCE','STATIONERY','OTHER'];

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ category: 'RENT', description: '', amount: '', expense_date: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadExpenses(); }, []);
  function loadExpenses() { api.get('/expenses').then((res) => setExpenses(res.data)).catch((err) => setError(err.response?.data?.error || 'Failed to load expenses')); }
  function handleChange(e) { const { name, value } = e.target; setForm((f) => ({ ...f, [name]: value })); }

  async function handleSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      await api.post('/expenses', { ...form, amount: Number(form.amount), expense_date: form.expense_date || null });
      setShowModal(false); setForm({ category: 'RENT', description: '', amount: '', expense_date: '' });
      loadExpenses();
    } catch (err) { setError(err.response?.data?.error || 'Failed to save expense'); }
    finally { setLoading(false); }
  }

  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  return (
    <Layout title="Expenses" subtitle="Track business costs">
      {error && <div className="login-error">{error}</div>}

      <div className="stat-grid-dark" style={{ marginBottom: 20 }}>
        <div className="stat-card-dark">
          <div className="stat-icon-badge purple"><Receipt size={20} /></div>
          <div className="stat-card-dark-label">Total Recorded</div>
          <div className="stat-card-dark-value">{`GH\u20B5 ${total.toFixed(2)}`}</div>
        </div>
      </div>

      <div className="toolbar-dark">
        <div />
        <button className="btn-dark-primary" onClick={() => { setError(''); setShowModal(true); }}><Plus size={16} /> Add Expense</button>
      </div>

      <div className="table-dark-wrap">
        <table className="table-dark">
          <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Recorded By</th><th>Amount</th></tr></thead>
          <tbody>
            {expenses.length === 0 && (<tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--dark-text-muted)', padding: 24 }}>No expenses recorded yet.</td></tr>)}
            {expenses.map((e) => (
              <tr key={e.id}>
                <td>{new Date(e.expense_date).toLocaleDateString()}</td><td>{e.category}</td>
                <td>{e.description || '—'}</td><td>{e.employee_name}</td>
                <td>{`GH\u20B5 ${Number(e.amount).toFixed(2)}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay-dark" onClick={() => setShowModal(false)}>
          <div className="modal-box-dark" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <h2>Add Expense</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-field-dark"><label>Category</label><select name="category" value={form.category} onChange={handleChange}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-field-dark" style={{ marginTop: 12 }}><label>Description</label><input name="description" value={form.description} onChange={handleChange} /></div>
              <div className="form-field-dark" style={{ marginTop: 12 }}><label>Amount (GH₵)</label><input name="amount" type="number" step="0.01" value={form.amount} onChange={handleChange} required /></div>
              <div className="form-field-dark" style={{ marginTop: 12 }}><label>Date (optional)</label><input name="expense_date" type="date" value={form.expense_date} onChange={handleChange} /></div>
              <div className="modal-actions">
                <button type="button" className="btn-dark-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-dark-primary" disabled={loading}>{loading ? 'Saving...' : 'Save Expense'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
