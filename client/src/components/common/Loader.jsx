export default function Loader({ size = 24, color = 'var(--primary-light)' }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        border: `3px solid rgba(148, 163, 184, 0.1)`,
        borderTopColor: color,
        borderRadius: '50%',
        animation: 'spin 600ms linear infinite',
        display: 'inline-block',
      }}
    >
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
