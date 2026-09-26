import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password);
      navigate(user.role === 'BOSS' ? '/boss' : '/worker');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-side">
        <div className="login-side-top">
          <div className="login-brand-mark">JAYPEA PHARMACY</div>
          <h2>Run the whole pharmacy from one place, on any device.</h2>
        </div>
        <div className="login-side-stats">
          <div>
            <span className="stat-number">24/7</span>
            <span className="stat-label">Remote monitoring</span>
          </div>
          <div>
            <span className="stat-number">100%</span>
            <span className="stat-label">Stock traceability</span>
          </div>
          <div>
            <span className="stat-number">Real-time</span>
            <span className="stat-label">Sales & profit</span>
          </div>
        </div>
      </div>

      <div className="login-form-panel">
        <div className="login-card">
          <div className="login-brand">
            <div className="login-brand-mark">JAYPEA PHARMACY</div>
            <h1>Sign in</h1>
            <p>Enter your details to access the pharmacy system.</p>
          </div>

          {error && <div className="login-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="login-field">
              <label htmlFor="password">Password</label>
              <div className="login-password-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <a href="#" className="login-forgot">Forgot password?</a>
        </div>
      </div>
    </div>
  );
}
