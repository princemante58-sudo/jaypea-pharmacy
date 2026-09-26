import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import api from '../services/api';

const EMPTY = { pharmacy_name: '', phone: '', email: '', address: '', gps_address: '', registration_info: '', invoice_footer: '', receipt_footer: '' };

export default function Settings() {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/settings').then((res) => {
      if (res.data) {
        setForm({
          pharmacy_name: res.data.pharmacy_name || '', phone: res.data.phone || '', email: res.data.email || '',
          address: res.data.address || '', gps_address: res.data.gps_address || '',
          registration_info: res.data.registration_info || '', invoice_footer: res.data.invoice_footer || '', receipt_footer: res.data.receipt_footer || '',
        });
      }
    }).catch(() => {});
  }, []);

  function handleChange(e) { const { name, value } = e.target; setForm((f) => ({ ...f, [name]: value })); }

  async function handleSubmit(e) {
    e.preventDefault(); setLoading(true); setError(''); setSuccess('');
    try { await api.put('/settings', form); setSuccess('Settings saved successfully.'); }
    catch (err) { setError(err.response?.data?.error || 'Failed to save settings'); }
    finally { setLoading(false); }
  }

  return (
    <Layout title="Pharmacy Settings" subtitle="These details appear on invoices, receipts, and throughout the app">
      {error && <div className="login-error">{error}</div>}
      {success && <div style={{ background: '#052E1F', border: '1px solid #059669', color: '#6EE7B7', padding: '10px 12px', borderRadius: 8, marginBottom: 18, fontSize: 13 }}>{success}</div>}

      <div className="panel-dark" style={{ maxWidth: 640 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-field-dark full-width"><label>Pharmacy Name</label><input name="pharmacy_name" value={form.pharmacy_name} onChange={handleChange} /></div>
            <div className="form-field-dark"><label>Phone Number</label><input name="phone" value={form.phone} onChange={handleChange} /></div>
            <div className="form-field-dark"><label>Email</label><input name="email" type="email" value={form.email} onChange={handleChange} /></div>
            <div className="form-field-dark full-width"><label>Address</label><input name="address" value={form.address} onChange={handleChange} /></div>
            <div className="form-field-dark full-width"><label>Ghana Post / GPS Address</label><input name="gps_address" value={form.gps_address} onChange={handleChange} /></div>
            <div className="form-field-dark full-width"><label>Registration Information</label><input name="registration_info" value={form.registration_info} onChange={handleChange} /></div>
            <div className="form-field-dark full-width"><label>Invoice Footer</label><input name="invoice_footer" value={form.invoice_footer} onChange={handleChange} /></div>
            <div className="form-field-dark full-width"><label>Receipt Footer</label><input name="receipt_footer" value={form.receipt_footer} onChange={handleChange} /></div>
          </div>
          <button type="submit" className="btn-dark-primary" style={{ marginTop: 18 }} disabled={loading}>{loading ? 'Saving...' : 'Save Settings'}</button>
        </form>
      </div>
    </Layout>
  );
}
