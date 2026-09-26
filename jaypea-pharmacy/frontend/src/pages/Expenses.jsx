import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const CATEGORIES = ['ELECTRICITY','WATER','RENT','INTERNET','SALARIES','TRANSPORT','MAINTENANCE','STATIONERY','OTHER'];

export default function Expenses() {
  const { user, logout } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ category: 'RENT', description: '', amount: '', expense_date: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadExpenses();
  }, []);

  function loadExpenses() {
    api.get('/expenses').then((res) => setExpenses(res.data)).catch((err) => setError(err.response?.data?.error || 'Failed to load expenses'));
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
      await api.post('/expenses', { ...form, amount: Number(form.amount), expense_date: form.expense_date || null });
      setShowModal(false);
      setForm({ category: 'RENT', description: '', amount: '', expense_date: '' });
      loadExpenses();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save expense');
    } finally {
      setLoading(false);
    }
  }

  const total = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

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
        <div className="dash-heading">Expenses</div>
        <div className="dash-subheading">Track business costs.</div>

        <div className="dash-nav">
          <a href="/boss">Dashboard</a>
          <a href="/expenses">Expenses</a>
          <a href="/workers">Workers</a>
          <a href="/settings">Settings</a>
        </div>

        {error && <div className="login-error">{error}</div>}

        <div className="dash-stat-grid" style={{ marginBottom: 20 }}>
          <div className="dash-stat-card">
            <div className="dash-stat-label">Total Recorded</div>
            <div className="dash-stat-value">GH₵ {total.toFixed(2)}</div>
          </div>
        </div>

        <div className="page-toolbar">
          <div />
          <button className="btn-primary" onClick={() => { setError(''); setShowModal(true); }}>+ Add Expense</button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Description</th>
              <th>Recorded By</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {expenses.length === 0 && (
              <tr><td colSpan="5" style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: 24 }}>
                No expenses recorded yet.
              </td></tr>
            )}
            {expenses.map((e) => (
              <tr key={e.id}>
                <td>{new Date(e.expense_date).toLocaleDateString()}</td>
                <td>{e.category}</td>
                <td>{e.description || '—'}</td>
                <td>{e.employee_name}</td>
                <td>GH₵ {Number(e.amount).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <h2>Add Expense</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-field">
                <label>Category</label>
                <select name="category" value={form.category} onChange={handleChange}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label>Description</label>
                <input name="description" value={form.description} onChange={handleChange} />
              </div>
              <div className="form-field">
                <label>Amount (GH₵)</label>
                <input name="amount" type="number" step="0.01" value={form.amount} onChange={handleChange} required />
              </div>
              <div className="form-field">
                <label>Date (optional, defaults to today)</label>
                <input name="expense_date" type="date" value={form.expense_date} onChange={handleChange} />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
