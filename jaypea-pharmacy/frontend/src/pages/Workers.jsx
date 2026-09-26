import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const EMPTY_FORM = { username: '', email: '', password: '', first_name: '', last_name: '', position: '' };

export default function Workers() {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const [resetTargetId, setResetTargetId] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  function loadUsers() {
    api.get('/users').then((res) => setUsers(res.data)).catch((err) => setError(err.response?.data?.error || 'Failed to load users'));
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
      await api.post('/users', form);
      setShowModal(false);
      setForm(EMPTY_FORM);
      setSuccess('Worker account created successfully.');
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create worker');
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(u) {
    try {
      await api.patch(`/users/${u.id}/status`, { is_active: !u.is_active });
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status');
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    try {
      await api.patch(`/users/${resetTargetId}/reset-password`, { new_password: newPassword });
      setSuccess('Password reset successfully.');
      setResetTargetId(null);
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reset password');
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
        <div className="dash-heading">Workers</div>
        <div className="dash-subheading">Create and manage worker accounts.</div>

        <div className="dash-nav">
          <a href="/boss">Dashboard</a>
          <a href="/workers">Workers</a>
          <a href="/settings">Settings</a>
        </div>

        {error && <div className="login-error">{error}</div>}
        {success && <div style={{ background: '#E6F0E9', border: '1px solid var(--color-primary)', color: 'var(--color-primary-dark)', padding: '10px 12px', borderRadius: 3, marginBottom: 18, fontSize: 13 }}>{success}</div>}

        <div className="page-toolbar">
          <div />
          <button className="btn-primary" onClick={() => { setForm(EMPTY_FORM); setError(''); setShowModal(true); }}>+ Add Worker</button>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Username</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last Login</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.first_name} {u.last_name}</td>
                <td>{u.username}</td>
                <td>{u.role}</td>
                <td>
                  <span className={`table-badge ${u.is_active ? 'ok' : 'low'}`}>
                    {u.is_active ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td>{u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}</td>
                <td style={{ display: 'flex', gap: 8 }}>
                  {u.role === 'WORKER' && (
                    <>
                      <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => toggleActive(u)}>
                        {u.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setResetTargetId(u.id); setNewPassword(''); setError(''); }}>
                        Reset Password
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2>Add Worker</h2>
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
                  <label>Position</label>
                  <input name="position" value={form.position} onChange={handleChange} placeholder="e.g. Sales Assistant" />
                </div>
                <div className="form-field">
                  <label>Username</label>
                  <input name="username" value={form.username} onChange={handleChange} required />
                </div>
                <div className="form-field full-width">
                  <label>Email (optional)</label>
                  <input name="email" type="email" value={form.email} onChange={handleChange} />
                </div>
                <div className="form-field full-width">
                  <label>Temporary Password</label>
                  <input name="password" type="text" value={form.password} onChange={handleChange} required minLength={6} />
                  <div className="field-note">At least 6 characters. Share this with the worker securely.</div>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Creating...' : 'Create Worker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetTargetId && (
        <div className="modal-overlay" onClick={() => setResetTargetId(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380 }}>
            <h2>Reset Password</h2>
            {error && <div className="login-error">{error}</div>}
            <form onSubmit={handleResetPassword}>
              <div className="form-field">
                <label>New Password</label>
                <input type="text" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setResetTargetId(null)}>Cancel</button>
                <button type="submit" className="btn-primary">Reset Password</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
