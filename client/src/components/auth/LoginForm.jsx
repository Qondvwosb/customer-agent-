import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { HiOutlineMail, HiOutlineLockClosed } from 'react-icons/hi';

export default function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card glass-strong">
      <div className="auth-card__logo">
        <div className="auth-card__logo-icon">💬</div>
        <h1 className="auth-card__logo-title gradient-text">Customer Agent</h1>
        <p className="auth-card__logo-subtitle">AI-powered support chat</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} id="login-form">
        {error && <div className="auth-form__error">{error}</div>}

        <div className="input-group">
          <label htmlFor="login-email">Email</label>
          <div style={{ position: 'relative' }}>
            <HiOutlineMail
              style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 18 }}
            />
            <input
              id="login-email"
              type="email"
              className="input"
              style={{ paddingLeft: 42 }}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="input-group">
          <label htmlFor="login-password">Password</label>
          <div style={{ position: 'relative' }}>
            <HiOutlineLockClosed
              style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 18 }}
            />
            <input
              id="login-password"
              type="password"
              className="input"
              style={{ paddingLeft: 42 }}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-lg" disabled={loading} id="login-submit">
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        <div className="auth-form__footer">
          Don't have an account? <Link to="/register">Create one</Link>
        </div>
      </form>
    </div>
  );
}
