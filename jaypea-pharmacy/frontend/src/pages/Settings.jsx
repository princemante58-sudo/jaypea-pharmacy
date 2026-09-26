import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const EMPTY = {
  pharmacy_name: '', phone: '', email: '', address: '', gps_address: '',
  registration_info: '', invoice_footer: '', receipt_footer: ''
};

export default function Settings() {
  const { user, logout } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/settings').then((res) => {
      if (res.data) {
        setForm({
          pharmacy_name: res.data.pharmacy_name || '',
          phone: res.data.phone || '',
          email: res.data.email || '',
          address: res.data.address || '',
          gps_address: res.data.gps_address || '',
          registration_info: res.data.registration_info || '',
          invoice_footer: res.data.invoice_footer || '',
          receipt_footer: res.data.receipt_footer || '',
        });
      }
    }).catch(() => {});
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.put('/settings', form);
      setSuccess('Settings saved successfully.');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save settings');
    } finally {
      setLoading(false);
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
        <div className="dash-heading">Pharmacy Settings</div>
        <div className="dash-subheading">These details appear on invoices, receipts, and throughout the app.</div>

        <div className="dash-nav">
          <a href="/boss">Dashboard</a>
          <a href="/settings">Settings</a>
        </div>

        {error && <div className="login-error">{error}</div>}
        {success && <div style={{ background: '#E6F0E9', border: '1px solid var(--color-primary)', color: 'var(--color-primary-dark)', padding: '10px 12px', borderRadius: 3, marginBottom: 18, fontSize: 13 }}>{success}</div>}

        <div className="dash-panel" style={{ maxWidth: 640 }}>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-field full-width">
                <label>Pharmacy Name</label>
                <input name="pharmacy_name" value={form.pharmacy_name} onChange={handleChange} />
              </div>
              <div className="form-field">
                <label>Phone Number</label>
                <input name="phone" value={form.phone} onChange={handleChange} placeholder="e.g. 0244 000 000" />
              </div>
              <div className="form-field">
                <label>Email</label>
                <input name="email" type="email" value={form.email} onChange={handleChange} />
              </div>
              <div className="form-field full-width">
                <label>Address</label>
                <input name="address" value={form.address} onChange={handleChange} />
              </div>
              <div className="form-field full-width">
                <label>Ghana Post / GPS Address</label>
                <input name="gps_address" value={form.gps_address} onChange={handleChange} placeholder="e.g. GA-123-4567" />
              </div>
              <div className="form-field full-width">
                <label>Registration Information</label>
                <input name="registration_info" value={form.registration_info} onChange={handleChange} />
              </div>
              <div className="form-field full-width">
                <label>Invoice Footer</label>
                <input name="invoice_footer" value={form.invoice_footer} onChange={handleChange} placeholder="e.g. Thank you for your purchase." />
              </div>
              <div className="form-field full-width">
                <label>Receipt Footer</label>
                <input name="receipt_footer" value={form.receipt_footer} onChange={handleChange} placeholder="e.g. Get well soon!" />
              </div>
            </div>

            <button type="submit" className="btn-primary" style={{ marginTop: 18 }} disabled={loading}>
              {loading ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
