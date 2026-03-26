import { getInitials } from '../../utils/helpers';

export default function Avatar({ name, size = 40, color }) {
  const bgColor = color || `hsl(${(name || '').charCodeAt(0) * 7 % 360}, 60%, 45%)`;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: bgColor,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.38,
        fontWeight: 700,
        color: 'white',
        flexShrink: 0,
        letterSpacing: '0.5px',
      }}
    >
      {getInitials(name)}
    </div>
  );
}
