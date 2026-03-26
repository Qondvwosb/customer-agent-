import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="auth-page">
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '80px', marginBottom: '16px', opacity: 0.3 }}>🔍</div>
        <h1 className="gradient-text" style={{ fontSize: 'var(--font-3xl)', marginBottom: '8px' }}>
          404
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
          The page you're looking for doesn't exist
        </p>
        <Link to="/" className="btn btn-primary">
          Go Home
        </Link>
      </div>
    </div>
  );
}
