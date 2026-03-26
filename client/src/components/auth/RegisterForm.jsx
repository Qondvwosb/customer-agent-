import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { HiOutlineUser, HiOutlineMail, HiOutlineLockClosed } from 'react-icons/hi';

export default function RegisterForm() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password, role);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card glass-strong">
      <div className="auth-card__logo">
        <div className="auth-card__logo-icon">🚀</div>
        <h1 className="auth-card__logo-title gradient-text">Join Us</h1>
        <p className="auth-card__logo-subtitle">Create your account</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit} id="register-form">
        {error && <div className="auth-form__error">{error}</div>}

        <div className="input-group">
          <label htmlFor="reg-name">Full Name</label>
          <div style={{ position: 'relative' }}>
            <HiOutlineUser
              style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 18 }}
            />
            <input
              id="reg-name"
              type="text"
              className="input"
              style={{ paddingLeft: 42 }}
              placeholder="John Doe"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="input-group">
          <label htmlFor="reg-email">Email</label>
          <div style={{ position: 'relative' }}>
            <HiOutlineMail
              style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 18 }}
            />
            <input
              id="reg-email"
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
          <label htmlFor="reg-password">Password</label>
          <div style={{ position: 'relative' }}>
            <HiOutlineLockClosed
              style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 18 }}
            />
            <input
              id="reg-password"
              type="password"
              className="input"
              style={{ paddingLeft: 42 }}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
        </div>

        <div className="input-group">
          <label>I am a</label>
          <div className="role-selector">
            <div
              className={`role-option ${role === 'customer' ? 'role-option--active' : ''}`}
              onClick={() => setRole('customer')}
              id="role-customer"
            >
              <div className="role-option__icon">👤</div>
              <div className="role-option__label">Customer</div>
            </div>
            <div
              className={`role-option ${role === 'agent' ? 'role-option--active' : ''}`}
              onClick={() => setRole('agent')}
              id="role-agent"
            >
              <div className="role-option__icon">🎧</div>
              <div className="role-option__label">Support Agent</div>
            </div>
          </div>
        </div>

        <button type="submit" className="btn btn-primary btn-lg" disabled={loading} id="register-submit">
          {loading ? 'Creating account...' : 'Create Account'}
        </button>

        <div className="auth-form__footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </form>
    </div>
  );
}
