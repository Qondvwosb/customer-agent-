export default function ChatMetrics({ stats }) {
  if (!stats) return null;

  const metrics = [
    { label: 'Active Chats', value: stats.activeChats, variant: 'primary' },
    { label: 'Waiting', value: stats.waitingChats, variant: 'warning' },
    { label: 'Resolved Today', value: stats.resolvedToday, variant: 'success' },
    { label: 'My Active', value: stats.myActiveChats, variant: 'info' },
  ];

  return (
    <div className="metrics">
      {metrics.map((m) => (
        <div className="metric-card" key={m.label}>
          <div className={`metric-card__value metric-card__value--${m.variant}`}>
            {m.value}
          </div>
          <div className="metric-card__label">{m.label}</div>
        </div>
      ))}
    </div>
  );
}
