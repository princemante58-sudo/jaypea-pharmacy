import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { APP_NAME } from '../config';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const user = await login(username, password);
      navigate(user.role === 'BOSS' ? '/boss' : '/worker');
    } catch (err) { setError(err.response?.data?.error || 'Login failed. Please try again.'); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr', background: 'var(--dark-bg)' }}>
      <div style={{ background: 'linear-gradient(135deg, #4338CA 0%, #6D28D9 50%, #7C3AED 100%)', color: 'white', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 56 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 15, letterSpacing: '0.02em', marginBottom: 20, opacity: 0.85 }}>{APP_NAME.toUpperCase()}</div>
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 34, fontWeight: 600, lineHeight: 1.25, maxWidth: 380 }}>
            Run the whole pharmacy from one place, on any device.
          </h2>
        </div>
        <div style={{ display: 'flex', gap: 36, borderTop: '1px solid rgba(255,255,255,0.2)', paddingTop: 24 }}>
          <div>
            <span style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 600 }}>24/7</span>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>Remote monitoring</span>
          </div>
          <div>
            <span style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 600 }}>100%</span>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>Stock traceability</span>
          </div>
          <div>
            <span style={{ display: 'block', fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 600 }}>Real-time</span>
            <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 }}>Sales & profit</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div style={{ marginBottom: 32 }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 15, letterSpacing: '0.02em', color: '#7C3AED', marginBottom: 6 }}>{APP_NAME.toUpperCase()}</div>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 28, color: 'white' }}>Sign in</h1>
            <p style={{ color: 'var(--dark-text-muted)', fontSize: 14, marginTop: 6 }}>Enter your details to access the pharmacy system.</p>
          </div>

          {error && <div className="login-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-field-dark" style={{ marginBottom: 18 }}>
              <label>Username</label>
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
            </div>
            <div className="form-field-dark" style={{ marginBottom: 18, position: 'relative' }}>
              <label>Password</label>
              <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required style={{ paddingRight: 50 }} />
              <button type="button" onClick={() => setShowPassword((v) => !v)} style={{ position: 'absolute', right: 10, top: 34, background: 'none', border: 'none', color: 'var(--dark-text-muted)', fontSize: 12, cursor: 'pointer' }}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <button type="submit" className="btn-dark-primary" style={{ width: '100%', justifyContent: 'center', padding: 12 }} disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <a href="#" style={{ display: 'block', textAlign: 'center', marginTop: 18, fontSize: 13, color: 'var(--dark-text-muted)', textDecoration: 'none' }}>Forgot password?</a>
        </div>
      </div>
    </div>
  );
}
