import { useState } from 'react';

import api from '../services/api';

export default function Setup() {
  const [pharmacyName, setPharmacyName] = useState('');
  const [bossUsername, setBossUsername] = useState('');
  const [bossPassword, setBossPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);


  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (bossPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (bossPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/setup', { pharmacyName, bossUsername, bossPassword });
      window.location.href = '/login';
    } catch (err) {
      setError(err.response?.data?.error || 'Setup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--dark-bg)', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 15, letterSpacing: '0.02em', color: '#7C3AED', marginBottom: 8 }}>
            WELCOME
          </div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 26, color: 'white' }}>Set up your pharmacy</h1>
          <p style={{ color: 'var(--dark-text-muted)', fontSize: 14, marginTop: 8 }}>
            This only happens once. These details create your owner account.
          </p>
        </div>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-field-dark" style={{ marginBottom: 16 }}>
            <label>Pharmacy Name</label>
            <input value={pharmacyName} onChange={(e) => setPharmacyName(e.target.value)} placeholder="e.g. Jaypea Pharmacy" required />
          </div>
          <div className="form-field-dark" style={{ marginBottom: 16 }}>
            <label>Your Username (as owner)</label>
            <input value={bossUsername} onChange={(e) => setBossUsername(e.target.value)} placeholder="e.g. boss" required />
          </div>
          <div className="form-field-dark" style={{ marginBottom: 16, position: 'relative' }}>
            <label>Password</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={bossPassword}
              onChange={(e) => setBossPassword(e.target.value)}
              required
              minLength={6}
              style={{ paddingRight: 50 }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              style={{ position: 'absolute', right: 10, top: 34, background: 'none', border: 'none', color: 'var(--dark-text-muted)', fontSize: 12, cursor: 'pointer' }}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <div className="form-field-dark" style={{ marginBottom: 20 }}>
            <label>Confirm Password</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button type="submit" className="btn-dark-primary" style={{ width: '100%', justifyContent: 'center', padding: 12 }} disabled={loading}>
            {loading ? 'Setting up...' : 'Create My Pharmacy'}
          </button>
        </form>
      </div>
    </div>
  );
}
